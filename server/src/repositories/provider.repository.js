const { queryAll, queryOne, run } = require('../config/db');

class ProviderRepository {
  async createProfile(data) {
    const result = await run(`INSERT INTO providers (user_id, business_name, business_address, business_phone, description, status)
      VALUES (?, ?, ?, ?, ?, 'pending')`, [data.userId, data.businessName, data.businessAddress, data.businessPhone, data.description || null]);
    return result.lastID;
  }
  async findProfileByUserId(userId) {
    return queryOne('SELECT * FROM providers WHERE user_id = ?', [userId]);
  }
  async list(status) {
    const sql = `SELECT p.*, u.username, u.full_name, u.phone, u.created_at AS account_created_at
      FROM providers p JOIN users u ON u.id = p.user_id ${status ? 'WHERE p.status = ?' : ''} ORDER BY p.created_at DESC`;
    return queryAll(sql, status ? [status] : []);
  }
  async updateStatus(id, status, reason, reviewedBy) {
    return run(`UPDATE providers SET status = ?, review_reason = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [status, reason || null, reviewedBy, id]);
  }
  async findProviderById(id) { return queryOne('SELECT * FROM providers WHERE id = ?', [id]); }
}
module.exports = new ProviderRepository();
