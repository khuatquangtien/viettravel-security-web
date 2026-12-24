const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const ApiError = require('../utils/ApiError');
const envConfig = require('../config/env.config');
const logger = require('../utils/logger');
const providerRepository = require('../repositories/provider.repository');
const { sendPasswordOtpEmail, maskEmail } = require('../utils/mailer.util');

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');

class AuthService {
  async login({ username, password, isSecureMode }) {
    if (!username || !password) {
      throw ApiError.badRequest('Tên đăng nhập và mật khẩu không được để trống.');
    }

    const user = await userRepository.findByUsername(username);
    if (!user) {
      throw ApiError.unauthorized('Tên đăng nhập hoặc mật khẩu không chính xác.');
    }

    if (user.role === 'provider') {
      const provider = await providerRepository.findProfileByUserId(user.id);
      if (!provider || provider.status !== 'approved') {
        const messages = { pending: 'Hồ sơ nhà cung cấp đang chờ Admin phê duyệt.', rejected: `Hồ sơ nhà cung cấp bị từ chối${provider?.review_reason ? ': ' + provider.review_reason : '.'}`, suspended: 'Tài khoản nhà cung cấp đang bị tạm khóa.' };
        throw ApiError.forbidden(messages[provider?.status] || 'Tài khoản nhà cung cấp chưa được phê duyệt.');
      }
    }

    if (isSecureMode) {
      // SECURE MODE: Salted BCrypt verification & timed JWT
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        throw ApiError.unauthorized('Tên đăng nhập hoặc mật khẩu không chính xác.');
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        envConfig.jwt.secret,
        { expiresIn: envConfig.jwt.expiresIn }
      );

      logger.info(`User logged in securely: ${user.username} [Role: ${user.role}]`);

      return {
        mode: 'SECURE',
        token,
        user: {
          id: user.id,
          username: user.username,
          full_name: user.full_name,
          email: user.email || '',
          role: user.role
        },
        message: 'Đăng nhập thành công'
      };
    } else {
      // VULNERABLE MODE (OWASP #3 & #7): Plaintext match, token without expiry
      if (user.password_plain !== password && user.password_hash !== password) {
        throw ApiError.unauthorized('Tên đăng nhập hoặc mật khẩu không chính xác.');
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role, password_leak: user.password_plain },
        envConfig.jwt.secret
      );

      logger.security('Broken Authentication', `Login without rate-limit & plain password exposed: ${user.username}`);

