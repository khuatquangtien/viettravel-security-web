const express = require('express');
const router = express.Router();
const rentalController = require('../controllers/rental.controller');
const authenticateToken = require('../middlewares/auth.middleware');
const requireAdmin = require('../middlewares/requireAdmin.middleware');

const h = (name) => (req, res, next) => rentalController[name](req, res, next);

// Khách hàng
router.get('/', h('list'));
router.get('/my-bookings', authenticateToken, h('myBookings'));
router.post('/book', authenticateToken, h('book'));
router.post('/bookings/:id/cancel', authenticateToken, h('cancel'));

// Quản trị (requireAdmin luôn xác thực JWT và đọc role từ DB, không phụ thuộc chế độ bảo mật)
router.get('/admin/vehicles', requireAdmin, h('adminVehicles'));
router.post('/admin/vehicles', requireAdmin, h('adminCreateVehicle'));
router.put('/admin/vehicles/:id', requireAdmin, h('adminUpdateVehicle'));
router.delete('/admin/vehicles/:id', requireAdmin, h('adminDeactivateVehicle'));
router.get('/admin/providers', requireAdmin, h('adminProviders'));
router.get('/admin/bookings', requireAdmin, h('adminBookings'));
router.patch('/admin/bookings/:id/status', requireAdmin, h('adminUpdateBookingStatus'));

// Đặt cuối cùng để không nuốt các đường dẫn ở trên
router.get('/:id', h('detail'));

module.exports = router;
