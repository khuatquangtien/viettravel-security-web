import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bike, CalendarDays, MapPin, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { rentalService } from './rentalService';
import { VEHICLE_TYPES, VEHICLE_GROUPS, formatDay, ymdFromToday, countDays } from './rentalConstants';
import { formatCurrency } from '../../utils/formatters';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

const fieldStyle = { padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.88rem' };

/**
 * Khối "Thuê xe tại điểm đến" hiển thị trên trang chi tiết tour.
 * Chỉ liệt kê xe nhận tại đúng điểm đến của tour; đơn thuê được gắn với tour này (tourId).
 */
const TourRentalAddon = ({ tour, selectedRental = null, onSelectRental = null }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(ymdFromToday(1));
  const [endDate, setEndDate] = useState(ymdFromToday(3));
  const [quantities, setQuantities] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [group, setGroup] = useState('ALL');
  const [message, setMessage] = useState(null); // { ok, text }

  const days = countDays(startDate, endDate);
  const datesValid = days > 0 && days <= 30 && startDate >= ymdFromToday(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { location: tour.destination, ...(datesValid ? { startDate, endDate } : {}) };
      const res = await rentalService.getVehicles(params);
      setVehicles(res.data || []);
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    } finally {
      setLoading(false);
    }
  }, [tour.destination, startDate, endDate, datesValid]);

  useEffect(() => { load(); }, [load]);

  const activeGroup = VEHICLE_GROUPS.find((g) => g.key === group);
  const shown = vehicles.filter((v) => !activeGroup.types || activeGroup.types.includes(v.type));

  const handleRent = async (v) => {
    if (!datesValid) {
      setMessage({ ok: false, text: 'Vui lòng chọn ngày nhận và ngày trả hợp lệ (tối đa 30 ngày, không ở quá khứ).' });
      return;
    }
    if (onSelectRental) {
      const qty = Number(quantities[v.id] || 1);
      if (selectedRental?.vehicleId === v.id) {
        onSelectRental(null);
      } else {
        onSelectRental({
          vehicleId: v.id,
          name: v.name,
          quantity: qty,
          startDate,
          endDate,
          days,
          totalPrice: v.price_per_day * qty * days,
        });
      }
      setMessage(null);
      return;
    }
    if (!isAuthenticated) {
      if (window.confirm('Bạn cần đăng nhập để thuê xe. Chuyển đến trang Đăng nhập ngay?')) navigate('/login');
      return;
    }
    setBusyId(v.id);
    setMessage(null);
    try {
      const res = await rentalService.book({
        vehicleId: v.id, quantity: Number(quantities[v.id] || 1), startDate, endDate, tourId: tour.id,
      });
      setMessage({ ok: true, text: `Đã đặt xe kèm tour! Mã đơn #${res.data.id}, tổng ${formatCurrency(res.data.total_amount)}.`, link: true });
      load();
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card padding="1.5rem" style={{ marginBottom: '2rem' }}>
      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
        <Bike size={20} /> Thuê xe tại {tour.destination}
      </h3>
      <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '0 0 1rem' }}>
        Chủ động di chuyển trong chuyến đi: chọn ngày nhận – trả xe rồi đặt cùng tour này.
      </p>

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.5rem' }}>
        <label style={{ fontSize: '0.85rem', color: '#475569' }}>
          Nhận xe{' '}
          <input type="date" min={ymdFromToday(0)} value={startDate} onChange={(e) => setStartDate(e.target.value)} style={fieldStyle} />
        </label>
        <label style={{ fontSize: '0.85rem', color: '#475569' }}>
          Trả xe{' '}
          <input type="date" min={startDate || ymdFromToday(0)} value={endDate} onChange={(e) => setEndDate(e.target.value)} style={fieldStyle} />
        </label>
      </div>
      <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: datesValid ? '#047857' : '#b91c1c' }}>
        <CalendarDays size={14} style={{ verticalAlign: '-2px' }} />{' '}
        {datesValid ? `Thuê ${days} ngày (${formatDay(startDate)} → ${formatDay(endDate)})` : 'Chọn ngày hợp lệ (tối đa 30 ngày) để xem số xe còn trống.'}
      </p>

      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {VEHICLE_GROUPS.map((g) => (
          <button
            key={g.key} type="button" onClick={() => setGroup(g.key)}
            style={{
              padding: '5px 12px', borderRadius: '16px', cursor: 'pointer', fontSize: '0.84rem',
              border: group === g.key ? '2px solid #047857' : '1px solid #e2e8f0', background: '#ffffff',
              color: group === g.key ? '#047857' : '#64748b', fontWeight: group === g.key ? 700 : 500,
            }}
          >
            {g.label}
          </button>
        ))}
      </div>

      {message && (
        <div style={{
          padding: '0.7rem 0.9rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.86rem',
          background: message.ok ? '#dcfce7' : '#fee2e2', color: message.ok ? '#166534' : '#991b1b',
        }}>
          {message.ok ? '✅' : '❌'} {message.text}{' '}
          {message.link && <Link to="/rentals" style={{ color: '#166534', fontWeight: 700 }}>Xem đơn thuê xe</Link>}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '1.5rem' }}><RefreshCw size={24} className="spin" style={{ color: '#047857' }} /></div>
      ) : shown.length === 0 ? (
        <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>Hiện chưa có {group === 'ALL' ? 'xe' : activeGroup.label.toLowerCase()} cho thuê tại {tour.destination}.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {shown.map((v) => {
            const meta = VEHICLE_TYPES[v.type] || VEHICLE_TYPES.BICYCLE;
            const soldOut = datesValid && v.available <= 0;
            const maxQty = datesValid ? Math.max(1, Math.min(10, v.available)) : 10;
            const qty = Number(quantities[v.id] || 1);
            const isSelected = selectedRental?.vehicleId === v.id;
            return (
              <div key={v.id} style={{ display: 'flex', gap: '0.9rem', alignItems: 'center', flexWrap: 'wrap', padding: '0.75rem', background: isSelected ? '#ecfdf5' : '#f8fafc', border: isSelected ? '2px solid #059669' : '1px solid #f1f5f9', borderRadius: '10px' }}>
                {v.image_url ? (
                  <img src={v.image_url} alt={v.name} style={{ width: 72, height: 56, objectFit: 'cover', borderRadius: 8 }} />
                ) : (
                  <div style={{ width: 72, height: 56, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e2e8f0' }}>
                    <meta.icon size={26} color={meta.color} style={{ opacity: 0.5 }} />
                  </div>
                )}
                <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.95rem' }}>{v.name}</strong>
                    <Badge variant="info" style={{ color: meta.color }}>{meta.label}</Badge>
                    {v.provider_name && <span style={{ fontSize: '0.78rem', color: '#047857' }}>🏪 {v.provider_name}</span>}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.2rem' }}>
                    <MapPin size={12} style={{ verticalAlign: '-1px' }} /> {formatCurrency(v.price_per_day)}/ngày ·{' '}
                    <span style={{ color: soldOut ? '#b91c1c' : '#64748b' }}>
                      {datesValid ? (soldOut ? 'Hết xe' : `Còn ${v.available} xe`) : `Tổng ${v.quantity} xe`}
                    </span>
                    {datesValid && !soldOut && <> · Tạm tính <strong style={{ color: '#047857' }}>{formatCurrency(v.price_per_day * qty * days)}</strong></>}
                  </div>
                </div>
                <select
                  value={quantities[v.id] || 1}
                  onChange={(e) => {
                    const nextQty = Number(e.target.value);
                    setQuantities({ ...quantities, [v.id]: nextQty });
                    if (onSelectRental && isSelected && datesValid) {
                      onSelectRental({
                        vehicleId: v.id,
                        name: v.name,
                        quantity: nextQty,
                        startDate,
                        endDate,
                        days,
                        totalPrice: v.price_per_day * nextQty * days,
                      });
                    }
                  }}
                  disabled={soldOut}
                  style={{ ...fieldStyle, width: 78 }}
                  aria-label="Số lượng xe"
                >
                  {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} xe</option>)}
                </select>
                <Button onClick={() => handleRent(v)} disabled={soldOut} loading={busyId === v.id} variant={isSelected ? 'outline' : 'primary'} icon={Bike}>
                  {onSelectRental ? (isSelected ? '✓ Đã chọn' : 'Chọn kèm tour') : 'Thuê kèm tour'}
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};

export default TourRentalAddon;
