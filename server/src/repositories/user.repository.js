const { queryOne, run } = require('../config/db');

class UserRepository {
  async findByUsername(username) {
    return await queryOne('SELECT * FROM users WHERE username = ?', [username]);
  }

  async findById(id) {
    return await queryOne(
      'SELECT id, username, full_name, email, role, passport_number, phone, created_at FROM users WHERE id = ?',
      [id]
    );
  }

  async findRawById(id) {
    return await queryOne('SELECT * FROM users WHERE id = ?', [id]);
  }

  async create({ username, password_hash, password_plain, full_name, email = null, role = 'customer', passport_number, phone }) {
    const result = await run(
      `INSERT INTO users (username, password_hash, password_plain, full_name, email, role, passport_number, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [username, password_hash, password_plain, full_name, email, role, passport_number, phone]
    );
    return result.lastID;
  }

  async updateProfile(id, { full_name, email, phone, passport_number }) {
    const result = await run(
      `UPDATE users SET full_name = ?, email = ?, phone = ?, passport_number = ? WHERE id = ?`,
      [full_name, email || null, phone || null, passport_number || null, id]
    );
    return result.changes > 0;
  }

  async updatePassword(id, { password_hash, password_plain }) {
    const result = await run(
      `UPDATE users SET password_hash = ?, password_plain = ? WHERE id = ?`,
      [password_hash, password_plain, id]
    );
    return result.changes > 0;
  }

  async invalidateActiveOtps(userId) {
    await run(`UPDATE password_otps SET used = 1 WHERE user_id = ? AND used = 0`, [userId]);
  }

  async createPasswordOtp({ userId, otpHash, expiresAt }) {
    const result = await run(
      `INSERT INTO password_otps (user_id, otp_hash, expires_at, attempts, used)
       VALUES (?, ?, ?, 0, 0)`,
      [userId, otpHash, expiresAt]
    );
    return result.lastID;
  }

  async findLatestActiveOtp(userId) {
    return await queryOne(
      `SELECT * FROM password_otps WHERE user_id = ? AND used = 0 ORDER BY id DESC LIMIT 1`,
      [userId]
    );
  }

  async incrementOtpAttempts(id) {
    await run(`UPDATE password_otps SET attempts = attempts + 1 WHERE id = ?`, [id]);
  }

  async markOtpUsed(id) {
    await run(`UPDATE password_otps SET used = 1 WHERE id = ?`, [id]);
  }
}

module.exports = new UserRepository();
