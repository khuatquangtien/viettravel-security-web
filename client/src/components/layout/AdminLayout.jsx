import React from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { Compass, Map, Server, ShieldCheck, ShieldAlert, Home, LogOut, User, BarChart3, Building2, Bike, Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSecurity } from '../../context/SecurityContext';

const menu = [
  { to: '/admin/analytics', label: 'Trực quan dữ liệu (BI)', icon: BarChart3 },
  { to: '/admin/tours', label: 'Quản lý Tour', icon: Map },
  { to: '/admin/hotels', label: 'Quản lý Khách sạn', icon: Building2 },
  { to: '/admin/rentals', label: 'Quản lý Thuê xe', icon: Bike },
  { to: '/admin/providers', label: 'Duyệt nhà cung cấp', icon: Store },
  { to: '/admin/system', label: 'Công cụ hệ thống', icon: Server },
  { to: '/admin/security', label: 'Bảo mật hệ thống', icon: ShieldCheck },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const { isSecureMode } = useSecurity();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin" className="logo admin-logo">
          <span className="logo-mark"><Compass size={20} /></span>
          <span>VietTravel <small>Admin</small></span>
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
          <span className={`admin-mode ${isSecureMode ? 'secure' : 'vulnerable'}`}>
            {isSecureMode ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
            {isSecureMode ? 'Chế độ AN TOÀN' : 'Chế độ LỖ HỔNG'}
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

export default AdminLayout;
