const STATUS_CODES = require('../constants/statusCodes.constant');

class ApiResponse {
  static success(res, data = null, message = 'Thao tác thành công', statusCode = STATUS_CODES.OK, meta = {}) {
    return res.status(statusCode).json({
      success: true,
      statusCode,
      message,
      data,
      meta: {
        timestamp: new Date().toISOString(),
        ...meta
      }
    });
  }

  static created(res, data = null, message = 'Tạo mới thành công', meta = {}) {
    return ApiResponse.success(res, data, message, STATUS_CODES.CREATED, meta);
  }

  static error(res, message = 'Đã có lỗi xảy ra', statusCode = STATUS_CODES.INTERNAL_SERVER_ERROR, errors = null, meta = {}) {
    return res.status(statusCode).json({
      success: false,
      statusCode,
      message,
      errors,
      meta: {
        timestamp: new Date().toISOString(),
        ...meta
      }
    });
  }
}

module.exports = ApiResponse;
