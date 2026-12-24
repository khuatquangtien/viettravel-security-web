/**
 * Business Logic Layer cho chức năng thuê xe đạp / xe máy.
 * `user` là req.user (cần có id).
 */
const repo = require('../repositories/rental.repository');
const providerRepository = require('../repositories/provider.repository');
const ApiError = require('../utils/ApiError');

const TYPES = ['BICYCLE', 'TANDEM', 'SCOOTER', 'MOTORBIKE'];
const STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];
const MAX_DAYS = 30;
const MAX_QUANTITY = 10;

const todayLocal = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

// Chấp nhận đúng định dạng YYYY-MM-DD và là ngày có thật
const parseDate = (s, label) => {
  const ok = typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const d = ok ? new Date(`${s}T00:00:00Z`) : null;
  if (!d || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) {
    throw ApiError.badRequest(`${label} không hợp lệ (định dạng YYYY-MM-DD)`);
  }
  return d;
};

const dayCount = (startDate, endDate) => {
  const start = parseDate(startDate, 'Ngày nhận xe');
  const end = parseDate(endDate, 'Ngày trả xe');
  if (end < start) throw ApiError.badRequest('Ngày trả xe phải sau hoặc bằng ngày nhận xe');
  const days = Math.round((end - start) / 86400000) + 1;
  if (days > MAX_DAYS) throw ApiError.badRequest(`Chỉ cho thuê tối đa ${MAX_DAYS} ngày`);
  return days;
};

const positiveInt = (v, label, max) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || (max && n > max)) {
    throw ApiError.badRequest(`${label} phải là số nguyên từ 1${max ? ` đến ${max}` : ''}`);
  }
  return n;
};

// Xe cho thuê được khi đang bật và (là xe của hệ thống hoặc nhà cung cấp đã được duyệt)
const isRentable = (v) => !!v && !!v.is_active && (!v.provider_id || v.provider_status === 'approved');

// ---------- Khách hàng ----------
const listVehicles = ({ location, type, startDate, endDate } = {}) => {
  if (type && !TYPES.includes(type)) throw ApiError.badRequest('Loại xe không hợp lệ');
  if (startDate || endDate) dayCount(startDate, endDate); // kiểm tra hợp lệ, cần đủ cả hai ngày
  return repo.findVehicles({ location, type, startDate, endDate });
};

/** Chi tiết xe; nếu truyền ngày thì kèm số xe còn trống trong khoảng đó. */
const getVehicle = async (id, { startDate, endDate } = {}) => {
  const vehicle = await repo.findVehicleById(id);
  if (!isRentable(vehicle)) throw ApiError.notFound('Không tìm thấy xe');
  if (startDate && endDate) {
    dayCount(startDate, endDate);
    vehicle.available = vehicle.quantity - (await repo.countBooked(id, startDate, endDate));
  }
  return vehicle;
};

const createBooking = async (user, { vehicleId, quantity, startDate, endDate, notes, tourId }) => {
  const qty = positiveInt(quantity ?? 1, 'Số lượng xe', MAX_QUANTITY);
  const days = dayCount(startDate, endDate);
  if (startDate < todayLocal()) throw ApiError.badRequest('Ngày nhận xe không được ở quá khứ');
  if (notes && String(notes).length > 500) throw ApiError.badRequest('Ghi chú tối đa 500 ký tự');

  const vehicle = await repo.findVehicleById(Number(vehicleId));
  if (!isRentable(vehicle)) throw ApiError.notFound('Không tìm thấy xe');

  // Đặt kèm tour: tour phải tồn tại và xe phải nhận tại đúng điểm đến của tour
  let linkedTourId = null;
  if (tourId !== undefined && tourId !== null && tourId !== '') {
    const tid = Number(tourId);
    if (!Number.isInteger(tid) || tid < 1) throw ApiError.badRequest('Mã tour không hợp lệ');
    const tour = await repo.findTourBasic(tid);
    if (!tour) throw ApiError.notFound('Không tìm thấy tour');
    if (tour.destination !== vehicle.location) {
      throw ApiError.badRequest(`Xe này nhận tại ${vehicle.location}, không phải điểm đến của tour (${tour.destination})`);
    }
    linkedTourId = tid;
  }

  const id = await repo.createBookingIfAvailable({
    userId: user.id, vehicleId: vehicle.id, tourId: linkedTourId, quantity: qty, startDate, endDate,
    totalDays: days, totalAmount: vehicle.price_per_day * qty * days, notes,
  });
  if (!id) throw ApiError.badRequest('Không đủ xe trống trong khoảng ngày đã chọn');
  return repo.findBookingById(id);
};

const listMyBookings = (user) => repo.findBookingsByUser(user.id);

// Chỉ chủ đơn được hủy. Admin đổi trạng thái qua adminUpdateBookingStatus
// (role của admin được kiểm tra trong DB bởi middleware requireAdmin).
const cancelBooking = async (user, bookingId) => {
  const booking = await repo.findBookingById(bookingId);
  if (!booking) throw ApiError.notFound('Không tìm thấy đơn thuê');
  if (booking.user_id !== user.id) throw ApiError.forbidden('Bạn không có quyền hủy đơn này');
  if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
    throw ApiError.badRequest('Chỉ hủy được đơn đang chờ xác nhận hoặc đã xác nhận');
  }
  await repo.updateBookingStatus(bookingId, 'CANCELLED');
  return repo.findBookingById(bookingId);
};

// ---------- Quản trị ----------
const adminListVehicles = () => repo.findAllVehicles();
const adminListBookings = () => repo.findAllBookings();

