import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { bookingService } from './bookingService';
import { transportService } from '../transports/transportService';
import { hotelService } from '../hotels/hotelService';
import { useAuth } from '../../context/AuthContext';
import { Ticket, AlertCircle, Search, X, Map, Plane, Train, Bus, QrCode, Building2, Star } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import QrPaymentModal from './QrPaymentModal';
import { formatCurrency, formatDate } from '../../utils/formatters';

const STATUS_LABELS = {
  PENDING: 'Chờ thanh toán',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Đã hoàn thành',
  CANCELLED: 'Đã hủy',
};

const BookingListPage = () => {
  const { user, isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState('tours'); // 'tours' | 'transports' | 'hotels'
  const [myBookings, setMyBookings] = useState([]);
  const [myTransports, setMyTransports] = useState([]);
  const [myHotels, setMyHotels] = useState([]);
  const [lookupId, setLookupId] = useState('');
  const [invoice, setInvoice] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [activeQrPayment, setActiveQrPayment] = useState(null);
  const [activeQrType, setActiveQrType] = useState('TOUR'); // 'TOUR' | 'HOTEL'

  const loadMyBookings = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await bookingService.getMyBookings();
      if (res.success && res.data) {
        setMyBookings(res.data.bookings || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadMyTransports = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await transportService.getMyBookings();
      if (res.data) {
        setMyTransports(res.data || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadMyHotels = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await hotelService.getMyBookings();
      if (res.success && res.data) {
        setMyHotels(res.data.bookings || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadMyBookings();
    loadMyTransports();
    loadMyHotels();
  }, [isAuthenticated]);

  const showInvoice = async (bookingId) => {
    setLookupError('');
    setInvoice(null);
    try {
      const res = await bookingService.getBookingById(bookingId);
      if (res.success && res.data) {
        setInvoice(res.data.booking);
      }
    } catch (err) {
      setLookupError(err.message || 'Không thể tra cứu vé.');
    }
  };

  const handleLookup = (e) => {
    e.preventDefault();
    if (lookupId) showInvoice(lookupId);
  };

  const handleOpenQrPayment = async (bookingId) => {
    setActionMsg('');
    try {
      const res = await bookingService.getPaymentInfo(bookingId);
      if (res.success && res.data) {
        setActiveQrType('TOUR');
        setActiveQrPayment(res.data);
      }
    } catch (err) {
      setActionMsg(`❌ ${err.message || 'Không thể tải thông tin mã QR.'}`);
    }
  };

  const handleOpenHotelQrPayment = async (bookingId) => {
    setActionMsg('');
    try {
      const res = await hotelService.getPaymentInfo(bookingId);
      if (res.success && res.data) {
        setActiveQrType('HOTEL');
        setActiveQrPayment(res.data);
      }
    } catch (err) {
      setActionMsg(`❌ ${err.message || 'Không thể tải thông tin mã QR đặt phòng.'}`);
    }
  };

  const handleCancelHotelBooking = async (bookingId) => {
    if (!window.confirm(`Bạn có chắc muốn hủy đơn đặt phòng #${bookingId}?`)) return;
    setActionMsg('');
    try {
      const res = await hotelService.cancelBooking(bookingId);
      if (res.success) {
        setActionMsg(`✅ ${res.message}`);
        loadMyHotels();
      }
    } catch (err) {
      setActionMsg(`❌ ${err.message || 'Lỗi khi hủy đơn đặt phòng.'}`);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm(`Bạn có chắc muốn hủy vé #${bookingId}?`)) return;
    setActionMsg('');
    try {
      const res = await bookingService.cancelBooking(bookingId);
      if (res.success) {
        setActionMsg(`✅ ${res.message}`);
        loadMyBookings();
        if (invoice?.id == bookingId) showInvoice(bookingId);
      }
    } catch (err) {
      setActionMsg(`❌ ${err.message || 'Lỗi khi hủy vé.'}`);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container" style={{ padding: '4.5rem 1.5rem', textAlign: 'center' }}>
        <Ticket size={52} style={{ color: '#94a3b8', margin: '0 auto 1.2rem auto' }} />
        <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.6rem', color: '#0f172a' }}>
          Bạn Chưa Đăng Nhập
        </h2>
        <p style={{ color: '#64748b', marginBottom: '1.8rem' }}>
          Vui lòng đăng nhập để xem danh sách vé tour và hóa đơn của bạn.
        </p>
        <Link to="/login">
          <Button variant="primary">Đăng Nhập Ngay</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem 5rem' }}>
      <h1 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '0.4rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Ticket size={28} /> Vé & Hóa Đơn
      </h1>
      <p style={{ color: '#64748b', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
        Xin chào <strong>{user.full_name}</strong>, quản lý các chuyến đi và vé phương tiện bạn đã đặt tại đây.
      </p>

      {/* Tabs Switcher */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.75rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0.5rem' }}>
        <button
          onClick={() => setActiveTab('tours')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.95rem',
            background: activeTab === 'tours' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'tours' ? '#ffffff' : '#64748b'
          }}
        >
          <Map size={18} /> Vé Tour Du Lịch ({myBookings.length})
        </button>

        <button
          onClick={() => setActiveTab('transports')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.95rem',
            background: activeTab === 'transports' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'transports' ? '#ffffff' : '#64748b'
          }}
        >
          <Plane size={18} /> Vé Máy Bay & Phương Tiện ({myTransports.length})
        </button>

        <button
          onClick={() => setActiveTab('hotels')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.95rem',
            background: activeTab === 'hotels' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'hotels' ? '#ffffff' : '#64748b'
          }}
        >
          <Building2 size={18} /> Khách Sạn ({myHotels.length})
        </button>
      </div>

      {actionMsg && (
        <div style={{ padding: '0.9rem 1.2rem', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, marginBottom: '1.5rem', fontSize: '0.9rem', fontWeight: 600 }}>
          {actionMsg}
        </div>
      )}

      {/* TAB 1: TOUR BOOKINGS */}
      {activeTab === 'tours' && (
        <>
          {/* Ticket lookup */}
          <Card padding="1.6rem" style={{ marginBottom: '2.5rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Tra cứu vé tour theo mã (IDOR Demo)</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.2rem' }}>
              Nhập mã vé (in trên email xác nhận) để xem chi tiết hóa đơn.
            </p>

            <form onSubmit={handleLookup} style={{ display: 'flex', gap: '0.6rem', maxWidth: 450, margin: '1.2rem 0' }}>
              <input
                type="number"
                className="input-field"
                placeholder="vd: 101"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
              />
              <Button type="submit" variant="primary">
                <Search size={16} /> Tra Cứu
              </Button>
            </form>

            {lookupError && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#dc2626', fontSize: '0.9rem', marginTop: '0.6rem' }}>
                <AlertCircle size={18} /> {lookupError}
              </div>
            )}

            {invoice && (
              <div style={{ marginTop: '1.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h4 style={{ fontWeight: 800, color: '#0f172a' }}>Chi Tiết Hóa Đơn Tour #{invoice.id}</h4>
                  <Badge variant={invoice.status === 'CONFIRMED' ? 'success' : 'danger'}>
                    {STATUS_LABELS[invoice.status] || invoice.status}
                  </Badge>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', fontSize: '0.88rem' }}>
                  <div>
                    <span style={{ color: '#64748b', fontSize: '0.8rem' }}>Hành khách</span>
                    <div style={{ fontWeight: 700 }}>{invoice.customer_name}</div>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', fontSize: '0.8rem' }}>Hộ chiếu</span>
                    <div>{invoice.passport_number || 'N/A'}</div>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', fontSize: '0.8rem' }}>Thẻ thanh toán</span>
                    <div>{invoice.credit_card}</div>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', fontSize: '0.8rem' }}>Tour</span>
                    <div>{invoice.tour_title} ({formatCurrency(invoice.price)})</div>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* My tour bookings list */}
          <h3 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '1rem', color: '#0f172a' }}>
            Danh sách vé tour ({myBookings.length})
          </h3>

          {myBookings.length === 0 ? (
            <Card padding="2rem" style={{ textAlign: 'center', color: '#64748b' }}>
              Bạn chưa có vé tour nào. Hãy quay về <Link to="/" style={{ color: '#2563eb', fontWeight: 600 }}>Trang Chủ</Link> để đặt tour nhé!
            </Card>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {myBookings.map((b) => (
                <Card key={b.id} padding="1.25rem" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                      <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>Vé Tour #{b.id}</span>
                      <Badge variant={b.status === 'CONFIRMED' ? 'success' : 'danger'}>
                        {STATUS_LABELS[b.status] || b.status}
                      </Badge>
                    </div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b' }}>{b.tour_title}</h4>
                    <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
                      Điểm đến: {b.destination} • Thời gian: {b.duration} • Giá: {formatCurrency(b.price)}
                    </p>
                    <small style={{ color: '#94a3b8' }}>Ngày đặt: {formatDate(b.booking_date)}</small>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    {b.status === 'PENDING' && (
                      <Button
                        variant="primary"
                        onClick={() => handleOpenQrPayment(b.id)}
                        style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem', background: '#059669' }}
                      >
                        <QrCode size={15} /> Thanh Toán QR
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      onClick={() => { setLookupId(String(b.id)); showInvoice(b.id); }}
                      style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
                    >
                      Xem Hóa Đơn
                    </Button>
                    {b.status === 'CONFIRMED' && (
                      <Button
                        variant="danger"
                        onClick={() => handleCancelBooking(b.id)}
                        style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
                      >
                        Hủy Vé
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: TRANSPORT BOOKINGS */}
      {activeTab === 'transports' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>
              Vé máy bay & phương tiện của tôi ({myTransports.length})
            </h3>
            <Link to="/transports">
              <Button variant="outline" size="sm" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Plane size={15} /> Đặt thêm chuyến mới
              </Button>
            </Link>
          </div>

          {myTransports.length === 0 ? (
            <Card padding="3rem" style={{ textAlign: 'center', color: '#64748b' }}>
              <Plane size={44} style={{ color: '#cbd5e1', marginBottom: '1rem' }} />
              <p style={{ fontSize: '1.05rem', margin: '0 0 1rem' }}>Bạn chưa đặt vé máy bay hoặc phương tiện nào.</p>
              <Link to="/transports">
                <Button variant="primary">Khám Phá Vé Máy Bay & Phương Tiện</Button>
              </Link>
            </Card>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {myTransports.map((tb) => {
                const isFlight = tb.type === 'FLIGHT';
                const isTrain = tb.type === 'TRAIN';
                return (
                  <Card key={tb.id} padding="1.5rem" style={{ border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                          <span style={{
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            background: isFlight ? '#dbeafe' : isTrain ? '#dcfce7' : '#fef3c7',
                            color: isFlight ? '#1d4ed8' : isTrain ? '#15803d' : '#b45309',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            {isFlight ? <Plane size={14} /> : isTrain ? <Train size={14} /> : <Bus size={14} />}
                            {isFlight ? 'Vé Máy Bay' : isTrain ? 'Vé Tàu Hỏa' : 'Vé Xe Limousine'}
                          </span>
                          <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>
                            {tb.operator} ({tb.code})
                          </span>
                          <Badge variant="success">
                            {STATUS_LABELS[tb.status] || tb.status}
                          </Badge>
                        </div>

                        {/* Route summary */}
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: '#1e293b', margin: '0.4rem 0' }}>
                          {tb.origin} ➔ {tb.destination}
                        </div>

                        <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.85rem', color: '#64748b', flexWrap: 'wrap' }}>
                          <span>Khởi hành: <strong>{tb.departure_time}</strong> (đến {tb.arrival_time})</span>
                          <span>Hành khách: <strong>{tb.passenger_name}</strong></span>
                          <span>Số ghế: <strong style={{ color: '#2563eb' }}>{tb.seat_number}</strong></span>
                          <span>Hạng: <strong>{tb.cabin_class}</strong></span>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Tổng tiền vé:</span>
                        <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#2563eb' }}>
                          {formatCurrency(tb.total_price)}
                        </div>
                        <small style={{ color: '#94a3b8' }}>Ngày xuất vé: {formatDate(tb.booking_date)}</small>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HOTEL BOOKINGS */}
      {activeTab === 'hotels' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>
              Đơn đặt phòng khách sạn ({myHotels.length})
            </h3>
            <Link to="/hotels">
              <Button variant="outline" size="sm" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Building2 size={15} /> Đặt thêm khách sạn
              </Button>
            </Link>
          </div>

          {myHotels.length === 0 ? (
            <Card padding="3rem" style={{ textAlign: 'center', color: '#64748b' }}>
              <Building2 size={44} style={{ color: '#cbd5e1', marginBottom: '1rem' }} />
              <p style={{ fontSize: '1.05rem', margin: '0 0 1rem' }}>Bạn chưa đặt phòng khách sạn nào.</p>
              <Link to="/hotels">
                <Button variant="primary">Khám Phá Khách Sạn & Resort</Button>
              </Link>
            </Card>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {myHotels.map((hb) => (
                <Card key={hb.id} padding="1.4rem" style={{ border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>
                          Đơn phòng #{hb.id}
                        </span>
                        <Badge variant={hb.status === 'CONFIRMED' || hb.status === 'COMPLETED' ? 'success' : hb.status === 'PENDING' ? 'warning' : 'danger'}>
                          {STATUS_LABELS[hb.status] || hb.status}
                        </Badge>
                        <span style={{ fontSize: '0.78rem', color: '#f59e0b', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                          <Star size={13} fill="#f59e0b" /> {hb.stars} Sao
                        </span>
                      </div>

                      <h4 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#1e293b', margin: '0 0 0.3rem' }}>
                        {hb.hotel_name} — {hb.city}
                      </h4>
                      <div style={{ fontSize: '0.85rem', color: '#64748b', display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                        <span>Loại phòng: <strong>{hb.room_name || hb.room_type}</strong></span>
                        <span>Số khách: <strong>{hb.guests || 2} người</strong></span>
                        <span>Nhận phòng: <strong>{hb.check_in}</strong></span>
                        <span>Trả phòng: <strong>{hb.check_out}</strong></span>
                        <span><strong>{hb.nights} đêm</strong> • <strong>{hb.rooms} phòng</strong></span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                        Khách: <strong>{hb.guest_name}</strong>
                        {hb.payment_method === 'QR' ? ` • VietQR (${hb.payment_code || `VTH${hb.id}`})` : ` • Thẻ: ${hb.credit_card}`}
                      </div>
                      <small style={{ color: '#94a3b8' }}>Ngày đặt: {formatDate(hb.booking_date)}</small>
                    </div>

                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                      <div>
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Tổng thanh toán:</span>
                        <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#e11d48' }}>
                          {formatCurrency(hb.total_price)}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {hb.status === 'PENDING' && (
                          <Button
                            variant="primary"
                            onClick={() => handleOpenHotelQrPayment(hb.id)}
                            style={{ padding: '0.45rem 0.9rem', fontSize: '0.84rem', background: '#059669' }}
                          >
                            <QrCode size={15} /> Thanh Toán QR
                          </Button>
                        )}
                        {(hb.status === 'PENDING' || hb.status === 'CONFIRMED') && (
                          <Button
                            variant="danger"
                            onClick={() => handleCancelHotelBooking(hb.id)}
                            style={{ padding: '0.45rem 0.9rem', fontSize: '0.84rem' }}
                          >
                            Hủy Phòng
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeQrPayment && (
        <QrPaymentModal
          payment={activeQrPayment}
          orderLabel={activeQrType === 'HOTEL' ? 'Đơn đặt phòng' : 'Đơn đặt tour'}
          fetchPaymentInfo={activeQrType === 'HOTEL' ? hotelService.getPaymentInfo : bookingService.getPaymentInfo}
          onClose={() => {
            setActiveQrPayment(null);
            loadMyBookings();
            loadMyHotels();
          }}
          onSuccess={() => {
            setActionMsg(
              `✅ Thanh toán QR thành công! ${activeQrType === 'HOTEL' ? 'Đơn phòng' : 'Vé'} #${activeQrPayment.bookingId} đã được SePay xác nhận.`
            );
            loadMyBookings();
            loadMyHotels();
          }}
        />
      )}
    </div>
  );
};

export default BookingListPage;
