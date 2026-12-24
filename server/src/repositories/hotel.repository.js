const { queryAll, queryOne, run } = require('../config/db');

class HotelRepository {
  async findRoomsByHotelIds(hotelIds = []) {
    if (!hotelIds.length) return [];
    const placeholders = hotelIds.map(() => '?').join(',');
    return await queryAll(
      `SELECT * FROM hotel_rooms WHERE hotel_id IN (${placeholders}) ORDER BY capacity ASC, price_per_night ASC`,
      hotelIds
    );
  }

  async findRoomsByHotelId(hotelId) {
    return await queryAll(
      `SELECT * FROM hotel_rooms WHERE hotel_id = ? ORDER BY capacity ASC, price_per_night ASC`,
      [hotelId]
    );
  }

  async findRoomById(roomId) {
    return await queryOne(`SELECT * FROM hotel_rooms WHERE id = ?`, [roomId]);
  }

  attachRoomsToHotel(hotel, rooms) {
    const sorted = [...rooms].sort((a, b) => a.capacity - b.capacity || a.price_per_night - b.price_per_night);
    const totalAvailable = sorted.length
      ? sorted.reduce((sum, r) => sum + Number(r.available_rooms || 0), 0)
      : Number(hotel.available_rooms || 0);
    const minPrice = sorted.length
      ? Math.min(...sorted.map((r) => Number(r.price_per_night || 0)))
      : Number(hotel.price_per_night || 0);

    return {
      ...hotel,
      price_per_night: minPrice,
      available_rooms: totalAvailable,
      rooms: sorted,
    };
  }

  async findAll({ city, stars, search, guests, ownerId } = {}) {
    let sql = `SELECT * FROM hotels WHERE 1=1`;
    const params = [];

    if (ownerId) {
      sql += ` AND owner_id = ?`;
      params.push(Number(ownerId));
    }
    if (city && city !== 'ALL') {
      sql += ` AND city LIKE ?`;
      params.push(`%${city}%`);
    }
    if (stars && stars !== 'ALL') {
      sql += ` AND stars = ?`;
      params.push(Number(stars));
    }
    if (search) {
      sql += ` AND (name LIKE ? OR city LIKE ? OR address LIKE ? OR room_type LIKE ?)`;
      const kw = `%${search}%`;
      params.push(kw, kw, kw, kw);
    }

    sql += ` ORDER BY stars DESC, price_per_night ASC`;
    const hotels = await queryAll(sql, params);
    if (!hotels.length) return [];

    const allRooms = await this.findRoomsByHotelIds(hotels.map((h) => h.id));
    const roomMap = new Map();
    for (const r of allRooms) {
      if (!roomMap.has(r.hotel_id)) roomMap.set(r.hotel_id, []);
      roomMap.get(r.hotel_id).push(r);
    }

    let enriched = hotels.map((h) => this.attachRoomsToHotel(h, roomMap.get(h.id) || []));

    if (guests && guests !== 'ALL') {
      const minGuests = Number(guests);
      if (!Number.isNaN(minGuests) && minGuests > 0) {
        enriched = enriched.filter((h) =>
          h.rooms.some((r) => Number(r.capacity) >= minGuests && Number(r.available_rooms) > 0)
        );
      }
    }

    return enriched;
  }

  async findById(id) {
    const hotel = await queryOne(`SELECT * FROM hotels WHERE id = ?`, [id]);
    if (!hotel) return null;
    const rooms = await this.findRoomsByHotelId(hotel.id);
    return this.attachRoomsToHotel(hotel, rooms);
  }

