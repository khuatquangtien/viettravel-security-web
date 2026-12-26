const { queryAll, queryOne, run } = require('../config/db');

class BookingRepository {
  async create({ userId, tourId, status = 'CONFIRMED', creditCard, notes, paymentMethod = 'CARD', paymentCode = null, totalPrice = null }) {
    const result = await run(`
      INSERT INTO bookings (user_id, tour_id, status, credit_card, notes, payment_method, payment_code, total_price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [userId, tourId, status, creditCard || '', notes || '', paymentMethod, paymentCode, totalPrice]);
    return result.lastID;
  }

  async updatePaymentCode(bookingId, paymentCode) {
    const result = await run(`UPDATE bookings SET payment_code = ? WHERE id = ?`, [paymentCode, bookingId]);
    return result.changes > 0;
  }

  async findByUserId(userId) {
    return await queryAll(`
      SELECT b.id, b.tour_id, b.status, b.credit_card, b.notes, b.booking_date,
             b.payment_method, b.payment_code, b.paid_amount, b.total_price,
             t.title as tour_title, t.destination, COALESCE(b.total_price, t.price) as price, t.duration, t.image_url
      FROM bookings b
      JOIN tours t ON b.tour_id = t.id
      WHERE b.user_id = ?
      ORDER BY b.id DESC
    `, [userId]);
  }

  async findByTourOwnerId(ownerId) {
    return await queryAll(`
      SELECT b.id, b.user_id, b.tour_id, b.status, b.notes, b.booking_date,
             b.payment_method, b.payment_code, b.paid_amount, b.total_price,
             t.title as tour_title, t.destination, COALESCE(b.total_price, t.price) as price, t.owner_id,
             u.full_name as customer_name, u.phone as customer_phone, u.email as customer_email
      FROM bookings b
      JOIN tours t ON b.tour_id = t.id
      JOIN users u ON b.user_id = u.id
      WHERE t.owner_id = ?
      ORDER BY b.id DESC
    `, [ownerId]);
  }

  async findAllWithDetails() {
    return await queryAll(`
      SELECT b.id, b.user_id, b.tour_id, b.status, b.notes, b.booking_date,
             b.payment_method, b.payment_code, b.paid_amount, b.total_price,
             t.title as tour_title, t.destination, COALESCE(b.total_price, t.price) as price, t.owner_id,
             u.full_name as customer_name, u.phone as customer_phone, u.email as customer_email
      FROM bookings b
      JOIN tours t ON b.tour_id = t.id
      JOIN users u ON b.user_id = u.id
      ORDER BY b.id DESC
    `);
  }

  async findByIdWithDetails(bookingId) {
    return await queryOne(`
      SELECT b.id, b.user_id, b.tour_id, b.status, b.credit_card, b.notes, b.booking_date,
             b.payment_method, b.payment_code, b.paid_amount, b.sepay_transaction_id, b.total_price,
             t.title as tour_title, t.destination, COALESCE(b.total_price, t.price) as price,
             u.full_name as customer_name, u.passport_number, u.phone
      FROM bookings b
      JOIN tours t ON b.tour_id = t.id
      JOIN users u ON b.user_id = u.id
      WHERE b.id = ?
    `, [bookingId]);
  }

  async findBySepayTransactionId(txId) {
    return await queryOne(`SELECT id, status FROM bookings WHERE sepay_transaction_id = ?`, [String(txId)]);
  }

  async confirmQrPayment(bookingId, { paidAmount, sepayTransactionId }) {
    const result = await run(`
      UPDATE bookings
      SET status = 'CONFIRMED', paid_amount = ?, sepay_transaction_id = ?
      WHERE id = ? AND status = 'PENDING'
    `, [paidAmount, String(sepayTransactionId), bookingId]);
    return result.changes > 0;
  }

  async updateStatus(bookingId, status) {
    const result = await run(`UPDATE bookings SET status = ? WHERE id = ?`, [status, bookingId]);
    return result.changes > 0;
  }
}

module.exports = new BookingRepository();
