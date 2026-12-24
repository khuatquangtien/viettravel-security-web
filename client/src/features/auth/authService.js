import axiosClient from '../../api/axiosClient';
import { ENDPOINTS } from '../../api/endpoints';

export const authService = {
  login: async (username, password) => {
    return await axiosClient.post(ENDPOINTS.AUTH.LOGIN, { username, password });
  },

  register: async (userData) => {
    return await axiosClient.post(ENDPOINTS.AUTH.REGISTER, userData);
  },

  getProfile: async () => {
    return await axiosClient.get(ENDPOINTS.AUTH.PROFILE);
  },

  updateProfile: async (data) => {
    return await axiosClient.put(ENDPOINTS.AUTH.PROFILE, data);
  },

  requestPasswordOtp: async (currentPassword) => {
    return await axiosClient.post(ENDPOINTS.AUTH.PASSWORD_OTP, { currentPassword });
  },

  changePassword: async (data) => {
    return await axiosClient.put(ENDPOINTS.AUTH.PASSWORD, data);
  },
};
