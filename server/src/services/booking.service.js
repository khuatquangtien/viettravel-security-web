const bookingRepository = require('../repositories/booking.repository');
const tourRepository = require('../repositories/tour.repository');
const userRepository = require('../repositories/user.repository');
const transportRepository = require('../repositories/transport.repository');
const rentalService = require('./rental.service');
const ApiError = require('../utils/ApiError');
const envConfig = require('../config/env.config');
const { encrypt, decrypt, maskCard } = require('../utils/crypto.util');
const { sendBookingConfirmationEmail } = require('../utils/mailer.util');
const logger = require('../utils/logger');

class BookingService {
  async notifyBookingConfirmed({ userId, bookingId, tourTitle, destination, price, paymentMethod, status = 'CONFIRMED' }) {
    try {
      const user = await userRepository.findById(userId);
      if (!user || !user.email) return;
      await sendBookingConfirmationEmail({
        to: user.email,
        fullName: user.full_name,
        bookingId,
        tourTitle,
        destination,
        price,
        paymentMethod,
        status,
      });
    } catch (err) {
      logger.warn(`Failed to send booking confirmation email for #${bookingId}: ${err.message}`);
    }
  }
  buildQrPaymentPayload({ bookingId, tourTitle, tourPrice, paymentCode, status, paidAmount = 0 }) {
    const { bankCode, accountNumber, accountName, testAmount } = envConfig.sepay;
    const expectedAmount = testAmount > 0 ? testAmount : Number(tourPrice || 0);
    const code = paymentCode || `VT${bookingId}`;
    const isConfigured = Boolean(accountNumber && accountNumber.trim() !== '');
    const effectiveAccount = isConfigured ? accountNumber.trim() : '0123456789';

    const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(effectiveAccount)}&bank=${encodeURIComponent(bankCode)}&amount=${expectedAmount}&des=${encodeURIComponent(code)}&template=compact`;

    return {
      method: 'QR',
      bookingId,
      status,
      tourTitle,
      tourPrice: Number(tourPrice || 0),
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

  async createBooking({ userId, tourId, paymentMethod = 'CARD', creditCard, notes, transportId, rental, isSecureMode }) {
    if (!tourId) {
      throw ApiError.badRequest('Vui lòng cung cấp mã tour du lịch.');
    }

    const tour = await tourRepository.findById(tourId);
    if (!tour) {
      throw ApiError.notFound('Không tìm thấy tour du lịch.');
    }

    const method = String(paymentMethod || 'CARD').toUpperCase() === 'QR' ? 'QR' : 'CARD';
    if (method !== 'QR' && !creditCard) {
      throw ApiError.badRequest('Vui lòng cung cấp số thẻ thanh toán.');
    }

    // 1. Validate optional transport addon
    let transport = null;
    if (transportId) {
      transport = await transportRepository.findById(Number(transportId));
      if (!transport) {
        throw ApiError.notFound('Không tìm thấy chuyến di chuyển đã chọn.');
      }
      if (transport.available_seats <= 0) {
        throw ApiError.badRequest('Rất tiếc, chuyến di chuyển đã chọn đã hết ghế trống.');
      }
    }

    // 2. Prepare credit card storage (if CARD)
    let storedCard = 'VIETQR-SEPAY';
    if (method !== 'QR') {
      storedCard = creditCard;
      if (isSecureMode) {
        storedCard = 'ENC:' + encrypt(creditCard);
        logger.info(`Credit card encrypted with AES-256 for user #${userId}`);
      } else {
        logger.security('Insecure Cryptographic Storage', `Plaintext card stored in DB: ${creditCard}`);
      }
    }

    // 3. Create optional rental booking (validates dates & stock atomically)
    let rentalBooking = null;
    if (rental && rental.vehicleId) {
      rentalBooking = await rentalService.createBooking(
        { id: userId },
        {
          vehicleId: rental.vehicleId,
          quantity: rental.quantity || 1,
          startDate: rental.startDate,
          endDate: rental.endDate,
          tourId: tour.id,
          notes: notes ? `Thuê kèm tour: ${notes}` : 'Thuê kèm tour',
        }
      );
    }

    // 4. Create optional transport booking
    let transportBookingId = null;
    if (transport) {
      const user = await userRepository.findById(userId);
      transportBookingId = await transportRepository.createBooking({
        userId,
        transportId: transport.id,
        passengerName: user?.full_name || 'Khách Hàng',
        passengerIdCard: user?.passport_number || '',
        seatNumber: '12A',
        totalPrice: Number(transport.price || 0),
        creditCard: storedCard,
        notes: notes ? `Đặt kèm tour #${tour.id}: ${notes}` : `Đặt kèm tour #${tour.id}`,
      });
    }

    // 5. Compute combined total price
    const tourBasePrice = Number(tour.price || 0);
    const transportPrice = transport ? Number(transport.price || 0) : 0;
    const rentalPrice = rentalBooking ? Number(rentalBooking.total_amount || 0) : 0;
    const totalPrice = tourBasePrice + transportPrice + rentalPrice;

    const addonNotes = [];
    if (transport) {
      addonNotes.push(`Kèm vé: ${transport.operator} (${transport.code}) +${transportPrice.toLocaleString('vi-VN')}đ`);
    }
    if (rentalBooking) {
      addonNotes.push(`Kèm thuê xe #${rentalBooking.id} +${rentalPrice.toLocaleString('vi-VN')}đ`);
    }
    const combinedNotes = [notes, ...addonNotes].filter(Boolean).join(' | ');

    if (method === 'QR') {
      const bookingId = await bookingRepository.create({
        userId,
        tourId: tour.id,
        status: 'PENDING',
        creditCard: 'VIETQR-SEPAY',
        notes: combinedNotes,
        paymentMethod: 'QR',
        totalPrice,
      });

      const paymentCode = `VT${bookingId}`;
      await bookingRepository.updatePaymentCode(bookingId, paymentCode);

      logger.info(`Created QR booking #${bookingId} (code: ${paymentCode}, total: ${totalPrice}) for user #${userId}`);

      return {
        bookingId,
        status: 'PENDING',
        totalPrice,
        transportBookingId,
        rentalBookingId: rentalBooking?.id || null,
        payment: this.buildQrPaymentPayload({
          bookingId,
          tourTitle: tour.title,
          tourPrice: totalPrice,
          paymentCode,
          status: 'PENDING',
        }),
      };
    }

    const bookingId = await bookingRepository.create({
      userId,
      tourId: tour.id,
      status: 'CONFIRMED',
      creditCard: storedCard,
      notes: combinedNotes,
      paymentMethod: 'CARD',
      totalPrice,
    });

    this.notifyBookingConfirmed({
      userId,
      bookingId,
      tourTitle: tour.title,
      destination: tour.destination,
      price: totalPrice,
      paymentMethod: 'CARD',
      status: 'CONFIRMED',
    });

    return {
      bookingId,
      status: 'CONFIRMED',
      totalPrice,
      transportBookingId,
      rentalBookingId: rentalBooking?.id || null,
    };
  }

  async getPaymentInfo({ bookingId, currentUser, isSecureMode }) {
    const booking = await bookingRepository.findByIdWithDetails(bookingId);
    if (!booking) {
      throw ApiError.notFound(`Không tìm thấy đơn đặt tour #${bookingId}`);
    }

    const isOwner = booking.user_id === currentUser.id;
    const isAdmin = currentUser.role === 'admin';
    if (isSecureMode && !isOwner && !isAdmin) {
      logger.security('IDOR Blocked', `User #${currentUser.id} tried to access payment info for Booking #${bookingId}`);
      throw ApiError.forbidden('Bạn không có quyền xem thông tin thanh toán của vé này.');
    }

    return this.buildQrPaymentPayload({
      bookingId: booking.id,
      tourTitle: booking.tour_title,
      tourPrice: booking.price,
      paymentCode: booking.payment_code || `VT${booking.id}`,
      status: booking.status,
      paidAmount: booking.paid_amount,
    });
  }

  async handleSepayWebhook({ authHeader, payload, isSecureMode }) {
    const expectedKey = envConfig.sepay.webhookApiKey;
    if (expectedKey) {
      const provided = String(authHeader || '').trim();
      const validHeader = provided === `Apikey ${expectedKey}` || provided === `Bearer ${expectedKey}` || provided === expectedKey;
      if (!validHeader) {
        logger.security('SePay Webhook Unauthorized', `Invalid Authorization header received`);
        throw ApiError.unauthorized('Invalid SePay webhook API key.');
      }
    } else if (isSecureMode) {
      logger.security('SePay Webhook Warning', 'SEPAY_WEBHOOK_API_KEY is not configured in environment.');
    }

    const {
      id: sepayId,
      transferType,
      transferAmount,
      content,
      code,
      referenceCode,
    } = payload || {};

    if (transferType && String(transferType).toLowerCase() !== 'in') {
      return { processed: false, reason: 'Ignored outgoing transaction' };
    }

    const txId = sepayId || referenceCode;
    if (txId) {
      const existing = await bookingRepository.findBySepayTransactionId(txId);
      if (existing) {
        return { processed: false, reason: 'Transaction already processed', bookingId: existing.id };
      }
    }

    const searchText = `${code || ''} ${content || ''}`.toUpperCase();
    const match = searchText.match(/VT\s*0*(\d+)/i);
    if (!match) {
      logger.info(`SePay webhook ignored: no VT<id> code found in "${searchText}"`);
      return { processed: false, reason: 'No booking code VT<id> found in transfer content' };
    }

    const bookingId = Number(match[1]);
    const booking = await bookingRepository.findByIdWithDetails(bookingId);
    if (!booking) {
      logger.info(`SePay webhook ignored: booking #${bookingId} not found`);
      return { processed: false, reason: `Booking #${bookingId} not found` };
    }

    if (booking.status === 'CONFIRMED') {
      return { processed: false, reason: 'Booking already confirmed', bookingId };
    }

    if (booking.status === 'CANCELLED') {
      return { processed: false, reason: 'Booking was cancelled', bookingId };
    }

    const expectedAmount = envConfig.sepay.testAmount > 0 ? envConfig.sepay.testAmount : Number(booking.price);
    const amountPaid = Number(transferAmount || 0);

    if (amountPaid < expectedAmount) {
      logger.security(
        'SePay Underpayment',
        `Booking #${bookingId} received ${amountPaid} VND, expected >= ${expectedAmount} VND`
      );
      return {
        processed: false,
        reason: `Insufficient transfer amount (${amountPaid} < ${expectedAmount})`,
        bookingId,
      };
    }

    const updated = await bookingRepository.confirmQrPayment(bookingId, {
      paidAmount: amountPaid,
      sepayTransactionId: txId || `SEPAY-${Date.now()}`,
    });

    if (updated) {
      logger.info(`SePay payment confirmed for Booking #${bookingId} (${amountPaid} VND, tx: ${txId})`);
      this.notifyBookingConfirmed({
        userId: booking.user_id,
        bookingId,
        tourTitle: booking.tour_title,
        destination: booking.destination,
        price: booking.price,
        paymentMethod: 'QR',
        status: 'CONFIRMED',
      });
    }

    return {
      processed: updated,
      bookingId,
      status: 'CONFIRMED',
      paidAmount: amountPaid,
    };
  }

  async getMyBookings(userId) {
    return await bookingRepository.findByUserId(userId);
  }

  async getProviderTourBookings(currentUser) {
    if (currentUser.role === 'admin') {
      return await bookingRepository.findAllWithDetails();
    }
    return await bookingRepository.findByTourOwnerId(currentUser.id);
  }

  async updateProviderBookingStatus({ bookingId, status, currentUser }) {
    const normalized = String(status || '').toUpperCase();
    if (!['PENDING', 'CONFIRMED', 'CANCELLED'].includes(normalized)) {
      throw ApiError.badRequest('Trạng thái đơn đặt tour không hợp lệ.');
    }

    const booking = await bookingRepository.findByIdWithDetails(bookingId);
    if (!booking) {
      throw ApiError.notFound(`Không tìm thấy đơn đặt tour #${bookingId}`);
    }

    const tour = await tourRepository.findById(booking.tour_id);
    const isAdmin = currentUser.role === 'admin';
    const isTourOwner = tour && Number(tour.owner_id) === Number(currentUser.id);
    if (!isAdmin && !isTourOwner) {
      throw ApiError.forbidden('Bạn không có quyền cập nhật đơn đặt tour của nhà cung cấp khác.');
    }

    await bookingRepository.updateStatus(bookingId, normalized);
    logger.info(`Booking #${bookingId} status updated to ${normalized} by user #${currentUser.id}`);

    if (normalized === 'CONFIRMED' && booking.status !== 'CONFIRMED') {
      this.notifyBookingConfirmed({
        userId: booking.user_id,
        bookingId: booking.id,
        tourTitle: booking.tour_title,
        destination: booking.destination,
        price: booking.price,
        paymentMethod: booking.payment_method,
        status: 'CONFIRMED',
      });
    }

    return { bookingId: booking.id, status: normalized };
  }

  // [OWASP #4 IDOR Demonstration]
  async getBookingById({ bookingId, currentUser, isSecureMode }) {
    const booking = await bookingRepository.findByIdWithDetails(bookingId);
    if (!booking) {
      throw ApiError.notFound(`Không tìm thấy hóa đơn/vé #${bookingId}`);
    }

    if (isSecureMode) {
      // SECURE MODE: Strictly verify ownership or admin role
      const isOwner = booking.user_id === currentUser.id;
      const isAdmin = currentUser.role === 'admin';

      if (!isOwner && !isAdmin) {
        logger.security('IDOR Blocked', `User #${currentUser.id} attempted to access Booking #${bookingId} owned by User #${booking.user_id}`);
        throw ApiError.forbidden('Bạn không có quyền xem thông tin vé này.');
      }

      // Decrypt and mask card
      let displayCard = booking.credit_card;
      if (displayCard && displayCard.startsWith('ENC:')) {
        const decrypted = decrypt(displayCard.substring(4));
        displayCard = maskCard(decrypted);
      }

      return {
        mode: 'SECURE',
        isOwner,
        booking: { ...booking, credit_card: displayCard }
      };
    } else {
      // VULNERABLE MODE: No ownership check! Anyone can view anyone's ticket and card
      const isOwner = booking.user_id === currentUser.id;
      if (!isOwner) {
        logger.security('IDOR Exploited', `User #${currentUser.id} viewed Booking #${bookingId} owned by User #${booking.user_id}`);
      }

      return {
        mode: 'VULNERABLE',
        isOwner,
        warning: !isOwner
          ? `[LỖ HỔNG IDOR]: Bạn (User #${currentUser.id}) đang xem trộm dữ liệu của User #${booking.user_id}!`
          : 'Vé của bạn.',
        booking
      };
    }
  }

  // [OWASP #5 CSRF Demonstration]
  async cancelBooking({ bookingId, csrfHeader, isSecureMode }) {
    if (isSecureMode) {
      // SECURE: Require custom anti-CSRF header
      if (!csrfHeader || csrfHeader !== 'XMLHttpRequest') {
        logger.security('CSRF Blocked', `Cancellation request missing custom header for booking #${bookingId}`);
        throw ApiError.forbidden('Yêu cầu không hợp lệ. Vui lòng thực hiện lại từ trang VietTravel.');
      }
    } else {
      // VULNERABLE: Allow cancellation without any CSRF check
      logger.security('CSRF Exploited', `Booking #${bookingId} cancelled without CSRF token/header check`);
    }

    const updated = await bookingRepository.updateStatus(bookingId, 'CANCELLED');
    if (!updated) {
      throw ApiError.notFound(`Không tìm thấy đơn đặt tour #${bookingId} để hủy.`);
    }

    return { bookingId, status: 'CANCELLED', mode: isSecureMode ? 'SECURE' : 'VULNERABLE' };
  }
}

module.exports = new BookingService();
