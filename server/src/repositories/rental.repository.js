/**
 * Data Access Layer cho chức năng thuê xe đạp / xe máy.
 * Chỉ dùng câu lệnh có tham số (?), không nối chuỗi từ dữ liệu người dùng.
 */
const { queryAll, queryOne, run } = require('../config/db');

const VEHICLE_COLS =
  'id, type, name, location, price_per_day, quantity, description, image_url, is_active, provider_id';

// ---------- Xe ----------
// Nếu truyền startDate + endDate, mỗi xe kèm cột `available` = số xe còn trống trong khoảng đó.
const findVehicles = ({ location, type, startDate, endDate } = {}) => {
  const where = ['v.is_active = 1', "(v.provider_id IS NULL OR p.status = 'approved')"];
  const params = [];
  let availableCol = '';
  if (startDate && endDate) {
    availableCol = `, v.quantity - COALESCE((
      SELECT SUM(b.quantity) FROM rental_bookings b
      WHERE b.vehicle_id = v.id AND b.status != 'CANCELLED'
        AND b.start_date <= ? AND b.end_date >= ?), 0) AS available`;
    params.push(endDate, startDate);
  }
  if (location) { where.push('v.location = ?'); params.push(location); }
  if (type) { where.push('v.type = ?'); params.push(type); }
  return queryAll(
    `SELECT v.id, v.type, v.name, v.location, v.price_per_day, v.quantity, v.description,
            v.image_url, v.is_active, v.provider_id, p.business_name AS provider_name${availableCol}
     FROM rental_vehicles v
     LEFT JOIN providers p ON p.id = v.provider_id
     WHERE ${where.join(' AND ')} ORDER BY v.location, v.price_per_day`,
    params
  );
};

const VEHICLE_WITH_PROVIDER = `
  SELECT v.id, v.type, v.name, v.location, v.price_per_day, v.quantity, v.description, v.image_url,
         v.is_active, v.provider_id, p.business_name AS provider_name, p.status AS provider_status
  FROM rental_vehicles v LEFT JOIN providers p ON p.id = v.provider_id`;

const findAllVehicles = () => queryAll(`${VEHICLE_WITH_PROVIDER} ORDER BY v.id`);

const findVehiclesByProvider = (providerId) =>
  queryAll(`SELECT ${VEHICLE_COLS} FROM rental_vehicles WHERE provider_id = ? ORDER BY id DESC`, [providerId]);

const findVehicleById = (id) => queryOne(`${VEHICLE_WITH_PROVIDER} WHERE v.id = ?`, [id]);

const countBookingsOfVehicle = async (vehicleId) =>
  (await queryOne('SELECT COUNT(*) AS n FROM rental_bookings WHERE vehicle_id = ?', [vehicleId])).n;

const deleteVehicle = async (id) => (await run('DELETE FROM rental_vehicles WHERE id = ?', [id])).changes;

// Số xe đã bị giữ trong khoảng ngày [start, end] (đơn chưa hủy, khoảng ngày giao nhau)
const countBooked = async (vehicleId, startDate, endDate) => {
  const row = await queryOne(
    `SELECT COALESCE(SUM(quantity), 0) AS booked FROM rental_bookings
     WHERE vehicle_id = ? AND status != 'CANCELLED'
       AND start_date <= ? AND end_date >= ?`,
    [vehicleId, endDate, startDate]
  );
  return row.booked;
};

const createVehicle = async (v) => {
  const r = await run(
    `INSERT INTO rental_vehicles (type, name, location, price_per_day, quantity, description, image_url, provider_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [v.type, v.name, v.location, v.price_per_day, v.quantity, v.description || null, v.image_url || null, v.provider_id || null]
  );
  return r.lastID;
};

const UPDATABLE = ['type', 'name', 'location', 'price_per_day', 'quantity', 'description', 'image_url', 'is_active', 'provider_id'];
const updateVehicle = async (id, fields) => {
  const keys = UPDATABLE.filter((k) => fields[k] !== undefined);
  if (!keys.length) return 0;
  const r = await run(
    `UPDATE rental_vehicles SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`,
    [...keys.map((k) => fields[k]), id]
  );
  return r.changes;
};

// Tour (chỉ cần id và điểm đến) để kiểm tra khi đặt xe kèm tour
const findTourBasic = (id) => queryOne('SELECT id, title, destination FROM tours WHERE id = ?', [id]);

// ---------- Đơn thuê ----------
/**
 * Chèn đơn chỉ khi còn đủ xe, trong MỘT câu lệnh duy nhất (nguyên tử):
 * hai người đặt cùng lúc không thể vượt quá số xe hiện có.
 * Trả về id đơn mới, hoặc null nếu hết xe / xe không hoạt động.
 */
const createBookingIfAvailable = async (b) => {
  const r = await run(
    `INSERT INTO rental_bookings
       (user_id, vehicle_id, tour_id, quantity, start_date, end_date, total_days, total_amount, status, notes)
     SELECT ?, v.id, ?, ?, ?, ?, ?, ?, 'PENDING', ?
     FROM rental_vehicles v
     WHERE v.id = ? AND v.is_active = 1
       AND (v.provider_id IS NULL OR EXISTS (SELECT 1 FROM providers pr WHERE pr.id = v.provider_id AND pr.status = 'approved'))
       AND v.quantity - COALESCE((
         SELECT SUM(x.quantity) FROM rental_bookings x
         WHERE x.vehicle_id = v.id AND x.status != 'CANCELLED'
           AND x.start_date <= ? AND x.end_date >= ?), 0) >= ?`,
    [b.userId, b.tourId || null, b.quantity, b.startDate, b.endDate, b.totalDays, b.totalAmount, b.notes || null,
     b.vehicleId, b.endDate, b.startDate, b.quantity]
  );
  return r.changes ? r.lastID : null;
};

const BOOKING_SELECT = `
  SELECT b.id, b.user_id, b.vehicle_id, b.tour_id, v.provider_id, pr.business_name AS provider_name, b.quantity, b.start_date, b.end_date, b.total_days,
         b.total_amount, b.status, b.booking_date, b.notes,
         v.name AS vehicle_name, v.type AS vehicle_type, v.location,
         u.full_name AS customer_name, t.title AS tour_title
  FROM rental_bookings b
  JOIN rental_vehicles v ON v.id = b.vehicle_id
  JOIN users u ON u.id = b.user_id
  LEFT JOIN tours t ON t.id = b.tour_id
  LEFT JOIN providers pr ON pr.id = v.provider_id`;

const findBookingById = (id) => queryOne(`${BOOKING_SELECT} WHERE b.id = ?`, [id]);
const findBookingsByUser = (userId) =>
  queryAll(`${BOOKING_SELECT} WHERE b.user_id = ? ORDER BY b.start_date DESC`, [userId]);
const findBookingsByProvider = (providerId) =>
  queryAll(`${BOOKING_SELECT} WHERE v.provider_id = ? ORDER BY b.booking_date DESC`, [providerId]);
const findAllBookings = () => queryAll(`${BOOKING_SELECT} ORDER BY b.booking_date DESC`);

const updateBookingStatus = async (id, status) =>
  (await run('UPDATE rental_bookings SET status = ? WHERE id = ?', [status, id])).changes;

module.exports = {
  findTourBasic, findVehicles, findAllVehicles, findVehiclesByProvider, findVehicleById, countBookingsOfVehicle, deleteVehicle, findBookingsByProvider, countBooked, createVehicle, updateVehicle,
  createBookingIfAvailable, findBookingById, findBookingsByUser, findAllBookings, updateBookingStatus,
};
