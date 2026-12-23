export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    PROFILE: '/auth/profile',
  },
  TOURS: {
    BASE: '/tours',
    SEARCH: '/tours/search',
    DETAIL: (id) => `/tours/${id}`,
  },
  BOOKINGS: {
    BASE: '/bookings',
    MY_BOOKINGS: '/bookings/my-bookings',
    DETAIL: (id) => `/bookings/${id}`,
    PAYMENT_INFO: (id) => `/bookings/${id}/payment-info`,
    CANCEL: (id) => `/bookings/${id}/cancel`,
  },
  REVIEWS: {
    BASE: '/reviews',
    BY_TOUR: (tourId) => `/reviews/tour/${tourId}`,
  },
  SYSTEM: {
    PING: '/system/ping-partner',
    REDIRECT: '/system/redirect',
    CRASH: '/system/trigger-error',
    SECURITY_MODE: '/system/security-mode',
  },
  ADMIN: {
    SECURITY_MODE: '/admin/security-mode',
    SECURITY_GUIDE: '/admin/security-guide',
    RESET_DB: '/admin/reset-db',
  },
  ANALYTICS: {
    BUSINESS: '/analytics/business',
  },
  RENTALS: {
    BASE: '/rentals',
    BOOK: '/rentals/book',
    MY_BOOKINGS: '/rentals/my-bookings',
    CANCEL: (id) => `/rentals/bookings/${id}/cancel`,
    ADMIN_VEHICLES: '/rentals/admin/vehicles',
    ADMIN_VEHICLE: (id) => `/rentals/admin/vehicles/${id}`,
    ADMIN_BOOKINGS: '/rentals/admin/bookings',
    ADMIN_BOOKING_STATUS: (id) => `/rentals/admin/bookings/${id}/status`,
    ADMIN_PROVIDERS: '/rentals/admin/providers',
    PROVIDER_VEHICLES: '/providers/vehicles',
    PROVIDER_VEHICLE: (id) => `/providers/vehicles/${id}`,
    PROVIDER_BOOKINGS: '/providers/bookings',
    PROVIDER_BOOKING_STATUS: (id) => `/providers/bookings/${id}/status`,
  },
  TRANSPORTS: {
    BASE: '/transports',
    BOOK: '/transports/book',
    MY_BOOKINGS: '/transports/my-bookings',
    DETAIL: (id) => `/transports/${id}`,
  },
};
