import React, { useState, useEffect } from 'react';
import { transportService } from '../transports/transportService';
import { Trash2, Plus, Edit3, X, Sparkles, Plane, Train, Bus, Search } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import { formatCurrency } from '../../utils/formatters';

const EMPTY_FORM = {
  type: 'FLIGHT',
  operator: '',
  code: '',
  origin: '',
  destination: '',
  departure_time: '08:00',
  arrival_time: '10:00',
  duration: '2h 00m',
  price: '',
  available_seats: 40,
  cabin_class: 'Phổ thông',
  image_url: '',
};

const ProviderTransportsPage = () => {
  const [transports, setTransports] = useState([]);
  const [msg, setMsg] = useState('');
  const [keyword, setKeyword] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const loadTransports = async () => {
    try {
      const res = await transportService.getMyTransports();
      if (res.data) {
        setTransports(res.data || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTransports();
  }, []);

  const openCreateForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (tr) => {
    setForm({
      type: tr.type || 'FLIGHT',
      operator: tr.operator || '',
      code: tr.code || '',
      origin: tr.origin || '',
      destination: tr.destination || '',
      departure_time: tr.departure_time || '',
      arrival_time: tr.arrival_time || '',
      duration: tr.duration || '',
      price: tr.price || '',
      available_seats: tr.available_seats ?? 30,
      cabin_class: tr.cabin_class || 'Phổ thông',
      image_url: tr.image_url || '',
    });
    setEditingId(tr.id);
    setFormError('');
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError('');
  };

  const handleFillSample = () => {
    setForm({
      type: 'COACH',
      operator: 'Limousine Hải Vân VIP',
      code: 'HV-VIP99',
      origin: 'Hà Nội (Mỹ Đình)',
      destination: 'Hạ Long (Bãi Cháy)',
      departure_time: '07:30',
      arrival_time: '10:00',
      duration: '2h 30m',
      price: 320000,
      available_seats: 16,
      cabin_class: 'Ghế thương gia Massage',
      image_url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop',
    });
    setFormError('');
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Xóa chuyến phương tiện #${id}?`)) return;
    setMsg('');
    try {
      const res = await transportService.deleteTransport(id);
      if (res.success) {
        setMsg(`✅ ${res.message}`);
        loadTransports();
      }
    } catch (err) {
      setMsg(`❌ Lỗi: ${err.message}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        available_seats: Number(form.available_seats),
      };
      if (editingId) {
        const res = await transportService.updateTransport(editingId, payload);
        if (res.success) {
          setMsg(`✅ ${res.message || 'Cập nhật phương tiện thành công'}`);
          closeForm();
          loadTransports();
        }
      } else {
        const res = await transportService.createTransport(payload);
        if (res.success) {
          setMsg(`✅ ${res.message || 'Đăng chuyến phương tiện mới thành công'}`);
          closeForm();
          loadTransports();
        }
      }
    } catch (err) {
      setFormError(err.message || 'Không thể lưu thông tin phương tiện.');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Phương Tiện Di Chuyển Của Tôi</h1>
          <p>Đăng tải và quản lý các chuyến bay, tàu hỏa, xe Limousine do bạn cung cấp.</p>
        </div>
        <Button variant="primary" icon={Plus} onClick={openCreateForm}>
          Đăng Phương Tiện Mới
        </Button>
      </div>

      {msg && (
        <div style={{ padding: '0.8rem 1.2rem', borderRadius: 8, background: '#fff', border: '1px solid #cbd5e1', marginBottom: '1.5rem', fontWeight: 600 }}>
          {msg}
        </div>
      )}

      {isFormOpen && (
        <Card padding="1.4rem" style={{ marginBottom: '1.8rem', border: '2px solid #0284c7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0e7490', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {editingId ? <Edit3 size={18} /> : <Plus size={18} />}
              {editingId ? `Cập Nhật Phương Tiện #${editingId}` : 'Đăng Chuyến Phương Tiện Mới'}
            </h4>
            <button type="button" onClick={closeForm} style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer' }}>
              <X size={20} />
            </button>
          </div>

          {formError && (
            <div style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.85rem' }}>
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.8rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Loại phương tiện
                </label>
                <select
                  className="input-field"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, background: '#fff' }}
                >
                  <option value="FLIGHT">Máy bay (FLIGHT)</option>
                  <option value="TRAIN">Tàu hỏa (TRAIN)</option>
                  <option value="COACH">Xe Limousine VIP (COACH)</option>
                </select>
              </div>
              <Input label="Hãng bay / Nhà xe" value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value })} placeholder="vd: Vietnam Airlines, Phương Trang" required />
              <Input label="Mã chuyến" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="vd: VN-214, PT-VIP24" required />
              <Input label="Nơi đi" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} placeholder="vd: Hà Nội (HAN)" required />
              <Input label="Nơi đến" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} placeholder="vd: Đà Nẵng (DAD)" required />
              <Input label="Giờ khởi hành" value={form.departure_time} onChange={(e) => setForm({ ...form, departure_time: e.target.value })} placeholder="08:00" required />
              <Input label="Giờ đến" value={form.arrival_time} onChange={(e) => setForm({ ...form, arrival_time: e.target.value })} placeholder="10:15" required />
              <Input label="Thời lượng" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="2h 15m" required />
              <Input label="Giá vé (VNĐ)" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="1500000" required />
              <Input label="Số ghế trống" type="number" min={0} value={form.available_seats} onChange={(e) => setForm({ ...form, available_seats: e.target.value })} required />
              <Input label="Hạng ghế / Cabin" value={form.cabin_class} onChange={(e) => setForm({ ...form, cabin_class: e.target.value })} placeholder="Phổ thông / Thương gia / VIP" />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.6rem' }}>
              {!editingId && (
                <button
                  type="button"
                  onClick={handleFillSample}
                  style={{ background: 'transparent', border: 'none', color: '#0284c7', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}
                >
                  <Sparkles size={14} /> Điền chuyến Limousine mẫu
                </button>
              )}
              <div style={{ display: 'flex', gap: '0.6rem', marginLeft: 'auto' }}>
                <Button variant="outline" type="button" onClick={closeForm}>Hủy Bỏ</Button>
                <Button variant="primary" type="submit" loading={formLoading}>
                  {editingId ? 'Lưu Thay Đổi' : 'Đăng Chuyến'}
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
              placeholder="Tìm theo hãng, mã chuyến, nơi đi/đến..."
              style={{ width: '100%', padding: '0.5rem 0.75rem 0.5rem 2rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
            />
          </div>
        </div>
        {transports.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#64748b', padding: '2rem 0' }}>
            Bạn chưa đăng chuyến phương tiện nào. Hãy bấm <strong>Đăng Phương Tiện Mới</strong> để bắt đầu.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Phương Tiện</th>
                  <th>Tuyến Đường</th>
                  <th>Giờ Đi / Đến</th>
                  <th>Giá Vé</th>
                  <th>Ghế Trống</th>
                  <th style={{ textAlign: 'right' }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {transports
                  .filter((tr) => {
                    const q = keyword.trim().toLowerCase();
                    if (!q) return true;
                    return [tr.id, tr.operator, tr.code, tr.origin, tr.destination, tr.cabin_class, tr.type]
                      .some((v) => String(v || '').toLowerCase().includes(q));
                  })
                  .map((tr) => (
                  <tr key={tr.id}>
                    <td style={{ fontWeight: 700 }}>#{tr.id}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 5 }}>
                        {tr.type === 'TRAIN' ? <Train size={14} color="#15803d" /> : tr.type === 'COACH' ? <Bus size={14} color="#d97706" /> : <Plane size={14} color="#2563eb" />}
                        {tr.operator} ({tr.code})
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{tr.cabin_class}</div>
                    </td>
                    <td>{tr.origin} ➔ {tr.destination}</td>
                    <td>{tr.departure_time} – {tr.arrival_time}</td>
                    <td style={{ color: '#e11d48', fontWeight: 600 }}>{formatCurrency(tr.price)}</td>
                    <td>
                      <Badge variant={tr.available_seats > 0 ? 'success' : 'danger'}>
                        {tr.available_seats} ghế
                      </Badge>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                        <Button variant="outline" onClick={() => openEditForm(tr)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }} icon={Edit3}>Sửa</Button>
                        <Button variant="danger" onClick={() => handleDelete(tr.id)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }} icon={Trash2}>Xóa</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
};

export default ProviderTransportsPage;
