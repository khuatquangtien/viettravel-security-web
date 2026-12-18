const { queryAll, queryOne, run } = require('../config/db');

class VideoRepository {
  async findAll(currentUserId = null) {
    const uid = currentUserId ? Number(currentUserId) : 0;
    return await queryAll(
      `SELECT v.*,
              u.username AS author_username,
              u.full_name AS author_name,
              u.role AS author_role,
              t.title AS tour_title,
              t.price AS tour_price,
              t.destination AS tour_destination,
              (SELECT COUNT(*) FROM video_likes vl WHERE vl.video_id = v.id) AS likes_count,
              (SELECT COUNT(*) FROM video_comments vc WHERE vc.video_id = v.id) AS comments_count,
              EXISTS(SELECT 1 FROM video_likes vl2 WHERE vl2.video_id = v.id AND vl2.user_id = ?) AS is_liked
       FROM videos v
       JOIN users u ON v.user_id = u.id
       LEFT JOIN tours t ON v.tour_id = t.id
       ORDER BY v.id DESC`,
      [uid]
    );
  }

  async findByUserId(userId) {
    return await queryAll(
      `SELECT v.*,
              t.title AS tour_title,
              (SELECT COUNT(*) FROM video_likes vl WHERE vl.video_id = v.id) AS likes_count,
              (SELECT COUNT(*) FROM video_comments vc WHERE vc.video_id = v.id) AS comments_count
       FROM videos v
       LEFT JOIN tours t ON v.tour_id = t.id
       WHERE v.user_id = ?
       ORDER BY v.id DESC`,
      [userId]
    );
  }

  async findById(id) {
    return await queryOne(`SELECT * FROM videos WHERE id = ?`, [id]);
  }

  async create({ userId, title, description, location, videoUrl, thumbnailUrl, durationSeconds, tourId }) {
    const result = await run(
      `INSERT INTO videos (user_id, title, description, location, video_url, thumbnail_url, duration_seconds, tour_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        title,
        description || '',
        location || '',
        videoUrl,
        thumbnailUrl || '',
        Number(durationSeconds) || 60,
        tourId ? Number(tourId) : null,
      ]
    );
    return result.lastID;
  }

  async delete(id) {
    await run(`DELETE FROM video_comments WHERE video_id = ?`, [id]);
    await run(`DELETE FROM video_likes WHERE video_id = ?`, [id]);
    const result = await run(`DELETE FROM videos WHERE id = ?`, [id]);
    return result.changes > 0;
  }

  async toggleLike(videoId, userId) {
    const existing = await queryOne(
      `SELECT id FROM video_likes WHERE video_id = ? AND user_id = ?`,
      [videoId, userId]
    );

    let liked = false;
    if (existing) {
      await run(`DELETE FROM video_likes WHERE id = ?`, [existing.id]);
      liked = false;
    } else {
      await run(`INSERT INTO video_likes (video_id, user_id) VALUES (?, ?)`, [videoId, userId]);
      liked = true;
    }

    const row = await queryOne(`SELECT COUNT(*) AS cnt FROM video_likes WHERE video_id = ?`, [videoId]);
    return { liked, likes_count: Number(row?.cnt || 0) };
  }

  async findComments(videoId) {
    return await queryAll(
      `SELECT vc.*, u.username AS author_username
       FROM video_comments vc
       LEFT JOIN users u ON vc.user_id = u.id
       WHERE vc.video_id = ?
       ORDER BY vc.id DESC`,
      [videoId]
    );
  }

  async createComment({ videoId, userId, authorName, content }) {
    const result = await run(
      `INSERT INTO video_comments (video_id, user_id, author_name, content)
       VALUES (?, ?, ?, ?)`,
      [videoId, userId, authorName, content]
    );
    return await queryOne(`SELECT * FROM video_comments WHERE id = ?`, [result.lastID]);
  }
}

module.exports = new VideoRepository();