const adminUpdateBookingStatus = async (bookingId, status) => {
  if (!STATUSES.includes(status)) throw ApiError.badRequest('Trạng thái không hợp lệ');
  if (!(await repo.findBookingById(bookingId))) throw ApiError.notFound('Không tìm thấy đơn thuê');
  await repo.updateBookingStatus(bookingId, status);
  return repo.findBookingById(bookingId);
};

const validateVehicle = (v, partial = false) => {
  const out = {};
  const has = (k) => v[k] !== undefined;
  if (!partial || has('type')) {
    if (!TYPES.includes(v.type)) throw ApiError.badRequest('Loại xe không hợp lệ');
    out.type = v.type;
  }
  ['name', 'location'].forEach((k) => {
    if (!partial || has(k)) {
      if (typeof v[k] !== 'string' || !v[k].trim()) throw ApiError.badRequest(`Thiếu ${k}`);
      out[k] = v[k].trim();
    }
  });
  if (!partial || has('price_per_day')) {
    const p = Number(v.price_per_day);
    if (!Number.isInteger(p) || p < 0) throw ApiError.badRequest('Giá thuê theo ngày không hợp lệ');
    out.price_per_day = p;
  }
  if (!partial || has('quantity')) out.quantity = positiveInt(v.quantity, 'Số lượng xe');
  ['description', 'image_url'].forEach((k) => { if (has(k)) out[k] = v[k]; });
  if (has('is_active')) out.is_active = v.is_active ? 1 : 0;
  return out;
};

// provider_id: undefined = không đổi, null / '' = xe của hệ thống, số = gán cho nhà cung cấp đã duyệt
const resolveProviderId = async (body) => {
  if (body.provider_id === undefined) return undefined;
  if (body.provider_id === null || body.provider_id === '') return null;
  const provider = await providerRepository.findProviderById(Number(body.provider_id));
  if (!provider || provider.status !== 'approved') throw ApiError.badRequest('Nhà cung cấp không tồn tại hoặc chưa được duyệt');
  return provider.id;
};

const adminCreateVehicle = async (body) => {
  const data = validateVehicle(body);
  const providerId = await resolveProviderId(body);
  if (providerId !== undefined) data.provider_id = providerId;
  return repo.findVehicleById(await repo.createVehicle(data));
};

const adminUpdateVehicle = async (id, body) => {
  if (!(await repo.findVehicleById(id))) throw ApiError.notFound('Không tìm thấy xe');
  const data = validateVehicle(body, true);
  const providerId = await resolveProviderId(body);
  if (providerId !== undefined) data.provider_id = providerId;
  await repo.updateVehicle(id, data);
  return repo.findVehicleById(id);
};

const adminListProviders = async () =>
  (await providerRepository.list('approved')).map((p) => ({ id: p.id, business_name: p.business_name }));

// Không xóa cứng để giữ lịch sử đơn thuê, chỉ ẩn xe
const adminDeactivateVehicle = (id) => adminUpdateVehicle(id, { is_active: 0 });

// ---------- Nhà cung cấp (provider): chỉ thao tác trên xe và đơn thuộc về mình ----------
const OWN_VEHICLE_MSG = 'Không tìm thấy xe thuộc quyền quản lý của bạn.';
const ownVehicle = async (provider, id) => {
  const vehicle = await repo.findVehicleById(id);
  if (!vehicle || vehicle.provider_id !== provider.id) throw ApiError.notFound(OWN_VEHICLE_MSG);
  return vehicle;
};

const providerListVehicles = (provider) => repo.findVehiclesByProvider(provider.id);

const providerCreateVehicle = async (provider, body) => {
  const data = { ...validateVehicle(body), provider_id: provider.id };
  return repo.findVehicleById(await repo.createVehicle(data));
};

const providerUpdateVehicle = async (provider, id, body) => {
  await ownVehicle(provider, id);
  await repo.updateVehicle(id, validateVehicle(body, true)); // provider_id không nằm trong validateVehicle nên không đổi được chủ xe
  return repo.findVehicleById(id);
};

// Xe đã có đơn thuê thì chỉ ẩn (giữ lịch sử), chưa có đơn thì xóa hẳn
const providerDeleteVehicle = async (provider, id) => {
  await ownVehicle(provider, id);
  if ((await repo.countBookingsOfVehicle(id)) > 0) {
    await repo.updateVehicle(id, { is_active: 0 });
    return { deleted: false, hidden: true };
  }
  await repo.deleteVehicle(id);
  return { deleted: true, hidden: false };
};

const providerListBookings = (provider) => repo.findBookingsByProvider(provider.id);

const providerUpdateBookingStatus = async (provider, bookingId, status) => {
  if (!STATUSES.includes(status)) throw ApiError.badRequest('Trạng thái không hợp lệ');
  const booking = await repo.findBookingById(bookingId);
  if (!booking || booking.provider_id !== provider.id) throw ApiError.notFound('Không tìm thấy đơn thuê thuộc xe của bạn.');
  await repo.updateBookingStatus(bookingId, status);
  return repo.findBookingById(bookingId);
};

module.exports = {
  providerListVehicles, providerCreateVehicle, providerUpdateVehicle, providerDeleteVehicle,
  providerListBookings, providerUpdateBookingStatus, adminListProviders,
  listVehicles, getVehicle, createBooking, listMyBookings, cancelBooking,
  adminListVehicles, adminListBookings, adminUpdateBookingStatus,
  adminCreateVehicle, adminUpdateVehicle, adminDeactivateVehicle,
};
