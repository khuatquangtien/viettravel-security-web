const jwt = require('jsonwebtoken');
const videoService = require('../services/video.service');
const ApiResponse = require('../utils/ApiResponse');
const STATUS_CODES = require('../constants/statusCodes.constant');
const envConfig = require('../config/env.config');

const getOptionalUserId = (req) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return null;
  try {
    const decoded = req.isSecureMode
      ? jwt.verify(token, envConfig.jwt.secret)
      : jwt.decode(token);
    return decoded?.id || null;
  } catch {
    return null;
  }
};

class VideoController {
  async getFeed(req, res, next) {
    try {
      const userId = getOptionalUserId(req);
      const videos = await videoService.getFeed(userId);
      return ApiResponse.success(res, { count: videos.length, videos }, 'Lấy danh sách video thành công');
    } catch (err) {
      next(err);
    }
  }

  async getMine(req, res, next) {
    try {
      const videos = await videoService.getMyVideos(req.user.id);
      return ApiResponse.success(res, { count: videos.length, videos });
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const video = await videoService.createVideo({
        userId: req.user.id,
        body: req.body,
        file: req.file,
      });
      return ApiResponse.success(res, video, 'Đăng video ngắn thành công!', STATUS_CODES.CREATED);
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      const result = await videoService.deleteVideo({
        videoId: req.params.id,
        currentUser: req.user,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, result, `Đã xóa video #${req.params.id} thành công`);
    } catch (err) {
      next(err);
    }
  }

  async toggleLike(req, res, next) {
    try {
      const result = await videoService.toggleLike({
        videoId: req.params.id,
        userId: req.user.id,
      });
      return ApiResponse.success(res, result);
    } catch (err) {
      next(err);
    }
  }

  async getComments(req, res, next) {
    try {
      const comments = await videoService.getComments(req.params.id);
      return ApiResponse.success(res, { count: comments.length, comments });
    } catch (err) {
      next(err);
    }
  }

  async addComment(req, res, next) {
    try {
      const comment = await videoService.addComment({
        videoId: req.params.id,
        currentUser: req.user,
        content: req.body?.content,
        isSecureMode: req.isSecureMode,
      });
      return ApiResponse.success(res, comment, 'Đã gửi bình luận', STATUS_CODES.CREATED);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new VideoController();
