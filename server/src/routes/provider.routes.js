const express = require('express');
const router = express.Router();
const controller = require('../controllers/provider.controller');
const authenticateToken = require('../middlewares/auth.middleware');
const requireProvider = require('../middlewares/requireProvider.middleware');
const requireAdmin = require('../middlewares/requireAdmin.middleware');

router.post('/apply', authenticateToken, (req, res, next) => controller.register(req, res, next));
router.get('/admin/applications', requireAdmin, (req, res, next) => controller.listAdmin(req, res, next));
router.patch('/admin/applications/:id/review', requireAdmin, (req, res, next) => controller.review(req, res, next));
router.use(requireProvider);
router.get('/me', (req, res, next) => controller.profile(req, res, next));
router.get('/vehicles', (req, res, next) => controller.vehicles(req, res, next));
router.post('/vehicles', (req, res, next) => controller.createVehicle(req, res, next));
router.put('/vehicles/:id', (req, res, next) => controller.updateVehicle(req, res, next));
router.delete('/vehicles/:id', (req, res, next) => controller.deleteVehicle(req, res, next));
router.get('/bookings', (req, res, next) => controller.bookings(req, res, next));
router.patch('/bookings/:id/status', (req, res, next) => controller.updateBookingStatus(req, res, next));
module.exports = router;
