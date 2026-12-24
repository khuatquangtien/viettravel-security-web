const bookingService = require('../services/booking.service');
const hotelService = require('../services/hotel.service');

class PaymentController {
  async sepayWebhook(req, res, next) {
    try {
      const payload = req.body || {};
      const searchText = `${payload.code || ''} ${payload.content || ''}`.toUpperCase();
      const isHotelPayment = /VTH\s*0*\d+/i.test(searchText);

      const result = isHotelPayment
        ? await hotelService.handleSepayWebhook({
            authHeader: req.headers['authorization'],
            payload,
            isSecureMode: req.isSecureMode,
          })
        : await bookingService.handleSepayWebhook({
            authHeader: req.headers['authorization'],
            payload,
            isSecureMode: req.isSecureMode,
          });

      // SePay expects HTTP 200 with { success: true }
      return res.status(200).json({
        success: true,
        ...result,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new PaymentController();
