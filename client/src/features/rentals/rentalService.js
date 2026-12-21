import axiosClient from '../../api/axiosClient';
import { ENDPOINTS } from '../../api/endpoints';

export const rentalService = {
  // params: { type, location, startDate, endDate } (có đủ 2 ngày thì mỗi xe kèm số xe còn trống)
  getVehicles: async (params = {}) => axiosClient.get(ENDPOINTS.RENTALS.BASE, { params }),
  book: async (data) => axiosClient.post(ENDPOINTS.RENTALS.BOOK, data),
  getMyBookings: async () => axiosClient.get(ENDPOINTS.RENTALS.MY_BOOKINGS),
  cancel: async (id) => axiosClient.post(ENDPOINTS.RENTALS.CANCEL(id)),

  // Quản trị
  adminGetVehicles: async () => axiosClient.get(ENDPOINTS.RENTALS.ADMIN_VEHICLES),
  adminCreateVehicle: async (data) => axiosClient.post(ENDPOINTS.RENTALS.ADMIN_VEHICLES, data),
  adminUpdateVehicle: async (id, data) => axiosClient.put(ENDPOINTS.RENTALS.ADMIN_VEHICLE(id), data),
  adminGetBookings: async () => axiosClient.get(ENDPOINTS.RENTALS.ADMIN_BOOKINGS),
  adminUpdateBookingStatus: async (id, status) =>
    axiosClient.patch(ENDPOINTS.RENTALS.ADMIN_BOOKING_STATUS(id), { status }),
};
