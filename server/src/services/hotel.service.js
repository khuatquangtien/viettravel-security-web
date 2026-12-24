const hotelRepo = require('../repositories/hotel.repository');
const ApiError = require('../utils/ApiError');
const envConfig = require('../config/env.config');
const { encrypt, decrypt, maskCard } = require('../utils/crypto.util');
const logger = require('../utils/logger');

class HotelService {
  buildQrPaymentPayload({ bookingId, hotelName, totalPrice, paymentCode, status, paidAmount = 0 }) {
    const { bankCode, accountNumber, accountName, testAmount } = envConfig.sepay;
    const expectedAmount = testAmount > 0 ? testAmount : Number(totalPrice || 0);
    const code = paymentCode || `VTH${bookingId}`;
    const isConfigured = Boolean(accountNumber && accountNumber.trim() !== '');
    const effectiveAccount = isConfigured ? accountNumber.trim() : '0123456789';

    const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(effectiveAccount)}&bank=${encodeURIComponent(bankCode)}&amount=${expectedAmount}&des=${encodeURIComponent(code)}&template=compact`;

    return {
      method: 'QR',
      type: 'HOTEL',
      bookingId,
      status,
      tourTitle: hotelName,
      hotelName,
      tourPrice: Number(totalPrice || 0),
      amount: expectedAmount,
      isTestAmount: testAmount > 0,
      paidAmount: Number(paidAmount || 0),
      paymentCode: code,
      bankCode,
      accountNumber: effectiveAccount,
      accountName,
      isConfigured,
      qrUrl,
    };
  }

  async getHotels(filters) {
    return await hotelRepo.findAll(filters);
  }

  async getMyHotels(ownerId) {
    return await hotelRepo.findAll({ ownerId });
  }

  async getHotelById(id) {
    const hotel = await hotelRepo.findById(id);
    if (!hotel) {
      throw ApiError.notFound('Không tìm thấy khách sạn yêu cầu.');
    }
    return hotel;
  }

  async createHotel(data, currentUser) {
    const { name, city, address, price_per_night } = data;
    if (!name || !city || !address || !price_per_night) {
      throw ApiError.badRequest('Vui lòng nhập đầy đủ Tên khách sạn, Thành phố, Địa chỉ và Giá mỗi đêm.');
    }
    const id = await hotelRepo.create({
      ...data,
      owner_id: currentUser ? currentUser.id : null,
    });
    return await hotelRepo.findById(id);
  }

  async updateHotel(id, data, { currentUser, isSecureMode } = {}) {
    const existing = await hotelRepo.findById(id);
    if (!existing) {
      throw ApiError.notFound(`Không tìm thấy khách sạn #${id}.`);
    }
    if (isSecureMode && currentUser && currentUser.role !== 'admin' && Number(existing.owner_id) !== Number(currentUser.id)) {
      throw ApiError.forbidden('Bạn không có quyền chỉnh sửa khách sạn của nhà cung cấp khác.');
    }
    await hotelRepo.update(id, { ...existing, ...data });
    return await hotelRepo.findById(id);
  }

  async deleteHotel(id, { currentUser, isSecureMode } = {}) {
    const existing = await hotelRepo.findById(id);
    if (!existing) {
      throw ApiError.notFound(`Không tìm thấy khách sạn #${id} để xóa.`);
    }
    if (isSecureMode && currentUser && currentUser.role !== 'admin' && Number(existing.owner_id) !== Number(currentUser.id)) {
      throw ApiError.forbidden('Bạn không có quyền xóa khách sạn của nhà cung cấp khác.');
    }
    await hotelRepo.delete(id);
    return { deletedId: Number(id) };
  }

  async bookHotel({ userId, bookingData, isSecureMode }) {
    const {
      hotelId,
      roomId,
      guests = 2,
      guestName,
      guestPhone,
      checkIn,
      checkOut,
      rooms = 1,
      paymentMethod = 'CARD',
      creditCard,
      notes,
    } = bookingData;

    if (!hotelId || !guestName || !checkIn || !checkOut) {
      throw ApiError.badRequest('Vui lòng điền đầy đủ thông tin khách hàng, ngày nhận và trả phòng.');
    }

    const numRooms = Number(rooms);
    if (!Number.isInteger(numRooms) || numRooms < 1) {
      throw ApiError.badRequest('Số lượng phòng phải lớn hơn hoặc bằng 1.');
    }

    const numGuests = Number(guests || 2);
    if (!Number.isInteger(numGuests) || numGuests < 1) {
      throw ApiError.badRequest('Số lượng khách phải lớn hơn hoặc bằng 1.');
    }

    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffMs = end.getTime() - start.getTime();
    const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
    if (Number.isNaN(nights) || nights < 1) {
      throw ApiError.badRequest('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.');
    }

    const hotel = await hotelRepo.findById(hotelId);
    if (!hotel) {
      throw ApiError.notFound('Khách sạn không tồn tại.');
    }

    let selectedRoom = null;
    if (roomId) {
      selectedRoom = await hotelRepo.findRoomById(roomId);
      if (!selectedRoom || Number(selectedRoom.hotel_id) !== Number(hotel.id)) {
        throw ApiError.badRequest('Loại phòng không hợp lệ cho khách sạn này.');
      }
    } else if (hotel.rooms && hotel.rooms.length > 0) {
      selectedRoom = hotel.rooms[0];
    }

    const unitPrice = selectedRoom ? Number(selectedRoom.price_per_night) : Number(hotel.price_per_night);
    const availableCount = selectedRoom ? Number(selectedRoom.available_rooms) : Number(hotel.available_rooms);
    const maxCapacity = selectedRoom ? Number(selectedRoom.capacity) * numRooms : 4 * numRooms;
    const roomName = selectedRoom ? selectedRoom.room_name : hotel.room_type;

    if (availableCount < numRooms) {
      throw ApiError.badRequest(`Rất tiếc, hạng phòng "${roomName}" chỉ còn ${availableCount} phòng trống.`);
    }

    if (numGuests > maxCapacity) {
      throw ApiError.badRequest(`Hạng phòng "${roomName}" × ${numRooms} phòng chỉ chứa tối đa ${maxCapacity} người. Vui lòng chọn hạng phòng lớn hơn hoặc tăng số phòng.`);
    }

    const totalPrice = unitPrice * nights * numRooms;
    const method = String(paymentMethod || 'CARD').toUpperCase() === 'QR' ? 'QR' : 'CARD';

    if (method === 'QR') {
      const bookingId = await hotelRepo.createBooking({
        userId,
        hotelId: hotel.id,
        roomId: selectedRoom ? selectedRoom.id : null,
        roomName,
        guests: numGuests,
        guestName,
        guestPhone,
        checkIn,
        checkOut,
        nights,
        rooms: numRooms,
        totalPrice,
        status: 'PENDING',
        creditCard: 'VIETQR-SEPAY',
        notes,
        paymentMethod: 'QR',
        paidAmount: 0,
      });

      const paymentCode = `VTH${bookingId}`;
      await hotelRepo.updatePaymentCode(bookingId, paymentCode);

      logger.info(`Created Hotel QR booking #${bookingId} (code: ${paymentCode}) for user #${userId}`);

      return {
        bookingId,
        status: 'PENDING',
        totalPrice,
        nights,
        rooms: numRooms,
        guests: numGuests,
        roomName,
        payment: this.buildQrPaymentPayload({
          bookingId,
          hotelName: `${hotel.name} - ${roomName}`,
          totalPrice,
          paymentCode,
          status: 'PENDING',
        }),
      };
    }

    // Credit Card flow (OWASP #7 Secure vs Vulnerable)
    if (!creditCard) {
      throw ApiError.badRequest('Vui lòng cung cấp số thẻ thanh toán.');
    }

    let storedCard = creditCard;
    if (isSecureMode) {
      storedCard = 'ENC:' + encrypt(creditCard);
      logger.info(`Hotel booking credit card encrypted with AES-256 for user #${userId}`);
    } else {
      logger.security('Insecure Cryptographic Storage', `Plaintext card stored in hotel_bookings: ${creditCard}`);
    }

    const bookingId = await hotelRepo.createBooking({
      userId,
      hotelId: hotel.id,
      roomId: selectedRoom ? selectedRoom.id : null,
      roomName,
      guests: numGuests,
      guestName,
      guestPhone,
      checkIn,
      checkOut,
      nights,
      rooms: numRooms,
      totalPrice,
      status: 'CONFIRMED',
      creditCard: storedCard,
      notes,
      paymentMethod: 'CARD',
      paidAmount: totalPrice,
    });

    const booking = await hotelRepo.findBookingById(bookingId);
    return { bookingId, status: 'CONFIRMED', booking };
  }

  async getMyHotelBookings(userId, isSecureMode) {
    const bookings = await hotelRepo.findBookingsByUserId(userId);
    return bookings.map((b) => {
      let displayCard = b.credit_card;
      if (isSecureMode && displayCard && displayCard.startsWith('ENC:')) {
        try {
          displayCard = maskCard(decrypt(displayCard.substring(4)));
        } catch {
          displayCard = '****-****-****-****';
        }
      }
      return { ...b, credit_card: displayCard };
    });
  }

  async getPaymentInfo({ bookingId, currentUser, isSecureMode }) {
    const booking = await hotelRepo.findBookingById(bookingId);
    if (!booking) {
      throw ApiError.notFound(`Không tìm thấy đơn đặt phòng #${bookingId}`);
    }

    const isOwner = booking.user_id === currentUser.id;
    const isAdmin = currentUser.role === 'admin';
    if (isSecureMode && !isOwner && !isAdmin) {
      logger.security('IDOR Blocked', `User #${currentUser.id} tried to access hotel payment info #${bookingId}`);
      throw ApiError.forbidden('Bạn không có quyền xem thông tin thanh toán của đơn đặt phòng này.');
    }

    return this.buildQrPaymentPayload({
      bookingId: booking.id,
      hotelName: booking.hotel_name,
      totalPrice: booking.total_price,
      paymentCode: booking.payment_code || `VTH${booking.id}`,
      status: booking.status,
      paidAmount: booking.paid_amount,
    });
  }

  async handleSepayWebhook({ authHeader, payload, isSecureMode }) {
    const expectedKey = envConfig.sepay.webhookApiKey;
    if (expectedKey) {
      const provided = String(authHeader || '').trim();
      const validHeader =
        provided === `Apikey ${expectedKey}` ||
        provided === `Bearer ${expectedKey}` ||
        provided === expectedKey;
      if (!validHeader) {
        logger.security('SePay Webhook Unauthorized', 'Invalid Authorization header for hotel payment');
        throw ApiError.unauthorized('Invalid SePay webhook API key.');
      }
    } else if (isSecureMode) {
      logger.security('SePay Webhook Warning', 'SEPAY_WEBHOOK_API_KEY is not configured in environment.');
    }

    const { id: sepayId, transferType, transferAmount, content, code, referenceCode } = payload || {};
    if (transferType && String(transferType).toLowerCase() !== 'in') {
      return { processed: false, reason: 'Ignored outgoing transaction' };
    }

    const txId = sepayId || referenceCode;
    if (txId) {
      const existing = await hotelRepo.findBySepayTransactionId(txId);
      if (existing) {
        return { processed: false, reason: 'Transaction already processed', bookingId: existing.id };
      }
    }

    const searchText = `${code || ''} ${content || ''}`.toUpperCase();
    const match = searchText.match(/VTH\s*0*(\d+)/i);
    if (!match) {
      return { processed: false, reason: 'No hotel booking code VTH<id> found' };
    }

    const bookingId = Number(match[1]);
    const booking = await hotelRepo.findBookingById(bookingId);
    if (!booking) {
      return { processed: false, reason: `Hotel booking #${bookingId} not found` };
    }
    if (booking.status === 'CONFIRMED') {
      return { processed: false, reason: 'Hotel booking already confirmed', bookingId };
    }
    if (booking.status === 'CANCELLED') {
      return { processed: false, reason: 'Hotel booking was cancelled', bookingId };
    }

    const expectedAmount = envConfig.sepay.testAmount > 0 ? envConfig.sepay.testAmount : Number(booking.total_price);
    const amountPaid = Number(transferAmount || 0);
    if (amountPaid < expectedAmount) {
      return {
        processed: false,
        reason: `Insufficient transfer amount (${amountPaid} < ${expectedAmount})`,
        bookingId,
      };
    }

    const updated = await hotelRepo.confirmQrPayment(bookingId, {
      paidAmount: amountPaid,
      sepayTransactionId: txId || `SEPAY-H-${Date.now()}`,
    });

    if (updated) {
      logger.info(`SePay payment confirmed for Hotel Booking #${bookingId} (${amountPaid} VND)`);
    }

    return {
      processed: updated,
      type: 'HOTEL',
      bookingId,
      status: 'CONFIRMED',
      paidAmount: amountPaid,
    };
  }

  async cancelBooking({ bookingId, currentUser, csrfHeader, isSecureMode }) {
    const booking = await hotelRepo.findBookingById(bookingId);
    if (!booking) {
      throw ApiError.notFound(`Không tìm thấy đơn đặt phòng #${bookingId}.`);
    }

    if (isSecureMode) {
      if (!csrfHeader || csrfHeader !== 'XMLHttpRequest') {
        throw ApiError.forbidden('Yêu cầu không hợp lệ. Vui lòng thực hiện lại từ trang VietTravel.');
      }
      const isOwner = booking.user_id === currentUser.id;
      const isAdmin = currentUser.role === 'admin';
      if (!isOwner && !isAdmin) {
        throw ApiError.forbidden('Bạn không có quyền hủy đơn đặt phòng này.');
      }
    }

    if (booking.status === 'CANCELLED') {
      throw ApiError.badRequest('Đơn đặt phòng này đã được hủy trước đó.');
    }

    await hotelRepo.cancelBooking(booking.id, booking.hotel_id, booking.rooms, booking.room_id);
    return { bookingId: booking.id, status: 'CANCELLED' };
  }
}

module.exports = new HotelService();