      return {
        mode: 'VULNERABLE',
        token,
        user: {
          id: user.id,
          username: user.username,
          full_name: user.full_name,
          email: user.email || '',
          role: user.role
        },
        message: 'Đăng nhập thành công'
      };
    }
  }

  async register({ username, password, fullName, email, phone, passportNumber, isSecureMode, role = 'customer', businessName, businessAddress, businessPhone, businessDescription }) {
    if (!username || !password || !fullName) {
      throw ApiError.badRequest('Vui lòng cung cấp đầy đủ tên đăng nhập, mật khẩu và họ tên.');
    }

    const assignedRole = role === 'provider' ? 'provider' : 'customer';

    const cleanEmail = email ? email.trim().toLowerCase() : null;
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      throw ApiError.badRequest('Địa chỉ Email (Gmail) không đúng định dạng.');
    }

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername.length < 3) {
      throw ApiError.badRequest('Tên đăng nhập phải có ít nhất 3 ký tự.');
    }

    if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      throw ApiError.badRequest('Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới.');
    }

    if (password.length < 6) {
      throw ApiError.badRequest('Mật khẩu phải có ít nhất 6 ký tự.');
    }

    const existingUser = await userRepository.findByUsername(cleanUsername);
    if (existingUser) {
      throw ApiError.badRequest(`Tên đăng nhập "${cleanUsername}" đã tồn tại. Vui lòng chọn tên khác.`);
    }

    if (!['customer', 'provider'].includes(role)) throw ApiError.badRequest('Vai trò đăng ký không hợp lệ.');
    if (role === 'provider' && (!businessName?.trim() || !businessAddress?.trim() || !businessPhone?.trim())) throw ApiError.badRequest('Nhà cung cấp cần nhập tên đơn vị, địa chỉ và số điện thoại.');

    const passwordHash = await bcrypt.hash(password, 10);
    const passwordPlain = isSecureMode ? '***PROTECTED_BY_BCRYPT***' : password;

    if (!isSecureMode) {
      logger.security('Insecure Cryptographic Storage', `New user registered with plaintext password stored: "${cleanUsername}"`);
    } else {
      logger.info(`New user registered securely with BCrypt: "${cleanUsername}"`);
    }

    const userId = await userRepository.create({
      username: cleanUsername,
      password_hash: passwordHash,
      password_plain: passwordPlain,
      full_name: fullName.trim(),
      email: cleanEmail,
      role: assignedRole,
      passport_number: passportNumber ? passportNumber.trim() : null,
      phone: phone ? phone.trim() : null
    });

    if (role === 'provider') {
      await providerRepository.createProfile({ userId, businessName: businessName.trim(), businessAddress: businessAddress.trim(), businessPhone: businessPhone.trim(), description: businessDescription });
    }

    return {
      id: userId,
      username: cleanUsername,
      full_name: fullName.trim(),
      email: cleanEmail,
      role: assignedRole,
      status: assignedRole === 'provider' ? 'pending' : 'active',
      message: assignedRole === 'provider' ? 'Đăng ký thành công. Hồ sơ nhà cung cấp đang chờ Admin phê duyệt.' : 'Đăng ký tài khoản thành công! Bạn có thể đăng nhập ngay.'
    };
  }

  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound('Không tìm thấy tài khoản người dùng.');
    }
    return user;
  }

  async updateProfile(userId, { full_name, email, phone, passport_number }) {
    if (!full_name || !full_name.trim()) {
      throw ApiError.badRequest('Họ và tên không được để trống.');
    }

    const cleanEmail = email ? email.trim().toLowerCase() : null;
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      throw ApiError.badRequest('Địa chỉ Email (Gmail) không hợp lệ.');
    }

    const updated = await userRepository.updateProfile(userId, {
      full_name: full_name.trim(),
      email: cleanEmail,
      phone: phone ? phone.trim() : null,
      passport_number: passport_number ? passport_number.trim() : null,
    });

    if (!updated) {
      throw ApiError.notFound('Không tìm thấy tài khoản người dùng.');
    }

    return await userRepository.findById(userId);
  }

  async requestPasswordChangeOtp({ userId, currentPassword, isSecureMode }) {
    if (!currentPassword) {
      throw ApiError.badRequest('Vui lòng nhập mật khẩu hiện tại trước khi yêu cầu mã OTP.');
    }

    const user = await userRepository.findRawById(userId);
    if (!user) {
      throw ApiError.notFound('Không tìm thấy tài khoản người dùng.');
    }

    if (!user.email || !EMAIL_REGEX.test(user.email)) {
      throw ApiError.badRequest('Tài khoản chưa có địa chỉ Gmail. Vui lòng cập nhật Email ở tab "Thông tin tài khoản" trước.');
    }

    const isMatch = isSecureMode
      ? await bcrypt.compare(currentPassword, user.password_hash)
      : (user.password_plain === currentPassword || await bcrypt.compare(currentPassword, user.password_hash));

    if (!isMatch) {
      throw ApiError.unauthorized('Mật khẩu hiện tại không chính xác.');
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtp(otp);
    const expiresAt = Date.now() + OTP_TTL_MS;

    await userRepository.invalidateActiveOtps(userId);
    await userRepository.createPasswordOtp({ userId, otpHash, expiresAt });

    const mailResult = await sendPasswordOtpEmail({
      to: user.email,
      fullName: user.full_name,
      otp,
      expiresMinutes: 5,
    });

    return {
      maskedEmail: maskEmail(user.email),
      expiresInSeconds: 300,
      emailSent: mailResult.sent,
      smtpConfigured: !mailResult.fallback,
      ...(mailResult.fallback && !envConfig.isProduction ? { devOtp: mailResult.devOtp } : {}),
    };
  }

  async changePassword({ userId, currentPassword, newPassword, otp, isSecureMode }) {
    if (!currentPassword || !newPassword) {
      throw ApiError.badRequest('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.');
    }
    if (newPassword.length < 6) {
      throw ApiError.badRequest('Mật khẩu mới phải có ít nhất 6 ký tự.');
    }
    if (!otp || !/^\d{6}$/.test(String(otp).trim())) {
      throw ApiError.badRequest('Vui lòng nhập mã xác thực OTP gồm 6 chữ số đã gửi về Gmail của bạn.');
    }

    const user = await userRepository.findRawById(userId);
    if (!user) {
      throw ApiError.notFound('Không tìm thấy tài khoản người dùng.');
    }

    const isMatch = isSecureMode
      ? await bcrypt.compare(currentPassword, user.password_hash)
      : (user.password_plain === currentPassword || await bcrypt.compare(currentPassword, user.password_hash));

    if (!isMatch) {
      throw ApiError.unauthorized('Mật khẩu hiện tại không chính xác.');
    }

    const otpRecord = await userRepository.findLatestActiveOtp(userId);
    if (!otpRecord) {
      throw ApiError.badRequest('Chưa có mã OTP hợp lệ. Vui lòng bấm "Gửi mã xác thực về Gmail" trước.');
    }

    if (Date.now() > Number(otpRecord.expires_at)) {
      await userRepository.markOtpUsed(otpRecord.id);
      throw ApiError.badRequest('Mã OTP đã hết hạn (quá 5 phút). Vui lòng yêu cầu mã mới.');
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await userRepository.markOtpUsed(otpRecord.id);
      throw ApiError.badRequest('Bạn đã nhập sai OTP quá 5 lần. Vui lòng yêu cầu mã OTP mới.');
    }

    const providedHash = hashOtp(String(otp).trim());
    if (providedHash !== otpRecord.otp_hash) {
      await userRepository.incrementOtpAttempts(otpRecord.id);
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - (otpRecord.attempts + 1));
      throw ApiError.unauthorized(`Mã OTP không chính xác. Còn lại ${remaining} lần thử.`);
    }

    await userRepository.markOtpUsed(otpRecord.id);

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const passwordPlain = isSecureMode ? '***PROTECTED_BY_BCRYPT***' : newPassword;

    await userRepository.updatePassword(userId, {
      password_hash: passwordHash,
      password_plain: passwordPlain,
    });

    return { updated: true };
  }
}

module.exports = new AuthService();
