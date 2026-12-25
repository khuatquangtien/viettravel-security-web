import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { tourService } from './tourService';
import TourCard from './components/TourCard';
import { Search, MapPin, Map, Building2, Plane, BadgePercent, ShieldCheck, Headphones, Wallet } from 'lucide-react';

const HERO_IMAGE = 'https://images.unsplash.com/photo-1528127269322-539801943592?w=1920&q=80';

const benefits = [
  { icon: BadgePercent, title: 'Giá tốt mỗi ngày', text: 'Ưu đãi tour hấp dẫn quanh năm' },
  { icon: ShieldCheck, title: 'Thanh toán an toàn', text: 'Bảo mật thông tin thẻ của bạn' },
  { icon: Wallet, title: 'Nhiều hình thức', text: 'Thanh toán linh hoạt, tiện lợi' },
  { icon: Headphones, title: 'Hỗ trợ 24/7', text: 'Luôn sẵn sàng hỗ trợ khách hàng' },
];

const SEARCH_TABS = {
  tours: {
    label: 'Tour Du Lịch',
    icon: Map,
    fieldLabel: 'Điểm đến, tên tour',
    placeholder: 'Bạn muốn đi đâu? (vd: Đà Lạt, Phú Quốc)',
    chips: ['Đà Lạt', 'Phú Quốc', 'Hạ Long', 'Sapa', 'Hội An'],
  },
  hotels: {
    label: 'Khách Sạn',
    icon: Building2,
    fieldLabel: 'Thành phố, tên khách sạn hoặc resort',
    placeholder: 'Tìm khách sạn ở đâu? (vd: Đà Lạt, Đà Nẵng, Phú Quốc)',
    chips: ['Đà Lạt', 'Đà Nẵng', 'Phú Quốc', 'Sa Pa', 'Hà Nội'],
  },
  transports: {
    label: 'Vé Máy Bay & Xe',
    icon: Plane,
    fieldLabel: 'Điểm đến (thành phố, sân bay, nhà ga)',
    placeholder: 'Bạn muốn đi đến đâu? (vd: Đà Nẵng, Phú Quốc, Nha Trang)',
    chips: ['Đà Nẵng', 'Phú Quốc', 'Đà Lạt', 'Nha Trang', 'TP. Hồ Chí Minh'],
  },
};

const TourListPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('tours');
  const [tours, setTours] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const currentTab = SEARCH_TABS[activeTab];

  const fetchTours = async (query = '') => {
    setLoading(true);
    try {
      const res = query ? await tourService.searchTours(query) : await tourService.getAllTours();
      if (res.success && res.data) {
        setTours(res.data.tours || []);
      }
    } catch (err) {
      console.error(err);
      setTours([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTours();
  }, []);

  const executeSearch = (queryValue, tab = activeTab) => {
    const q = queryValue.trim();
    if (tab === 'hotels') {
      navigate(q ? `/hotels?search=${encodeURIComponent(q)}` : '/hotels');
      return;
    }
    if (tab === 'transports') {
      navigate(q ? `/transports?destination=${encodeURIComponent(q)}` : '/transports');
      return;
    }
    fetchTours(queryValue);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    executeSearch(search, activeTab);
  };

  const applyQuery = (q) => {
    setSearch(q);
    executeSearch(q, activeTab);
  };

  return (
    <>
      {/* Hero */}
      <section className="hero" style={{ backgroundImage: `url(${HERO_IMAGE})` }}>
        <div className="hero-overlay" />
        <div className="container hero-inner">
          <h1 className="hero-title">Từ Đông Nam Á đến khắp Việt Nam, hành trình bắt đầu từ đây.</h1>

          <div className="search-card">
            <div className="search-tabs">
              {Object.entries(SEARCH_TABS).map(([key, cfg]) => {
                const Icon = cfg.icon;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`search-tab ${activeTab === key ? 'active' : ''}`}
                    onClick={() => setActiveTab(key)}
                  >
                    <Icon size={18} /> {cfg.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSearchSubmit} className="search-form">
              <label className="search-field">
                <span className="search-label">{currentTab.fieldLabel}</span>
                <div className="search-input-wrap">
                  <MapPin size={18} color="#0194f3" />
                  <input
                    type="text"
                    placeholder={currentTab.placeholder}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </label>
              <button type="submit" className="search-btn" aria-label="Tìm kiếm">
                <Search size={22} />
              </button>
            </form>

            <div className="search-chips">
              <span>Phổ biến:</span>
              {currentTab.chips.map((d) => (
                <button key={d} type="button" className="chip" onClick={() => applyQuery(d)}>{d}</button>
              ))}
              <button type="button" className="chip" onClick={() => applyQuery('')}>Tất cả</button>
            </div>
          </div>
        </div>
      </section>

      <div className="container" style={{ paddingTop: '2rem' }}>
        {/* Benefits strip */}
        <div className="benefits">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="benefit">
              <span className="benefit-icon"><Icon size={22} /></span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tour Grid */}
        <div className="section-head">
          <h2>{search ? `Kết quả cho “${search}”` : 'Tour nổi bật dành cho bạn'}</h2>
          <span>{tours.length} tour</span>
        </div>

        {loading ? (
          <p className="empty-text">Đang tải tour...</p>
        ) : tours.length === 0 ? (
          <p className="empty-text">Không tìm thấy tour phù hợp.</p>
        ) : (
          <div className="tour-grid">
            {tours.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default TourListPage;
