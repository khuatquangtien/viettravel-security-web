import axiosClient from '../../api/axiosClient';
import { ENDPOINTS } from '../../api/endpoints';

export const hotelService = {
  getHotels: async (params = {}) => {
    return await axiosClient.get(ENDPOINTS.HOTELS.BASE, { params });
  },

  getMyHotels: async () => {
    return await axiosClient.get(ENDPOINTS.HOTELS.MINE);
  },

  getHotelById: async (id) => {
    return await axiosClient.get(ENDPOINTS.HOTELS.DETAIL(id));
  },

  createHotel: async (data) => {
    return await axiosClient.post(ENDPOINTS.HOTELS.BASE, data);
  },

  updateHotel: async (id, data) => {
    return await axiosClient.put(ENDPOINTS.HOTELS.DETAIL(id), data);
  },

  deleteHotel: async (id) => {
    return await axiosClient.delete(ENDPOINTS.HOTELS.DETAIL(id));
  },

  bookHotel: async (bookingData) => {
    return await axiosClient.post(ENDPOINTS.HOTELS.BOOK, bookingData);
  },

  getMyBookings: async () => {
    return await axiosClient.get(ENDPOINTS.HOTELS.MY_BOOKINGS);
  },

  getPaymentInfo: async (bookingId) => {
    return await axiosClient.get(ENDPOINTS.HOTELS.PAYMENT_INFO(bookingId));
  },

  cancelBooking: async (bookingId) => {
    return await axiosClient.post(ENDPOINTS.HOTELS.CANCEL(bookingId));
  },
};
