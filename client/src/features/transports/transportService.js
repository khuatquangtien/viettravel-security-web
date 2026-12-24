import axiosClient from '../../api/axiosClient';
import { ENDPOINTS } from '../../api/endpoints';

export const transportService = {
  getTransports: async (params = {}) => {
    return await axiosClient.get(ENDPOINTS.TRANSPORTS.BASE, { params });
  },

  getMyTransports: async () => {
    return await axiosClient.get(ENDPOINTS.TRANSPORTS.MINE);
  },

  getTransportById: async (id) => {
    return await axiosClient.get(ENDPOINTS.TRANSPORTS.DETAIL(id));
  },

  createTransport: async (data) => {
    return await axiosClient.post(ENDPOINTS.TRANSPORTS.BASE, data);
  },

  updateTransport: async (id, data) => {
    return await axiosClient.put(ENDPOINTS.TRANSPORTS.DETAIL(id), data);
  },

  deleteTransport: async (id) => {
    return await axiosClient.delete(ENDPOINTS.TRANSPORTS.DETAIL(id));
  },

  bookTransport: async (bookingData) => {
    return await axiosClient.post(ENDPOINTS.TRANSPORTS.BOOK, bookingData);
  },

  getMyBookings: async () => {
    return await axiosClient.get(ENDPOINTS.TRANSPORTS.MY_BOOKINGS);
  },
};
