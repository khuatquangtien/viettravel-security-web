import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Store, Ticket, Bike } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AdminRentalsPage from '../admin/AdminRentalsPage';
import ProviderTourBookingsSection from './ProviderTourBookingsSection';

/** Kênh nhà cung cấp: quản lý đơn đặt tour và xe cho thuê của chính mình. */
export default function ProviderDashboardPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('tour-bookings');

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Store size={26} /> Kênh nhà cung cấp
          </h1>
          <p style={{ color: '#64748b', margin: '0.35rem 0 0' }}>
            Xin chào {user?.full_name}. Quản lý đơn đặt tour của khách hàng và dịch vụ xe cho thuê.
          </p>
        </div>
        <Link to="/rentals" style={{ color: '#047857', fontWeight: 600 }}>Xem trang Thuê xe của khách →</Link>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
        <button
          type="button"
          onClick={() => setActiveTab('tour-bookings')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '0.6rem 1.1rem',
            borderRadius: 8,
            border: 'none',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.92rem',
            background: activeTab === 'tour-bookings' ? '#0284c7' : '#f1f5f9',
            color: activeTab === 'tour-bookings' ? '#fff' : '#334155',
          }}
        >
          <Ticket size={18} /> Đơn đặt tour
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('rentals')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '0.6rem 1.1rem',
            borderRadius: 8,
            border: 'none',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.92rem',
            background: activeTab === 'rentals' ? '#0284c7' : '#f1f5f9',
            color: activeTab === 'rentals' ? '#fff' : '#334155',
          }}
        >
          <Bike size={18} /> Xe cho thuê & Đơn thuê xe
        </button>
      </div>

      {activeTab === 'tour-bookings' ? (
        <ProviderTourBookingsSection />
      ) : (
        <AdminRentalsPage scope="provider" />
      )}
    </div>
  );
}
