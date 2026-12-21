import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Compass,
  User,
  LogOut,
  Lock,
  Briefcase,
  UserPlus,
  Map,
  Ticket,
  Headphones,
  Plane,
  Building2,
  Bike,
  Settings,
  ChevronDown,
  Store,
  Clapperboard,
} from 'lucide-react';
import Badge from '../common/Badge';

const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin, isProvider } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  const menu = [
    { to: '/', label: 'Tour Du Lịch', icon: Map },
    { to: '/hotels', label: 'Khách Sạn', icon: Building2 },
    { to: '/transports', label: 'Vé Máy Bay & Xe', icon: Plane },
    { to: '/videos', label: 'Video Khám Phá', icon: Clapperboard },
    { to: '/rentals', label: 'Thuê Xe', icon: Bike },
    { to: '/bookings', label: 'Vé & Hóa Đơn', icon: Ticket },
    ...(isProvider ? [{ to: '/provider', label: 'Kênh Nhà Cung Cấp', icon: Store }] : []),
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
            <div className="user-menu" ref={dropdownRef}>
              <button
                type="button"
                className={`user-menu-trigger ${menuOpen ? 'open' : ''}`}
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
              >
                <span className="user-avatar">
                  {(user.full_name || user.username || 'U').charAt(0).toUpperCase()}
                </span>
                <span className="user-name">{user.full_name}</span>
                {isAdmin && <Badge variant="warning">admin</Badge>}
                {isProvider && <Badge variant="info">provider</Badge>}
                <ChevronDown size={15} className={`user-chevron ${menuOpen ? 'rotated' : ''}`} />
              </button>

              {menuOpen && (
                <div className="user-menu-dropdown">
                  <div className="user-menu-header">
                    <div className="user-menu-fullname">{user.full_name}</div>
                    <div className="user-menu-username">@{user.username}</div>
                  </div>

                  <Link to="/account?tab=profile" className="user-menu-item">
                    <User size={16} /> Thông tin tài khoản
                  </Link>

                  <Link to="/bookings" className="user-menu-item">
                    <Ticket size={16} /> Vé & Hóa đơn của tôi
                  </Link>

                  <Link to="/account?tab=settings" className="user-menu-item">
                    <Settings size={16} /> Cài đặt
                  </Link>

                  {isProvider && (
                    <Link to="/provider" className="user-menu-item">
                      <Store size={16} /> Kênh Nhà Cung Cấp
                    </Link>
                  )}

                  {isAdmin && (
                    <Link to="/admin" className="user-menu-item">
                      <Briefcase size={16} /> Trang Quản Trị
                    </Link>
                  )}

                  <div className="user-menu-divider" />

                  <button type="button" className="user-menu-item danger" onClick={handleLogout}>
                    <LogOut size={16} /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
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
