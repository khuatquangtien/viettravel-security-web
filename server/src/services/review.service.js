const reviewRepository = require('../repositories/review.repository');
const ApiError = require('../utils/ApiError');
const { escapeHtml } = require('../utils/crypto.util');
const logger = require('../utils/logger');

const XSS_PATTERN = /<[^>]*>|&lt;.*&gt;|javascript:|on\w+\s*=/i;

class ReviewService {
  async getReviewsByTourId(tourId, isSecureMode = false) {
    const reviews = await reviewRepository.findByTourId(tourId);
    if (!isSecureMode) {
      return reviews;
    }

    return reviews.map((review) => {
      const isMaliciousComment = typeof review.comment === 'string' && XSS_PATTERN.test(review.comment);
      return isMaliciousComment ? { ...review, comment: '************' } : review;
    });
  }

  // [OWASP #2 Stored XSS]
  async createReview({ tourId, userId, authorName, rating, comment, isSecureMode }) {
    if (!tourId || !comment) {
      throw ApiError.badRequest('Vui lòng chọn tour và nhập nội dung đánh giá.');
    }

    let finalAuthor = authorName || 'Khách Du Lịch';
    let finalComment = comment;

    if (isSecureMode) {
      // SECURE MODE: Block HTML tags / XSS payloads before saving
      const xssPattern = /<[^>]*>|javascript:|on\w+\s*=/i;
      if (xssPattern.test(finalComment) || xssPattern.test(finalAuthor)) {
        logger.security('XSS Blocked', `Blocked malicious review payload for tour #${tourId}: ${comment}`);
        throw ApiError.badRequest('Nội dung đánh giá không được chứa thẻ HTML hoặc mã JavaScript.');
      }
      finalAuthor = escapeHtml(finalAuthor);
      finalComment = escapeHtml(finalComment);
      logger.info(`Review validated and sanitized against XSS for tour #${tourId}`);
    } else {
      // VULNERABLE MODE: Store raw payload directly into DB
      logger.security('Stored XSS', `Raw script stored in comment for tour #${tourId}: ${comment}`);
    }

    const reviewId = await reviewRepository.create({
      tourId,
      userId: userId || 1,
      authorName: finalAuthor,
      rating: rating || 5,
      comment: finalComment
    });

    return {
      reviewId,
      mode: isSecureMode ? 'SECURE' : 'VULNERABLE',
      comment: finalComment
    };
  }
}

module.exports = new ReviewService();
