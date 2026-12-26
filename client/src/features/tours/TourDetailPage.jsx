import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tourService } from './tourService';
import { bookingService } from '../bookings/bookingService';
import { useSecurity } from '../../context/SecurityContext';
import { useAuth } from '../../context/AuthContext';
import { MapPin, Clock, MessageSquare, Send, Lock, QrCode, CreditCard, Building2, Plane, Train, Bus, Compass, Star } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import QrPaymentModal from '../bookings/QrPaymentModal';
import TourRentalAddon from '../rentals/TourRentalAddon';
import TourTransportAddon from '../transports/TourTransportAddon';
import { formatCurrency } from '../../utils/formatters';

const TourDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isSecureMode } = useSecurity();
  const { user, isAuthenticated } = useAuth();

  const [tour, setTour] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Booking Form State
  const [paymentMethod, setPaymentMethod] = useState('QR'); // 'QR' | 'CARD'
  const [cardNumber, setCardNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [qrPayment, setQrPayment] = useState(null);
  const [selectedTransport, setSelectedTransport] = useState(null);
  const [selectedRental, setSelectedRental] = useState(null);

  // Review Form State
  const [authorName, setAuthorName] = useState(user?.full_name || 'Khách Hàng');
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewMsg, setReviewMsg] = useState('');

  const loadData = async () => {
    try {
      const [tourRes, revRes] = await Promise.all([
        tourService.getTourById(id),
        tourService.getReviews(id),
      ]);
      if (tourRes.success) setTour(tourRes.data);
      if (revRes.success) setReviews(revRes.data.reviews || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleBookTour = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để tiến hành đặt tour!');
      navigate('/login');
      return;
    }

    setBookingLoading(true);
    setBookingSuccess('');
    try {
      const res = await bookingService.createBooking({
        tour_id: id,
        payment_method: paymentMethod,
        credit_card: paymentMethod === 'CARD' ? cardNumber : undefined,
        notes,
        transport_id: selectedTransport?.id || undefined,
        rental: selectedRental
          ? {
              vehicleId: selectedRental.vehicleId,
              quantity: selectedRental.quantity,
              startDate: selectedRental.startDate,
              endDate: selectedRental.endDate,
            }
          : undefined,
      });
      if (res.success && res.data) {
        if (paymentMethod === 'QR' && res.data.payment) {
          setQrPayment(res.data.payment);
        } else {
          setBookingSuccess(`Đặt tour thành công! Mã vé: #${res.data.bookingId}`);
          setTimeout(() => navigate('/bookings'), 1500);
        }
      }
    } catch (err) {
      alert(err.message || 'Lỗi khi đặt tour.');
    } finally {
      setBookingLoading(false);
    }
  };

  const handlePostReview = async (e) => {
    e.preventDefault();
    if (!comment) return;

    try {
      const res = await tourService.postReview({
        tour_id: id,
        user_id: user?.id || 1,
        author_name: authorName,
        rating,
        comment,
      });
      if (res.success) {
        setReviewMsg(res.message);
        setComment('');
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Lỗi gửi đánh giá');
    }
  };

  if (loading) return <div className="container" style={{ padding: '3rem' }}>Đang nạp dữ liệu...</div>;
  if (!tour) return <div className="container" style={{ padding: '3rem' }}>Không tìm thấy tour.</div>;

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        {/* Left Column: Tour Info & Reviews */}
        <div>
          <div style={{ height: 350, borderRadius: 12, overflow: 'hidden', marginBottom: '1.5rem' }}>
            <img src={tour.image_url} alt={tour.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>

          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '0.6rem', color: '#0f172a' }}>
            {tour.title}
          </h1>

          <div style={{ display: 'flex', gap: '1.5rem', color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <MapPin size={16} /> {tour.destination}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Clock size={16} /> {tour.duration}
            </span>
          </div>

          <Card padding="1.5rem" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Chi Tiết Chương Trình</h3>
            <p style={{ color: '#334155', lineHeight: 1.65 }}>{tour.description}</p>
          </Card>

          {/* All-in-one Tour Package: Attractions, Hotel, Transport */}
          {(tour.attractions || tour.hotel_name || tour.transport_operator) && (
            <Card padding="1.5rem" style={{ marginBottom: '2rem', border: '1px solid #dbeafe', background: '#f8fafc' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Compass size={20} color="#2563eb" /> Dịch Vụ Trọn Gói Trong Tour
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* 1. Tourist Attractions */}
                {tour.attractions && (
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1e3a8a', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={16} color="#2563eb" /> Các điểm tham quan du lịch nổi bật
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {tour.attractions
                        .split(',')
                        .map((item) => item.trim())
                        .filter(Boolean)
                        .map((spot) => (
                          <span
                            key={spot}
                            style={{
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              padding: '4px 10px',
                              borderRadius: 999,
                              border: '1px solid #bfdbfe',
                            }}
                          >
                            📍 {spot}
                          </span>
                        ))}
                    </div>
                  </div>
                )}

                {/* 2. Included Hotel */}
                {tour.hotel_name && (
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {tour.hotel_image_url && (
                      <img
                        src={tour.hotel_image_url}
                        alt={tour.hotel_name}
                        style={{ width: 96, height: 76, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                      />
                    )}
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#2563eb', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Building2 size={14} /> Khách sạn lưu trú đi kèm
                      </div>
                      <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '1rem', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {tour.hotel_name}
                        <span style={{ color: '#f59e0b', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                          <Star size={13} fill="#f59e0b" /> {tour.hotel_stars} Sao
                        </span>
                      </div>
                      <div style={{ fontSize: '0.83rem', color: '#475569', marginTop: 2 }}>
                        Phòng: <strong>{tour.hotel_room_type}</strong> • {tour.hotel_address}
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Included Transport */}
                {tour.transport_operator && (
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem', display: 'flex', gap: '0.9rem', alignItems: 'center' }}>
                    <div style={{ padding: 10, borderRadius: 10, background: '#f0fdf4', color: '#15803d', flexShrink: 0 }}>
                      {tour.transport_type === 'TRAIN' ? (
                        <Train size={22} />
                      ) : tour.transport_type === 'COACH' ? (
                        <Bus size={22} />
                      ) : (
                        <Plane size={22} />
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#15803d', textTransform: 'uppercase' }}>
                        Phương tiện di chuyển đi kèm
                      </div>
                      <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.98rem', marginTop: 2 }}>
                        {tour.transport_operator} • Mã chuyến {tour.transport_code} ({tour.transport_cabin_class})
                      </div>
                      <div style={{ fontSize: '0.83rem', color: '#475569', marginTop: 2 }}>
                        {tour.transport_origin} ➔ {tour.transport_destination} • Khởi hành: <strong>{tour.transport_departure_time}</strong> (đến {tour.transport_arrival_time})
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}
          {/* Vé di chuyển đến điểm đến của tour */}
          <TourTransportAddon
            tour={tour}
            selectedTransport={selectedTransport}
            onSelectTransport={setSelectedTransport}
          />

          {/* Thuê xe tại điểm đến của tour */}
          <TourRentalAddon
            tour={tour}
            selectedRental={selectedRental}
            onSelectRental={setSelectedRental}
          />

          {/* Customer reviews */}
          <Card padding="1.5rem">
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <MessageSquare size={20} /> Đánh Giá Khách Hàng ({reviews.length})
            </h3>

            {/* Submit Review */}
            <form onSubmit={handlePostReview} style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Tên người đánh giá"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="input-field"
                  style={{ width: '40%' }}
                />
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="input-field"
                  style={{ width: '25%' }}
                >
                  <option value={5}>⭐⭐⭐⭐⭐ (5 sao)</option>
                  <option value={4}>⭐⭐⭐⭐ (4 sao)</option>
                  <option value={3}>⭐⭐⭐ (3 sao)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Nhập nội dung đánh giá..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="input-field"
                  required
                />
                <Button type="submit" variant="primary" icon={Send}>
                  Gửi
                </Button>
              </div>
            </form>

            {reviewMsg && (
              <p style={{ color: '#059669', fontSize: '0.85rem', marginBottom: '1rem', fontWeight: 600 }}>{reviewMsg}</p>
            )}

            {/* Reviews List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {reviews.map((rev) => (
                <div key={rev.id} style={{ padding: '0.85rem', background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', fontSize: '0.85rem' }}>
                    <strong>{rev.author_name}</strong>
                    <span style={{ color: '#eab308' }}>{'★'.repeat(rev.rating)}</span>
                  </div>

                  {/* Rendering depends on the system security mode (configured by the admin) */}
                  {isSecureMode ? (
                    <p style={{ fontSize: '0.9rem', color: '#334155' }}>{rev.comment}</p>
                  ) : (
                    <div
                      style={{ fontSize: '0.9rem', color: '#334155' }}
                      dangerouslySetInnerHTML={{ __html: rev.comment }}
                    />
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column: Booking Card */}
        <div>
          <Card padding="1.5rem" style={{ position: 'sticky', top: '5.5rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.4rem', color: '#0f172a' }}>Đặt Tour Ngay</h3>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#e11d48', marginBottom: (selectedTransport || selectedRental) ? '0.75rem' : '1.2rem' }}>
              {formatCurrency(
                Number(tour.price || 0) +
                (selectedTransport ? Number(selectedTransport.price || 0) : 0) +
                (selectedRental ? Number(selectedRental.totalPrice || 0) : 0)
              )}{' '}
              <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 400 }}>
                {(selectedTransport || selectedRental) ? 'tổng cộng' : '/ khách'}
              </span>
            </div>

            {(selectedTransport || selectedRental) && (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.75rem', marginBottom: '1rem', fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#334155' }}>
                  <span>Giá tour gốc</span>
                  <strong>{formatCurrency(tour.price)}</strong>
                </div>
                {selectedTransport && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#1d4ed8', gap: '0.5rem' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      + Vé {selectedTransport.operator} ({selectedTransport.code})
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <strong>{formatCurrency(selectedTransport.price)}</strong>
                      <button type="button" onClick={() => setSelectedTransport(null)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>✕</button>
                    </span>
                  </div>
                )}
                {selectedRental && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#047857', gap: '0.5rem' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      + {selectedRental.name} ({selectedRental.quantity} xe × {selectedRental.days} ngày)
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <strong>{formatCurrency(selectedRental.totalPrice)}</strong>
                      <button type="button" onClick={() => setSelectedRental(null)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>✕</button>
                    </span>
                  </div>
                )}
              </div>
            )}

            {bookingSuccess && (
              <div style={{ background: '#ecfdf5', color: '#065f46', padding: '0.8rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.85rem', fontWeight: 600 }}>
                {bookingSuccess}
              </div>
            )}

            <form onSubmit={handleBookTour}>
              {/* Payment Method Selector */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.45rem' }}>
                  Phương thức thanh toán
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('QR')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem',
                      padding: '0.6rem 0.5rem',
                      borderRadius: 8,
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: paymentMethod === 'QR' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: paymentMethod === 'QR' ? '#eff6ff' : '#ffffff',
                      color: paymentMethod === 'QR' ? '#1d4ed8' : '#475569',
                    }}
                  >
                    <QrCode size={16} /> Mã QR (SePay)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CARD')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem',
                      padding: '0.6rem 0.5rem',
                      borderRadius: 8,
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: paymentMethod === 'CARD' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: paymentMethod === 'CARD' ? '#eff6ff' : '#ffffff',
                      color: paymentMethod === 'CARD' ? '#1d4ed8' : '#475569',
                    }}
                  >
                    <CreditCard size={16} /> Thẻ Quốc Tế
                  </button>
                </div>
              </div>

              {paymentMethod === 'QR' ? (
                <div
                  style={{
                    background: '#f0f9ff',
                    border: '1px solid #bae6fd',
                    borderRadius: 8,
                    padding: '0.75rem',
                    fontSize: '0.82rem',
                    color: '#0369a1',
                    marginBottom: '1rem',
                    lineHeight: 1.5,
                  }}
                >
                  Sau khi bấm <strong>Đặt Tour & Hiện Mã QR</strong>, mã VietQR tự động sẽ hiển thị để bạn quét bằng app ngân hàng và xác nhận tự động qua SePay.
                </div>
              ) : (
                <Input
                  label="Số Thẻ Thanh Toán Quốc Tế (Visa/Mastercard)"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  required
                  placeholder="vd: 4532-1234-5678-9012"
                  icon={Lock}
                  helperText="Thông tin thanh toán của bạn được bảo mật."
                />
              )}

              <div style={{ marginBottom: '1.2rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Ghi chú yêu cầu dịch vụ
                </label>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Yêu cầu phòng khách sạn, dịch vụ đưa đón..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                style={{ width: '100%', padding: '0.8rem' }}
                loading={bookingLoading}
              >
                {paymentMethod === 'QR' ? 'Đặt Tour & Hiện Mã QR' : 'Xác Nhận Đặt Tour'}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      {qrPayment && (
        <QrPaymentModal
          payment={qrPayment}
          onClose={() => setQrPayment(null)}
          onViewBookings={() => {
            setQrPayment(null);
            navigate('/bookings');
          }}
          onSuccess={() => {
            setBookingSuccess(`Thanh toán QR thành công! Vé #${qrPayment.bookingId} đã được xác nhận.`);
          }}
        />
      )}
    </div>
  );
};

export default TourDetailPage;
