import React, { useState, useEffect, useMemo } from 'react';
import { analyticsService } from './analyticsService';
import {
  SeasonalityHeatmap,
  RegionPriceBoxplot,
  StatusPill,
  exportRowsToCsv
} from './analyticsWidgets';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import {
  TrendingUp,
  DollarSign,
  Calendar,
  Compass,
  Star,
  RefreshCw,
  PieChart as PieIcon,
  BarChart2,
  Activity,
  Award,
  Plane,
  Filter,
  MapPin,
  Globe,
  RotateCcw,
  Download,
  Table as TableIcon,
  Flame,
  BoxSelect,
  Tag,
  Search
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#64748b'];

const STATUS_COLORS = {
  CONFIRMED: '#10b981',
  COMPLETED: '#2563eb',
  PENDING: '#f59e0b',
  CANCELLED: '#ef4444'
};

const TABS = [
  { id: 'trend', label: 'Xu Hướng & Mùa Vụ', icon: TrendingUp },
  { id: 'destinations', label: 'Địa Điểm & Giá Tour', icon: Compass },
  { id: 'transports', label: 'Phương Tiện & Vé Máy Bay', icon: Plane },
  { id: 'eda', label: 'Dữ Liệu Chi Tiết & EDA', icon: TableIcon }
];

const AdminAnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [activeTab, setActiveTab] = useState('trend');
  const [chartType, setChartType] = useState('area');

  // Filters
  const [timeFilter, setTimeFilter] = useState('all');
  const [monthFrom, setMonthFrom] = useState('ALL');
  const [monthTo, setMonthTo] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [destinationFilter, setDestinationFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // EDA Table search & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const fetchData = async (overrides = {}) => {
    const mFrom = overrides.monthFrom !== undefined ? overrides.monthFrom : monthFrom;
    const mTo = overrides.monthTo !== undefined ? overrides.monthTo : monthTo;
    const params = {
      region: overrides.region ?? regionFilter,
      destination: overrides.destination ?? destinationFilter,
      status: overrides.status ?? statusFilter,
      period: overrides.period ?? timeFilter,
      monthFrom: mFrom !== 'ALL' ? mFrom : undefined,
      monthTo: mTo !== 'ALL' ? mTo : undefined
    };

    if (!data) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);
    try {
      const res = await analyticsService.getBusinessDashboard(params);
      setData(res.data);
      setCurrentPage(1);
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu phân tích');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [regionFilter, destinationFilter, statusFilter, timeFilter, monthFrom, monthTo]);

  const handleRegionChange = (newRegion) => {
    setRegionFilter(newRegion);
    setDestinationFilter('ALL');
  };

  const handlePeriodPreset = (preset) => {
    setTimeFilter(preset);
    setMonthFrom('ALL');
    setMonthTo('ALL');
  };

  const handleMonthFromChange = (val) => {
    setMonthFrom(val);
    setTimeFilter('all');
    if (val !== 'ALL' && monthTo !== 'ALL' && Number(val) > Number(monthTo)) {
      setMonthTo(val);
    }
  };

  const handleMonthToChange = (val) => {
    setMonthTo(val);
    setTimeFilter('all');
    if (val !== 'ALL' && monthFrom !== 'ALL' && Number(val) < Number(monthFrom)) {
      setMonthFrom(val);
    }
  };

  const handleResetFilters = () => {
    setRegionFilter('ALL');
    setDestinationFilter('ALL');
    setStatusFilter('ALL');
    setTimeFilter('all');
    setMonthFrom('ALL');
    setMonthTo('ALL');
    setSearchQuery('');
  };

  const hasActiveFilters =
    regionFilter !== 'ALL' ||
    destinationFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    timeFilter !== 'all' ||
    monthFrom !== 'ALL' ||
    monthTo !== 'ALL';

  const availableDestinations = useMemo(() => {
    const opts = data?.filterOptions;
    if (!opts) return [];
    if (regionFilter !== 'ALL' && opts.regionDestinations?.[regionFilter]) {
      return opts.regionDestinations[regionFilter].filter((d) =>
        opts.allDestinations.includes(d)
      );
    }
    return opts.allDestinations || [];
  }, [data, regionFilter]);

  const filteredMonthlyTrend = useMemo(() => data?.monthlyTrend || [], [data]);

  const filteredEdaBookings = useMemo(() => {
    const list = data?.tourBookingDetails || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.customer_name?.toLowerCase().includes(q) ||
        item.tour_title?.toLowerCase().includes(q) ||
        item.destination?.toLowerCase().includes(q) ||
        item.region?.toLowerCase().includes(q) ||
        String(item.booking_id).includes(q)
    );
  }, [data, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredEdaBookings.length / pageSize));
  const pagedEdaBookings = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredEdaBookings.slice(start, start + pageSize);
  }, [filteredEdaBookings, currentPage]);

  const handleDownloadCsv = () => {
    const columns = [
      { key: 'booking_id', label: 'Mã Đơn' },
      { key: 'customer_name', label: 'Khách Hàng' },
      { key: 'tour_title', label: 'Tên Tour' },
      { key: 'destination', label: 'Điểm Đến' },
      { key: 'region', label: 'Vùng Miền' },
      { key: 'booking_date', label: 'Ngày Đặt' },
      { key: 'status', label: 'Trạng Thái' },
      { key: 'price', label: 'Đơn Giá (VNĐ)' },
      { key: 'credit_card', label: 'Thanh Toán' }
    ];
    exportRowsToCsv(filteredEdaBookings, columns, 'dulich_vietnam_filtered.csv');
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '5rem 1rem' }}>
        <RefreshCw size={36} className="spin" style={{ color: '#2563eb', marginBottom: '1rem' }} />
        <h3 style={{ fontSize: '1.25rem', color: '#0f172a' }}>Đang nạp và tổng hợp dữ liệu kinh doanh...</h3>
        <p style={{ color: '#64748b' }}>Hệ thống đang truy vấn và tính toán các chỉ số trực quan từ SQLite database.</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ padding: '2rem' }}>
        <Card padding="2rem">
          <h3 style={{ color: '#ef4444' }}>Không thể tải bảng điều khiển phân tích</h3>
          <p style={{ color: '#64748b', margin: '1rem 0' }}>{error}</p>
          <Button onClick={() => fetchData()}>Thử lại</Button>
        </Card>
      </div>
    );
  }

  const {
    kpi,
    categoryMix,
    transportBreakdown,
    transportDetails = [],
    topTours,
    destinations,
    bookingStatus,
    filterOptions,
    seasonalityHeatmap,
    regionDistribution = [],
    priceBoxplotByRegion = [],
    priceDescriptiveStats,
    ratings = []
  } = data;

  const minMonth = filterOptions?.minMonth || 1;
  const maxMonth = filterOptions?.maxMonth || 12;
  const monthOptions = Array.from({ length: maxMonth - minMonth + 1 }, (_, i) => minMonth + i);

  const selectStyle = (isActive) => ({
    padding: '7px 12px',
    borderRadius: '8px',
    border: isActive ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
    background: '#ffffff',
    fontSize: '0.84rem',
    fontWeight: 600,
    color: '#0f172a',
    cursor: 'pointer'
  });

  return (
    <div style={{ paddingBottom: '3rem' }}>
      {/* 1. Header & Time Controls */}
      <div
        className="admin-page-head"
        style={{
          marginBottom: '1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '1.65rem' }}>
            <BarChart2 size={28} color="#2563eb" /> Trực Quan Hoá & Khai Phá Dữ Liệu Du Lịch
          </h1>
          <p style={{ color: '#64748b', marginTop: '0.25rem' }}>
            Phân tích đa chiều lượng khách, doanh thu lữ hành, phương tiện di chuyển, mùa vụ và thống kê EDA
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', background: '#f1f5f9', borderRadius: '8px', padding: '3px' }}>
            {[
              { id: 'all', label: 'Cả năm 2026' },
              { id: 'h1', label: '6 tháng đầu (T1-T6)' },
              { id: 'h2', label: 'Nửa cuối (T7-T12)' }
            ].map((item) => {
              const active = timeFilter === item.id && monthFrom === 'ALL' && monthTo === 'ALL';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePeriodPreset(item.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.82rem',
                    background: active ? '#ffffff' : 'transparent',
                    color: active ? '#0f172a' : '#64748b',
                    boxShadow: active ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchData()}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} /> {refreshing ? 'Đang lọc...' : 'Làm mới'}
          </Button>
        </div>
      </div>

      {/* 1.5. Interactive Data Filter Bar */}
      <Card padding="1rem 1.25rem" style={{ marginBottom: '1.5rem', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
            <Filter size={17} color="#2563eb" />
            <span>Bộ lọc dữ liệu:</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', flex: 1, alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Globe size={15} color="#64748b" />
              <select
                value={regionFilter}
                onChange={(e) => handleRegionChange(e.target.value)}
                aria-label="Lọc theo vùng miền"
                style={selectStyle(regionFilter !== 'ALL')}
              >
                <option value="ALL">Tất cả vùng miền</option>
                {(filterOptions?.regions || ['Miền Bắc', 'Miền Trung - Tây Nguyên', 'Miền Nam']).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <MapPin size={15} color="#64748b" />
              <select
                value={destinationFilter}
                onChange={(e) => setDestinationFilter(e.target.value)}
                aria-label="Lọc theo địa điểm"
                style={selectStyle(destinationFilter !== 'ALL')}
              >
                <option value="ALL">
                  {regionFilter !== 'ALL' ? `Tất cả địa điểm (${regionFilter})` : 'Tất cả địa điểm'}
                </option>
                {availableDestinations.map((dest) => (
                  <option key={dest} value={dest}>{dest}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Activity size={15} color="#64748b" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Lọc theo trạng thái đơn"
                style={selectStyle(statusFilter !== 'ALL')}
              >
                <option value="ALL">Tất cả trạng thái vé</option>
                <option value="CONFIRMED">Đã xác nhận (CONFIRMED)</option>
                <option value="COMPLETED">Hoàn thành (COMPLETED)</option>
                <option value="PENDING">Chờ duyệt (PENDING)</option>
                <option value="CANCELLED">Đã hủy (CANCELLED)</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Calendar size={15} color="#64748b" />
              <select
                value={monthFrom}
                onChange={(e) => handleMonthFromChange(e.target.value)}
                aria-label="Từ tháng"
                style={selectStyle(monthFrom !== 'ALL')}
              >
                <option value="ALL">Từ tháng...</option>
                {monthOptions.map((m) => (
                  <option key={m} value={String(m)}>Tháng {String(m).padStart(2, '0')}</option>
                ))}
              </select>
              <span style={{ color: '#64748b', fontSize: '0.82rem' }}>→</span>
              <select
                value={monthTo}
                onChange={(e) => handleMonthToChange(e.target.value)}
                aria-label="Đến tháng"
                style={selectStyle(monthTo !== 'ALL')}
              >
                <option value="ALL">Đến tháng...</option>
                {monthOptions.map((m) => (
                  <option key={m} value={String(m)}>Tháng {String(m).padStart(2, '0')}</option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '7px 12px',
                  borderRadius: '8px',
                  border: '1px solid #fecaca',
                  background: '#fef2f2',
                  color: '#dc2626',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <RotateCcw size={14} /> Xóa bộ lọc
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* 2. Key Performance Indicators (KPI Cards) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.1rem', marginBottom: '1.5rem' }}>
        <Card padding="1.15rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.83rem', fontWeight: 600, color: '#64748b' }}>Doanh Thu Hệ Thống</span>
            <div style={{ background: '#dbeafe', color: '#1d4ed8', padding: '7px', borderRadius: '8px' }}>
              <DollarSign size={18} />
            </div>
          </div>
          <div style={{ marginTop: '0.65rem' }}>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0f172a' }}>
              {kpi.totalEcoRevenueMillion} <small style={{ fontSize: '0.9rem', fontWeight: 500 }}>tr VNĐ</small>
            </div>
            <div style={{ color: '#10b981', fontSize: '0.78rem', marginTop: '0.25rem', fontWeight: 600 }}>
              Tour: {kpi.totalRevenueMillion} tr • Xe/Bay: {kpi.totalTransportRevenueMillion} tr
            </div>
          </div>
        </Card>

        <Card padding="1.15rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.83rem', fontWeight: 600, color: '#64748b' }}>Lượng Khách Đặt Vé</span>
            <div style={{ background: '#dcfce7', color: '#15803d', padding: '7px', borderRadius: '8px' }}>
              <Calendar size={18} />
            </div>
          </div>
          <div style={{ marginTop: '0.65rem' }}>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0f172a' }}>
              {kpi.totalBookings + (kpi.totalTransportBookings || 0)} <small style={{ fontSize: '0.9rem', fontWeight: 500 }}>vé</small>
            </div>
            <div style={{ color: '#64748b', fontSize: '0.78rem', marginTop: '0.25rem' }}>
              Hoàn thành tour: <strong>{kpi.conversionRate}%</strong> ({kpi.totalTransportBookings || 0} vé xe/bay)
            </div>
          </div>
        </Card>

        <Card padding="1.15rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.83rem', fontWeight: 600, color: '#64748b' }}>Giá Trị TB / Lượt Đặt</span>
            <div style={{ background: '#e0f2fe', color: '#0284c7', padding: '7px', borderRadius: '8px' }}>
              <Tag size={18} />
            </div>
          </div>
          <div style={{ marginTop: '0.65rem' }}>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0f172a' }}>
              {kpi.avgPricePerBookingMillion ?? 0} <small style={{ fontSize: '0.9rem', fontWeight: 500 }}>tr VNĐ</small>
            </div>
            <div style={{ color: '#64748b', fontSize: '0.78rem', marginTop: '0.25rem' }}>
              Tính trên đơn thành công
            </div>
          </div>
        </Card>

        <Card padding="1.15rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.83rem', fontWeight: 600, color: '#64748b' }}>Hành Trình & Tuyến Đi</span>
            <div style={{ background: '#ffedd5', color: '#c2410c', padding: '7px', borderRadius: '8px' }}>
              <Plane size={18} />
            </div>
          </div>
          <div style={{ marginTop: '0.65rem' }}>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0f172a' }}>
              {kpi.activeTours + (kpi.totalRoutes || 0)} <small style={{ fontSize: '0.9rem', fontWeight: 500 }}>tuyến</small>
            </div>
            <div style={{ color: '#64748b', fontSize: '0.78rem', marginTop: '0.25rem' }}>
              {kpi.activeTours} tour • {kpi.totalRoutes || 0} chuyến máy bay/xe
            </div>
          </div>
        </Card>

        <Card padding="1.15rem">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.83rem', fontWeight: 600, color: '#64748b' }}>Mức Độ Hài Lòng</span>
            <div style={{ background: '#f3e8ff', color: '#7e22ce', padding: '7px', borderRadius: '8px' }}>
              <Star size={18} />
            </div>
          </div>
          <div style={{ marginTop: '0.65rem' }}>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              {kpi.averageRating} <span style={{ color: '#f59e0b', fontSize: '1.1rem' }}>★★★★★</span>
            </div>
            <div style={{ color: '#64748b', fontSize: '0.78rem', marginTop: '0.25rem' }}>
              Điểm đánh giá trung bình / 5.0
            </div>
          </div>
        </Card>
      </div>

      {/* 3. Streamlit-style Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '2px solid #e2e8f0',
          marginBottom: '1.5rem',
          overflowX: 'auto',
          paddingBottom: '2px'
        }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.7rem 1.15rem',
                border: 'none',
                borderBottom: isActive ? '3px solid #2563eb' : '3px solid transparent',
                marginBottom: '-2px',
                background: isActive ? '#eff6ff' : 'transparent',
                color: isActive ? '#1d4ed8' : '#475569',
                borderRadius: '8px 8px 0 0',
                fontWeight: isActive ? 700 : 600,
                fontSize: '0.9rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon size={17} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* TAB 1: XU HƯỚNG DOANH THU & MÙA VỤ                                  */}
      {/* =================================================================== */}
      {activeTab === 'trend' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <Card padding="1.5rem">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <TrendingUp size={20} color="#2563eb" /> Xu Hướng Doanh Thu & Lượng Vé Theo Tháng (2026)
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.2rem' }}>
                  Mối tương quan 2 trục tung giữa doanh thu (triệu VNĐ) và lưu lượng đặt vé qua các tháng
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.4rem', background: '#f8fafc', padding: '4px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                {[
                  { id: 'area', label: 'Vùng phủ (Area)' },
                  { id: 'line', label: 'Đường nét (Line)' },
                  { id: 'bar', label: 'Cột (Bar)' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setChartType(opt.id)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '4px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      background: chartType === opt.id ? '#2563eb' : 'transparent',
                      color: chartType === opt.id ? '#ffffff' : '#64748b'
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredMonthlyTrend.length === 0 ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                Không có dữ liệu trong khoảng thời gian hoặc bộ lọc đã chọn.
              </div>
            ) : (
              <div style={{ width: '100%', height: 330 }}>
                <ResponsiveContainer>
                  {chartType === 'area' ? (
                    <AreaChart data={filteredMonthlyTrend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="monthLabel" stroke="#64748b" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="left" stroke="#2563eb" tick={{ fontSize: 12 }} unit="M" />
                      <YAxis yAxisId="right" orientation="right" stroke="#10b981" tick={{ fontSize: 12 }} unit=" vé" />
                      <Tooltip
                        formatter={(value, name) => [name === 'Doanh thu' ? `${value} triệu VNĐ` : `${value} vé`, name]}
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' }}
                      />
                      <Legend />
                      <Area yAxisId="left" type="monotone" dataKey="revenueMillion" name="Doanh thu" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                      <Line yAxisId="right" type="monotone" dataKey="total_bookings" name="Lượng khách" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                    </AreaChart>
                  ) : chartType === 'line' ? (
                    <LineChart data={filteredMonthlyTrend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="monthLabel" stroke="#64748b" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="left" stroke="#2563eb" tick={{ fontSize: 12 }} unit="M" />
                      <YAxis yAxisId="right" orientation="right" stroke="#10b981" tick={{ fontSize: 12 }} unit=" vé" />
                      <Tooltip formatter={(value, name) => [name === 'Doanh thu' ? `${value} triệu VNĐ` : `${value} vé`, name]} />
                      <Legend />
                      <Line yAxisId="left" type="monotone" dataKey="revenueMillion" name="Doanh thu" stroke="#2563eb" strokeWidth={3} dot={{ r: 5 }} />
                      <Line yAxisId="right" type="monotone" dataKey="total_bookings" name="Lượng khách" stroke="#10b981" strokeWidth={3} dot={{ r: 5 }} />
                    </LineChart>
                  ) : (
                    <BarChart data={filteredMonthlyTrend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="monthLabel" stroke="#64748b" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="left" stroke="#2563eb" tick={{ fontSize: 12 }} unit="M" />
                      <YAxis yAxisId="right" orientation="right" stroke="#10b981" tick={{ fontSize: 12 }} unit=" vé" />
                      <Tooltip formatter={(value, name) => [name === 'Doanh thu' ? `${value} triệu VNĐ` : `${value} vé`, name]} />
                      <Legend />
                      <Bar yAxisId="left" dataKey="revenueMillion" name="Doanh thu" fill="#2563eb" radius={[4, 4, 0, 0]} />
                      <Bar yAxisId="right" dataKey="total_bookings" name="Lượng khách" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1.5rem' }}>
            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <Flame size={20} color="#ea580c" /> Bản Đồ Nhiệt Mùa Vụ (Seasonality Heatmap)
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
                Mật độ lượng khách du lịch tập trung theo từng vùng miền và từng tháng
              </p>
              <SeasonalityHeatmap heatmap={seasonalityHeatmap} />
            </Card>

            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <Activity size={20} color="#8b5cf6" /> Phân Bố Trạng Thái Đơn Đặt (Booking Status)
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1.25rem' }}>
                Theo dõi tỷ lệ chuyển đổi, tỷ lệ hủy vé và các đơn hàng đang chờ
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {bookingStatus.map((st) => {
                  const color = STATUS_COLORS[st.status] || '#64748b';
                  const labelMap = {
                    CONFIRMED: 'Đã xác nhận & Thanh toán',
                    COMPLETED: 'Chuyến đi hoàn thành',
                    PENDING: 'Chờ duyệt / Giữ chỗ',
                    CANCELLED: 'Đã hủy đơn'
                  };
                  return (
                    <div key={st.status}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '0.25rem' }}>
                        <span style={{ fontWeight: 600, color: '#0f172a' }}>{labelMap[st.status] || st.status}</span>
                        <span style={{ color: '#64748b' }}>
                          <strong>{st.count} vé</strong> ({st.percentage}%)
                        </span>
                      </div>
                      <div style={{ height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                        <div
                          style={{
                            height: '100%',
                            width: `${st.percentage}%`,
                            backgroundColor: color,
                            borderRadius: '4px',
                            transition: 'width 0.4s ease-in-out'
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: PHÂN TÍCH ĐỊA ĐIỂM & GIÁ TOUR                                */}
      {/* =================================================================== */}
      {activeTab === 'destinations' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1.5rem' }}>
            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <Award size={20} color="#f59e0b" /> Top Điểm Đến Thu Hút Khách Nhất
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1.1rem' }}>
                Xếp hạng theo số lượt đặt vé và doanh thu mang lại
              </p>

              <div style={{ width: '100%', height: 290 }}>
                <ResponsiveContainer>
                  <BarChart layout="vertical" data={destinations} margin={{ top: 5, right: 30, left: 30, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                    <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="destination" stroke="#0f172a" tick={{ fontSize: 12, fontWeight: 600 }} width={90} />
                    <Tooltip formatter={(value) => [`${value} vé`, 'Lượng khách']} />
                    <Bar dataKey="booking_count" name="Số lượt đặt" radius={[0, 6, 6, 0]}>
                      {destinations.map((_, index) => (
                        <Cell key={`dest-bar-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <Globe size={20} color="#10b981" /> Cơ Cấu Thị Phần Khách Theo Vùng Miền
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1.1rem' }}>
                Tỷ trọng lượt khách phân bổ theo 3 miền Bắc - Trung - Nam
              </p>

              <div style={{ width: '100%', height: 290 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={regionDistribution}
                      dataKey="count"
                      nameKey="region"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={102}
                      paddingAngle={3}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(1)}%)`}
                      labelLine={false}
                    >
                      {regionDistribution.map((_, index) => (
                        <Cell key={`reg-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [`${value} vé`, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card padding="1.5rem">
            <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <BoxSelect size={20} color="#2563eb" /> Phân Tích Phân Bố Đơn Giá Tour Theo Vùng (Boxplot Analysis)
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
              Khoảng giá vé (Min – Max), khoảng tứ phân vị (Q1 – Q3), trung vị (Median) và trung bình (Mean) tính theo triệu VNĐ
            </p>
            <RegionPriceBoxplot data={priceBoxplotByRegion} />
          </Card>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1.5rem' }}>
            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <Compass size={20} color="#10b981" /> Thị Phần Chi Tiết Theo Điểm Đến
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
                Phân bổ lượt đặt theo từng điểm đến cụ thể
              </p>
              <div style={{ width: '100%', height: 270 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={destinations}
                      dataKey="booking_count"
                      nameKey="destination"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={95}
                      paddingAngle={3}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      labelLine={false}
                    >
                      {destinations.map((_, index) => (
                        <Cell key={`dest-pie-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [`${value} vé đã đặt`, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <Award size={20} color="#2563eb" /> Hiệu Suất Top Tour Bán Chạy
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
                Bảng đối soát doanh số chi tiết theo từng sản phẩm du lịch
              </p>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                      <th style={{ padding: '8px 4px' }}>Điểm đến</th>
                      <th style={{ padding: '8px 4px' }}>Đơn giá</th>
                      <th style={{ padding: '8px 4px' }}>Số vé</th>
                      <th style={{ padding: '8px 4px', textAlign: 'right' }}>Doanh số</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topTours.map((t) => (
                      <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 4px', fontWeight: 600, color: '#0f172a' }}>{t.destination}</td>
                        <td style={{ padding: '10px 4px', color: '#64748b' }}>{t.price.toLocaleString('vi-VN')} đ</td>
                        <td style={{ padding: '10px 4px' }}>
                          <span style={{ background: '#e0f2fe', color: '#0284c7', padding: '2px 8px', borderRadius: '12px', fontWeight: 600, fontSize: '0.78rem' }}>
                            {t.booking_count} vé
                          </span>
                        </td>
                        <td style={{ padding: '10px 4px', textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                          {(t.total_revenue / 1000000).toFixed(1)} tr
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: PHƯƠNG TIỆN & VÉ MÁY BAY                                     */}
      {/* =================================================================== */}
      {activeTab === 'transports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <PieIcon size={20} color="#2563eb" /> Cơ Cấu Doanh Thu: Tour vs Phương Tiện
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
                Tỷ trọng đóng góp giữa mảng Tour Du Lịch và mảng Vé Máy Bay / Xe
              </p>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={categoryMix}
                      dataKey="revenue"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={4}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(1)}%)`}
                      labelLine={false}
                    >
                      <Cell fill="#2563eb" />
                      <Cell fill="#10b981" />
                    </Pie>
                    <Tooltip formatter={(value, name) => [`${(value / 1000000).toFixed(1)} triệu VNĐ`, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <Plane size={20} color="#10b981" /> Doanh Thu Theo Loại Phương Tiện
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
                So sánh doanh số mảng Máy Bay, Tàu Hỏa Bắc Nam và Xe Limousine
              </p>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={transportBreakdown} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" stroke="#0f172a" tick={{ fontSize: 12, fontWeight: 600 }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 12 }} unit="M" />
                    <Tooltip formatter={(value) => [`${value} triệu VNĐ`, 'Doanh số']} />
                    <Bar dataKey="revenueMillion" name="Doanh số (triệu VNĐ)" radius={[6, 6, 0, 0]}>
                      <Cell fill="#0284c7" />
                      <Cell fill="#16a34a" />
                      <Cell fill="#ea580c" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <PieIcon size={20} color="#f59e0b" /> Thị Phần Lượt Đặt Theo Phương Tiện
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
                Tỷ trọng số lượng vé đặt theo từng loại phương tiện
              </p>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={transportBreakdown.filter((t) => t.booking_count > 0)}
                      dataKey="booking_count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      outerRadius={92}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(1)}%)`}
                    >
                      <Cell fill="#38bdf8" />
                      <Cell fill="#4ade80" />
                      <Cell fill="#fb923c" />
                    </Pie>
                    <Tooltip formatter={(value, name) => [`${value} vé`, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card padding="1.5rem">
            <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
              🛫 Danh Sách Chuyến Đi & Vé Phương Tiện Đã Đặt ({transportDetails.length} vé)
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
              Dữ liệu vận chuyển hợp nhất từ bảng đặt vé máy bay, tàu hỏa và xe khách
            </p>
            {transportDetails.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                Chưa có vé phương tiện phù hợp với bộ lọc.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                      <th style={{ padding: '10px 8px' }}>Mã vé</th>
                      <th style={{ padding: '10px 8px' }}>Hành khách</th>
                      <th style={{ padding: '10px 8px' }}>Loại</th>
                      <th style={{ padding: '10px 8px' }}>Hãng vận hành</th>
                      <th style={{ padding: '10px 8px' }}>Mã chuyến</th>
                      <th style={{ padding: '10px 8px' }}>Hành trình</th>
                      <th style={{ padding: '10px 8px' }}>Số ghế</th>
                      <th style={{ padding: '10px 8px' }}>Giờ đi</th>
                      <th style={{ padding: '10px 8px' }}>Trạng thái</th>
                      <th style={{ padding: '10px 8px', textAlign: 'right' }}>Giá vé</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transportDetails.map((row) => (
                      <tr key={row.booking_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 8px', fontWeight: 700 }}>#{row.booking_id}</td>
                        <td style={{ padding: '10px 8px', fontWeight: 600, color: '#0f172a' }}>{row.passenger_name}</td>
                        <td style={{ padding: '10px 8px' }}>{row.transport_name}</td>
                        <td style={{ padding: '10px 8px', color: '#475569' }}>{row.operator}</td>
                        <td style={{ padding: '10px 8px', fontFamily: 'monospace' }}>{row.trip_code}</td>
                        <td style={{ padding: '10px 8px' }}>{row.origin} → {row.destination}</td>
                        <td style={{ padding: '10px 8px' }}>{row.seat_number}</td>
                        <td style={{ padding: '10px 8px', color: '#64748b' }}>{row.departure_time}</td>
                        <td style={{ padding: '10px 8px' }}><StatusPill status={row.status} /></td>
                        <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                          {Number(row.total_price).toLocaleString('vi-VN')} đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: DỮ LIỆU CHI TIẾT & KHAI PHÁ (EDA)                            */}
      {/* =================================================================== */}
      {activeTab === 'eda' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                🧮 Thống Kê Mô Tả Giá Vé Tour (Descriptive Statistics)
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
                Tổng hợp phân phối thống kê giá tour theo bộ lọc đang chọn
              </p>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <tbody>
                  {[
                    { label: 'Số lượng bản ghi (Count)', value: `${priceDescriptiveStats?.count || 0} đơn` },
                    { label: 'Giá trị trung bình (Mean)', value: `${Math.round(priceDescriptiveStats?.mean || 0).toLocaleString('vi-VN')} đ` },
                    { label: 'Độ lệch chuẩn (Std Dev)', value: `${Math.round(priceDescriptiveStats?.std || 0).toLocaleString('vi-VN')} đ` },
                    { label: 'Giá vé thấp nhất (Min)', value: `${Math.round(priceDescriptiveStats?.min || 0).toLocaleString('vi-VN')} đ` },
                    { label: 'Phân vị 25% (Q1)', value: `${Math.round(priceDescriptiveStats?.q1 || 0).toLocaleString('vi-VN')} đ` },
                    { label: 'Trung vị - Phân vị 50% (Median)', value: `${Math.round(priceDescriptiveStats?.median || 0).toLocaleString('vi-VN')} đ` },
                    { label: 'Phân vị 75% (Q3)', value: `${Math.round(priceDescriptiveStats?.q3 || 0).toLocaleString('vi-VN')} đ` },
                    { label: 'Giá vé cao nhất (Max)', value: `${Math.round(priceDescriptiveStats?.max || 0).toLocaleString('vi-VN')} đ` }
                  ].map((row) => (
                    <tr key={row.label} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '9px 6px', color: '#475569', fontWeight: 600 }}>{row.label}</td>
                      <td style={{ padding: '9px 6px', textAlign: 'right', color: '#0f172a', fontWeight: 700 }}>{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <Card padding="1.5rem">
              <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <Star size={20} color="#f59e0b" /> Phân Phối Điểm Sao Đánh Giá (1 - 5 Sao)
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem' }}>
                Thống kê mức độ hài lòng của khách hàng từ bảng đánh giá (Reviews)
              </p>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={ratings} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" stroke="#0f172a" tick={{ fontSize: 12, fontWeight: 600 }} />
                    <YAxis allowDecimals={false} stroke="#64748b" tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(value) => [`${value} đánh giá`, 'Số lượng']} />
                    <Bar dataKey="count" name="Số lượng đánh giá" radius={[6, 6, 0, 0]}>
                      {ratings.map((entry) => (
                        <Cell
                          key={`star-${entry.rating}`}
                          fill={entry.rating >= 4 ? '#f59e0b' : entry.rating === 3 ? '#fb923c' : '#ef4444'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card padding="1.5rem">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a' }}>
                  📑 Bảng Dữ Liệu Giao Dịch Chi Tiết ({filteredEdaBookings.length} bản ghi)
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.2rem' }}>
                  Dữ liệu đặt tour đã làm sạch theo bộ lọc hiện hành, hỗ trợ tìm kiếm và xuất CSV
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={15} color="#64748b" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Tìm khách hàng, tour, điểm đến..."
                    style={{
                      padding: '7px 12px 7px 32px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.84rem',
                      minWidth: '230px'
                    }}
                  />
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleDownloadCsv}
                  disabled={filteredEdaBookings.length === 0}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <Download size={15} /> Tải xuống dữ liệu đã lọc (.CSV)
                </Button>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                    <th style={{ padding: '10px 8px' }}>Mã Đơn</th>
                    <th style={{ padding: '10px 8px' }}>Khách Hàng</th>
                    <th style={{ padding: '10px 8px' }}>Tên Tour</th>
                    <th style={{ padding: '10px 8px' }}>Điểm Đến</th>
                    <th style={{ padding: '10px 8px' }}>Vùng Miền</th>
                    <th style={{ padding: '10px 8px' }}>Ngày Đặt</th>
                    <th style={{ padding: '10px 8px' }}>Trạng Thái</th>
                    <th style={{ padding: '10px 8px' }}>Thanh Toán</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>Đơn Giá</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedEdaBookings.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                        Không tìm thấy giao dịch nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    pagedEdaBookings.map((row) => (
                      <tr key={row.booking_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '9px 8px', fontWeight: 700 }}>#{row.booking_id}</td>
                        <td style={{ padding: '9px 8px', fontWeight: 600, color: '#0f172a' }}>{row.customer_name}</td>
                        <td style={{ padding: '9px 8px', maxWidth: '240px' }}>{row.tour_title}</td>
                        <td style={{ padding: '9px 8px' }}>{row.destination}</td>
                        <td style={{ padding: '9px 8px', color: '#475569' }}>{row.region}</td>
                        <td style={{ padding: '9px 8px', color: '#64748b' }}>{row.booking_date}</td>
                        <td style={{ padding: '9px 8px' }}><StatusPill status={row.status} /></td>
                        <td style={{ padding: '9px 8px', fontFamily: 'monospace', color: '#64748b' }}>{row.credit_card}</td>
                        <td style={{ padding: '9px 8px', textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                          {Number(row.price).toLocaleString('vi-VN')} đ
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', fontSize: '0.84rem', color: '#64748b' }}>
                <span>
                  Trang <strong>{currentPage}</strong> / {totalPages} ({filteredEdaBookings.length} giao dịch)
                </span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Trước
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Sau
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default AdminAnalyticsPage;
