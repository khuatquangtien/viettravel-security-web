import { Bike, Motorbike, Scooter } from 'lucide-react';

export const VEHICLE_TYPES = {
  BICYCLE: { label: 'Xe đạp', icon: Bike, color: '#10b981' },
  TANDEM: { label: 'Xe đạp đôi', icon: Bike, color: '#0ea5e9' },
  SCOOTER: { label: 'Xe ga', icon: Scooter, color: '#f59e0b' },
  MOTORBIKE: { label: 'Xe số / côn tay', icon: Motorbike, color: '#ef4444' },
};

// Nhóm để lọc: chỉ có 2 nhóm Xe đạp / Xe máy (dùng cho trang Thuê xe và trang chi tiết tour)
export const VEHICLE_GROUPS = [
  { key: 'ALL', label: 'Tất cả', types: null, color: '#047857' },
  { key: 'BIKE', label: 'Xe đạp', types: ['BICYCLE', 'TANDEM'], color: '#10b981' },
  { key: 'MOTO', label: 'Xe máy', types: ['SCOOTER', 'MOTORBIKE'], color: '#f59e0b' },
];

// Điểm nhận xe = điểm đến của các tour (để xe hiện đúng trên trang chi tiết tour) + Hà Nội
export const RENTAL_LOCATIONS = [
  'Đà Lạt', 'Hạ Long', 'Phú Quốc', 'Đà Nẵng', 'Côn Đảo', 'Sa Pa',
  'Huế', 'Nha Trang', 'Quy Nhơn', 'Ninh Bình', 'Hà Giang', 'Cần Thơ', 'Hà Nội',
];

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
