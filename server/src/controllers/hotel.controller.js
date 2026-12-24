const hotelService = require('../services/hotel.service');
const ApiResponse = require('../utils/ApiResponse');
const STATUS_CODES = require('../constants/statusCodes.constant');

class HotelController {
  async getHotels(req, res, next) {
    try {
      const { city, stars, search, guests } = req.query;
      const hotels = await hotelService.getHotels({ city, stars, search, guests });
      return ApiResponse.success(res, { count: hotels.length, hotels }, 'Lấy danh sách khách sạn thành công');
    } catch (err) {
      next(err);
    }
  }

  async getMine(req, res, next) {
    try {
      const hotels = await hotelService.getMyHotels(req.user.id);
      return ApiResponse.success(res, { count: hotels.length, hotels }, 'Lấy danh sách khách sạn của bạn thành công');
    } catch (err) {
      next(err);
    }
  }

  async getHotelById(req, res, next) {
    try {
      const hotel = await hotelService.getHotelById(req.params.id);
      return ApiResponse.success(res, hotel);
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const hotel = await hotelService.createHotel(req.body, req.user);
      return ApiResponse.success(res, hotel, 'Thêm khách sạn mới thành công', STATUS_CODES.CREATED);
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const hotel = await hotelService.updateHotel(req.params.id, req.body, {
        currentUser: req.user,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, hotel, `Cập nhật khách sạn #${req.params.id} thành công`);
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      const result = await hotelService.deleteHotel(req.params.id, {
        currentUser: req.user,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, result, `Đã xóa khách sạn #${req.params.id} thành công`);
    } catch (err) {
      next(err);
    }
  }

  async bookHotel(req, res, next) {
    try {
      const result = await hotelService.bookHotel({
        userId: req.user.id,
        bookingData: req.body,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.created(res, result, 'Đặt phòng khách sạn thành công!');
    } catch (err) {
      next(err);
    }
  }

  async getMyBookings(req, res, next) {
    try {
      const bookings = await hotelService.getMyHotelBookings(req.user.id, req.isSecureMode);
      return ApiResponse.success(res, { count: bookings.length, bookings }, 'Lấy danh sách phòng đã đặt thành công');
    } catch (err) {
      next(err);
    }
  }

  async getPaymentInfo(req, res, next) {
    try {
      const data = await hotelService.getPaymentInfo({
        bookingId: req.params.id,
        currentUser: req.user,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  }

  async cancelBooking(req, res, next) {
    try {
      const result = await hotelService.cancelBooking({
        bookingId: req.params.id,
        currentUser: req.user,
        csrfHeader: req.headers['x-requested-with'],
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, result, `Đã hủy đơn đặt phòng #${req.params.id} thành công.`);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new HotelController();
