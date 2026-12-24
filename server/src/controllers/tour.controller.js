const tourService = require('../services/tour.service');
const ApiResponse = require('../utils/ApiResponse');
const STATUS_CODES = require('../constants/statusCodes.constant');

class TourController {
  async getAll(req, res, next) {
    try {
      const tours = await tourService.getAllPublicTours();
      return ApiResponse.success(res, { count: tours.length, tours });
    } catch (err) {
      next(err);
    }
  }

  async getMine(req, res, next) {
    try {
      const tours = await tourService.getMyTours(req.user.id);
      return ApiResponse.success(res, { count: tours.length, tours });
    } catch (err) {
      next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const tour = await tourService.getTourById(req.params.id);
      return ApiResponse.success(res, tour);
    } catch (err) {
      next(err);
    }
  }

  // [OWASP #1 SQLi endpoint]
  async search(req, res, next) {
    try {
      const query = req.query.q || '';
      const isSecureMode = req.isSecureMode;
      const { tours, executedSql } = await tourService.searchTours({ query, isSecureMode });
      
      return ApiResponse.success(res, {
        mode: isSecureMode ? 'SECURE' : 'VULNERABLE',
        query_executed: executedSql,
        count: tours.length,
        tours
      });
    } catch (err) {
      next(err);
    }
  }

  // [OWASP #8 RBAC Endpoint]
  async create(req, res, next) {
    try {
      const result = await tourService.createTour(req.body, req.user);
      return ApiResponse.success(res, result, 'Tạo tour du lịch thành công', STATUS_CODES.CREATED);
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const result = await tourService.updateTour(req.params.id, req.body, {
        currentUser: req.user,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, result, `Cập nhật tour #${req.params.id} thành công`);
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      const result = await tourService.deleteTour(req.params.id, {
        currentUser: req.user,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, result, `Đã xóa tour #${req.params.id} thành công`);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new TourController();
