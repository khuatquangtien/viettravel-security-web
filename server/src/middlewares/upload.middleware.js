const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const ApiError = require('../utils/ApiError');

const VIDEO_UPLOAD_DIR = path.join(__dirname, '../../public/uploads/videos');

if (!fs.existsSync(VIDEO_UPLOAD_DIR)) {
  fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });
}

const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(VIDEO_UPLOAD_DIR)) {
      fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });
    }
    cb(null, VIDEO_UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.mp4';
    const safeExt = ALLOWED_VIDEO_EXTS.has(ext) ? ext : '.mp4';
    const randomName = `reel_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${safeExt}`;
    cb(null, randomName);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ALLOWED_VIDEO_MIMES.has(file.mimetype) && ALLOWED_VIDEO_EXTS.has(ext)) {
    return cb(null, true);
  }
  return cb(ApiError.badRequest('Chỉ chấp nhận file video định dạng .mp4, .webm hoặc .mov!'));
};

const uploadVideo = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 40 * 1024 * 1024, // 40MB max (suitable for 1-2 minute short videos)
  },
});

module.exports = {
  uploadVideo,
  VIDEO_UPLOAD_DIR,
};
