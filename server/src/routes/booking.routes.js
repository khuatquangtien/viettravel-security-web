const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/booking.controller');
const authenticateToken = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/rbac.middleware');
const ROLES = require('../constants/roles.constant');

router.post('/', authenticateToken, (req, res, next) => bookingController.create(req, res, next));
router.get('/my-bookings', authenticateToken, (req, res, next) => bookingController.getMyBookings(req, res, next));
router.get('/provider-bookings', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => bookingController.getProviderBookings(req, res, next));
router.get('/:id/payment-info', authenticateToken, (req, res, next) => bookingController.getPaymentInfo(req, res, next));
router.get('/:id', authenticateToken, (req, res, next) => bookingController.getById(req, res, next));
router.patch('/:id/status', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => bookingController.updateStatus(req, res, next));
router.post('/:id/cancel', authenticateToken, (req, res, next) => bookingController.cancel(req, res, next));

module.exports = router;
