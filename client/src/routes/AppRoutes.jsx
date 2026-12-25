import React from 'react';
import AdminRoute from './AdminRoute';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import AdminLayout from '../components/layout/AdminLayout';
import ProviderLayout from '../components/layout/ProviderLayout';

import TourListPage from '../features/tours/TourListPage';
import TourDetailPage from '../features/tours/TourDetailPage';
import BookingListPage from '../features/bookings/BookingListPage';
import TransportListPage from '../features/transports/TransportListPage';
import HotelListPage from '../features/hotels/HotelListPage';
import VideoFeedPage from '../features/videos/VideoFeedPage';
import RentalListPage from '../features/rentals/RentalListPage';
import AdminRentalsPage from '../features/admin/AdminRentalsPage';
import LoginPage from '../features/auth/LoginPage';
import RegisterPage from '../features/auth/RegisterPage';
import AccountPage from '../features/auth/AccountPage';
import AdminToursPage from '../features/admin/AdminToursPage';
import AdminHotelsPage from '../features/admin/AdminHotelsPage';
import AdminSystemToolsPage from '../features/admin/AdminSystemToolsPage';
import AdminSecurityPage from '../features/admin/AdminSecurityPage';
import AdminAnalyticsPage from '../features/admin/AdminAnalyticsPage';
import ProviderTransportsPage from '../features/provider/ProviderTransportsPage';
import ProviderVideosPage from '../features/provider/ProviderVideosPage';
import AdminProvidersPage from '../features/admin/AdminProvidersPage';
import ProviderDashboardPage from '../features/provider/ProviderDashboardPage';
import ProviderTourBookingsSection from '../features/provider/ProviderTourBookingsSection';
import ProtectedRoute from './ProtectedRoute';
import ProviderRoute from './ProviderRoute';

const AppRoutes = () => {
  return (
    <Routes>
      {/* ===== Customer site ===== */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<TourListPage />} />
        <Route path="/tours/:id" element={<TourDetailPage />} />
        <Route path="/hotels" element={<HotelListPage />} />
        <Route path="/transports" element={<TransportListPage />} />
        <Route path="/videos" element={<VideoFeedPage />} />
        <Route path="/rentals" element={<RentalListPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/bookings"
          element={
            <ProtectedRoute>
              <BookingListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <AccountPage />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* ===== Admin area (separate layout) ===== */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<Navigate to="analytics" replace />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="tours" element={<AdminToursPage />} />
        <Route path="hotels" element={<AdminHotelsPage />} />
        <Route path="rentals" element={<AdminRentalsPage />} />
        <Route path="providers" element={<AdminProvidersPage />} />
        <Route path="system" element={<AdminSystemToolsPage />} />
        <Route path="security" element={<AdminSecurityPage />} />
      </Route>

      {/* ===== Provider Portal (Tour, Hotel, Transport, Rental Suppliers) ===== */}
      <Route
        path="/provider"
        element={
          <ProviderRoute>
            <ProviderLayout />
          </ProviderRoute>
        }
      >
        <Route index element={<Navigate to="tours" replace />} />
        <Route path="tours" element={<AdminToursPage providerMode />} />
        <Route path="bookings" element={<ProviderTourBookingsSection />} />
        <Route path="hotels" element={<AdminHotelsPage providerMode />} />
        <Route path="transports" element={<ProviderTransportsPage />} />
        <Route path="rentals" element={<ProviderDashboardPage />} />
        <Route path="videos" element={<ProviderVideosPage />} />
        <Route path="vehicles" element={<ProviderDashboardPage />} />
      </Route>

      {/* Old lab URL now lives in the admin area */}
      <Route path="/security-lab" element={<Navigate to="/admin/security" replace />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
