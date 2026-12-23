import React, { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

const statusText = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối', suspended: 'Tạm khóa' };
export default function AdminProvidersPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = async () => {
    setLoading(true); setError('');
    try { const r = await axiosClient.get('/providers/admin/applications', { params: status ? { status } : {} }); setItems(r.data || []); }
    catch (e) { setError(e.message || 'Không tải được danh sách.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [status]);
  const review = async (id, nextStatus) => {
    const reason = nextStatus === 'rejected' ? window.prompt('Nhập lý do từ chối (có thể để trống):') : '';
    if (nextStatus === 'rejected' && reason === null) return;
    try { await axiosClient.patch(`/providers/admin/applications/${id}/review`, { status: nextStatus, reason }); await load(); }
    catch (e) { window.alert(e.message || 'Không cập nhật được trạng thái.'); }
  };
  return <section>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
      <div><h1 style={{ marginBottom: 6 }}>Quản lý nhà cung cấp</h1><p style={{ color: '#64748b', margin: 0 }}>Xét duyệt đơn vị đăng ký kinh doanh dịch vụ cho thuê xe.</p></div>
      <select value={status} onChange={e => setStatus(e.target.value)} className="input-field" style={{ padding: 10, borderRadius: 8 }}><option value="pending">Chờ duyệt</option><option value="approved">Đã duyệt</option><option value="rejected">Đã từ chối</option><option value="suspended">Đang tạm khóa</option><option value="">Tất cả</option></select>
    </div>
    {error && <p style={{ color: '#b91c1c' }}>{error}</p>}
    {loading ? <p>Đang tải...</p> : items.length === 0 ? <p>Không có hồ sơ nhà cung cấp.</p> : <div style={{ display: 'grid', gap: 14 }}>{items.map(p => <article key={p.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}><h3 style={{ margin: 0 }}>{p.business_name}</h3><strong>{statusText[p.status]}</strong></div>
      <p style={{ margin: '8px 0 4px' }}>Người đại diện: {p.full_name} (@{p.username})</p><p style={{ margin: '4px 0' }}>Địa chỉ: {p.business_address}</p><p style={{ margin: '4px 0' }}>Điện thoại: {p.business_phone}</p>{p.description && <p>{p.description}</p>}{p.review_reason && <p style={{ color: '#b91c1c' }}>Lý do: {p.review_reason}</p>}
      {p.status !== 'approved' && <button onClick={() => review(p.id, 'approved')} style={btn('#15803d')}>Phê duyệt</button>}{p.status !== 'rejected' && <button onClick={() => review(p.id, 'rejected')} style={btn('#b91c1c')}>Từ chối</button>}{p.status === 'approved' && <button onClick={() => review(p.id, 'suspended')} style={btn('#475569')}>Tạm khóa</button>}{p.status === 'suspended' && <button onClick={() => review(p.id, 'approved')} style={btn('#15803d')}>Mở khóa</button>}
    </article>)}</div>}
  </section>;
}
const btn = background => ({ background, color: '#fff', border: 0, padding: '9px 13px', borderRadius: 7, margin: '10px 8px 0 0', cursor: 'pointer' });
