const authService = require('../services/auth.service');
const ApiResponse = require('../utils/ApiResponse');
const STATUS_CODES = require('../constants/statusCodes.constant');

class AuthController {
  async login(req, res, next) {
    try {
      const { username, password } = req.body;
      const isSecureMode = req.isSecureMode;
      const result = await authService.login({ username, password, isSecureMode });
      return ApiResponse.success(res, result, result.message, STATUS_CODES.OK);
    } catch (err) {
      next(err);
    }
  }

  async register(req, res, next) {
    try {
      const { username, password, full_name, email, phone, passport_number, role, business_name, business_address, business_phone, business_description } = req.body;
      const isSecureMode = req.isSecureMode;
      const result = await authService.register({
        username,
        password,
        fullName: full_name,
        email,
        phone,
        passportNumber: passport_number,
        role,
        businessName: business_name,
        businessAddress: business_address,
        businessPhone: business_phone,
        businessDescription: business_description,
        isSecureMode
      });
      return ApiResponse.success(res, result, result.message, STATUS_CODES.CREATED);
    } catch (err) {
      next(err);
    }
  }

  async getProfile(req, res, next) {
    try {
      const user = await authService.getProfile(req.user.id);
      return ApiResponse.success(res, user, 'Lấy thông tin người dùng thành công');
    } catch (err) {
      next(err);
    }
  }

  async updateProfile(req, res, next) {
    try {
      const user = await authService.updateProfile(req.user.id, req.body);
      return ApiResponse.success(res, user, 'Cập nhật thông tin tài khoản thành công');
    } catch (err) {
      next(err);
    }
  }

  async requestPasswordOtp(req, res, next) {
    try {
      const { currentPassword } = req.body;
      const result = await authService.requestPasswordChangeOtp({
        userId: req.user.id,
        currentPassword,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(
        res,
        result,
        result.emailSent
          ? `Đã gửi mã OTP xác thực tới ${result.maskedEmail}`
          : `Chưa cấu hình SMTP Gmail trên server — đã tạo mã OTP thử nghiệm cho ${result.maskedEmail}`
      );
    } catch (err) {
      next(err);
    }
  }

  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword, otp } = req.body;
      const result = await authService.changePassword({
        userId: req.user.id,
        currentPassword,
        newPassword,
        otp,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, result, 'Đổi mật khẩu thành công');
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AuthController();
