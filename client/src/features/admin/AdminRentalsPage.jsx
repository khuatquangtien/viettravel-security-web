import React, { useState, useEffect } from 'react';
import { Plus, Edit3, EyeOff, Eye, Trash2, X, Search } from 'lucide-react';
import { rentalService } from '../rentals/rentalService';
import { VEHICLE_TYPES, STATUS_META, RENTAL_LOCATIONS, formatDay } from '../rentals/rentalConstants';
import { formatCurrency } from '../../utils/formatters';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';

const EMPTY = { type: 'MOTORBIKE', name: '', location: RENTAL_LOCATIONS[0], price_per_day: '', quantity: '', description: '', image_url: '', provider_id: '' };
const cell = { padding: '0.6rem 0.7rem', borderBottom: '1px solid #e2e8f0', fontSize: '0.88rem', textAlign: 'left' };
const selectStyle = { width: '100%', padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1' };
const labelStyle = { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' };

// Admin quản lý toàn bộ xe và đơn; nhà cung cấp (scope="provider") chỉ thấy và sửa xe, đơn của chính mình.
const API = {
  admin: {
    vehicles: rentalService.adminGetVehicles, create: rentalService.adminCreateVehicle, update: rentalService.adminUpdateVehicle,
    bookings: rentalService.adminGetBookings, setStatus: rentalService.adminUpdateBookingStatus,
  },
  provider: {
    vehicles: rentalService.providerGetVehicles, create: rentalService.providerCreateVehicle, update: rentalService.providerUpdateVehicle,
    remove: rentalService.providerDeleteVehicle, bookings: rentalService.providerGetBookings, setStatus: rentalService.providerUpdateBookingStatus,
  },
};

const AdminRentalsPage = ({ scope = 'admin' }) => {
  const isProvider = scope === 'provider';
  const api = API[scope];
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [providers, setProviders] = useState([]);
  const [msg, setMsg] = useState('');
  const [keyword, setKeyword] = useState('');
  const [form, setForm] = useState(null); // null = đóng
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [v, b] = await Promise.all([api.vehicles(), api.bookings()]);
      setVehicles(v.data || []);
      setBookings(b.data || []);
      if (!isProvider) setProviders((await rentalService.adminGetProviders()).data || []);
    } catch (err) {
      setMsg(`❌ ${err.message}`);
    }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const openCreate = () => { setForm(EMPTY); setEditingId(null); setMsg(''); };
  const openEdit = (v) => {
    setForm({
      type: v.type, name: v.name, location: v.location, price_per_day: v.price_per_day, quantity: v.quantity,
      description: v.description || '', image_url: v.image_url || '', provider_id: v.provider_id || '',
    });
    setEditingId(v.id);
    setMsg('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    const payload = { ...form, price_per_day: Number(form.price_per_day), quantity: Number(form.quantity) };
    if (isProvider) delete payload.provider_id; // chủ xe luôn là chính nhà cung cấp, server cũng bỏ qua trường này
    else payload.provider_id = form.provider_id === '' ? null : Number(form.provider_id);
    try {
      const res = editingId ? await api.update(editingId, payload) : await api.create(payload);
      setMsg(`✅ ${res.message}`);
      setForm(null);
      load();
    } catch (err) {
      setMsg(`❌ ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (v) => {
    try {
      await api.update(v.id, { is_active: v.is_active ? 0 : 1 });
      load();
    } catch (err) {
      setMsg(`❌ ${err.message}`);
    }
  };

  const removeVehicle = async (v) => {
    if (!window.confirm(`Xóa xe "${v.name}" (${v.location})?`)) return;
    try {
      const res = await api.remove(v.id);
      setMsg(`✅ ${res.message}`);
      load();
    } catch (err) {
      setMsg(`❌ ${err.message}`);
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await api.setStatus(id, status);
      setMsg(`✅ Đã cập nhật đơn #${id}`);
      load();
    } catch (err) {
      setMsg(`❌ ${err.message}`);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const locations = form && !RENTAL_LOCATIONS.includes(form.location) && form.location ? [form.location, ...RENTAL_LOCATIONS] : RENTAL_LOCATIONS;
  const head = (cols) => <tr>{cols.map((h) => <th key={h} style={{ ...cell, color: '#64748b', fontSize: '0.78rem', textTransform: 'uppercase' }}>{h}</th>)}</tr>;

  return (
    <div>
      {!isProvider && <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1rem' }}>Quản lý Thuê xe đạp / xe máy</h1>}
      {msg && <div style={{ marginBottom: '1rem', padding: '0.7rem 1rem', background: '#f1f5f9', borderRadius: '8px', fontSize: '0.9rem' }}>{msg}</div>}

      <Card style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>{isProvider ? 'Xe của tôi' : 'Danh sách xe'} ({vehicles.length})</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search size={15} color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm tên xe, địa điểm, khách thuê..."
                style={{ padding: '0.45rem 0.75rem 0.45rem 2rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.86rem', width: 240 }}
              />
            </div>
            <Button icon={Plus} onClick={openCreate}>Thêm xe</Button>
          </div>
        </div>

        {form && (
          <form onSubmit={submit} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', marginBottom: '1rem', background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
              <strong>{editingId ? `Sửa xe #${editingId}` : 'Thêm xe mới'}</strong>
              <button type="button" onClick={() => setForm(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }} aria-label="Đóng"><X size={18} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0 1rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Loại xe</label>
                <select value={form.type} onChange={set('type')} style={selectStyle}>
                  {Object.entries(VEHICLE_TYPES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
                </select>
              </div>
              <Input label="Tên xe" value={form.name} onChange={set('name')} required />
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Nơi nhận xe (điểm đến)</label>
                <select value={form.location} onChange={set('location')} style={selectStyle}>
                  {locations.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <Input label="Giá thuê / ngày (đ)" type="number" value={form.price_per_day} onChange={set('price_per_day')} required />
              <Input label="Số lượng xe" type="number" value={form.quantity} onChange={set('quantity')} required />
              <Input label="Link ảnh" value={form.image_url} onChange={set('image_url')} />
              {!isProvider && (
                <div style={{ marginBottom: '1rem' }}>
                  <label style={labelStyle}>Nhà cung cấp</label>
                  <select value={form.provider_id} onChange={set('provider_id')} style={selectStyle}>
                    <option value="">Hệ thống (admin)</option>
                    {providers.map((p) => <option key={p.id} value={p.id}>{p.business_name}</option>)}
                  </select>
                </div>
              )}
            </div>
            <Input label="Mô tả" value={form.description} onChange={set('description')} />
            <Button type="submit" loading={saving}>{editingId ? 'Lưu thay đổi' : 'Thêm xe'}</Button>
          </form>
        )}

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>{head(['#', 'Xe', 'Loại', 'Nơi nhận', ...(isProvider ? [] : ['Nhà cung cấp']), 'Giá/ngày', 'SL', 'Trạng thái', ''])}</thead>
            <tbody>
              {vehicles
                .filter((v) => {
                  const q = keyword.trim().toLowerCase();
                  if (!q) return true;
                  return [v.id, v.name, v.location, v.type, VEHICLE_TYPES[v.type]?.label, v.provider_name]
                    .some((val) => String(val || '').toLowerCase().includes(q));
                })
                .map((v) => (
                <tr key={v.id} style={{ opacity: v.is_active ? 1 : 0.5 }}>
                  <td style={cell}>{v.id}</td>
                  <td style={cell}><strong>{v.name}</strong></td>
                  <td style={cell}>{VEHICLE_TYPES[v.type]?.label}</td>
                  <td style={cell}>{v.location}</td>
                  {!isProvider && <td style={cell}>{v.provider_name || '—'}</td>}
                  <td style={cell}>{formatCurrency(v.price_per_day)}</td>
                  <td style={cell}>{v.quantity}</td>
                  <td style={cell}><Badge variant={v.is_active ? 'success' : 'danger'}>{v.is_active ? 'Đang cho thuê' : 'Đã ẩn'}</Badge></td>
                  <td style={{ ...cell, whiteSpace: 'nowrap' }}>
                    <Button variant="ghost" icon={Edit3} onClick={() => openEdit(v)}>Sửa</Button>
                    <Button variant="ghost" icon={v.is_active ? EyeOff : Eye} onClick={() => toggleActive(v)}>{v.is_active ? 'Ẩn' : 'Hiện'}</Button>
                    {isProvider && <Button variant="ghost" icon={Trash2} onClick={() => removeVehicle(v)}>Xóa</Button>}
                  </td>
                </tr>
              ))}
              {vehicles.length === 0 && <tr><td style={cell} colSpan={9}>Chưa có xe nào.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>{isProvider ? 'Đơn thuê xe của khách' : 'Đơn thuê xe'} ({bookings.length})</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>{head(['Mã', 'Khách hàng', 'Xe', 'Kèm tour', ...(isProvider ? [] : ['Nhà cung cấp']), 'SL', 'Ngày thuê', 'Tổng tiền', 'Trạng thái'])}</thead>
            <tbody>
              {bookings
                .filter((b) => {
                  const q = keyword.trim().toLowerCase();
                  if (!q) return true;
                  return [b.id, b.customer_name, b.vehicle_name, b.location, b.tour_title, b.provider_name]
                    .some((val) => String(val || '').toLowerCase().includes(q));
                })
                .map((b) => (
                <tr key={b.id}>
                  <td style={cell}>#{b.id}</td>
                  <td style={cell}>{b.customer_name}</td>
                  <td style={cell}>{b.vehicle_name} <span style={{ color: '#64748b' }}>({b.location})</span></td>
                  <td style={cell}>{b.tour_title || '—'}</td>
                  {!isProvider && <td style={cell}>{b.provider_name || '—'}</td>}
                  <td style={cell}>{b.quantity}</td>
                  <td style={cell}>{formatDay(b.start_date)} → {formatDay(b.end_date)}</td>
                  <td style={cell}>{formatCurrency(b.total_amount)}</td>
                  <td style={cell}>
                    <select value={b.status} onChange={(e) => changeStatus(b.id, e.target.value)} style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                      {Object.entries(STATUS_META).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && <tr><td style={cell} colSpan={9}>Chưa có đơn thuê nào.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminRentalsPage;
