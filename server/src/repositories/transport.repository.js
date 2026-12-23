const { queryAll, queryOne, run } = require('../config/db');

class TransportRepository {
  async findAll({ type, origin, destination, tour_id } = {}) {
    let sql = `SELECT * FROM transports WHERE 1=1`;
    const params = [];

    if (type && type !== 'ALL') {
      sql += ` AND type = ?`;
      params.push(type);
    }
    if (origin) {
      sql += ` AND origin LIKE ?`;
      params.push(`%${origin}%`);
    }
    if (destination) {
      sql += ` AND destination LIKE ?`;
      params.push(`%${destination}%`);
    }

    if (tour_id) {
      sql += ` AND tour_id = ?`;
      params.push(Number(tour_id));
    }

    sql += ` ORDER BY type ASC, price ASC`;
    return await queryAll(sql, params);
  }

  async findById(id) {
    return await queryOne(`SELECT * FROM transports WHERE id = ?`, [id]);
  }

  async createBooking({ userId, transportId, passengerName, passengerIdCard, seatNumber, totalPrice, creditCard, notes }) {
    const result = await run(`
      INSERT INTO transport_bookings (user_id, transport_id, passenger_name, passenger_id_card, seat_number, total_price, credit_card, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMED')
    `, [userId, transportId, passengerName, passengerIdCard || '', seatNumber, totalPrice, creditCard, notes || '']);

    // Giảm số ghế trống đi 1
    await run(`UPDATE transports SET available_seats = MAX(0, available_seats - 1) WHERE id = ?`, [transportId]);

    return result.lastID;
  }

  async findBookingsByUserId(userId) {
    return await queryAll(`
      SELECT tb.*, t.type, t.operator, t.code, t.origin, t.destination, t.departure_time, t.arrival_time, t.duration, t.cabin_class, t.image_url
      FROM transport_bookings tb
      JOIN transports t ON tb.transport_id = t.id
      WHERE tb.user_id = ?
      ORDER BY tb.id DESC
    `, [userId]);
  }

  async findBookingById(id) {
    return await queryOne(`
      SELECT tb.*, t.type, t.operator, t.code, t.origin, t.destination, t.departure_time, t.arrival_time, t.duration, t.cabin_class, t.image_url,
             u.full_name as customer_name, u.phone
      FROM transport_bookings tb
      JOIN transports t ON tb.transport_id = t.id
      JOIN users u ON tb.user_id = u.id
      WHERE tb.id = ?
    `, [id]);
  }
}

module.exports = new TransportRepository();
