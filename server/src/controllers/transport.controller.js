const transportService = require('../services/transport.service');
const ApiResponse = require('../utils/ApiResponse');

class TransportController {
  async getTransports(req, res, next) {
    try {
      const { type, origin, destination, tour_id } = req.query;
      const data = await transportService.getTransports({ type, origin, destination, tour_id });
      return ApiResponse.success(res, data, 'Lấy danh sách chuyến đi & phương tiện thành công');
    } catch (err) {
      next(err);
    }
  }

  async getMine(req, res, next) {
    try {
      const data = await transportService.getMyTransports(req.user.id);
      return ApiResponse.success(res, data, 'Lấy danh sách phương tiện của bạn thành công');
    } catch (err) {
      next(err);
    }
  }

  async getTransportById(req, res, next) {
    try {
      const { id } = req.params;
      const data = await transportService.getTransportById(id);
      return ApiResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const data = await transportService.createTransport(req.body, req.user);
      return ApiResponse.created(res, data, 'Thêm chuyến đi / phương tiện thành công!');
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const data = await transportService.updateTransport(req.params.id, req.body, {
        currentUser: req.user,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, data, `Cập nhật phương tiện #${req.params.id} thành công!`);
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      const data = await transportService.deleteTransport(req.params.id, {
        currentUser: req.user,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, data, `Đã xóa phương tiện #${req.params.id} thành công!`);
    } catch (err) {
      next(err);
    }
  }

  async bookTransport(req, res, next) {
    try {
      const userId = req.user.id;
      const data = await transportService.bookTransport(userId, req.body);
      return ApiResponse.created(res, data, 'Đặt vé chuyến đi thành công!');
    } catch (err) {
      next(err);
    }
  }

  async getMyBookings(req, res, next) {
    try {
      const userId = req.user.id;
      const data = await transportService.getMyTransportBookings(userId);
      return ApiResponse.success(res, data, 'Lấy danh sách vé đã đặt thành công');
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new TransportController();
