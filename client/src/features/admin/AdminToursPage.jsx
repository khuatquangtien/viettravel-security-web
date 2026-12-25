import React, { useState, useEffect } from 'react';
import { tourService } from '../tours/tourService';
import { hotelService } from '../hotels/hotelService';
import { transportService } from '../transports/transportService';
import { Trash2, Plus, Edit3, X, Sparkles, Building2, Plane, MapPin, Search } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import { formatCurrency } from '../../utils/formatters';

const EMPTY_FORM = {
  title: '',
  destination: '',
  price: '',
  duration: '',
  description: '',
  image_url: '',
  is_secret: 0,
  hotel_id: '',
  transport_id: '',
  attractions: '',
};

const AdminToursPage = ({ providerMode = false }) => {
  const [tours, setTours] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [transports, setTransports] = useState([]);
  const [msg, setMsg] = useState('');
  const [keyword, setKeyword] = useState('');

  // Tour Form (Create / Edit) State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTourId, setEditingTourId] = useState(null);
  const [tourForm, setTourForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const loadTours = async () => {
    try {
      const res = providerMode ? await tourService.getMyTours() : await tourService.getAllTours();
      if (res.success && res.data) {
        setTours(res.data.tours || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadOptions = async () => {
    try {
      const [hRes, trRes] = await Promise.all([
        hotelService.getHotels(),
        transportService.getTransports(),
      ]);
      if (hRes.success && hRes.data) setHotels(hRes.data.hotels || []);
      if (trRes.data) setTransports(trRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTours();
    loadOptions();
  }, []);

  // Delete tour (protected by RBAC on the backend in SECURE mode – OWASP #8)
  const handleDeleteTour = async (tourId) => {
    if (!window.confirm(`Xóa tour #${tourId}?`)) return;
    setMsg('');
    try {
      const res = await tourService.deleteTour(tourId);
      if (res.success) {
        setMsg(`✅ ${res.message}`);
        loadTours();
      }
    } catch (err) {
      setMsg(`❌ Lỗi: ${err.message}`);
    }
  };

  const openCreateForm = () => {
    setTourForm(EMPTY_FORM);
    setEditingTourId(null);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (t) => {
    setTourForm({
      title: t.title || '',
      destination: t.destination || '',
      price: t.price || '',
      duration: t.duration || '',
      description: t.description || '',
      image_url: t.image_url || '',
      is_secret: t.is_secret || 0,
      hotel_id: t.hotel_id ? String(t.hotel_id) : '',
      transport_id: t.transport_id ? String(t.transport_id) : '',
      attractions: t.attractions || '',
    });
    setEditingTourId(t.id);
    setFormError('');
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingTourId(null);
    setFormError('');
  };

  const handleFillSampleTour = () => {
    setTourForm({
      title: 'Du lịch Sa Pa 3N2Đ - Chinh phục đỉnh Fansipan hùng vĩ',
      destination: 'Sa Pa',
      price: 3800000,
      duration: '3 ngày 2 đêm',
      description: 'Trải nghiệm cáp treo Fansipan ngắm thung lũng Mường Hoa, tham quan bản Cát Cát thơ mộng, thưởng thức đặc sản lẩu cá hồi Tây Bắc.',
      image_url: 'https://images.unsplash.com/photo-1570535608479-2a297cf66429?w=800&auto=format&fit=crop',
      is_secret: 0,
      hotel_id: hotels[3]?.id ? String(hotels[3].id) : '',
      transport_id: transports[11]?.id ? String(transports[11].id) : '',
      attractions: 'Đỉnh Fansipan Legend, Bản Cát Cát, Thung lũng Mường Hoa, Nhà thờ Đá Sa Pa',
    });
    setFormError('');
  };

  const handleTourFormSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');

    try {
      const payload = {
        title: tourForm.title,
        destination: tourForm.destination,
        price: Number(tourForm.price),
        duration: tourForm.duration,
        description: tourForm.description,
        image_url: tourForm.image_url,
        is_secret: Number(tourForm.is_secret),
        hotel_id: tourForm.hotel_id ? Number(tourForm.hotel_id) : null,
        transport_id: tourForm.transport_id ? Number(tourForm.transport_id) : null,
        attractions: tourForm.attractions,
      };

      if (editingTourId) {
        const res = await tourService.updateTour(editingTourId, payload);
        if (res.success) {
          setMsg(`✅ ${res.message || `Cập nhật tour #${editingTourId} thành công`}`);
          closeForm();
          loadTours();
        }
      } else {
        const res = await tourService.createTour(payload);
        if (res.success) {
          setMsg(`✅ ${res.message || 'Tạo mới tour thành công'}`);
          closeForm();
          loadTours();
        }
      }
    } catch (err) {
      setFormError(err.message || 'Lỗi khi lưu thông tin tour.');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>{providerMode ? 'Tour Du Lịch Của Tôi' : 'Quản lý Tour'}</h1>
          <p>
            {providerMode
              ? 'Đăng tải và quản lý các tour du lịch trọn gói do bạn cung cấp.'
              : 'Thêm, chỉnh sửa và xóa các tour du lịch đang kinh doanh.'}
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={openCreateForm}>
          {providerMode ? 'Đăng Tour Mới' : 'Thêm Tour Mới'}
        </Button>
      </div>

      {msg && (
        <div style={{ padding: '0.8rem 1.2rem', borderRadius: 8, background: '#fff', border: '1px solid #cbd5e1', marginBottom: '1.5rem', fontWeight: 600 }}>
          {msg}
        </div>
      )}

      {/* CREATE / EDIT TOUR FORM */}
      {isFormOpen && (
        <Card padding="1.4rem" style={{ marginBottom: '1.8rem', border: '2px solid #3b82f6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {editingTourId ? <Edit3 size={18} /> : <Plus size={18} />}
              {editingTourId ? `Cập Nhật Thông Tin Tour #${editingTourId}` : 'Thêm Tour Du Lịch Mới'}
            </h4>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Đóng"
              style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: 4 }}
            >
              <X size={20} />
            </button>
          </div>

          {formError && (
            <div style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.85rem' }}>
              {formError}
            </div>
          )}

          <form onSubmit={handleTourFormSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.8rem' }}>
              <Input
                label="Tên Tour"
                value={tourForm.title}
                onChange={(e) => setTourForm({ ...tourForm, title: e.target.value })}
                placeholder="vd: Du lịch Phú Quốc 3N2Đ..."
                required
              />
              <Input
                label="Điểm Đến"
                value={tourForm.destination}
                onChange={(e) => setTourForm({ ...tourForm, destination: e.target.value })}
                placeholder="vd: Phú Quốc, Đà Lạt..."
                required
              />
              <Input
                label="Giá Tour (VNĐ)"
                type="number"
                value={tourForm.price}
                onChange={(e) => setTourForm({ ...tourForm, price: e.target.value })}
                placeholder="vd: 3500000"
                required
              />
              <Input
                label="Thời Lượng"
                value={tourForm.duration}
                onChange={(e) => setTourForm({ ...tourForm, duration: e.target.value })}
                placeholder="vd: 3 ngày 2 đêm"
                required
              />
            </div>

            {/* Combo Package: Hotel, Transport, Attractions */}
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '1rem',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1e3a8a', marginBottom: '0.75rem' }}>
                Cấu Hình Gói Tour Trọn Gói (Khách sạn, Phương tiện & Điểm tham quan)
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.8rem', marginBottom: '0.8rem' }}>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    <Building2 size={15} color="#2563eb" /> Khách sạn đi kèm
                  </label>
                  <select
                    className="input-field"
                    value={tourForm.hotel_id}
                    onChange={(e) => setTourForm({ ...tourForm, hotel_id: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, background: '#fff' }}
                  >
                    <option value="">-- Không kèm khách sạn --</option>
                    {hotels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.city} • {h.stars}★ • {formatCurrency(h.price_per_night)}/đêm)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                    <Plane size={15} color="#0284c7" /> Phương tiện di chuyển
                  </label>
                  <select
                    className="input-field"
                    value={tourForm.transport_id}
                    onChange={(e) => setTourForm({ ...tourForm, transport_id: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, background: '#fff' }}
                  >
                    <option value="">-- Tự túc phương tiện --</option>
                    {transports.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        [{tr.type}] {tr.operator} ({tr.code}) — {tr.origin} → {tr.destination}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Input
                label="Các điểm tham quan du lịch trong tour (phân cách bằng dấu phẩy)"
                value={tourForm.attractions}
                onChange={(e) => setTourForm({ ...tourForm, attractions: e.target.value })}
                placeholder="vd: Thung lũng Tình Yêu, Đỉnh Langbiang, Hồ Xuân Hương, Chợ đêm Đà Lạt"
                icon={MapPin}
              />
            </div>

            <Input
              label="Đường dẫn ảnh đại diện (Image URL)"
              value={tourForm.image_url}
              onChange={(e) => setTourForm({ ...tourForm, image_url: e.target.value })}
              placeholder="https://images.unsplash.com/..."
              helperText="Link ảnh online (Unsplash, CDN hoặc lưu trữ ngoài)"
            />

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                Mô Tả Lịch Trình Chuyến Đi
              </label>
              <textarea
                className="input-field"
                rows={3}
                value={tourForm.description}
                onChange={(e) => setTourForm({ ...tourForm, description: e.target.value })}
                placeholder="Chi tiết lịch trình, địa điểm tham quan, ẩm thực..."
                style={{ width: '100%', borderRadius: 8, padding: '0.65rem 0.9rem', fontSize: '0.88rem' }}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', cursor: 'pointer', fontWeight: 600, color: '#334155', marginBottom: '1.2rem' }}>
              <input
                type="checkbox"
                checked={tourForm.is_secret === 1}
                onChange={(e) => setTourForm({ ...tourForm, is_secret: e.target.checked ? 1 : 0 })}
                style={{ width: 16, height: 16, cursor: 'pointer' }}
              />
              <span>Tour nội bộ (không hiển thị trên trang khách hàng)</span>
            </label>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
              {!editingTourId && (
                <button
                  type="button"
                  onClick={handleFillSampleTour}
                  style={{ background: 'transparent', border: 'none', color: '#2563eb', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}
                >
                  <Sparkles size={14} /> Điền tour Sa Pa mẫu
                </button>
              )}
              <div style={{ display: 'flex', gap: '0.6rem', marginLeft: 'auto' }}>
                <Button variant="outline" type="button" onClick={closeForm}>
                  Hủy Bỏ
                </Button>
                <Button variant="primary" type="submit" loading={formLoading}>
                  {editingTourId ? 'Lưu Thay Đổi' : 'Tạo Tour Mới'}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {/* TOURS TABLE */}
      <Card padding="1.2rem">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem', maxWidth: 420 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo tên tour, điểm đến, mã #ID..."
              style={{ width: '100%', padding: '0.5rem 0.75rem 0.5rem 2rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
            />
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tên Tour</th>
                <th>Điểm Đến</th>
                <th>Dịch Vụ Đi Kèm</th>
                <th>Giá</th>
                <th>Hiển thị</th>
                <th style={{ textAlign: 'right' }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {tours
                .filter((t) => {
                  const q = keyword.trim().toLowerCase();
                  if (!q) return true;
                  return [t.id, t.title, t.destination, t.hotel_name, t.transport_operator, t.transport_code]
                    .some((v) => String(v || '').toLowerCase().includes(q));
                })
                .map((t) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 700 }}>#{t.id}</td>
                  <td style={{ fontWeight: 600, color: '#1e293b' }}>{t.title}</td>
                  <td>{t.destination}</td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.76rem', color: '#475569' }}>
                      {t.hotel_name && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Building2 size={12} color="#2563eb" /> {t.hotel_name}
                        </span>
                      )}
                      {t.transport_operator && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Plane size={12} color="#0284c7" /> {t.transport_operator} ({t.transport_code})
                        </span>
                      )}
                      {!t.hotel_name && !t.transport_operator && <span style={{ color: '#94a3b8' }}>Chỉ tour cơ bản</span>}
                    </div>
                  </td>
                  <td style={{ color: '#e11d48', fontWeight: 600 }}>{formatCurrency(t.price)}</td>
                  <td>
                    <Badge variant={t.is_secret === 1 ? 'secret' : 'info'}>
                      {t.is_secret === 1 ? 'Nội bộ' : 'Công khai'}
                    </Badge>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <Button variant="outline" onClick={() => openEditForm(t)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }} icon={Edit3}>
                        Sửa
                      </Button>
                      <Button variant="danger" onClick={() => handleDeleteTour(t.id)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }} icon={Trash2}>
                        Xóa
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
};

export default AdminToursPage;
