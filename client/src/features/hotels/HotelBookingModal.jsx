import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { hotelService } from './hotelService';
import { formatCurrency } from '../../utils/formatters';
import {
  X,
  Building2,
  CreditCard,
  QrCode,
  Calendar,
  CheckCircle2,
  Star,
  MapPin,
  Users,
  BedDouble,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import QrPaymentModal from '../bookings/QrPaymentModal';

const getDefaultDates = () => {
  const today = new Date();
  const checkInDate = new Date(today);
  checkInDate.setDate(today.getDate() + 1);
  const checkOutDate = new Date(today);
  checkOutDate.setDate(today.getDate() + 3);
  return {
    checkIn: checkInDate.toISOString().split('T')[0],
    checkOut: checkOutDate.toISOString().split('T')[0],
  };
};

const HotelBookingModal = ({ hotel, onClose, onSuccess }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const defaults = useMemo(getDefaultDates, []);

  const roomOptions = hotel?.rooms && hotel.rooms.length > 0
    ? hotel.rooms
    : [
        {
          id: null,
          room_name: hotel?.room_type || 'Phòng Tiêu Chuẩn (2 người)',
          capacity: 2,
          bed_info: '1 giường đôi lớn',
          price_per_night: hotel?.price_per_night || 0,
          available_rooms: hotel?.available_rooms || 1,
        },
      ];

  const [selectedRoomId, setSelectedRoomId] = useState(roomOptions[0]?.id ?? null);
  const [guests, setGuests] = useState(roomOptions[0]?.capacity || 2);
  const [guestName, setGuestName] = useState(user?.full_name || '');
  const [guestPhone, setGuestPhone] = useState(user?.phone || '');
  const [checkIn, setCheckIn] = useState(defaults.checkIn);
  const [checkOut, setCheckOut] = useState(defaults.checkOut);
  const [rooms, setRooms] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('QR'); // 'QR' | 'CARD'
  const [creditCard, setCreditCard] = useState('4532-1234-5678-9012');
  const [notes, setNotes] = useState('Phòng tầng cao, không hút thuốc');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isDone, setIsDone] = useState(false);
  const [qrPayment, setQrPayment] = useState(null);

  if (!hotel) return null;

  const selectedRoom = roomOptions.find((r) => r.id === selectedRoomId) || roomOptions[0];
  const maxGuestsAllowed = Number(selectedRoom.capacity || 2) * Number(rooms || 1);

  const nights = (() => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return Number.isNaN(diff) || diff < 1 ? 0 : diff;
  })();

  const totalPrice = nights > 0 ? Number(selectedRoom.price_per_night) * nights * Number(rooms || 1) : 0;

  const handleSelectRoom = (rm) => {
    setSelectedRoomId(rm.id);
    setGuests(rm.capacity);
    setError('');
  };

  if (qrPayment) {
    return (
      <QrPaymentModal
        payment={qrPayment}
        orderLabel="Đơn đặt phòng"
        fetchPaymentInfo={hotelService.getPaymentInfo}
        onClose={() => {
          setQrPayment(null);
          if (onSuccess) onSuccess();
          onClose();
        }}
        onSuccess={() => {
          if (onSuccess) onSuccess();
        }}
        onViewBookings={() => {
          setQrPayment(null);
          onClose();
          navigate('/bookings');
        }}
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!guestName.trim()) {
      setError('Vui lòng nhập họ tên khách lưu trú.');
      return;
    }
    if (nights < 1) {
      setError('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.');
      return;
    }
    if (rooms > selectedRoom.available_rooms) {
      setError(`Hạng phòng "${selectedRoom.room_name}" chỉ còn ${selectedRoom.available_rooms} phòng trống.`);
      return;
    }
    if (guests > maxGuestsAllowed) {
      setError(`Hạng phòng này × ${rooms} phòng chỉ chứa tối đa ${maxGuestsAllowed} người. Vui lòng chọn phòng lớn hơn hoặc tăng số phòng.`);
      return;
    }
    if (paymentMethod === 'CARD' && !creditCard.trim()) {
      setError('Vui lòng nhập số thẻ thanh toán.');
      return;
    }

    setLoading(true);
    try {
      const res = await hotelService.bookHotel({
        hotelId: hotel.id,
        roomId: selectedRoom.id,
        guests: Number(guests),
        guestName,
        guestPhone,
        checkIn,
        checkOut,
        rooms: Number(rooms),
        paymentMethod,
        creditCard: paymentMethod === 'CARD' ? creditCard : undefined,
        notes,
      });

      if (paymentMethod === 'QR' && res.data?.payment) {
        setQrPayment(res.data.payment);
        if (onSuccess) onSuccess();
      } else {
        setIsDone(true);
        if (onSuccess) onSuccess();
      }
    } catch (err) {
      setError(err.message || 'Không thể đặt phòng. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '1rem',
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 620,
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.2rem 1.5rem',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#f8fafc',
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ padding: 8, background: '#eff6ff', borderRadius: 10 }}>
              <Building2 size={22} color="#2563eb" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a', fontWeight: 700 }}>
                Đặt Phòng Khách Sạn
              </h3>
              <span style={{ fontSize: '0.82rem', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {hotel.name}
                <span style={{ color: '#f59e0b', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                  <Star size={12} fill="#f59e0b" /> {hotel.stars}
                </span>
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '1.4rem 1.5rem' }}>
          {isDone ? (
            <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
              <CheckCircle2 size={60} color="#059669" style={{ margin: '0 auto 0.8rem' }} />
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#065f46', marginBottom: '0.4rem' }}>
                Đặt Phòng Thành Công!
              </h3>
              <p style={{ color: '#475569', fontSize: '0.92rem', marginBottom: '1.2rem' }}>
                Bạn đã đặt <strong>{rooms} phòng</strong> ({selectedRoom.room_name} • {guests} người) tại <strong>{hotel.name}</strong> ({nights} đêm, từ {checkIn} đến {checkOut}).
              </p>
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center' }}>
                <Button variant="outline" onClick={onClose}>
                  Đóng
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    onClose();
                    navigate('/bookings');
                  }}
                >
                  Xem Đơn Đặt Phòng
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div style={{ fontSize: '0.82rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: 4, marginBottom: '0.9rem' }}>
                <MapPin size={14} color="#2563eb" /> {hotel.address}
              </div>

              {error && (
                <div
                  style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#991b1b',
                    padding: '0.7rem 0.9rem',
                    borderRadius: 8,
                    fontSize: '0.85rem',
                    marginBottom: '1rem',
                  }}
                >
                  {error}
                </div>
              )}

              {/* Room Type Selector (2, 4, 6 guests...) */}
              <div style={{ marginBottom: '1.1rem' }}>
                <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                  Chọn hạng phòng & sức chứa
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {roomOptions.map((rm) => {
                    const isSelected = rm.id === selectedRoom.id;
                    const outOfRooms = rm.available_rooms <= 0;
                    return (
                      <button
                        key={rm.id || rm.room_name}
                        type="button"
                        disabled={outOfRooms}
                        onClick={() => handleSelectRoom(rm)}
                        style={{
                          textAlign: 'left',
                          padding: '0.8rem 1rem',
                          borderRadius: 10,
                          border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          background: isSelected ? '#eff6ff' : outOfRooms ? '#f8fafc' : '#ffffff',
                          opacity: outOfRooms ? 0.55 : 1,
                          cursor: outOfRooms ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <BedDouble size={15} color="#2563eb" /> {rm.room_name}
                            <span
                              style={{
                                fontSize: '0.73rem',
                                background: '#dbeafe',
                                color: '#1d4ed8',
                                padding: '2px 7px',
                                borderRadius: 999,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                              }}
                            >
                              <Users size={11} /> Tối đa {rm.capacity} người
                            </span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 3 }}>
                            {rm.bed_info} • {outOfRooms ? 'Hết phòng' : `Còn ${rm.available_rooms} phòng`}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontWeight: 800, color: '#e11d48', fontSize: '0.98rem' }}>
                            {formatCurrency(rm.price_per_night)}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>/ đêm</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dates, Rooms, Guests */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 90px 90px', gap: '0.65rem', marginBottom: '0.5rem' }}>
                <Input
                  label="Nhận phòng"
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  required
                />
                <Input
                  label="Trả phòng"
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  required
                />
                <Input
                  label="Số phòng"
                  type="number"
                  min={1}
                  max={Math.max(1, selectedRoom.available_rooms)}
                  value={rooms}
                  onChange={(e) => setRooms(Math.max(1, Number(e.target.value) || 1))}
                  required
                />
                <Input
                  label="Số người"
                  type="number"
                  min={1}
                  max={maxGuestsAllowed}
                  value={guests}
                  onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))}
                  required
                />
              </div>

              {/* Guest Info */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <Input
                  label="Họ tên khách nhận phòng"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  required
                />
                <Input
                  label="Số điện thoại liên hệ"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="0901234567"
                />
              </div>

              {/* Payment Method */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.45rem' }}>
                  Phương thức thanh toán
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('QR')}
                    style={{
                      padding: '0.75rem',
                      borderRadius: 10,
                      border: paymentMethod === 'QR' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: paymentMethod === 'QR' ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontWeight: 700,
                      color: paymentMethod === 'QR' ? '#1d4ed8' : '#334155',
                    }}
                  >
                    <QrCode size={18} />
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: '0.88rem' }}>Chuyển khoản VietQR</div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 500, color: '#64748b' }}>Tự động qua SePay</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CARD')}
                    style={{
                      padding: '0.75rem',
                      borderRadius: 10,
                      border: paymentMethod === 'CARD' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: paymentMethod === 'CARD' ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontWeight: 700,
                      color: paymentMethod === 'CARD' ? '#1d4ed8' : '#334155',
                    }}
                  >
                    <CreditCard size={18} />
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: '0.88rem' }}>Thẻ tín dụng</div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 500, color: '#64748b' }}>Visa / Mastercard</div>
                    </div>
                  </button>
                </div>
              </div>

              {paymentMethod === 'CARD' && (
                <Input
                  label="Số thẻ thanh toán"
                  value={creditCard}
                  onChange={(e) => setCreditCard(e.target.value)}
                  placeholder="4532-1234-5678-9012"
                  required
                />
              )}

              <Input
                label="Ghi chú đặc biệt"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Yêu cầu nhận phòng sớm, giường phụ..."
              />

              {/* Total price bar */}
              <div
                style={{
                  background: '#f1f5f9',
                  borderRadius: 10,
                  padding: '0.85rem 1rem',
                  marginBottom: '1.1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.4rem',
                }}
              >
                <div style={{ fontSize: '0.84rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={15} />
                  <span>
                    {nights > 0 ? `${nights} đêm × ${rooms} phòng (${guests} người)` : 'Chọn ngày hợp lệ'}
                  </span>
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#e11d48' }}>
                  {formatCurrency(totalPrice)}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <Button type="button" variant="outline" onClick={onClose}>
                  Hủy
                </Button>
                <Button type="submit" variant="primary" loading={loading} disabled={nights < 1}>
                  {paymentMethod === 'QR' ? 'Tạo Mã VietQR Thanh Toán' : 'Xác Nhận Đặt Phòng'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default HotelBookingModal;
