const transportRepo = require('../repositories/transport.repository');
const ApiError = require('../utils/ApiError');

class TransportService {
  async getTransports(filters) {
    return await transportRepo.findAll(filters);
  }

  async getMyTransports(ownerId) {
    return await transportRepo.findAll({ ownerId });
  }

  async getTransportById(id) {
    const transport = await transportRepo.findById(id);
    if (!transport) {
      throw ApiError.notFound('Không tìm thấy chuyến đi hoặc phương tiện yêu cầu');
    }
    return transport;
  }

  async createTransport(data, currentUser) {
    const { type, operator, code, origin, destination, departure_time, arrival_time, duration, price } = data;
    if (!type || !operator || !code || !origin || !destination || !departure_time || !arrival_time || !duration || !price) {
      throw ApiError.badRequest('Vui lòng nhập đầy đủ thông tin chuyến đi (loại, hãng, mã chuyến, nơi đi/đến, giờ, giá).');
    }
    const id = await transportRepo.create({
      ...data,
      owner_id: currentUser ? currentUser.id : null,
    });
    return await transportRepo.findById(id);
  }

  async updateTransport(id, data, { currentUser, isSecureMode } = {}) {
    const existing = await transportRepo.findById(id);
    if (!existing) {
      throw ApiError.notFound(`Không tìm thấy phương tiện #${id}.`);
    }
    if (isSecureMode && currentUser && currentUser.role !== 'admin' && Number(existing.owner_id) !== Number(currentUser.id)) {
      throw ApiError.forbidden('Bạn không có quyền chỉnh sửa phương tiện của nhà cung cấp khác.');
    }
    await transportRepo.update(id, { ...existing, ...data });
    return await transportRepo.findById(id);
  }

  async deleteTransport(id, { currentUser, isSecureMode } = {}) {
    const existing = await transportRepo.findById(id);
    if (!existing) {
      throw ApiError.notFound(`Không tìm thấy phương tiện #${id} để xóa.`);
    }
    if (isSecureMode && currentUser && currentUser.role !== 'admin' && Number(existing.owner_id) !== Number(currentUser.id)) {
      throw ApiError.forbidden('Bạn không có quyền xóa phương tiện của nhà cung cấp khác.');
    }
    await transportRepo.delete(id);
    return { deletedId: Number(id) };
  }

  async bookTransport(userId, bookingData) {
    const { transportId, passengerName, passengerIdCard, seatNumber, creditCard, notes } = bookingData;

    if (!transportId || !passengerName || !seatNumber || !creditCard) {
      throw ApiError.badRequest('Vui lòng điền đầy đủ thông tin: Chuyến đi, Tên hành khách, Ghế ngồi và Thẻ thanh toán.');
    }

    const transport = await transportRepo.findById(transportId);
    if (!transport) {
      throw ApiError.notFound('Phương tiện không tồn tại');
    }

    if (transport.available_seats <= 0) {
      throw ApiError.badRequest('Rất tiếc, chuyến này đã hết ghế trống.');
    }

    const bookingId = await transportRepo.createBooking({
      userId,
      transportId,
      passengerName,
      passengerIdCard,
      seatNumber,
      totalPrice: transport.price,
      creditCard,
      notes
    });

    return await transportRepo.findBookingById(bookingId);
  }

  async getMyTransportBookings(userId) {
    return await transportRepo.findBookingsByUserId(userId);
  }
}

module.exports = new TransportService();
