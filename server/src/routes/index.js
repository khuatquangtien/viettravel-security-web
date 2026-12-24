const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const tourRoutes = require('./tour.routes');
const bookingRoutes = require('./booking.routes');
const reviewRoutes = require('./review.routes');
const systemRoutes = require('./system.routes');
const adminRoutes = require('./admin.routes');
const analyticsRoutes = require('./analytics.routes');
const transportRoutes = require('./transport.routes');
const hotelRoutes = require('./hotel.routes');
const videoRoutes = require('./video.routes');
const paymentRoutes = require('./payment.routes');
const rentalRoutes = require('./rental.routes');
const providerRoutes = require('./provider.routes');

router.use('/auth', authRoutes);
router.use('/tours', tourRoutes);
router.use('/bookings', bookingRoutes);
router.use('/reviews', reviewRoutes);
router.use('/system', systemRoutes);
router.use('/admin', adminRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/transports', transportRoutes);
router.use('/hotels', hotelRoutes);
router.use('/videos', videoRoutes);
router.use('/payments', paymentRoutes);
router.use('/rentals', rentalRoutes);
router.use('/providers', providerRoutes);

module.exports = router;
