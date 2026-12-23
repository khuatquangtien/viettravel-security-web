const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const ApiError = require('../utils/ApiError');
const envConfig = require('../config/env.config');
const logger = require('../utils/logger');
const providerRepository = require('../repositories/provider.repository');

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
          role: user.role
        },
        message: 'Đăng nhập thành công'
      };
    }
  }

  async register({ username, password, fullName, phone, passportNumber, isSecureMode, role = 'customer', businessName, businessAddress, businessPhone, businessDescription }) {
    if (!username || !password || !fullName) {
      throw ApiError.badRequest('Vui lòng cung cấp đầy đủ tên đăng nhập, mật khẩu và họ tên.');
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
      role,
      passport_number: passportNumber ? passportNumber.trim() : null,
      phone: phone ? phone.trim() : null
    });

    if (role === 'provider') {
      await providerRepository.createProfile({ userId, businessName: businessName.trim(), businessAddress: businessAddress.trim(), businessPhone: businessPhone.trim(), description: businessDescription });
    }

    return {
      id: userId, username: cleanUsername, full_name: fullName.trim(), role,
      status: role === 'provider' ? 'pending' : 'active',
      message: role === 'provider' ? 'Đăng ký thành công. Hồ sơ nhà cung cấp đang chờ Admin phê duyệt.' : 'Đăng ký tài khoản thành công! Bạn có thể đăng nhập ngay.'
    };
  }

  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound('Không tìm thấy tài khoản người dùng.');
    }
    return user;
  }
}

module.exports = new AuthService();
