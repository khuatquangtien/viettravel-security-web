const express = require('express');
const router = express.Router();
const transportController = require('../controllers/transport.controller');
const authenticateToken = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/rbac.middleware');
const ROLES = require('../constants/roles.constant');

router.get('/', (req, res, next) => transportController.getTransports(req, res, next));
router.get('/mine', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => transportController.getMine(req, res, next));
router.get('/my-bookings', authenticateToken, (req, res, next) => transportController.getMyBookings(req, res, next));
router.get('/:id', (req, res, next) => transportController.getTransportById(req, res, next));
router.post('/book', authenticateToken, (req, res, next) => transportController.bookTransport(req, res, next));

// Admin & Provider CRUD routes
router.post('/', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => transportController.create(req, res, next));
router.put('/:id', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => transportController.update(req, res, next));
router.delete('/:id', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => transportController.delete(req, res, next));

module.exports = router;
