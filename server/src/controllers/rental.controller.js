const rentalService = require('../services/rental.service');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');

const toId = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw ApiError.badRequest('ID không hợp lệ');
  return n;
};

class RentalController {
  async list(req, res, next) {
    try {
      const { location, type, startDate, endDate } = req.query;
      const data = await rentalService.listVehicles({ location, type, startDate, endDate });
      return ApiResponse.success(res, data, 'Lấy danh sách xe cho thuê thành công');
    } catch (err) { next(err); }
  }

  async detail(req, res, next) {
    try {
      const { startDate, endDate } = req.query;
      const data = await rentalService.getVehicle(toId(req.params.id), { startDate, endDate });
      return ApiResponse.success(res, data);
    } catch (err) { next(err); }
  }

  async book(req, res, next) {
    try {
      const data = await rentalService.createBooking(req.user, req.body || {});
      return ApiResponse.created(res, data, 'Đặt thuê xe thành công! Đơn đang chờ xác nhận.');
    } catch (err) { next(err); }
  }

  async myBookings(req, res, next) {
    try {
      const data = await rentalService.listMyBookings(req.user);
      return ApiResponse.success(res, data, 'Lấy danh sách đơn thuê xe thành công');
    } catch (err) { next(err); }
  }

  async cancel(req, res, next) {
    try {
      const data = await rentalService.cancelBooking(req.user, toId(req.params.id));
      return ApiResponse.success(res, data, 'Đã hủy đơn thuê xe');
    } catch (err) { next(err); }
  }

  // ----- Quản trị -----
  async adminVehicles(req, res, next) {
    try { return ApiResponse.success(res, await rentalService.adminListVehicles()); } catch (err) { next(err); }
  }

  async adminCreateVehicle(req, res, next) {
    try {
      return ApiResponse.created(res, await rentalService.adminCreateVehicle(req.body || {}), 'Đã thêm xe');
    } catch (err) { next(err); }
  }

  async adminUpdateVehicle(req, res, next) {
    try {
      return ApiResponse.success(res, await rentalService.adminUpdateVehicle(toId(req.params.id), req.body || {}), 'Đã cập nhật xe');
    } catch (err) { next(err); }
  }

  async adminDeactivateVehicle(req, res, next) {
    try {
      return ApiResponse.success(res, await rentalService.adminDeactivateVehicle(toId(req.params.id)), 'Đã ẩn xe khỏi danh sách cho thuê');
    } catch (err) { next(err); }
  }

  async adminProviders(req, res, next) {
    try { return ApiResponse.success(res, await rentalService.adminListProviders()); } catch (err) { next(err); }
  }

  async adminBookings(req, res, next) {
    try { return ApiResponse.success(res, await rentalService.adminListBookings()); } catch (err) { next(err); }
  }

  async adminUpdateBookingStatus(req, res, next) {
    try {
      const data = await rentalService.adminUpdateBookingStatus(toId(req.params.id), (req.body || {}).status);
      return ApiResponse.success(res, data, 'Đã cập nhật trạng thái đơn');
    } catch (err) { next(err); }
  }
}

module.exports = new RentalController();
