import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

const MainLayout = () => {
  const location = useLocation();
  const isVideosPage = location.pathname === '/videos';

  return (
    <div
      style={{
        height: isVideosPage ? '100vh' : undefined,
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: isVideosPage ? 'hidden' : undefined,
        background: isVideosPage ? '#0b1120' : 'var(--bg-main)',
      }}
    >
      <Navbar />
      <main
        style={{
          flex: 1,
          minHeight: isVideosPage ? 0 : undefined,
          display: isVideosPage ? 'flex' : undefined,
          flexDirection: isVideosPage ? 'column' : undefined,
          paddingBottom: isVideosPage ? 0 : '3rem',
        }}
      >
        <Outlet />
      </main>
      {!isVideosPage && <Footer />}
    </div>
  );
};

export default MainLayout;
