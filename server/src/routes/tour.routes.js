const express = require('express');
const router = express.Router();
const tourController = require('../controllers/tour.controller');
const authenticateToken = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/rbac.middleware');
const ROLES = require('../constants/roles.constant');

router.get('/search', (req, res, next) => tourController.search(req, res, next));
router.post('/search', (req, res, next) => tourController.search(req, res, next));
router.get('/mine', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => tourController.getMine(req, res, next));
router.get('/', (req, res, next) => tourController.getAll(req, res, next));
router.get('/:id', (req, res, next) => tourController.getById(req, res, next));

router.post('/', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => tourController.create(req, res, next));
router.put('/:id', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => tourController.update(req, res, next));
router.delete('/:id', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => tourController.delete(req, res, next));

module.exports = router;
