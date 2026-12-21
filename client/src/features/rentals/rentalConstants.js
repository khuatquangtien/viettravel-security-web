import { Bike, Bus } from 'lucide-react';

export const VEHICLE_TYPES = {
  BICYCLE: { label: 'Xe đạp', icon: Bike, color: '#10b981' },
  TANDEM: { label: 'Xe đạp đôi', icon: Bike, color: '#0ea5e9' },
  SCOOTER: { label: 'Xe ga', icon: Bus, color: '#f59e0b' },
  MOTORBIKE: { label: 'Xe số / côn tay', icon: Bus, color: '#ef4444' },
};

export const STATUS_META = {
  PENDING: { label: 'Chờ xác nhận', variant: 'warning' },
  CONFIRMED: { label: 'Đã xác nhận', variant: 'info' },
  COMPLETED: { label: 'Hoàn tất', variant: 'success' },
  CANCELLED: { label: 'Đã hủy', variant: 'danger' },
};

// '2026-12-31' -> '31/12/2026'
export const formatDay = (ymd) => (ymd ? ymd.split('-').reverse().join('/') : '');

// Ngày hôm nay (giờ máy) dạng YYYY-MM-DD, offset tính bằng ngày
export const ymdFromToday = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const countDays = (start, end) => {
  if (!start || !end || end < start) return 0;
  return Math.round((new Date(end) - new Date(start)) / 86400000) + 1;
};
