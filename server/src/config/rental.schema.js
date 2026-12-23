// Cấu trúc bảng cho chức năng thuê xe đạp / xe máy.
// Dùng chung cho db.js (tự tạo bảng nếu thiếu) và seed.js (tạo lại khi reset).
module.exports = `
-- Nhà cung cấp cho thuê xe (đăng ký -> chờ Admin duyệt)
CREATE TABLE IF NOT EXISTS providers (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id          INTEGER NOT NULL UNIQUE,
  business_name    TEXT NOT NULL,
  business_address TEXT NOT NULL,
  business_phone   TEXT NOT NULL,
  description      TEXT,
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  review_reason    TEXT,
  reviewed_by      INTEGER,
  reviewed_at      DATETIME,
  created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)     REFERENCES users(id),
  FOREIGN KEY (reviewed_by) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_providers_status ON providers(status);

CREATE TABLE IF NOT EXISTS rental_vehicles (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  type          TEXT NOT NULL CHECK (type IN ('BICYCLE', 'TANDEM', 'SCOOTER', 'MOTORBIKE')),
  name          TEXT NOT NULL,
  location      TEXT NOT NULL,
  price_per_day INTEGER NOT NULL CHECK (price_per_day >= 0),
  quantity      INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  description   TEXT,
  image_url     TEXT,
  is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  provider_id   INTEGER,                              -- nhà cung cấp sở hữu xe (NULL = xe của hệ thống / admin)
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES providers(id)
);

-- Số xe còn trống trong một khoảng ngày = quantity - SUM(quantity) của các đơn chưa hủy
-- có khoảng ngày giao nhau (start_date <= ngay_tra_moi AND end_date >= ngay_nhan_moi).
CREATE TABLE IF NOT EXISTS rental_bookings (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL,
  vehicle_id   INTEGER NOT NULL,
  tour_id      INTEGER,                              -- đặt kèm tour nào (NULL = thuê xe lẻ)
  quantity     INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  start_date   DATE NOT NULL,
  end_date     DATE NOT NULL,
  total_days   INTEGER NOT NULL CHECK (total_days > 0),
  total_amount INTEGER NOT NULL,
  status       TEXT NOT NULL DEFAULT 'PENDING'
               CHECK (status IN ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED')),
  booking_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  notes        TEXT,
  CHECK (end_date >= start_date),
  FOREIGN KEY (user_id)    REFERENCES users(id),
  FOREIGN KEY (vehicle_id) REFERENCES rental_vehicles(id),
  FOREIGN KEY (tour_id)    REFERENCES tours(id)
);

CREATE INDEX IF NOT EXISTS idx_rental_vehicles_loc  ON rental_vehicles(location, type);
CREATE INDEX IF NOT EXISTS idx_rental_bookings_veh  ON rental_bookings(vehicle_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_rental_bookings_user ON rental_bookings(user_id);
`;
