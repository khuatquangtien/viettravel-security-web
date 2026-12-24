const tourRepository = require('../repositories/tour.repository');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

class TourService {
  async getAllPublicTours() {
    return await tourRepository.findAllPublic();
  }

  async getMyTours(ownerId) {
    return await tourRepository.findByOwnerId(ownerId);
  }

  async getTourById(id) {
    const tour = await tourRepository.findById(id);
    if (!tour) {
      throw ApiError.notFound(`Không tìm thấy tour du lịch với mã #${id}`);
    }
    return tour;
  }

  async searchTours({ query, isSecureMode }) {
    if (isSecureMode) {
      logger.info(`Searching tours (Secure Prepared Statement): query="${query}"`);
      return await tourRepository.searchSecure(query);
    } else {
      logger.security('SQL Injection', `Searching tours (Vulnerable Concatenation): query="${query}"`);
      return await tourRepository.searchVulnerable(query);
    }
  }

  async createTour(tourData, currentUser) {
    if (!tourData.title || !tourData.destination || !tourData.price) {
      throw ApiError.badRequest('Vui lòng cung cấp đầy đủ tên tour, điểm đến và giá.');
    }
    const tourId = await tourRepository.create({
      ...tourData,
      owner_id: currentUser ? currentUser.id : null,
    });
    logger.info(`Tour created successfully with ID: ${tourId} by user #${currentUser?.id}`);
    return { tourId };
  }

  async updateTour(id, tourData, { currentUser, isSecureMode } = {}) {
    if (!tourData.title || !tourData.destination || !tourData.price) {
      throw ApiError.badRequest('Vui lòng cung cấp đầy đủ tên tour, điểm đến và giá.');
    }
    const existing = await tourRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound(`Không tìm thấy tour #${id} để cập nhật.`);
    }
    if (isSecureMode && currentUser && currentUser.role !== 'admin' && Number(existing.owner_id) !== Number(currentUser.id)) {
      throw ApiError.forbidden('Bạn không có quyền chỉnh sửa tour của nhà cung cấp khác.');
    }
    await tourRepository.updateById(id, tourData);
    logger.info(`Tour #${id} updated successfully`);
    return { id, ...tourData };
  }

  async deleteTour(id, { currentUser, isSecureMode } = {}) {
    const existing = await tourRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound(`Tour #${id} không tồn tại hoặc đã bị xóa.`);
    }
    if (isSecureMode && currentUser && currentUser.role !== 'admin' && Number(existing.owner_id) !== Number(currentUser.id)) {
      throw ApiError.forbidden('Bạn không có quyền xóa tour của nhà cung cấp khác.');
    }
    await tourRepository.deleteById(id);
    logger.info(`Tour #${id} deleted successfully`);
    return { id };
  }
}

module.exports = new TourService();
