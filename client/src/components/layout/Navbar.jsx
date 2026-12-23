   import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Compass, User, LogOut, Lock, Briefcase, UserPlus, Map, Ticket, Headphones, Plane, Bike } from 'lucide-react';
import Badge from '../common/Badge';

const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const menu = [
    { to: '/', label: 'Tour Du Lịch', icon: Map },
    { to: '/transports', label: 'Vé Máy Bay & Xe', icon: Plane },
    { to: '/rentals', label: 'Thuê Xe', icon: Bike },
    { to: '/bookings', label: 'Vé & Hóa Đơn', icon: Ticket },
    ...(user?.role === 'provider' ? [{ to: '/provider', label: 'Kênh nhà cung cấp', icon: Briefcase }] : []),
    ...(isAdmin ? [{ to: '/admin', label: 'Trang Quản Trị', icon: Briefcase }] : []),
  ];

  return (
    <header className="navbar">
      {/* Top row: logo + account actions */}
      <div className="container nav-top">
        <Link to="/" className="logo">
          <span className="logo-mark"><Compass size={22} /></span>
          <span>VietTravel</span>
        </Link>

        <div className="nav-actions">
          <span className="nav-help"><Headphones size={16} /> Hỗ trợ 24/7</span>

          {isAuthenticated ? (
            <>
              <div className="nav-user">
                <User size={16} />
                <span>{user.full_name}</span>
                {isAdmin && <Badge variant="warning">admin</Badge>}
              </div>
              <button className="btn-ghost-blue" onClick={logout}>
                <LogOut size={16} /> Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost-blue">
                <Lock size={16} /> Đăng nhập
              </Link>
              <Link to="/register" className="btn-solid-blue">
                <UserPlus size={16} /> Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Bottom row: product menu */}
      <div className="nav-bottom">
        <nav className="container nav-links">
          {menu.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={`nav-link ${isActive(to) ? 'active' : ''}`}>
              <Icon size={16} /> {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
