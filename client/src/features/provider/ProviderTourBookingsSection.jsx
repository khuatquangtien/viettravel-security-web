import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, RefreshCw, Ticket, Phone, Mail, Calendar, Search } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { ENDPOINTS } from '../../api/endpoints';

const STATUS_BADGES = {
  CONFIRMED: { label: 'Đã xác nhận', bg: '#dcfce7', color: '#15803d' },
  PENDING: { label: 'Chờ thanh toán', bg: '#fef3c7', color: '#b45309' },
  CANCELLED: { label: 'Đã hủy', bg: '#fee2e2', color: '#b91c1c' },
};

export default function ProviderTourBookingsSection() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [keyword, setKeyword] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get(ENDPOINTS.BOOKINGS.PROVIDER_BOOKINGS);
      if (res.success && res.data) {
        setBookings(res.data.bookings || []);
      }
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách đơn đặt tour.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleUpdateStatus = async (bookingId, status) => {
    setUpdatingId(bookingId);
    setError('');
    try {
      await axiosClient.patch(ENDPOINTS.BOOKINGS.UPDATE_STATUS(bookingId), { status });
      await loadBookings();
    } catch (err) {
      setError(err?.message || 'Cập nhật trạng thái thất bại.');
    } finally {
      setUpdatingId(null);
    }
  };

  const totalCount = bookings.length;
  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;
  const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED').length;

  return (
    <div>
      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '1rem' }}>
          <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Tổng đơn đặt tour</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{totalCount}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '1rem' }}>
          <div style={{ fontSize: '0.85rem', color: '#15803d' }}>Đã xác nhận</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#15803d', marginTop: 4 }}>{confirmedCount}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '1rem' }}>
          <div style={{ fontSize: '0.85rem', color: '#b45309' }}>Chờ thanh toán</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b45309', marginTop: 4 }}>{pendingCount}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '1rem' }}>
          <div style={{ fontSize: '0.85rem', color: '#b91c1c' }}>Đã hủy</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b91c1c', marginTop: 4 }}>{cancelledCount}</div>
        </div>
      </div>

      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Ticket size={20} color="#0284c7" /> Danh sách khách đã đặt tour của bạn
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã vé, tên tour, khách hàng..."
              style={{ padding: '0.45rem 0.75rem 0.45rem 2rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem', width: 250 }}
            />
          </div>
          <button
          type="button"
          onClick={loadBookings}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '0.45rem 0.9rem',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            background: '#fff',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '0.875rem',
          }}
        >
          <RefreshCw size={15} /> Làm mới
        </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#b91c1c', padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>Đang tải danh sách đơn đặt tour...</div>
      ) : bookings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, color: '#64748b' }}>
          Chưa có khách hàng nào đặt tour của bạn.
        </div>
      ) : (
        <div style={{ overflowX: 'auto', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '0.85rem 1rem' }}>Mã vé</th>
                <th style={{ padding: '0.85rem 1rem' }}>Tour</th>
                <th style={{ padding: '0.85rem 1rem' }}>Khách hàng</th>
                <th style={{ padding: '0.85rem 1rem' }}>Thanh toán</th>
                <th style={{ padding: '0.85rem 1rem' }}>Trạng thái</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {bookings
                .filter((b) => {
                  const q = keyword.trim().toLowerCase();
                  if (!q) return true;
                  return [b.id, b.tour_title, b.destination, b.customer_name, b.customer_phone, b.customer_email, b.payment_code]
                    .some((v) => String(v || '').toLowerCase().includes(q));
                })
                .map((b) => {
                const badge = STATUS_BADGES[b.status] || { label: b.status, bg: '#e2e8f0', color: '#334155' };
                return (
                  <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0284c7' }}>
                      #{b.id}
                      {b.booking_date && (
                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 400, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          <Calendar size={12} /> {new Date(b.booking_date).toLocaleDateString('vi-VN')}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{b.tour_title}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{b.destination}</div>
                      {b.notes && <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 4 }}>Ghi chú: {b.notes}</div>}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ fontWeight: 600 }}>{b.customer_name}</div>
                      {b.customer_phone && (
                        <div style={{ fontSize: '0.8rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Phone size={12} /> {b.customer_phone}
                        </div>
                      )}
                      {b.customer_email && (
                        <div style={{ fontSize: '0.8rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Mail size={12} /> {b.customer_email}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>
                        {Number(b.price || 0).toLocaleString('vi-VN')} đ
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        {b.payment_method === 'QR' ? `VietQR (${b.payment_code || ''})` : 'Thẻ thanh toán'}
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.25rem 0.65rem',
                          borderRadius: 999,
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          background: badge.bg,
                          color: badge.color,
                        }}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {b.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={updatingId === b.id}
                          onClick={() => handleUpdateStatus(b.id, 'CONFIRMED')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '0.35rem 0.7rem',
                            borderRadius: 6,
                            border: 'none',
                            background: '#16a34a',
                            color: '#fff',
                            fontWeight: 600,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            marginRight: 6,
                          }}
                        >
                          <CheckCircle2 size={14} /> Xác nhận
                        </button>
                      )}
                      {b.status !== 'CANCELLED' && (
                        <button
                          type="button"
                          disabled={updatingId === b.id}
                          onClick={() => handleUpdateStatus(b.id, 'CANCELLED')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '0.35rem 0.7rem',
                            borderRadius: 6,
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            color: '#dc2626',
                            fontWeight: 600,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                          }}
                        >
                          <XCircle size={14} /> Hủy đơn
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
