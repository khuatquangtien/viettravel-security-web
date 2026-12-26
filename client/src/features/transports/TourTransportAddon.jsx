import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plane, Train, Bus, Ticket, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { transportService } from './transportService';
import TransportBookingModal from './TransportBookingModal';
import { formatCurrency } from '../../utils/formatters';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

const TYPE_META = {
  FLIGHT: { label: 'Máy bay', icon: Plane, color: '#2563eb' },
  TRAIN: { label: 'Tàu hỏa', icon: Train, color: '#10b981' },
  COACH: { label: 'Xe khách', icon: Bus, color: '#f59e0b' },
};

/** Khối "Di chuyển đến <điểm đến>" trên trang chi tiết tour: chọn vé cộng gộp vào tổng tiền tour. */
const TourTransportAddon = ({ tour, selectedTransport = null, onSelectTransport = null }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [transports, setTransports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await transportService.getTransports({ tour_id: tour.id });
      setTransports(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [tour.id]);

  useEffect(() => { load(); }, [load]);

  const handleBook = (t) => {
    if (onSelectTransport) {
      onSelectTransport(selectedTransport?.id === t.id ? null : t);
      return;
    }
    if (!isAuthenticated) {
      if (window.confirm('Bạn cần đăng nhập để đặt vé. Chuyển đến trang Đăng nhập ngay?')) navigate('/login');
      return;
    }
    setBooking(t);
  };

  return (
    <>
    <Card padding="1.5rem" style={{ marginBottom: '2rem' }}>
      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
        <Ticket size={20} /> Di chuyển đến {tour.destination}
      </h3>
      <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '0 0 1rem' }}>
        Vé máy bay, tàu hỏa và xe khách đến điểm đến của tour này.
      </p>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '1.5rem' }}><RefreshCw size={24} className="spin" style={{ color: '#2563eb' }} /></div>
      ) : transports.length === 0 ? (
        <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>Chưa có chuyến di chuyển nào cho tour này.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {transports.map((t) => {
            const meta = TYPE_META[t.type] || TYPE_META.COACH;
            const Icon = meta.icon;
            const soldOut = t.available_seats <= 0;
            const isSelected = selectedTransport?.id === t.id;
            return (
              <div key={t.id} style={{ display: 'flex', gap: '0.9rem', alignItems: 'center', flexWrap: 'wrap', padding: '0.75rem', background: isSelected ? '#eff6ff' : '#f8fafc', border: isSelected ? '2px solid #2563eb' : '1px solid #f1f5f9', borderRadius: '10px' }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ffffff', border: `1px solid ${meta.color}33` }}>
                  <Icon size={20} color={meta.color} />
                </div>
                <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                  <div style={{ fontSize: '0.95rem' }}>
                    <strong>{t.operator}</strong> <span style={{ color: '#64748b' }}>· {t.code} · {meta.label}</span>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#334155', marginTop: '0.15rem' }}>
                    {t.origin} → {t.destination}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.15rem' }}>
                    {t.departure_time} – {t.arrival_time} ({t.duration}) · {t.cabin_class} ·{' '}
                    <span style={{ color: soldOut ? '#b91c1c' : '#64748b' }}>{soldOut ? 'Hết chỗ' : `Còn ${t.available_seats} chỗ`}</span>
                  </div>
                </div>
                <strong style={{ color: '#e11d48' }}>{formatCurrency(t.price)}</strong>
                <Button onClick={() => handleBook(t)} disabled={soldOut} variant={isSelected ? 'outline' : 'primary'} icon={Ticket}>
                  {onSelectTransport ? (isSelected ? '✓ Đã chọn' : 'Chọn kèm tour') : 'Đặt vé'}
                </Button>
              </div>
            );
          })}
        </div>
      )}

    </Card>
    {booking && (
      <TransportBookingModal
        transport={booking}
        onClose={() => setBooking(null)}
        onSuccess={load}
      />
    )}
    </>
  );
};

export default TourTransportAddon;
