import React from 'react';
import { Link } from 'react-router-dom';
import { Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AdminRentalsPage from '../admin/AdminRentalsPage';

/** Kênh nhà cung cấp: quản lý xe cho thuê và đơn thuê của chính mình (dùng chung giao diện với trang quản lý của admin). */
export default function ProviderDashboardPage() {
  const { user } = useAuth();
  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Store size={26} /> Kênh nhà cung cấp
          </h1>
          <p style={{ color: '#64748b', margin: '0.35rem 0 0' }}>
            Xin chào {user?.full_name}. Đăng xe đạp, xe máy cho thuê và xử lý đơn thuê của khách hàng.
          </p>
        </div>
        <Link to="/rentals" style={{ color: '#047857', fontWeight: 600 }}>Xem trang Thuê xe của khách →</Link>
      </div>
      <AdminRentalsPage scope="provider" />
    </div>
  );
}
