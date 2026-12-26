import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import { transportService } from './transportService';
import { formatCurrency } from '../../utils/formatters';
import { X, Plane, Train, Bus, CreditCard, User, ShieldCheck, CheckCircle2 } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

const TransportBookingModal = ({ transport, onClose, onSuccess }) => {
  const { user } = useAuth();

  const [passengerName, setPassengerName] = useState(user?.full_name || '');
  const [passengerIdCard, setPassengerIdCard] = useState(user?.passport_number || '');
  const [seatNumber, setSeatNumber] = useState('12A');
  const [creditCard, setCreditCard] = useState('4532-1234-5678-9012');
  const [notes, setNotes] = useState('Yêu cầu ghế cạnh cửa sổ, hành lý 20kg');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isDone, setIsDone] = useState(false);

  if (!transport) return null;

  const getIcon = () => {
    if (transport.type === 'FLIGHT') return <Plane size={24} color="#2563eb" />;
    if (transport.type === 'TRAIN') return <Train size={24} color="#10b981" />;
    return <Bus size={24} color="#f59e0b" />;
  };

  const getTypeName = () => {
    if (transport.type === 'FLIGHT') return 'Chuyến bay';
    if (transport.type === 'TRAIN') return 'Chuyến tàu';
    return 'Chuyến xe Limousine';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!passengerName.trim()) {
      setError('Vui lòng nhập họ tên hành khách.');
      return;
    }
    if (!creditCard.trim()) {
      setError('Vui lòng nhập thông tin thẻ thanh toán.');
      return;
    }

    setLoading(true);
    try {
      await transportService.bookTransport({
        transportId: transport.id,
        passengerName,
        passengerIdCard,
        seatNumber,
        creditCard,
        notes,
      });
      setIsDone(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message || 'Không thể đặt vé. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '1rem'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '560px',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        position: 'relative'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#f8fafc',
          borderTopLeftRadius: '16px',
          borderTopRightRadius: '16px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ padding: '8px', background: '#eff6ff', borderRadius: '10px' }}>
              {getIcon()}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a', fontWeight: 700 }}>
                Đặt Vé {getTypeName()}
              </h3>
              <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                {transport.operator} • Số hiệu: <strong>{transport.code}</strong>
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#64748b',
              padding: '6px',
              borderRadius: '6px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '1.5rem' }}>
          {isDone ? (
            <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
              <div style={{ color: '#10b981', display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
                <CheckCircle2 size={64} />
              </div>
              <h3 style={{ fontSize: '1.35rem', color: '#0f172a', fontWeight: 800 }}>Đặt Vé Thành Công!</h3>
              <p style={{ color: '#64748b', marginTop: '0.5rem', fontSize: '0.92rem' }}>
                Vé {getTypeName()} của hành khách <strong>{passengerName}</strong> cho chặng <strong>{transport.origin} → {transport.destination}</strong> đã được xác nhận.
              </p>
              <div style={{ background: '#f1f5f9', padding: '1rem', borderRadius: '10px', margin: '1.25rem 0', textAlign: 'left', fontSize: '0.85rem' }}>
                <div><strong>Ghế ngồi:</strong> {seatNumber} ({transport.cabin_class})</div>
                <div style={{ marginTop: '0.35rem' }}><strong>Giờ khởi hành:</strong> {transport.departure_time} - Đến: {transport.arrival_time}</div>
                <div style={{ marginTop: '0.35rem' }}><strong>Tổng thanh toán:</strong> <span style={{ color: '#16a34a', fontWeight: 700 }}>{formatCurrency(transport.price)}</span></div>
              </div>
              <Button onClick={onClose} style={{ width: '100%' }}>Hoàn Tất & Đóng</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {/* Trip Highlight Box */}
              <div style={{
                background: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)',
                padding: '1rem',
                borderRadius: '12px',
                border: '1px solid #bfdbfe',
                marginBottom: '1.25rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e40af' }}>{transport.origin}</span>
                  <span style={{ fontSize: '0.78rem', background: '#dbeafe', color: '#1e40af', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
                    {transport.duration}
                  </span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e40af' }}>{transport.destination}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: '#475569' }}>
                  <span>Khởi hành: <strong>{transport.departure_time}</strong></span>
                  <span>Đến: <strong>{transport.arrival_time}</strong></span>
                </div>
                <div style={{ marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px dashed #cbd5e1', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.82rem', color: '#475569' }}>Hạng chỗ: <strong>{transport.cabin_class}</strong></span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#2563eb' }}>{formatCurrency(transport.price)}</span>
                </div>
              </div>

              {error && (
                <div style={{
                  padding: '0.75rem',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#dc2626',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.85rem'
                }}>
                  {error}
                </div>
              )}

              {/* Form Inputs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <Input
                  label="Họ và tên hành khách *"
                  placeholder="Ví dụ: Nguyễn Văn A"
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  required
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <Input
                    label="Số CCCD / Hộ chiếu"
                    placeholder="0012000xxxxx"
                    value={passengerIdCard}
                    onChange={(e) => setPassengerIdCard(e.target.value)}
                  />

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                      Chọn Ghế ngồi *
                    </label>
                    <select
                      value={seatNumber}
                      onChange={(e) => setSeatNumber(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.9rem',
                        backgroundColor: '#ffffff'
                      }}
                    >
                      <option value="03A">03A (Cửa sổ - Hàng đầu)</option>
                      <option value="04C">04C (Lối đi)</option>
                      <option value="08B">08B (Tiêu chuẩn)</option>
                      <option value="12A">12A (Cửa sổ view cánh)</option>
                      <option value="15F">15F (Cửa sổ bên phải)</option>
                      <option value="VIP-01">VIP-01 (Giường nằm riêng)</option>
                    </select>
                  </div>
                </div>

                <Input
                  label="Thẻ thanh toán (Visa / MasterCard) *"
                  placeholder="4532-xxxx-xxxx-xxxx"
                  value={creditCard}
                  onChange={(e) => setCreditCard(e.target.value)}
                  required
                />

                <Input
                  label="Ghi chú dịch vụ"
                  placeholder="Yêu cầu suất ăn, hành lý ký gửi, v.v."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
                <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                  Hủy bỏ
                </Button>
                <Button type="submit" disabled={loading} style={{ minWidth: '140px' }}>
                  {loading ? 'Đang thanh toán...' : `Thanh toán ${formatCurrency(transport.price)}`}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TransportBookingModal;
