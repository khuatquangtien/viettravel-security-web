const bookingService = require('../services/booking.service');
const ApiResponse = require('../utils/ApiResponse');
const STATUS_CODES = require('../constants/statusCodes.constant');

class BookingController {
  async create(req, res, next) {
    try {
      const { tour_id, payment_method, credit_card, notes, transport_id, rental } = req.body;
      const userId = req.user.id;
      const isSecureMode = req.isSecureMode;

      const result = await bookingService.createBooking({
        userId,
        tourId: tour_id,
        paymentMethod: payment_method || 'CARD',
        creditCard: credit_card,
        notes,
        transportId: transport_id,
        rental,
        isSecureMode
      });

      const msg = result.status === 'PENDING'
        ? 'Đã tạo đơn đặt tour. Vui lòng quét mã QR để hoàn tất thanh toán.'
        : 'Đặt tour du lịch thành công';

      return ApiResponse.success(res, result, msg, STATUS_CODES.CREATED);
    } catch (err) {
      next(err);
    }
  }

  async getPaymentInfo(req, res, next) {
    try {
      const result = await bookingService.getPaymentInfo({
        bookingId: req.params.id,
        currentUser: req.user,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, result);
    } catch (err) {
      next(err);
    }
  }

  async getMyBookings(req, res, next) {
    try {
      const bookings = await bookingService.getMyBookings(req.user.id);
      return ApiResponse.success(res, { count: bookings.length, bookings });
    } catch (err) {
      next(err);
    }
  }

  async getProviderBookings(req, res, next) {
    try {
      const bookings = await bookingService.getProviderTourBookings(req.user);
      return ApiResponse.success(res, { count: bookings.length, bookings });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const result = await bookingService.updateProviderBookingStatus({
        bookingId: req.params.id,
        status: req.body.status,
        currentUser: req.user,
      });
      return ApiResponse.success(res, result, `Đã cập nhật trạng thái đơn #${req.params.id} thành ${result.status}`);
    } catch (err) {
      next(err);
    }
  }

  // [OWASP #4 IDOR]
  async getById(req, res, next) {
    try {
      const bookingId = req.params.id;
      const currentUser = req.user;
      const isSecureMode = req.isSecureMode;

      const result = await bookingService.getBookingById({
        bookingId,
        currentUser,
        isSecureMode
      });

      return ApiResponse.success(res, result);
    } catch (err) {
      next(err);
    }
  }

  // [OWASP #5 CSRF]
  async cancel(req, res, next) {
    try {
      const bookingId = req.params.id;
      const csrfHeader = req.headers['x-requested-with'];
      const isSecureMode = req.isSecureMode;

      const result = await bookingService.cancelBooking({
        bookingId,
        csrfHeader,
        isSecureMode
      });

      return ApiResponse.success(res, result, `Đã hủy vé tour #${bookingId} thành công`);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new BookingController();
