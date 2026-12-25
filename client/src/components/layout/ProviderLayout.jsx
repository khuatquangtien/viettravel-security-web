import React from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { Compass, Map, Building2, Plane, Bike, Home, LogOut, User, Store, Clapperboard, Ticket } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const menu = [
  { to: '/provider/tours', label: 'Tour của tôi', icon: Map },
  { to: '/provider/bookings', label: 'Đơn đặt tour', icon: Ticket },
  { to: '/provider/hotels', label: 'Khách sạn của tôi', icon: Building2 },
  { to: '/provider/transports', label: 'Phương tiện của tôi', icon: Plane },
  { to: '/provider/rentals', label: 'Xe cho thuê của tôi', icon: Bike },
  { to: '/provider/videos', label: 'Video ngắn của tôi', icon: Clapperboard },
];

const ProviderLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" style={{ background: '#0f2942' }}>
        <Link to="/provider" className="logo admin-logo">
          <span className="logo-mark"><Compass size={20} /></span>
          <span>VietTravel <small>Provider</small></span>
        </Link>

        <nav className="admin-nav">
          {menu.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} /> <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-nav-link">
            <Home size={18} /> <span>Về trang khách hàng</span>
          </Link>
          <button type="button" className="admin-nav-link" onClick={handleLogout}>
            <LogOut size={18} /> <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.3rem 0.75rem',
              borderRadius: 999,
              background: '#ecfeff',
              color: '#0e7490',
              fontSize: '0.84rem',
              fontWeight: 700,
              border: '1px solid #a5f3fc',
            }}
          >
            <Store size={15} /> Kênh Nhà Cung Cấp Đối Tác
          </span>
          <span className="admin-user">
            <User size={16} /> {user?.full_name} <em>({user?.role})</em>
          </span>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default ProviderLayout;
