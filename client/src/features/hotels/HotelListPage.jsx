import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { hotelService } from './hotelService';
import HotelBookingModal from './HotelBookingModal';
import { formatCurrency } from '../../utils/formatters';
import {
  Building2,
  MapPin,
  Star,
  Search,
  BedDouble,
  CheckCircle2,
  Sparkles,
  Users,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

const CITIES = ['ALL', 'Đà Lạt', 'Đà Nẵng', 'Phú Quốc', 'Sa Pa', 'Nha Trang', 'Hà Nội', 'Hội An', 'TP. Hồ Chí Minh'];
const STAR_FILTERS = [
  { value: 'ALL', label: 'Tất cả hạng sao' },
  { value: '5', label: '5 Sao' },
  { value: '4', label: '4 Sao' },
  { value: '3', label: '3 Sao' },
];

const GUEST_FILTERS = [
  { value: 'ALL', label: 'Tất cả sức chứa' },
  { value: '2', label: 'Phòng 2 người' },
  { value: '4', label: 'Phòng 4 người' },
  { value: '6', label: 'Phòng 6 người+' },
];

const HotelListPage = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const initialCity = searchParams.get('city') || 'ALL';

  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState(initialCity);
  const [selectedStars, setSelectedStars] = useState('ALL');
  const [selectedGuests, setSelectedGuests] = useState('ALL');
  const [searchKeyword, setSearchKeyword] = useState(initialSearch);
  const [bookingHotel, setBookingHotel] = useState(null);

  const fetchHotels = async () => {
    setLoading(true);
    try {
      const res = await hotelService.getHotels({
        city: selectedCity === 'ALL' ? undefined : selectedCity,
        stars: selectedStars === 'ALL' ? undefined : selectedStars,
        guests: selectedGuests === 'ALL' ? undefined : selectedGuests,
        search: searchKeyword.trim() || undefined,
      });
      setHotels(res.data?.hotels || []);
    } catch (err) {
      console.error('Failed to fetch hotels:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHotels();
  }, [selectedCity, selectedStars, selectedGuests]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchHotels();
  };

  const handleBookClick = (hotel) => {
    if (!isAuthenticated) {
      if (window.confirm('Bạn cần đăng nhập để đặt phòng khách sạn. Chuyển đến trang Đăng nhập ngay?')) {
        navigate('/login');
      }
      return;
    }
    setBookingHotel(hotel);
  };

  const heroBgImage =
    hotels.find((h) => h.image_url)?.image_url ||
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop';

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
      {/* Hero Banner */}
      <div
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(15, 23, 42, 0.8) 0%, rgba(15, 23, 42, 0.52) 55%, rgba(15, 23, 42, 0.22) 100%), url("${heroBgImage}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: 20,
          padding: '2.5rem 2rem',
          color: '#ffffff',
          marginBottom: '2rem',
          boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
        }}
      >
        <div style={{ maxWidth: 760 }}>
          <span
            style={{
              background: 'rgba(255, 255, 255, 0.18)',
              padding: '4px 12px',
              borderRadius: 20,
              fontSize: '0.82rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            🏨 Khách sạn & Khu nghỉ dưỡng chuẩn 4-5 sao
          </span>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, marginTop: '0.75rem', marginBottom: '0.5rem', lineHeight: 1.2 }}>
            Đặt Phòng Khách Sạn & Resort
          </h1>
          <p style={{ fontSize: '1rem', color: '#e0f2fe', margin: 0, opacity: 0.95 }}>
            Chọn không gian nghỉ dưỡng lý tưởng trên khắp Việt Nam. Thanh toán linh hoạt bằng Thẻ tín dụng hoặc chuyển khoản VietQR tự động.
          </p>
        </div>
      </div>

      {/* Filter & Search */}
      <Card padding="1.4rem" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {CITIES.map((city) => {
            const active = selectedCity === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => setSelectedCity(city)}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: 999,
                  border: active ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  background: active ? '#2563eb' : '#ffffff',
                  color: active ? '#ffffff' : '#334155',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {city === 'ALL' ? 'Tất cả địa điểm' : city}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 260px', position: 'relative' }}>
            <input
              type="text"
              className="input-field"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm tên khách sạn, loại phòng, địa chỉ..."
              style={{ width: '100%', padding: '0.65rem 1rem', borderRadius: 10, border: '1px solid #cbd5e1' }}
            />
          </div>

          <select
            value={selectedStars}
            onChange={(e) => setSelectedStars(e.target.value)}
            style={{
              padding: '0.65rem 1rem',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '0.9rem',
              fontWeight: 600,
              color: '#334155',
            }}
          >
            {STAR_FILTERS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={selectedGuests}
            onChange={(e) => setSelectedGuests(e.target.value)}
            style={{
              padding: '0.65rem 1rem',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '0.9rem',
              fontWeight: 600,
              color: '#334155',
            }}
          >
            {GUEST_FILTERS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>

          <Button type="submit" variant="primary" icon={Search}>
            Tìm kiếm
          </Button>
        </form>
      </Card>

      {/* Hotel Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
          Đang tải danh sách khách sạn...
        </div>
      ) : hotels.length === 0 ? (
        <Card padding="3rem" style={{ textAlign: 'center', color: '#64748b' }}>
          <Building2 size={44} style={{ margin: '0 auto 0.75rem', opacity: 0.45 }} />
          <p style={{ margin: 0, fontWeight: 600 }}>Không tìm thấy khách sạn phù hợp với bộ lọc hiện tại.</p>
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {hotels.map((hotel) => {
            const amenityList = (hotel.amenities || '')
              .split(',')
              .map((a) => a.trim())
              .filter(Boolean)
              .slice(0, 4);

            return (
              <Card
                key={hotel.id}
                padding="0"
                style={{
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ position: 'relative', height: 210, overflow: 'hidden', background: '#e2e8f0' }}>
                    <img
                      src={hotel.image_url || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop'}
                      alt={hotel.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                        background: 'rgba(15, 23, 42, 0.78)',
                        color: '#fbbf24',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Star size={13} fill="#fbbf24" /> {hotel.stars} Sao
                    </div>
                    <div style={{ position: 'absolute', top: 12, right: 12 }}>
                      <Badge variant={hotel.available_rooms > 0 ? 'success' : 'danger'}>
                        {hotel.available_rooms > 0 ? `Còn ${hotel.available_rooms} phòng` : 'Hết phòng'}
                      </Badge>
                    </div>
                  </div>

                  <div style={{ padding: '1.15rem 1.25rem 0.9rem' }}>
                    <div style={{ fontSize: '0.8rem', color: '#2563eb', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                      <MapPin size={13} /> {hotel.city}
                    </div>
                    <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.3 }}>
                      {hotel.name}
                    </h3>
                    <p style={{ margin: '0 0 0.6rem', fontSize: '0.82rem', color: '#64748b' }}>
                      {hotel.address}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.83rem', fontWeight: 600, color: '#334155', marginBottom: '0.55rem' }}>
                      <BedDouble size={15} color="#0284c7" /> {hotel.room_type}
                    </div>

                    {/* Room capacity options (2, 4, 6 guests...) */}
                    {hotel.rooms && hotel.rooms.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.65rem' }}>
                        {hotel.rooms.map((rm) => (
                          <span
                            key={rm.id}
                            style={{
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              border: '1px solid #bfdbfe',
                              padding: '2px 8px',
                              borderRadius: 999,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Users size={11} /> Phòng {rm.capacity} người
                          </span>
                        ))}
                      </div>
                    )}

                    {hotel.description && (
                      <p style={{ fontSize: '0.84rem', color: '#475569', lineHeight: 1.5, margin: '0 0 0.75rem' }}>
                        {hotel.description}
                      </p>
                    )}

                    {amenityList.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.5rem' }}>
                        {amenityList.map((am) => (
                          <span
                            key={am}
                            style={{
                              fontSize: '0.73rem',
                              background: '#f1f5f9',
                              color: '#334155',
                              padding: '3px 8px',
                              borderRadius: 6,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <CheckCircle2 size={11} color="#059669" /> {am}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    padding: '0.9rem 1.25rem 1.15rem',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Giá từ / đêm</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#e11d48' }}>
                      {formatCurrency(hotel.price_per_night)}
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    icon={Sparkles}
                    disabled={hotel.available_rooms <= 0}
                    onClick={() => handleBookClick(hotel)}
                  >
                    {hotel.available_rooms > 0 ? 'Đặt phòng' : 'Hết phòng'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {bookingHotel && (
        <HotelBookingModal
          hotel={bookingHotel}
          onClose={() => setBookingHotel(null)}
          onSuccess={fetchHotels}
        />
      )}
    </div>
  );
};

export default HotelListPage;
