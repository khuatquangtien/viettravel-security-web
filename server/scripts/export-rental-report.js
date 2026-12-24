#!/usr/bin/env node
/**
 * Xuất báo cáo thuê xe ra CSV (mở được bằng Excel, đã có BOM cho tiếng Việt).
 * Chạy trong thư mục server:   node scripts/export-rental-report.js
 * Kết quả: server/reports/rental_revenue_by_month.csv, rental_revenue_by_vehicle.csv, rental_revenue_by_provider.csv, rental_bookings.csv
 * Doanh thu chỉ tính các đơn CONFIRMED và COMPLETED.
 */
const fs = require('fs');
const path = require('path');
const { queryAll, db } = require('../src/config/db');

const OUT_DIR = path.join(__dirname, '..', 'reports');

const cell = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (headers, rows) =>
  '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map(cell).join(','))].join('\r\n') + '\r\n';

const write = (name, headers, rows) => {
  const file = path.join(OUT_DIR, name);
  fs.writeFileSync(file, toCsv(headers, rows), 'utf8');
  console.log(`  ${name} (${rows.length} dòng)`);
};

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log(`Xuất báo cáo thuê xe vào ${OUT_DIR}`);

  const byMonth = await queryAll(`
    SELECT substr(start_date, 1, 7) AS month, COUNT(*) AS orders,
           SUM(quantity) AS vehicles, SUM(total_amount) AS revenue
    FROM rental_bookings WHERE status IN ('CONFIRMED', 'COMPLETED')
    GROUP BY month ORDER BY month`);
  write('rental_revenue_by_month.csv', ['Tháng', 'Số đơn', 'Số xe', 'Doanh thu (VNĐ)'],
    byMonth.map((r) => [r.month, r.orders, r.vehicles, r.revenue]));

  const byVehicle = await queryAll(`
    SELECT v.name, v.type, v.location, COUNT(b.id) AS orders,
           COALESCE(SUM(b.total_days * b.quantity), 0) AS vehicle_days,
           COALESCE(SUM(b.total_amount), 0) AS revenue
    FROM rental_vehicles v
    LEFT JOIN rental_bookings b ON b.vehicle_id = v.id AND b.status IN ('CONFIRMED', 'COMPLETED')
    GROUP BY v.id ORDER BY revenue DESC`);
  write('rental_revenue_by_vehicle.csv', ['Xe', 'Loại', 'Nơi nhận', 'Số đơn', 'Tổng xe-ngày', 'Doanh thu (VNĐ)'],
    byVehicle.map((r) => [r.name, r.type, r.location, r.orders, r.vehicle_days, r.revenue]));

  const byProvider = await queryAll(`
    SELECT COALESCE(p.business_name, 'Hệ thống (admin)') AS provider, COUNT(b.id) AS orders,
           COALESCE(SUM(b.total_days * b.quantity), 0) AS vehicle_days, COALESCE(SUM(b.total_amount), 0) AS revenue
    FROM rental_vehicles v
    LEFT JOIN providers p ON p.id = v.provider_id
    LEFT JOIN rental_bookings b ON b.vehicle_id = v.id AND b.status IN ('CONFIRMED', 'COMPLETED')
    GROUP BY v.provider_id ORDER BY revenue DESC`);
  write('rental_revenue_by_provider.csv', ['Nhà cung cấp', 'Số đơn', 'Tổng xe-ngày', 'Doanh thu (VNĐ)'],
    byProvider.map((r) => [r.provider, r.orders, r.vehicle_days, r.revenue]));

  const bookings = await queryAll(`
    SELECT b.id, u.full_name, v.name AS vehicle, t.title AS tour, b.quantity, b.start_date, b.end_date,
           b.total_days, b.total_amount, b.status
    FROM rental_bookings b JOIN users u ON u.id = b.user_id JOIN rental_vehicles v ON v.id = b.vehicle_id
    LEFT JOIN tours t ON t.id = b.tour_id
    ORDER BY b.start_date DESC`);
  write('rental_bookings.csv', ['Mã đơn', 'Khách hàng', 'Xe', 'Đặt kèm tour', 'Số lượng', 'Ngày nhận', 'Ngày trả', 'Số ngày', 'Tổng tiền (VNĐ)', 'Trạng thái'],
    bookings.map((r) => [r.id, r.full_name, r.vehicle, r.tour, r.quantity, r.start_date, r.end_date, r.total_days, r.total_amount, r.status]));

  db.close();
})().catch((err) => { console.error('Xuất báo cáo thất bại:', err.message); process.exit(1); });
