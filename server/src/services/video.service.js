const fs = require('fs');
const path = require('path');
const videoRepo = require('../repositories/video.repository');
const ApiError = require('../utils/ApiError');
const { VIDEO_UPLOAD_DIR } = require('../middlewares/upload.middleware');

const MAX_DURATION_SECONDS = 120; // 2 minutes max

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

class VideoService {
  async getFeed(currentUserId = null) {
    const rows = await videoRepo.findAll(currentUserId);
    return rows.map((v) => ({
      ...v,
      likes_count: Number(v.likes_count || 0),
      comments_count: Number(v.comments_count || 0),
      is_liked: Boolean(v.is_liked),
    }));
  }

  async getMyVideos(userId) {
    const rows = await videoRepo.findByUserId(userId);
    return rows.map((v) => ({
      ...v,
      likes_count: Number(v.likes_count || 0),
      comments_count: Number(v.comments_count || 0),
    }));
  }

  async createVideo({ userId, body, file }) {
    const { title, description, location, video_url, thumbnail_url, duration_seconds, tour_id } = body || {};

    if (!title || !title.trim()) {
      throw ApiError.badRequest('Vui lòng nhập tiêu đề cho video.');
    }

    const duration = Number(duration_seconds || 60);
    if (Number.isNaN(duration) || duration <= 0 || duration > MAX_DURATION_SECONDS) {
      if (file?.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      throw ApiError.badRequest('Thời lượng video ngắn phải từ 1 giây đến tối đa 2 phút (120 giây).');
    }

    let finalVideoUrl = '';
    if (file) {
      finalVideoUrl = `/public/uploads/videos/${file.filename}`;
    } else if (video_url && video_url.trim()) {
      finalVideoUrl = video_url.trim();
    } else {
      throw ApiError.badRequest('Vui lòng chọn file video (.mp4) để tải lên hoặc nhập đường dẫn video.');
    }

    const id = await videoRepo.create({
      userId,
      title: title.trim(),
      description: description ? description.trim() : '',
      location: location ? location.trim() : '',
      videoUrl: finalVideoUrl,
      thumbnailUrl: thumbnail_url ? thumbnail_url.trim() : '',
      durationSeconds: Math.round(duration),
      tourId: tour_id ? Number(tour_id) : null,
    });

    return await videoRepo.findById(id);
  }

  async deleteVideo({ videoId, currentUser, isSecureMode }) {
    const video = await videoRepo.findById(videoId);
    if (!video) {
      throw ApiError.notFound(`Không tìm thấy video #${videoId}.`);
    }

    if (isSecureMode && currentUser.role !== 'admin' && Number(video.user_id) !== Number(currentUser.id)) {
      throw ApiError.forbidden('Bạn không có quyền xóa video của người khác.');
    }

    await videoRepo.delete(videoId);

    // Clean up local uploaded file if applicable
    if (video.video_url && video.video_url.startsWith('/public/uploads/videos/')) {
      const filename = path.basename(video.video_url);
      const fullPath = path.join(VIDEO_UPLOAD_DIR, filename);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // ignore cleanup failure
        }
      }
    }

    return { deletedId: Number(videoId) };
  }

  async toggleLike({ videoId, userId }) {
    const video = await videoRepo.findById(videoId);
    if (!video) {
      throw ApiError.notFound('Video không tồn tại.');
    }
    return await videoRepo.toggleLike(videoId, userId);
  }

  async getComments(videoId) {
    const video = await videoRepo.findById(videoId);
    if (!video) {
      throw ApiError.notFound('Video không tồn tại.');
    }
    return await videoRepo.findComments(videoId);
  }

  async addComment({ videoId, currentUser, content, isSecureMode }) {
    if (!content || !content.trim()) {
      throw ApiError.badRequest('Nội dung bình luận không được để trống.');
    }
    const video = await videoRepo.findById(videoId);
    if (!video) {
      throw ApiError.notFound('Video không tồn tại.');
    }

    const safeContent = isSecureMode ? escapeHtml(content.trim()) : content.trim();
    return await videoRepo.createComment({
      videoId,
      userId: currentUser.id,
      authorName: currentUser.full_name || currentUser.username,
      content: safeContent,
    });
  }
}

module.exports = new VideoService();