  async replaceHotelRooms(hotelId, rooms = []) {
    await run(`DELETE FROM hotel_rooms WHERE hotel_id = ?`, [hotelId]);
    let minPrice = null;
    let totalAvailable = 0;

    for (const r of rooms) {
      const price = Number(r.price_per_night);
      const avail = Number(r.available_rooms ?? 5);
      const cap = Number(r.capacity || 2);
      await run(
        `INSERT INTO hotel_rooms (hotel_id, room_name, capacity, bed_info, price_per_night, available_rooms)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [hotelId, r.room_name || `Phòng ${cap} người`, cap, r.bed_info || '', price, avail]
      );
      if (minPrice === null || price < minPrice) minPrice = price;
      totalAvailable += avail;
    }

    if (rooms.length > 0) {
      await run(
        `UPDATE hotels SET price_per_night = ?, available_rooms = ?, room_type = ? WHERE id = ?`,
        [minPrice, totalAvailable, rooms[0].room_name || 'Deluxe', hotelId]
      );
    }
  }

  async create({ name, city, address, stars, room_type, price_per_night, available_rooms, amenities, description, image_url, rooms, owner_id = null }) {
    const result = await run(
      `INSERT INTO hotels (name, city, address, stars, room_type, price_per_night, available_rooms, amenities, description, image_url, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        city,
        address,
        Number(stars) || 4,
        room_type || 'Deluxe',
        Number(price_per_night),
        Number(available_rooms ?? 10),
        amenities || '',
        description || '',
        image_url || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop',
        owner_id ? Number(owner_id) : null,
      ]
    );
    const hotelId = result.lastID;

    if (Array.isArray(rooms) && rooms.length > 0) {
      await this.replaceHotelRooms(hotelId, rooms);
    } else {
      const basePrice = Number(price_per_night);
      const baseName = room_type || 'Deluxe';
      await this.replaceHotelRooms(hotelId, [
        { room_name: `${baseName} (2 người)`, capacity: 2, bed_info: '1 giường King hoặc 2 giường đơn', price_per_night: basePrice, available_rooms: 6 },
        { room_name: 'Family Suite Gia Đình (4 người)', capacity: 4, bed_info: '2 giường đôi Queen lớn', price_per_night: Math.round((basePrice * 1.65) / 50000) * 50000, available_rooms: 4 },
        { room_name: 'Grand Group Suite (6 người)', capacity: 6, bed_info: '3 giường King, ban công rộng', price_per_night: Math.round((basePrice * 2.35) / 50000) * 50000, available_rooms: 2 },
      ]);
    }

    return hotelId;
  }

  async update(id, { name, city, address, stars, room_type, price_per_night, available_rooms, amenities, description, image_url, rooms }) {
    const result = await run(
      `UPDATE hotels
       SET name = ?, city = ?, address = ?, stars = ?, room_type = ?, price_per_night = ?,
           available_rooms = ?, amenities = ?, description = ?, image_url = ?
       WHERE id = ?`,
      [
        name,
        city,
        address,
        Number(stars) || 4,
        room_type || 'Deluxe',
        Number(price_per_night),
        Number(available_rooms ?? 10),
        amenities || '',
        description || '',
        image_url || '',
        id,
      ]
    );

    if (Array.isArray(rooms) && rooms.length > 0) {
      await this.replaceHotelRooms(id, rooms);
    }

    return result.changes > 0;
  }

  async delete(id) {
    await run(`DELETE FROM hotel_bookings WHERE hotel_id = ?`, [id]);
    await run(`DELETE FROM hotel_rooms WHERE hotel_id = ?`, [id]);
    const result = await run(`DELETE FROM hotels WHERE id = ?`, [id]);
    return result.changes > 0;
  }

  async createBooking({
    userId,
    hotelId,
    roomId = null,
    roomName = '',
    guests = 2,
    guestName,
    guestPhone,
    checkIn,
    checkOut,
    nights,
    rooms,
    totalPrice,
    status = 'CONFIRMED',
    creditCard,
    notes,
    paymentMethod = 'CARD',
    paymentCode = null,
    paidAmount = 0,
  }) {
    const result = await run(
      `INSERT INTO hotel_bookings (
        user_id, hotel_id, room_id, room_name, guests, guest_name, guest_phone, check_in, check_out, nights, rooms,
        total_price, status, credit_card, notes, payment_method, payment_code, paid_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        hotelId,
        roomId,
        roomName,
        guests,
        guestName,
        guestPhone || '',
        checkIn,
        checkOut,
        nights,
        rooms,
        totalPrice,
        status,
        creditCard || '',
        notes || '',
        paymentMethod,
        paymentCode,
        paidAmount,
      ]
    );

    if (roomId) {
      await run(
        `UPDATE hotel_rooms SET available_rooms = MAX(0, available_rooms - ?) WHERE id = ?`,
        [rooms, roomId]
      );
    }
    await run(
      `UPDATE hotels SET available_rooms = MAX(0, available_rooms - ?) WHERE id = ?`,
      [rooms, hotelId]
    );

    return result.lastID;
  }

  async updatePaymentCode(bookingId, paymentCode) {
    const result = await run(
      `UPDATE hotel_bookings SET payment_code = ? WHERE id = ?`,
      [paymentCode, bookingId]
    );
    return result.changes > 0;
  }

  async findBySepayTransactionId(txId) {
    if (!txId) return null;
    return await queryOne(
      `SELECT * FROM hotel_bookings WHERE sepay_transaction_id = ?`,
      [String(txId)]
    );
  }

  async confirmQrPayment(bookingId, { paidAmount, sepayTransactionId }) {
    const result = await run(
      `UPDATE hotel_bookings
       SET status = 'CONFIRMED', paid_amount = ?, sepay_transaction_id = ?
       WHERE id = ? AND status != 'CONFIRMED'`,
      [paidAmount, String(sepayTransactionId || ''), bookingId]
    );
    return result.changes > 0;
  }

  async findBookingsByUserId(userId) {
    return await queryAll(
      `SELECT hb.*, h.name as hotel_name, h.city, h.address, h.stars, h.room_type, h.price_per_night, h.image_url
       FROM hotel_bookings hb
       JOIN hotels h ON hb.hotel_id = h.id
       WHERE hb.user_id = ?
       ORDER BY hb.id DESC`,
      [userId]
    );
  }

  async findBookingById(id) {
    return await queryOne(
      `SELECT hb.*, h.name as hotel_name, h.city, h.address, h.stars, h.room_type, h.price_per_night, h.image_url,
              u.full_name as customer_name, u.phone as user_phone
       FROM hotel_bookings hb
       JOIN hotels h ON hb.hotel_id = h.id
       JOIN users u ON hb.user_id = u.id
       WHERE hb.id = ?`,
      [id]
    );
  }

  async cancelBooking(bookingId, hotelId, rooms, roomId = null) {
    const result = await run(
      `UPDATE hotel_bookings SET status = 'CANCELLED' WHERE id = ? AND status != 'CANCELLED'`,
      [bookingId]
    );
    if (result.changes > 0) {
      if (roomId) {
        await run(
          `UPDATE hotel_rooms SET available_rooms = available_rooms + ? WHERE id = ?`,
          [rooms, roomId]
        );
      }
      await run(
        `UPDATE hotels SET available_rooms = available_rooms + ? WHERE id = ?`,
        [rooms, hotelId]
      );
    }
    return result.changes > 0;
  }
}

module.exports = new HotelRepository();
