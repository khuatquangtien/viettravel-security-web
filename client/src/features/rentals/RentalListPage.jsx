import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bike, RefreshCw, MapPin, CalendarDays, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { rentalService } from './rentalService';
import { VEHICLE_TYPES, VEHICLE_GROUPS, STATUS_META, formatDay, ymdFromToday, countDays } from './rentalConstants';
import { formatCurrency } from '../../utils/formatters';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

const fieldStyle = { width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem' };
const labelStyle = { display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' };

const RentalListPage = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('vehicles'); // 'vehicles' | 'mine'
  const [vehicles, setVehicles] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null); // { ok: boolean, text: string }

  const [group, setGroup] = useState('ALL'); // ALL | BIKE (xe đạp) | MOTO (xe máy)
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState(ymdFromToday(1));
  const [endDate, setEndDate] = useState(ymdFromToday(2));
  const [quantities, setQuantities] = useState({});
  const [busyId, setBusyId] = useState(null);

  const days = countDays(startDate, endDate);
  const datesValid = days > 0 && days <= 30 && startDate >= ymdFromToday(0);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const params = datesValid ? { startDate, endDate } : {};
      const res = await rentalService.getVehicles(params);
      setVehicles(res.data || []);
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, datesValid]);

  const loadMine = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await rentalService.getMyBookings();
      setMyBookings(res.data || []);
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    }
  }, [isAuthenticated]);

  useEffect(() => { loadVehicles(); }, [loadVehicles]);
  useEffect(() => { loadMine(); }, [loadMine]);

  const locations = [...new Set(vehicles.map((v) => v.location))].sort();
  const activeGroup = VEHICLE_GROUPS.find((g) => g.key === group);
  const shown = vehicles.filter((v) => (!activeGroup.types || activeGroup.types.includes(v.type)) && (!location || v.location === location));

  const handleRent = async (vehicle) => {
    if (!isAuthenticated) {
      if (window.confirm('Bạn cần đăng nhập để thuê xe. Chuyển đến trang Đăng nhập ngay?')) navigate('/login');
      return;
    }
    if (!datesValid) {
      setMessage({ ok: false, text: 'Vui lòng chọn ngày nhận và ngày trả hợp lệ (tối đa 30 ngày, không ở quá khứ).' });
      return;
    }
    setBusyId(vehicle.id);
    setMessage(null);
    try {
      const qty = Number(quantities[vehicle.id] || 1);
      const res = await rentalService.book({ vehicleId: vehicle.id, quantity: qty, startDate, endDate });
      setMessage({ ok: true, text: `${res.message} Mã đơn #${res.data.id}, tổng ${formatCurrency(res.data.total_amount)}.` });
      loadVehicles();
      loadMine();
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm(`Hủy đơn thuê xe #${id}?`)) return;
    setMessage(null);
    try {
      const res = await rentalService.cancel(id);
      setMessage({ ok: true, text: res.message });
      loadMine();
      loadVehicles();
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    }
  };

  const tabButton = (key, label) => (
    <button
      type="button"
      onClick={() => setTab(key)}
      style={{
        padding: '8px 18px', borderRadius: '10px', cursor: 'pointer', fontSize: '0.9rem',
        border: tab === key ? '2px solid #10b981' : '1px solid #e2e8f0',
        background: tab === key ? '#ecfdf5' : '#ffffff',
        color: tab === key ? '#047857' : '#64748b', fontWeight: tab === key ? 700 : 500,
      }}
    >
      {label}
    </button>
  );

  const heroBgImage =
    vehicles.find((v) => v.image_url)?.image_url ||
    'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=1200&auto=format&fit=crop';

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
      <div style={{
        backgroundImage: `linear-gradient(90deg, rgba(15, 23, 42, 0.8) 0%, rgba(15, 23, 42, 0.52) 55%, rgba(15, 23, 42, 0.22) 100%), url("${heroBgImage}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        borderRadius: '20px',
        padding: '2.5rem 2rem', color: '#ffffff', marginBottom: '2rem',
        boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
      }}>
        <span style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 12px', borderRadius: '20px', fontSize: '0.82rem', fontWeight: 600 }}>
          🚲 Dịch vụ đi kèm chuyến du lịch
        </span>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, margin: '0.75rem 0 0.5rem' }}>Thuê Xe Đạp & Xe Máy</h1>
        <p style={{ margin: 0, opacity: 0.95 }}>Chọn ngày nhận – trả xe, xem ngay số xe còn trống và đặt thuê chỉ trong vài giây.</p>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
        {tabButton('vehicles', 'Xe cho thuê')}
        {isAuthenticated && tabButton('mine', `Đơn thuê của tôi (${myBookings.length})`)}
      </div>

      {message && (
        <div style={{
          padding: '0.8rem 1rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.9rem',
          background: message.ok ? '#dcfce7' : '#fee2e2', color: message.ok ? '#166534' : '#991b1b',
          border: `1px solid ${message.ok ? '#86efac' : '#fca5a5'}`,
        }}>
          {message.ok ? '✅' : '❌'} {message.text}
        </div>
      )}

      {tab === 'vehicles' && (
        <>
          <Card padding="1.5rem" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
              {VEHICLE_GROUPS.map((cfg) => (
                <button
                  key={cfg.key} type="button" onClick={() => setGroup(cfg.key)}
                  style={{
                    padding: '7px 14px', borderRadius: '10px', cursor: 'pointer', fontSize: '0.88rem',
                    border: group === cfg.key ? `2px solid ${cfg.color}` : '1px solid #e2e8f0',
                    background: '#ffffff', color: group === cfg.key ? cfg.color : '#64748b', fontWeight: group === cfg.key ? 700 : 500,
                  }}
                >
                  {cfg.key === 'ALL' ? 'Tất cả loại xe' : cfg.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>Nơi nhận xe</label>
                <select value={location} onChange={(e) => setLocation(e.target.value)} style={fieldStyle}>
                  <option value="">Tất cả địa điểm</option>
                  {locations.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Ngày nhận xe</label>
                <input type="date" min={ymdFromToday(0)} value={startDate} onChange={(e) => setStartDate(e.target.value)} style={fieldStyle} />
              </div>
              <div>
                <label style={labelStyle}>Ngày trả xe</label>
                <input type="date" min={startDate || ymdFromToday(0)} value={endDate} onChange={(e) => setEndDate(e.target.value)} style={fieldStyle} />
              </div>
            </div>
            <p style={{ margin: '0.9rem 0 0', fontSize: '0.85rem', color: datesValid ? '#047857' : '#b91c1c' }}>
              <CalendarDays size={14} style={{ verticalAlign: '-2px' }} />{' '}
              {datesValid ? `Thuê ${days} ngày (${formatDay(startDate)} → ${formatDay(endDate)})` : 'Chọn ngày hợp lệ (tối đa 30 ngày) để xem số xe còn trống.'}
            </p>
          </Card>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
              <RefreshCw size={36} className="spin" style={{ color: '#047857' }} />
            </div>
          ) : shown.length === 0 ? (
            <Card padding="3rem" style={{ textAlign: 'center', color: '#64748b' }}>Không có xe phù hợp với bộ lọc.</Card>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '1.25rem' }}>
              {shown.map((v) => {
                const meta = VEHICLE_TYPES[v.type] || VEHICLE_TYPES.BICYCLE;
                const available = v.available;
                const soldOut = datesValid && available <= 0;
                const maxQty = datesValid ? Math.max(1, Math.min(10, available)) : 10;
                return (
                  <Card key={v.id} padding="0" style={{ overflow: 'hidden' }}>
                    {v.image_url ? (
                      <img src={v.image_url} alt={v.name} style={{ width: '100%', height: '160px', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9' }}>
                        <meta.icon size={44} color={meta.color} style={{ opacity: 0.45 }} />
                      </div>
                    )}
                    <div style={{ padding: '1rem 1.1rem 1.1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                        <Badge variant="info" style={{ color: meta.color }}>{meta.label}</Badge>
                        <span style={{ fontSize: '0.82rem', color: '#64748b' }}><MapPin size={13} style={{ verticalAlign: '-2px' }} /> {v.location}</span>
                      </div>
                      <strong style={{ fontSize: '1.05rem', color: '#0f172a' }}>{v.name}</strong>
                      <p style={{ fontSize: '0.84rem', color: '#64748b', margin: '0.35rem 0 0.4rem', minHeight: '2.6em' }}>{v.description}</p>
                      {v.provider_name && <p style={{ fontSize: '0.78rem', color: '#047857', margin: '0 0 0.6rem' }}>🏪 Cung cấp bởi {v.provider_name}</p>}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.7rem' }}>
                        <span style={{ fontSize: '1.2rem', fontWeight: 800, color: '#047857' }}>{formatCurrency(v.price_per_day)}<small style={{ fontWeight: 500, color: '#64748b' }}> /ngày</small></span>
                        <span style={{ fontSize: '0.82rem', color: soldOut ? '#b91c1c' : '#475569' }}>
                          {datesValid ? (soldOut ? 'Hết xe' : `Còn ${available}/${v.quantity} xe`) : `Tổng ${v.quantity} xe`}
                        </span>
                      </div>

                      {datesValid && !soldOut && (
                        <p style={{ margin: '0 0 0.7rem', fontSize: '0.84rem', color: '#334155' }}>
                          Tạm tính: <strong>{formatCurrency(v.price_per_day * Number(quantities[v.id] || 1) * days)}</strong>
                        </p>
                      )}

                      <div style={{ display: 'flex', gap: '0.6rem' }}>
                        <select
                          value={quantities[v.id] || 1}
                          onChange={(e) => setQuantities({ ...quantities, [v.id]: e.target.value })}
                          disabled={soldOut}
                          style={{ ...fieldStyle, width: '84px' }}
                          aria-label="Số lượng xe"
                        >
                          {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} xe</option>)}
                        </select>
                        <Button onClick={() => handleRent(v)} disabled={soldOut} loading={busyId === v.id} icon={Bike} style={{ flex: 1 }}>
                          Thuê xe
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'mine' && (
        myBookings.length === 0 ? (
          <Card padding="3rem" style={{ textAlign: 'center', color: '#64748b' }}>Bạn chưa có đơn thuê xe nào.</Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {myBookings.map((b) => {
              const st = STATUS_META[b.status] || STATUS_META.PENDING;
              const cancellable = b.status === 'PENDING' || b.status === 'CONFIRMED';
              return (
                <Card key={b.id} padding="1.1rem 1.25rem">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '0.3rem' }}>
                        <strong>#{b.id} · {b.vehicle_name}</strong>
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </div>
                      <div style={{ fontSize: '0.86rem', color: '#64748b' }}>
                        {b.quantity} xe · {b.total_days} ngày · {formatDay(b.start_date)} → {formatDay(b.end_date)} · Nhận tại {b.location}
                      </div>
                      {b.tour_title && (
                        <div style={{ fontSize: '0.84rem', color: '#047857', marginTop: '0.2rem' }}>🧳 Đặt kèm tour: {b.tour_title}</div>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <strong style={{ color: '#047857', fontSize: '1.1rem' }}>{formatCurrency(b.total_amount)}</strong>
                      {cancellable && <Button variant="outline" icon={XCircle} onClick={() => handleCancel(b.id)}>Hủy đơn</Button>}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};

export default RentalListPage;
