import axiosClient from '../../api/axiosClient';
import { ENDPOINTS } from '../../api/endpoints';

export const analyticsService = {
  getBusinessDashboard: async (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'ALL' && val !== 'all') {
        cleanParams[key] = val;
      }
    });
    return await axiosClient.get(ENDPOINTS.ANALYTICS.BUSINESS, { params: cleanParams });
  },
};
