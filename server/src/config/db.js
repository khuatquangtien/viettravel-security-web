const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { setupRentalTables } = require('./rental.migrate');

const dbDir = path.resolve(__dirname, '../../database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'travel.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening SQLite database:', err.message);
  } else {
    console.log(`Connected to SQLite database at: ${dbPath}`);
    // Safe migration for SePay QR payment columns on existing local DBs
    const extraCols = [
      "ALTER TABLE bookings ADD COLUMN payment_method TEXT DEFAULT 'CARD'",
      "ALTER TABLE bookings ADD COLUMN payment_code TEXT",
      "ALTER TABLE bookings ADD COLUMN paid_amount INTEGER DEFAULT 0",
      "ALTER TABLE bookings ADD COLUMN sepay_transaction_id TEXT",
      "ALTER TABLE bookings ADD COLUMN total_price INTEGER",
    ];
    extraCols.forEach((sql) => {
      db.run(sql, () => {}); // Ignore error if column already exists or table not seeded yet
    });
    // Bảng thuê xe đạp / xe máy và nhà cung cấp (tự tạo / nâng cấp nếu thiếu)
    setupRentalTables(db);
  }
});

// Helper functions using Promises for clean async/await
const queryAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const queryOne = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

const exec = (sql) => {
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

module.exports = {
  db,
  queryAll,
  queryOne,
  run,
  exec,
  dbPath
};
