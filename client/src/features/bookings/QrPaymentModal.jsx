import React, { useEffect, useState } from 'react';
import { QrCode, CheckCircle2, Copy, Check, RefreshCw, Clock, X, AlertTriangle } from 'lucide-react';
import { bookingService } from './bookingService';
import Button from '../../components/common/Button';
import { formatCurrency } from '../../utils/formatters';

const QrPaymentModal = ({
  payment,
  onClose,
  onSuccess,
  onViewBookings,
  fetchPaymentInfo,
  orderLabel = 'Đơn đặt tour',
}) => {
  const [status, setStatus] = useState(payment?.status || 'PENDING');
  const [paidAmount, setPaidAmount] = useState(payment?.paidAmount || 0);
  const [checking, setChecking] = useState(false);
  const [copiedField, setCopiedField] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  const checkStatus = async (manual = false) => {
    if (!payment?.bookingId) return;
    if (manual) setChecking(true);
    try {
      const fetcher = fetchPaymentInfo || bookingService.getPaymentInfo;
      const res = await fetcher(payment.bookingId);
      if (res.success && res.data) {
        setStatus(res.data.status);
        setPaidAmount(res.data.paidAmount || 0);
        if (res.data.status === 'CONFIRMED' && onSuccess) {
          onSuccess(res.data);
        }
      }
    } catch (err) {
      console.error('Payment polling error:', err);
    } finally {
      if (manual) setChecking(false);
    }
  };

  // Auto-poll every 3 seconds while PENDING
  useEffect(() => {
    if (!payment?.bookingId || status !== 'PENDING') return;
    const interval = setInterval(() => {
      checkStatus(false);
    }, 3000);
    return () => clearInterval(interval);
  }, [payment?.bookingId, status]);

  // Countdown timer (15 minutes)
  useEffect(() => {
    if (status !== 'PENDING' || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [status, secondsLeft]);

  if (!payment) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleCopy = (field, text) => {
    navigator.clipboard?.writeText(String(text));
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 1500);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem',
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 560,
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
          position: 'relative',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.15rem 1.4rem',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <QrCode size={22} color="#2563eb" />
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                Thanh Toán Chuyển Khoản Mã QR (SePay)
              </h3>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                {orderLabel} #{payment.bookingId} • {payment.hotelName || payment.tourTitle}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              borderRadius: 8,
              width: 32,
              height: 32,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#475569',
            }}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '1.4rem' }}>
          {status === 'CONFIRMED' ? (
            <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
              <CheckCircle2 size={64} color="#059669" style={{ margin: '0 auto 0.8rem' }} />
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#065f46', marginBottom: '0.4rem' }}>
                Thanh Toán Thành Công!
              </h3>
              <p style={{ color: '#475569', fontSize: '0.92rem', marginBottom: '1.2rem' }}>
                SePay đã tự động xác nhận giao dịch cho {orderLabel.toLowerCase()} <strong>#{payment.bookingId}</strong>
                {paidAmount > 0 ? ` (${formatCurrency(paidAmount)})` : ''}.
              </p>
              <Button variant="primary" onClick={onViewBookings || onClose} style={{ minWidth: 200 }}>
                Xem Vé & Hóa Đơn
              </Button>
            </div>
          ) : (
            <>
              {!payment.isConfigured && (
                <div
                  style={{
                    background: '#fffbeb',
                    border: '1px solid #fcd34d',
                    color: '#92400e',
                    padding: '0.7rem 0.9rem',
                    borderRadius: 8,
                    fontSize: '0.82rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                  }}
                >
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    Chưa cấu hình biến môi trường <code>SEPAY_ACCOUNT_NUMBER</code> trên server. Hãy thêm thông tin tài khoản ngân hàng SePay của bạn vào <code>.env</code> hoặc Render Environment để nhận tiền thật.
                  </span>
                </div>
              )}

              {/* QR Image & Status */}
              <div style={{ textAlign: 'center', marginBottom: '1.1rem' }}>
                <div
                  style={{
                    display: 'inline-block',
                    padding: '0.75rem',
                    background: '#ffffff',
                    border: '2px solid #e2e8f0',
                    borderRadius: 12,
                  }}
                >
                  <img
                    src={payment.qrUrl}
                    alt={`VietQR ${payment.paymentCode}`}
                    style={{ width: 230, height: 230, objectFit: 'contain', display: 'block' }}
                  />
                </div>
                <div
                  style={{
                    marginTop: '0.7rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    padding: '0.35rem 0.85rem',
                    borderRadius: 999,
                    fontSize: '0.82rem',
                    fontWeight: 600,
                  }}
                >
                  <Clock size={14} /> Đang chờ SePay xác nhận tự động... ({mins}:{secs})
                </div>
              </div>

              {/* Transfer details table */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: '0.9rem 1rem',
                  fontSize: '0.88rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Ngân hàng</span>
                  <strong style={{ color: '#0f172a' }}>{payment.bankCode}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#64748b' }}>Số tài khoản</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <strong style={{ color: '#0f172a' }}>{payment.accountNumber}</strong>
                    <button
                      type="button"
                      onClick={() => handleCopy('acc', payment.accountNumber)}
                      style={{
                        border: '1px solid #cbd5e1',
                        background: '#fff',
                        borderRadius: 6,
                        padding: '2px 6px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                      title="Sao chép STK"
                    >
                      {copiedField === 'acc' ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Chủ tài khoản</span>
                  <strong style={{ color: '#0f172a' }}>{payment.accountName}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#64748b' }}>Số tiền thanh toán</span>
                  <strong style={{ color: '#e11d48', fontSize: '1.05rem' }}>
                    {formatCurrency(payment.amount)}
                    {payment.isTestAmount && (
                      <span style={{ fontSize: '0.72rem', color: '#0284c7', marginLeft: 6 }}>(Mức test)</span>
                    )}
                  </strong>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '0.45rem',
                    borderTop: '1px dashed #cbd5e1',
                  }}
                >
                  <span style={{ color: '#64748b' }}>Nội dung chuyển khoản</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <strong
                      style={{
                        background: '#fef3c7',
                        color: '#92400e',
                        padding: '2px 8px',
                        borderRadius: 6,
                        letterSpacing: '0.5px',
                      }}
                    >
                      {payment.paymentCode}
                    </strong>
                    <button
                      type="button"
                      onClick={() => handleCopy('code', payment.paymentCode)}
                      style={{
                        border: '1px solid #cbd5e1',
                        background: '#fff',
                        borderRadius: 6,
                        padding: '2px 6px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                      title="Sao chép nội dung"
                    >
                      {copiedField === 'code' ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
              </div>

              <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.75rem', marginBottom: '1rem', lineHeight: 1.5 }}>
                Mở ứng dụng ngân hàng bất kỳ, quét mã QR phía trên và giữ nguyên nội dung chuyển khoản <strong>{payment.paymentCode}</strong>. Hệ thống sẽ tự động xác nhận vé trong vòng 3–10 giây sau khi giao dịch thành công.
              </p>

              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
                <Button variant="outline" onClick={onClose}>
                  Thanh toán sau
                </Button>
                <Button
                  variant="primary"
                  onClick={() => checkStatus(true)}
                  loading={checking}
                  icon={RefreshCw}
                >
                  Kiểm tra thanh toán ngay
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default QrPaymentModal;
