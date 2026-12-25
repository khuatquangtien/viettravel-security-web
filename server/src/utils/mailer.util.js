const nodemailer = require('nodemailer');
const envConfig = require('../config/env.config');
const logger = require('./logger');

const isSmtpConfigured = () => {
  const { user, appPassword } = envConfig.smtp;
  return Boolean(
    user &&
    user.trim() !== '' &&
    !user.includes('your_gmail') &&
    appPassword &&
    appPassword.trim() !== '' &&
    !appPassword.includes('xxxx')
  );
};

const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: envConfig.smtp.user.trim(),
      pass: envConfig.smtp.appPassword.replace(/\s+/g, ''),
    },
  });
};

const maskEmail = (email) => {
  if (!email || !email.includes('@')) return email || '';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
};

const sendPasswordOtpEmail = async ({ to, fullName, otp, expiresMinutes = 5 }) => {
  if (!isSmtpConfigured()) {
    logger.warn(
      `[MAILER DEV FALLBACK] SMTP_USER / SMTP_APP_PASSWORD chưa được cấu hình trong server/.env. Mã OTP đổi mật khẩu cho ${to} là: ${otp} (hết hạn sau ${expiresMinutes} phút)`
    );
    return { sent: false, fallback: true, devOtp: otp };
  }

  const transporter = createTransporter();
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #1d4ed8, #0284c7); padding: 20px 24px; color: #ffffff;">
        <h2 style="margin: 0; font-size: 20px;">VietTravel Security</h2>
        <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Xác thực yêu cầu đổi mật khẩu tài khoản</p>
      </div>
      <div style="padding: 24px; color: #0f172a; line-height: 1.6;">
        <p style="margin-top: 0;">Xin chào <strong>${fullName || 'Quý khách'}</strong>,</p>
        <p>Chúng tôi nhận được yêu cầu <strong>đổi mật khẩu</strong> cho tài khoản VietTravel của bạn. Vui lòng nhập mã xác thực OTP bên dưới để hoàn tất:</p>
        <div style="text-align: center; margin: 24px 0;">
          <span style="display: inline-block; font-size: 30px; font-weight: 800; letter-spacing: 8px; padding: 14px 28px; background: #eff6ff; color: #1d4ed8; border: 2px dashed #93c5fd; border-radius: 10px;">
            ${otp}
          </span>
        </div>
        <p style="font-size: 13px; color: #475569;">
          • Mã xác thực có hiệu lực trong <strong>${expiresMinutes} phút</strong> và chỉ sử dụng được một lần.<br/>
          • Nếu bạn <strong>không</strong> thực hiện yêu cầu này, vui lòng bỏ qua email và kiểm tra lại bảo mật tài khoản.
        </p>
      </div>
      <div style="background: #f8fafc; padding: 14px 24px; font-size: 12px; color: #64748b; text-align: center;">
        © 2026 VietTravel Enterprise Platform
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"${envConfig.smtp.fromName}" <${envConfig.smtp.user.trim()}>`,
    to,
    subject: `[VietTravel] Mã OTP xác thực đổi mật khẩu: ${otp}`,
    text: `Xin chào ${fullName || 'Quý khách'}, mã OTP xác thực đổi mật khẩu VietTravel của bạn là: ${otp}. Mã có hiệu lực trong ${expiresMinutes} phút.`,
    html,
  });

  logger.info(`Sent password change OTP email to ${maskEmail(to)}`);
  return { sent: true, fallback: false };
};

const sendBookingConfirmationEmail = async ({
  to,
  fullName,
  bookingId,
  tourTitle,
  destination,
  price,
  paymentMethod = 'CARD',
  status = 'CONFIRMED',
}) => {
  if (!to || !to.includes('@')) {
    return { sent: false, reason: 'no_email' };
  }

  const formattedPrice = Number(price || 0).toLocaleString('vi-VN') + ' VNĐ';
  const methodLabel = String(paymentMethod).toUpperCase() === 'QR' ? 'Chuyển khoản VietQR' : 'Thẻ thanh toán';

  if (!isSmtpConfigured()) {
    logger.warn(
      `[MAILER DEV FALLBACK] SMTP chưa cấu hình. Email xác nhận đặt tour #${bookingId} (${tourTitle} - ${formattedPrice}) cho ${to}`
    );
    return { sent: false, fallback: true };
  }

  const transporter = createTransporter();
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #0284c7, #0ea5e9); padding: 20px 24px; color: #ffffff;">
        <h2 style="margin: 0; font-size: 20px;">VietTravel — Xác nhận đặt tour thành công</h2>
        <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Mã vé điện tử: #${bookingId}</p>
      </div>
      <div style="padding: 24px; color: #0f172a; line-height: 1.6;">
        <p style="margin-top: 0;">Xin chào <strong>${fullName || 'Quý khách'}</strong>,</p>
        <p>Cảm ơn bạn đã đặt tour tại <strong>VietTravel</strong>. Đơn đặt tour của bạn đã được xác nhận với thông tin sau:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr>
            <td style="padding: 8px 0; color: #475569; border-bottom: 1px solid #f1f5f9;">Mã vé / Hóa đơn</td>
            <td style="padding: 8px 0; font-weight: 700; text-align: right; border-bottom: 1px solid #f1f5f9;">#${bookingId}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #475569; border-bottom: 1px solid #f1f5f9;">Tên tour</td>
            <td style="padding: 8px 0; font-weight: 700; text-align: right; border-bottom: 1px solid #f1f5f9;">${tourTitle || ''}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #475569; border-bottom: 1px solid #f1f5f9;">Điểm đến</td>
            <td style="padding: 8px 0; text-align: right; border-bottom: 1px solid #f1f5f9;">${destination || ''}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #475569; border-bottom: 1px solid #f1f5f9;">Phương thức thanh toán</td>
            <td style="padding: 8px 0; text-align: right; border-bottom: 1px solid #f1f5f9;">${methodLabel}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #475569; border-bottom: 1px solid #f1f5f9;">Tổng tiền</td>
            <td style="padding: 8px 0; font-weight: 700; color: #0284c7; text-align: right; border-bottom: 1px solid #f1f5f9;">${formattedPrice}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #475569;">Trạng thái</td>
            <td style="padding: 8px 0; font-weight: 700; color: #16a34a; text-align: right;">${status}</td>
          </tr>
        </table>
        <p style="font-size: 13px; color: #475569;">Bạn có thể xem lại chi tiết vé bất kỳ lúc nào trong mục <strong>Vé & Hóa Đơn</strong> trên VietTravel.</p>
      </div>
      <div style="background: #f8fafc; padding: 14px 24px; font-size: 12px; color: #64748b; text-align: center;">
        © 2026 VietTravel Enterprise Platform
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"${envConfig.smtp.fromName}" <${envConfig.smtp.user.trim()}>`,
    to,
    subject: `[VietTravel] Xác nhận đặt tour thành công — Vé #${bookingId}`,
    text: `Xin chào ${fullName || 'Quý khách'}, đơn đặt tour #${bookingId} (${tourTitle} - ${destination}) với tổng tiền ${formattedPrice} đã được xác nhận (${status}).`,
    html,
  });

  logger.info(`Sent booking confirmation email (#${bookingId}) to ${maskEmail(to)}`);
  return { sent: true, fallback: false };
};

module.exports = {
  isSmtpConfigured,
  maskEmail,
  sendPasswordOtpEmail,
  sendBookingConfirmationEmail,
};
