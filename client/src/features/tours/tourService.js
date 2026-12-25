import axiosClient from '../../api/axiosClient';
import { ENDPOINTS } from '../../api/endpoints';

export const tourService = {
  getAllTours: async () => {
    return await axiosClient.get(ENDPOINTS.TOURS.BASE);
  },

  getMyTours: async () => {
    return await axiosClient.get(ENDPOINTS.TOURS.MINE);
  },

  getTourById: async (id) => {
    return await axiosClient.get(ENDPOINTS.TOURS.DETAIL(id));
  },

  searchTours: async (query) => {
    const bytes = new TextEncoder().encode(query);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    const q_b64 = btoa(binary);
    return await axiosClient.post(ENDPOINTS.TOURS.SEARCH, { q_b64 });
  },

  createTour: async (tourData) => {
    return await axiosClient.post(ENDPOINTS.TOURS.BASE, tourData);
  },

  updateTour: async (id, tourData) => {
    return await axiosClient.put(ENDPOINTS.TOURS.DETAIL(id), tourData);
  },

  deleteTour: async (id) => {
    return await axiosClient.delete(ENDPOINTS.TOURS.DETAIL(id));
  },

  getReviews: async (tourId) => {
    return await axiosClient.get(ENDPOINTS.REVIEWS.BY_TOUR(tourId));
  },

  postReview: async (reviewData) => {
    return await axiosClient.post(ENDPOINTS.REVIEWS.BASE, reviewData);
  }
};
