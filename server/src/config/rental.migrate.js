const rentalSchema = require('./rental.schema');
const { syncVehicleImages } = require('./vehicle-images');

/**
 * Tạo / nâng cấp các bảng thuê xe và nhà cung cấp mỗi lần server khởi động (chạy lại nhiều lần vẫn an toàn):
 *  - Nếu bảng rental_vehicles đang ở dạng cũ của gói "provider" (cột category, không có type):
 *    sao lưu sang rental_vehicles_legacy rồi tạo lại đúng cấu trúc hiện tại.
 *  - Bổ sung các cột còn thiếu của DB tạo từ phiên bản trước (provider_id, tour_id).
 */
function setupRentalTables(db) {
  const fail = (label) => (e) => { if (e) console.error(`[rental-setup] ${label}:`, e.message); };
  const quiet = () => {}; // "duplicate column" khi cột đã có là bình thường

  const afterSchema = () => {
    db.run('ALTER TABLE rental_vehicles ADD COLUMN provider_id INTEGER', quiet);
    db.run('ALTER TABLE rental_bookings ADD COLUMN tour_id INTEGER', () => {
      // transports.tour_id: gắn phương tiện với tour có điểm đến trùng
      db.run('ALTER TABLE transports ADD COLUMN tour_id INTEGER', () => {
        db.run(`UPDATE transports SET tour_id = (
          SELECT t.id FROM tours t WHERE transports.destination LIKE t.destination || '%' ORDER BY t.id LIMIT 1)
          WHERE tour_id IS NULL`, quiet);
      });
      // Đã bỏ dịch vụ thuê ô tô: xe chưa có đơn thì xóa, xe đã có đơn thì ẩn để giữ lịch sử
      db.run(`DELETE FROM rental_vehicles WHERE type = 'CAR'
              AND id NOT IN (SELECT vehicle_id FROM rental_bookings)`, () => {
        db.run(`UPDATE rental_vehicles SET is_active = 0 WHERE type = 'CAR'`, quiet);
      });
      syncVehicleImages(db);
    });
  };

  db.all('PRAGMA table_info(rental_vehicles)', (err, cols) => {
    const names = (cols || []).map((c) => c.name);
    const create = () => db.exec(rentalSchema, (e) => { if (e) return fail('tạo bảng')(e); afterSchema(); });
    if (names.includes('category') && !names.includes('type')) {
      db.exec(`DROP TABLE IF EXISTS rental_vehicles_legacy;
               CREATE TABLE rental_vehicles_legacy AS SELECT * FROM rental_vehicles;
               DROP TABLE rental_vehicles;`, (e) => { fail('sao lưu bảng cũ')(e); create(); });
    } else {
      create();
    }
  });
}

module.exports = { setupRentalTables };
