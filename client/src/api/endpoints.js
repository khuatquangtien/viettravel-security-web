export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    PROFILE: '/auth/profile',
    PASSWORD: '/auth/password',
    PASSWORD_OTP: '/auth/password/request-otp',
  },
  TOURS: {
    BASE: '/tours',
    MINE: '/tours/mine',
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
  TRANSPORTS: {
    BASE: '/transports',
    MINE: '/transports/mine',
    BOOK: '/transports/book',
    MY_BOOKINGS: '/transports/my-bookings',
    DETAIL: (id) => `/transports/${id}`,
  },
  HOTELS: {
    BASE: '/hotels',
    MINE: '/hotels/mine',
    DETAIL: (id) => `/hotels/${id}`,
    BOOK: '/hotels/book',
    MY_BOOKINGS: '/hotels/my-bookings',
    PAYMENT_INFO: (id) => `/hotels/bookings/${id}/payment-info`,
    CANCEL: (id) => `/hotels/bookings/${id}/cancel`,
  },
  VIDEOS: {
    BASE: '/videos',
    MINE: '/videos/mine',
    DETAIL: (id) => `/videos/${id}`,
    LIKE: (id) => `/videos/${id}/like`,
    COMMENTS: (id) => `/videos/${id}/comments`,
  },
};
