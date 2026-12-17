const express = require('express');
const router = express.Router();
const hotelController = require('../controllers/hotel.controller');
const authenticateToken = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/rbac.middleware');
const ROLES = require('../constants/roles.constant');

// Public & Customer routes
router.get('/', (req, res, next) => hotelController.getHotels(req, res, next));
router.get('/mine', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => hotelController.getMine(req, res, next));
router.get('/my-bookings', authenticateToken, (req, res, next) => hotelController.getMyBookings(req, res, next));
router.post('/book', authenticateToken, (req, res, next) => hotelController.bookHotel(req, res, next));
router.get('/bookings/:id/payment-info', authenticateToken, (req, res, next) => hotelController.getPaymentInfo(req, res, next));
router.post('/bookings/:id/cancel', authenticateToken, (req, res, next) => hotelController.cancelBooking(req, res, next));
router.get('/:id', (req, res, next) => hotelController.getHotelById(req, res, next));

// Admin & Provider CRUD routes (protected by RBAC)
router.post('/', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => hotelController.create(req, res, next));
router.put('/:id', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => hotelController.update(req, res, next));
router.delete('/:id', authenticateToken, requireRole(ROLES.ADMIN, ROLES.PROVIDER), (req, res, next) => hotelController.delete(req, res, next));

module.exports = router;
