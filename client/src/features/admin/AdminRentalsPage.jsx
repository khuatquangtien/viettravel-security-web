import React, { useState, useEffect } from 'react';
import { Plus, Edit3, EyeOff, Eye, X } from 'lucide-react';
import { rentalService } from '../rentals/rentalService';
import { VEHICLE_TYPES, STATUS_META, formatDay } from '../rentals/rentalConstants';
import { formatCurrency } from '../../utils/formatters';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';

const EMPTY = { type: 'BICYCLE', name: '', location: '', price_per_day: '', quantity: '', description: '', image_url: '' };
const cell = { padding: '0.6rem 0.7rem', borderBottom: '1px solid #e2e8f0', fontSize: '0.88rem', textAlign: 'left' };

const AdminRentalsPage = () => {
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(null); // null = đóng
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [v, b] = await Promise.all([rentalService.adminGetVehicles(), rentalService.adminGetBookings()]);
      setVehicles(v.data || []);
      setBookings(b.data || []);
    } catch (err) {
      setMsg(`❌ ${err.message}`);
    }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(EMPTY); setEditingId(null); setMsg(''); };
  const openEdit = (v) => {
    setForm({ type: v.type, name: v.name, location: v.location, price_per_day: v.price_per_day, quantity: v.quantity, description: v.description || '', image_url: v.image_url || '' });
    setEditingId(v.id);
    setMsg('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    const payload = { ...form, price_per_day: Number(form.price_per_day), quantity: Number(form.quantity) };
    try {
      const res = editingId ? await rentalService.adminUpdateVehicle(editingId, payload) : await rentalService.adminCreateVehicle(payload);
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
      await rentalService.adminUpdateVehicle(v.id, { is_active: v.is_active ? 0 : 1 });
      load();
    } catch (err) {
      setMsg(`❌ ${err.message}`);
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await rentalService.adminUpdateBookingStatus(id, status);
      setMsg(`✅ Đã cập nhật đơn #${id}`);
      load();
    } catch (err) {
      setMsg(`❌ ${err.message}`);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1rem' }}>Quản lý Thuê xe đạp / xe máy</h1>
      {msg && <div style={{ marginBottom: '1rem', padding: '0.7rem 1rem', background: '#f1f5f9', borderRadius: '8px', fontSize: '0.9rem' }}>{msg}</div>}

      <Card style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>Danh sách xe ({vehicles.length})</h3>
          <Button icon={Plus} onClick={openCreate}>Thêm xe</Button>
        </div>

        {form && (
          <form onSubmit={submit} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', marginBottom: '1rem', background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
              <strong>{editingId ? `Sửa xe #${editingId}` : 'Thêm xe mới'}</strong>
              <button type="button" onClick={() => setForm(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }} aria-label="Đóng"><X size={18} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0 1rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>Loại xe</label>
                <select value={form.type} onChange={set('type')} style={{ width: '100%', padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  {Object.entries(VEHICLE_TYPES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
                </select>
              </div>
              <Input label="Tên xe" value={form.name} onChange={set('name')} required />
              <Input label="Nơi nhận xe" value={form.location} onChange={set('location')} required />
              <Input label="Giá thuê / ngày (đ)" type="number" value={form.price_per_day} onChange={set('price_per_day')} required />
              <Input label="Số lượng xe" type="number" value={form.quantity} onChange={set('quantity')} required />
              <Input label="Link ảnh" value={form.image_url} onChange={set('image_url')} />
            </div>
            <Input label="Mô tả" value={form.description} onChange={set('description')} />
            <Button type="submit" loading={saving}>{editingId ? 'Lưu thay đổi' : 'Thêm xe'}</Button>
          </form>
        )}

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>{['#', 'Xe', 'Loại', 'Nơi nhận', 'Giá/ngày', 'SL', 'Trạng thái', ''].map((h) => <th key={h} style={{ ...cell, color: '#64748b', fontSize: '0.78rem', textTransform: 'uppercase' }}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id} style={{ opacity: v.is_active ? 1 : 0.5 }}>
                  <td style={cell}>{v.id}</td>
                  <td style={cell}><strong>{v.name}</strong></td>
                  <td style={cell}>{VEHICLE_TYPES[v.type]?.label}</td>
                  <td style={cell}>{v.location}</td>
                  <td style={cell}>{formatCurrency(v.price_per_day)}</td>
                  <td style={cell}>{v.quantity}</td>
                  <td style={cell}><Badge variant={v.is_active ? 'success' : 'danger'}>{v.is_active ? 'Đang cho thuê' : 'Đã ẩn'}</Badge></td>
                  <td style={{ ...cell, whiteSpace: 'nowrap' }}>
                    <Button variant="ghost" icon={Edit3} onClick={() => openEdit(v)}>Sửa</Button>
                    <Button variant="ghost" icon={v.is_active ? EyeOff : Eye} onClick={() => toggleActive(v)}>{v.is_active ? 'Ẩn' : 'Hiện'}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Đơn thuê xe ({bookings.length})</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>{['Mã', 'Khách hàng', 'Xe', 'SL', 'Ngày thuê', 'Tổng tiền', 'Trạng thái'].map((h) => <th key={h} style={{ ...cell, color: '#64748b', fontSize: '0.78rem', textTransform: 'uppercase' }}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td style={cell}>#{b.id}</td>
                  <td style={cell}>{b.customer_name}</td>
                  <td style={cell}>{b.vehicle_name}</td>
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
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminRentalsPage;
