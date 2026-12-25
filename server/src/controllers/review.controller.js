const reviewService = require('../services/review.service');
const ApiResponse = require('../utils/ApiResponse');
const STATUS_CODES = require('../constants/statusCodes.constant');

class ReviewController {
  async getByTourId(req, res, next) {
    try {
      const reviews = await reviewService.getReviewsByTourId(req.params.tourId, req.isSecureMode);
      return ApiResponse.success(res, { count: reviews.length, reviews });
    } catch (err) {
      next(err);
    }
  }

  // [OWASP #2 Stored XSS]
  async create(req, res, next) {
    try {
      const { tour_id, user_id, author_name, rating, comment } = req.body;
      const isSecureMode = req.isSecureMode;

      const result = await reviewService.createReview({
        tourId: tour_id,
        userId: user_id || (req.user ? req.user.id : 1),
        authorName: author_name,
        rating,
        comment,
        isSecureMode
      });

      return ApiResponse.success(res, result, 'Cảm ơn bạn đã gửi đánh giá!', STATUS_CODES.CREATED);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ReviewController();
