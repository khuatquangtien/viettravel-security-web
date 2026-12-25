import React, { useState, useEffect } from 'react';
import { hotelService } from '../hotels/hotelService';
import { Trash2, Plus, Edit3, X, Sparkles, Star, Search } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import { formatCurrency } from '../../utils/formatters';

const DEFAULT_ROOM_TIERS = [
  { room_name: 'Phòng Deluxe (2 người)', capacity: 2, bed_info: '1 giường King hoặc 2 giường đơn', price_per_night: 1500000, available_rooms: 6 },
  { room_name: 'Family Suite (4 người)', capacity: 4, bed_info: '2 giường đôi Queen lớn', price_per_night: 2500000, available_rooms: 4 },
  { room_name: 'Grand Group Suite (6 người)', capacity: 6, bed_info: '3 giường King, ban công rộng', price_per_night: 3500000, available_rooms: 2 },
];

const EMPTY_FORM = {
  name: '',
  city: '',
  address: '',
  stars: 5,
  room_type: '',
  price_per_night: '',
  available_rooms: 15,
  amenities: '',
  description: '',
  image_url: '',
  rooms: DEFAULT_ROOM_TIERS,
};

const AdminHotelsPage = ({ providerMode = false }) => {
  const [hotels, setHotels] = useState([]);
  const [msg, setMsg] = useState('');
  const [keyword, setKeyword] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const loadHotels = async () => {
    try {
      const res = providerMode ? await hotelService.getMyHotels() : await hotelService.getHotels();
      if (res.success && res.data) {
        setHotels(res.data.hotels || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadHotels();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm(`Xóa khách sạn #${id}?`)) return;
    setMsg('');
    try {
      const res = await hotelService.deleteHotel(id);
      if (res.success) {
        setMsg(`✅ ${res.message}`);
        loadHotels();
      }
    } catch (err) {
      setMsg(`❌ Lỗi: ${err.message}`);
    }
  };

  const openCreateForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (h) => {
    setForm({
      name: h.name || '',
      city: h.city || '',
      address: h.address || '',
      stars: h.stars || 4,
      room_type: h.room_type || '',
      price_per_night: h.price_per_night || '',
      available_rooms: h.available_rooms ?? 10,
      amenities: h.amenities || '',
      description: h.description || '',
      image_url: h.image_url || '',
      rooms: h.rooms && h.rooms.length > 0
        ? h.rooms.map((r) => ({
            room_name: r.room_name,
            capacity: r.capacity,
            bed_info: r.bed_info || '',
            price_per_night: r.price_per_night,
            available_rooms: r.available_rooms,
          }))
        : DEFAULT_ROOM_TIERS,
    });
    setEditingId(h.id);
    setFormError('');
    setIsFormOpen(true);
  };

  const updateRoomRow = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r, i) => (i === index ? { ...r, [field]: value } : r)),
    }));
  };

  const addRoomRow = () => {
    setForm((prev) => ({
      ...prev,
      rooms: [
        ...prev.rooms,
        { room_name: 'Phòng Nhóm Lớn (8 người)', capacity: 8, bed_info: '4 giường đôi', price_per_night: 4500000, available_rooms: 2 },
      ],
    }));
  };

  const removeRoomRow = (index) => {
    setForm((prev) => ({
      ...prev,
      rooms: prev.rooms.length > 1 ? prev.rooms.filter((_, i) => i !== index) : prev.rooms,
    }));
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError('');
  };

  const handleFillSample = () => {
    setForm({
      name: 'FLC Luxury Hotel Quy Nhon',
      city: 'Quy Nhơn',
      address: 'Khu 4, Nhơn Lý - Bãi biển Cát Tiến, TP. Quy Nhơn',
      stars: 5,
      room_type: 'Studio Suite Hướng Biển',
      price_per_night: 2450000,
      available_rooms: 16,
      amenities: 'Bãi biển riêng, Hồ bơi nước mặn, Ăn sáng Buffet, Sân Golf, Spa',
      description: 'Khu nghỉ dưỡng 5 sao trải dài bên bờ biển Nhơn Lý hoang sơ, gần Kỳ Co và Eo Gió.',
      image_url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop',
      rooms: [
        { room_name: 'Studio Suite Hướng Biển (2 người)', capacity: 2, bed_info: '1 giường King', price_per_night: 2450000, available_rooms: 8 },
        { room_name: 'Family Suite 2 Phòng Ngủ (4 người)', capacity: 4, bed_info: '2 giường King + phòng khách', price_per_night: 3950000, available_rooms: 5 },
        { room_name: 'Ocean Villa 3 Phòng Ngủ (6 người)', capacity: 6, bed_info: '3 giường King + hồ bơi riêng', price_per_night: 5800000, available_rooms: 3 },
      ],
    });
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');

    try {
      const normalizedRooms = (form.rooms || []).map((r) => ({
        room_name: r.room_name,
        capacity: Number(r.capacity) || 2,
        bed_info: r.bed_info || '',
        price_per_night: Number(r.price_per_night) || Number(form.price_per_night) || 1000000,
        available_rooms: Number(r.available_rooms ?? 5),
      }));

      const payload = {
        ...form,
        stars: Number(form.stars),
        price_per_night: Number(form.price_per_night) || normalizedRooms[0]?.price_per_night || 1000000,
        available_rooms: Number(form.available_rooms),
        rooms: normalizedRooms,
      };

      if (editingId) {
        const res = await hotelService.updateHotel(editingId, payload);
        if (res.success) {
          setMsg(`✅ ${res.message || `Cập nhật khách sạn #${editingId} thành công`}`);
          closeForm();
          loadHotels();
        }
      } else {
        const res = await hotelService.createHotel(payload);
        if (res.success) {
          setMsg(`✅ ${res.message || 'Thêm khách sạn mới thành công'}`);
          closeForm();
          loadHotels();
        }
      }
    } catch (err) {
      setFormError(err.message || 'Lỗi khi lưu thông tin khách sạn.');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>{providerMode ? 'Khách Sạn Của Tôi' : 'Quản lý Khách Sạn'}</h1>
          <p>
            {providerMode
              ? 'Đăng tải và quản lý khách sạn cùng các hạng phòng (2, 4, 6 người...) của bạn.'
              : 'Thêm, chỉnh sửa, cập nhật số phòng trống và xóa khách sạn đối tác.'}
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={openCreateForm}>
          {providerMode ? 'Đăng Khách Sạn Mới' : 'Thêm Khách Sạn Mới'}
        </Button>
      </div>

      {msg && (
        <div style={{ padding: '0.8rem 1.2rem', borderRadius: 8, background: '#fff', border: '1px solid #cbd5e1', marginBottom: '1.5rem', fontWeight: 600 }}>
          {msg}
        </div>
      )}

      {isFormOpen && (
        <Card padding="1.4rem" style={{ marginBottom: '1.8rem', border: '2px solid #3b82f6' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {editingId ? <Edit3 size={18} /> : <Plus size={18} />}
              {editingId ? `Cập Nhật Khách Sạn #${editingId}` : 'Thêm Khách Sạn Mới'}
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

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.8rem' }}>
              <Input
                label="Tên Khách Sạn"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="vd: Dalat Palace Heritage Hotel"
                required
              />
              <Input
                label="Thành Phố / Điểm Đến"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="vd: Đà Lạt, Đà Nẵng, Phú Quốc..."
                required
              />
              <Input
                label="Địa Chỉ Chi Tiết"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="vd: 02 Trần Phú, TP. Đà Lạt"
                required
              />
              <Input
                label="Loại Phòng Tiêu Chuẩn"
                value={form.room_type}
                onChange={(e) => setForm({ ...form, room_type: e.target.value })}
                placeholder="vd: Deluxe Hướng Biển"
                required
              />
              <Input
                label="Giá Mỗi Đêm (VNĐ)"
                type="number"
                value={form.price_per_night}
                onChange={(e) => setForm({ ...form, price_per_night: e.target.value })}
                placeholder="vd: 2500000"
                required
              />
              <Input
                label="Hạng Sao (3 - 5)"
                type="number"
                min={1}
                max={5}
                value={form.stars}
                onChange={(e) => setForm({ ...form, stars: e.target.value })}
                required
              />
              <Input
                label="Số Phòng Trống"
                type="number"
                min={0}
                value={form.available_rooms}
                onChange={(e) => setForm({ ...form, available_rooms: e.target.value })}
                required
              />
            </div>

            {/* Room Tiers Configuration (2, 4, 6 guests...) */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1e3a8a' }}>
                  Các hạng phòng theo số người (2, 4, 6, 8 người...)
                </span>
                <Button type="button" variant="outline" onClick={addRoomRow} style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }} icon={Plus}>
                  Thêm hạng phòng
                </Button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {(form.rooms || []).map((rm, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '2fr 80px 1.6fr 125px 80px auto',
                      gap: '0.5rem',
                      alignItems: 'center',
                      background: '#ffffff',
                      padding: '0.6rem',
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <input
                      className="input-field"
                      placeholder="Tên hạng phòng"
                      value={rm.room_name}
                      onChange={(e) => updateRoomRow(idx, 'room_name', e.target.value)}
                      required
                    />
                    <input
                      className="input-field"
                      type="number"
                      min={1}
                      placeholder="Người"
                      title="Số người tối đa"
                      value={rm.capacity}
                      onChange={(e) => updateRoomRow(idx, 'capacity', e.target.value)}
                      required
                    />
                    <input
                      className="input-field"
                      placeholder="Mô tả giường"
                      value={rm.bed_info}
                      onChange={(e) => updateRoomRow(idx, 'bed_info', e.target.value)}
                    />
                    <input
                      className="input-field"
                      type="number"
                      placeholder="Giá/đêm"
                      value={rm.price_per_night}
                      onChange={(e) => updateRoomRow(idx, 'price_per_night', e.target.value)}
                      required
                    />
                    <input
                      className="input-field"
                      type="number"
                      min={0}
                      placeholder="SL"
                      title="Số phòng trống"
                      value={rm.available_rooms}
                      onChange={(e) => updateRoomRow(idx, 'available_rooms', e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => removeRoomRow(idx)}
                      disabled={form.rooms.length <= 1}
                      style={{ background: 'transparent', border: 'none', color: '#dc2626', cursor: 'pointer', padding: 4 }}
                      title="Xóa hạng phòng"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <Input
              label="Tiện Ích (phân cách bằng dấu phẩy)"
              value={form.amenities}
              onChange={(e) => setForm({ ...form, amenities: e.target.value })}
              placeholder="Wi-Fi miễn phí, Ăn sáng Buffet, Hồ bơi vô cực, Spa..."
            />

            <Input
              label="Đường dẫn ảnh đại diện (Image URL)"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="https://images.unsplash.com/..."
            />

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                Mô Tả Khách Sạn
              </label>
              <textarea
                className="input-field"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Mô tả không gian, vị trí, điểm nổi bật..."
                style={{ width: '100%', borderRadius: 8, padding: '0.65rem 0.9rem', fontSize: '0.88rem' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
              {!editingId && (
                <button
                  type="button"
                  onClick={handleFillSample}
                  style={{ background: 'transparent', border: 'none', color: '#2563eb', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}
                >
                  <Sparkles size={14} /> Điền khách sạn Quy Nhơn mẫu
                </button>
              )}
              <div style={{ display: 'flex', gap: '0.6rem', marginLeft: 'auto' }}>
                <Button variant="outline" type="button" onClick={closeForm}>
                  Hủy Bỏ
                </Button>
                <Button variant="primary" type="submit" loading={formLoading}>
                  {editingId ? 'Lưu Thay Đổi' : 'Tạo Khách Sạn'}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      <Card padding="1.2rem">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem', maxWidth: 420 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo tên khách sạn, thành phố, địa chỉ..."
              style={{ width: '100%', padding: '0.5rem 0.75rem 0.5rem 2rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
            />
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tên Khách Sạn</th>
                <th>Thành Phố</th>
                <th>Hạng Sao</th>
                <th>Giá / Đêm</th>
                <th>Phòng Trống</th>
                <th style={{ textAlign: 'right' }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {hotels
                .filter((h) => {
                  const q = keyword.trim().toLowerCase();
                  if (!q) return true;
                  return [h.id, h.name, h.city, h.address, h.room_type]
                    .some((v) => String(v || '').toLowerCase().includes(q));
                })
                .map((h) => (
                <tr key={h.id}>
                  <td style={{ fontWeight: 700 }}>#{h.id}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#1e293b' }}>{h.name}</div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                      {h.rooms && h.rooms.length > 0
                        ? h.rooms.map((r) => `${r.capacity} người`).join(' • ')
                        : h.room_type}
                    </div>
                  </td>
                  <td>{h.city}</td>
                  <td>
                    <span style={{ color: '#f59e0b', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Star size={14} fill="#f59e0b" /> {h.stars}
                    </span>
                  </td>
                  <td style={{ color: '#e11d48', fontWeight: 600 }}>{formatCurrency(h.price_per_night)}</td>
                  <td>
                    <Badge variant={h.available_rooms > 0 ? 'success' : 'danger'}>
                      {h.available_rooms} phòng
                    </Badge>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <Button variant="outline" onClick={() => openEditForm(h)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }} icon={Edit3}>
                        Sửa
                      </Button>
                      <Button variant="danger" onClick={() => handleDelete(h.id)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }} icon={Trash2}>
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

export default AdminHotelsPage;
