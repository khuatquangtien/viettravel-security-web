const express = require('express');
const router = express.Router();
const videoController = require('../controllers/video.controller');
const authenticateToken = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/rbac.middleware');
const { uploadVideo } = require('../middlewares/upload.middleware');
const ROLES = require('../constants/roles.constant');

// Public feed & comments
router.get('/', (req, res, next) => videoController.getFeed(req, res, next));
router.get('/mine', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => videoController.getMine(req, res, next));
router.get('/:id/comments', (req, res, next) => videoController.getComments(req, res, next));

// Authenticated interactions (Like & Comment)
router.post('/:id/like', authenticateToken, (req, res, next) => videoController.toggleLike(req, res, next));
router.post('/:id/comments', authenticateToken, (req, res, next) => videoController.addComment(req, res, next));

// Upload & Delete video (Provider & Admin)
router.post(
  '/',
  authenticateToken,
  requireRole(ROLES.ADMIN, ROLES.PROVIDER),
  uploadVideo.single('video'),
  (req, res, next) => videoController.create(req, res, next)
);
router.delete('/:id', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => videoController.delete(req, res, next));

module.exports = router;
