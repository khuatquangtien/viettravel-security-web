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
      const { username, password, full_name, phone, passport_number, role, business_name, business_address, business_phone, business_description } = req.body;
      const isSecureMode = req.isSecureMode;
      const result = await authService.register({
        username,
        password,
        fullName: full_name,
        phone,
        passportNumber: passport_number,
        role, businessName: business_name, businessAddress: business_address, businessPhone: business_phone, businessDescription: business_description,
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
}

module.exports = new AuthController();
