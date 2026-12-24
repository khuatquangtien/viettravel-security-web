import axiosClient, { API_BASE_URL } from '../../api/axiosClient';
import { ENDPOINTS } from '../../api/endpoints';

export const resolveMediaUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  return `${origin}${url.startsWith('/') ? url : `/${url}`}`;
};

export const videoService = {
  getFeed: async () => {
    return await axiosClient.get(ENDPOINTS.VIDEOS.BASE);
  },

  getMyVideos: async () => {
    return await axiosClient.get(ENDPOINTS.VIDEOS.MINE);
  },

  uploadVideo: async (formData) => {
    return await axiosClient.post(ENDPOINTS.VIDEOS.BASE, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  deleteVideo: async (id) => {
    return await axiosClient.delete(ENDPOINTS.VIDEOS.DETAIL(id));
  },

  toggleLike: async (id) => {
    return await axiosClient.post(ENDPOINTS.VIDEOS.LIKE(id));
  },

  getComments: async (id) => {
    return await axiosClient.get(ENDPOINTS.VIDEOS.COMMENTS(id));
  },

  addComment: async (id, content) => {
    return await axiosClient.post(ENDPOINTS.VIDEOS.COMMENTS(id), { content });
  },
};
