import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { transportService } from './transportService';
import TransportBookingModal from './TransportBookingModal';
import { formatCurrency } from '../../utils/formatters';
import {
  Plane,
  Train,
  Bus,
  Search,
  Filter,
  ArrowRight,
  ShieldCheck,
  Clock,
  Armchair,
  CheckCircle,
  Tag,
  RefreshCw
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

const TYPE_CONFIG = {
  ALL: { label: 'Tất cả phương tiện', icon: null, color: '#2563eb' },
  FLIGHT: { label: 'Vé Máy Bay', icon: Plane, color: '#2563eb' },
  TRAIN: { label: 'Tàu Hỏa', icon: Train, color: '#10b981' },
  COACH: { label: 'Xe Limousine VIP', icon: Bus, color: '#f59e0b' }
};

const TransportListPage = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [transports, setTransports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('ALL');
  const [originSearch, setOriginSearch] = useState(searchParams.get('origin') || '');
  const [destSearch, setDestSearch] = useState(searchParams.get('destination') || '');
  const [bookingTransport, setBookingTransport] = useState(null);

  const fetchTransports = async () => {
    setLoading(true);
    try {
      const res = await transportService.getTransports({
        type: selectedType === 'ALL' ? undefined : selectedType,
        origin: originSearch || undefined,
        destination: destSearch || undefined
      });
      setTransports(res.data || []);
    } catch (err) {
      console.error('Failed to fetch transports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransports();
  }, [selectedType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTransports();
  };

  const handleBookingClick = (transport) => {
    if (!isAuthenticated) {
      if (window.confirm('Bạn cần đăng nhập để đặt vé. Chuyển đến trang Đăng nhập ngay?')) {
        navigate('/login');
      }
      return;
    }
    setBookingTransport(transport);
  };

  const heroBgImage =
    transports.find((t) => t.image_url)?.image_url ||
    'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=1200&auto=format&fit=crop';

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
      {/* 1. Header Hero */}
      <div style={{
        backgroundImage: `linear-gradient(90deg, rgba(15, 23, 42, 0.8) 0%, rgba(15, 23, 42, 0.52) 55%, rgba(15, 23, 42, 0.22) 100%), url("${heroBgImage}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        borderRadius: '20px',
        padding: '2.5rem 2rem',
        color: '#ffffff',
        marginBottom: '2rem',
        boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '750px' }}>
          <span style={{
            background: 'rgba(255, 255, 255, 0.2)',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '0.82rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            ✈️ Dịch vụ Lữ hành & Vé trực tuyến
          </span>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: '0.75rem', marginBottom: '0.5rem', lineHeight: 1.2 }}>
            Vé Máy Bay & Phương Tiện Di Chuyển
          </h1>
          <p style={{ fontSize: '1rem', color: '#e0f2fe', margin: 0, opacity: 0.95 }}>
            Đặt vé máy bay Vietnam Airlines, Vietjet, Bamboo; Tàu hỏa Bắc Nam và Xe Limousine VIP với giá minh bạch, xuất vé điện tử tức thì.
          </p>
        </div>
      </div>

      {/* 2. Filter & Search Box */}
      <Card padding="1.5rem" style={{ marginBottom: '2rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
        {/* Type Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem' }}>
          {Object.entries(TYPE_CONFIG).map(([key, cfg]) => {
            const Icon = cfg.icon;
            const isSelected = selectedType === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedType(key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  border: isSelected ? `2px solid ${cfg.color}` : '1px solid #e2e8f0',
                  background: isSelected ? (key === 'ALL' ? '#eff6ff' : '#f8fafc') : '#ffffff',
                  color: isSelected ? cfg.color : '#64748b',
                  fontWeight: isSelected ? 700 : 500,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                {Icon && <Icon size={16} />}
                <span>{cfg.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search Inputs Form */}
        <form onSubmit={handleSearchSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr)) 120px', gap: '1rem', alignItems: 'flex-end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              Nơi khởi hành (Điểm đi)
            </label>
            <input
              type="text"
              placeholder="VD: Hà Nội, Sài Gòn, Đà Nẵng..."
              value={originSearch}
              onChange={(e) => setOriginSearch(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              Điểm đến (Nơi đến)
            </label>
            <input
              type="text"
              placeholder="VD: Phú Quốc, Đà Lạt, Nha Trang..."
              value={destSearch}
              onChange={(e) => setDestSearch(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <Button type="submit" style={{ width: '100%', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
              <Search size={16} /> Tìm vé
            </Button>
          </div>
        </form>
      </Card>

      {/* 3. Results Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
          Danh sách chuyến đi ({transports.length} chuyến khả dụng)
        </h3>
        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
          Cập nhật trực tiếp từ kho vé hệ thống
        </span>
      </div>

      {/* 4. Transport Cards List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <RefreshCw size={36} className="spin" style={{ color: '#2563eb', marginBottom: '1rem' }} />
          <p style={{ color: '#64748b' }}>Đang tra cứu các chuyến bay và phương tiện phù hợp...</p>
        </div>
      ) : transports.length === 0 ? (
        <Card padding="3rem" style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '1.1rem', color: '#64748b' }}>Không tìm thấy chuyến đi nào phù hợp với bộ lọc tìm kiếm.</p>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedType('ALL');
              setOriginSearch('');
              setDestSearch('');
              fetchTransports();
            }}
          >
            Xóa bộ lọc & xem tất cả
          </Button>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {transports.map((item) => {
            const isFlight = item.type === 'FLIGHT';
            const isTrain = item.type === 'TRAIN';

            return (
              <Card key={item.id} padding="1.25rem" style={{ transition: 'box-shadow 0.2s', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr)) 180px', gap: '1.5rem', alignItems: 'center' }}>
                  {/* Left Column: Operator & Flight Info */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                      <span style={{
                        padding: '4px 10px',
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
                        {isFlight ? 'Vé Máy Bay' : isTrain ? 'Tàu Hỏa' : 'Xe Limousine'}
                      </span>
                      <strong style={{ fontSize: '1.05rem', color: '#0f172a' }}>{item.operator}</strong>
                      <span style={{ fontSize: '0.85rem', color: '#64748b', background: '#f1f5f9', padding: '2px 8px', borderRadius: '4px' }}>
                        {item.code}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.82rem', color: '#64748b', display: 'flex', gap: '1rem', marginTop: '0.4rem' }}>
                      <span>Hạng: <strong>{item.cabin_class}</strong></span>
                      <span>• Còn: <strong style={{ color: '#10b981' }}>{item.available_seats} chỗ</strong></span>
                    </div>
                  </div>

                  {/* Middle Column: Timeline Schedule */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px' }}>
                    <div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>{item.departure_time}</div>
                      <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>{item.origin}</div>
                    </div>

                    <div style={{ textAlign: 'center', padding: '0 1rem' }}>
                      <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block', marginBottom: '2px' }}>{item.duration}</span>
                      <div style={{ width: '80px', height: '2px', background: '#cbd5e1', position: 'relative' }}>
                        <div style={{ position: 'absolute', top: '-6px', right: '32px', color: '#2563eb' }}>
                          {isFlight ? <Plane size={14} /> : <ArrowRight size={14} />}
                        </div>
                      </div>
                      <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>Chuyến thẳng</span>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>{item.arrival_time}</div>
                      <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>{item.destination}</div>
                    </div>
                  </div>

                  {/* Right Column: Price & Book Button */}
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#2563eb', marginBottom: '0.4rem' }}>
                      {formatCurrency(item.price)}
                    </div>
                    <Button onClick={() => handleBookingClick(item)} style={{ width: '100%', fontSize: '0.88rem' }}>
                      Đặt Vé Ngay
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {bookingTransport && (
        <TransportBookingModal
          transport={bookingTransport}
          onClose={() => setBookingTransport(null)}
          onSuccess={() => {
            fetchTransports();
          }}
        />
      )}
    </div>
  );
};

export default TransportListPage;
