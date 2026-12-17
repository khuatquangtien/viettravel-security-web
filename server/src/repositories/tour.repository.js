const { queryAll, queryOne, run } = require('../config/db');

const TOUR_SELECT_WITH_RELATIONS = `
  SELECT t.*,
         h.name AS hotel_name,
         h.city AS hotel_city,
         h.address AS hotel_address,
         h.stars AS hotel_stars,
         h.room_type AS hotel_room_type,
         h.price_per_night AS hotel_price_per_night,
         h.image_url AS hotel_image_url,
         tr.type AS transport_type,
         tr.operator AS transport_operator,
         tr.code AS transport_code,
         tr.origin AS transport_origin,
         tr.destination AS transport_destination,
         tr.departure_time AS transport_departure_time,
         tr.arrival_time AS transport_arrival_time,
         tr.cabin_class AS transport_cabin_class
  FROM tours t
  LEFT JOIN hotels h ON t.hotel_id = h.id
  LEFT JOIN transports tr ON t.transport_id = tr.id
`;

class TourRepository {
  async findAllPublic() {
    return await queryAll(`${TOUR_SELECT_WITH_RELATIONS} WHERE t.is_secret = 0 ORDER BY t.id DESC`);
  }

  async findByOwnerId(ownerId) {
    return await queryAll(`${TOUR_SELECT_WITH_RELATIONS} WHERE t.owner_id = ? ORDER BY t.id DESC`, [ownerId]);
  }

  async findById(id) {
    return await queryOne(`${TOUR_SELECT_WITH_RELATIONS} WHERE t.id = ?`, [id]);
  }

  // [OWASP #1 SQLi Vulnerable Path]: String concatenation
  async searchVulnerable(searchTerm) {
    const rawSql = `
      ${TOUR_SELECT_WITH_RELATIONS}
      WHERE t.is_secret = 0 AND t.title LIKE '%${searchTerm}%'
    `;
    const tours = await queryAll(rawSql);
    return { tours, executedSql: rawSql.trim() };
  }

  // [OWASP #1 SQLi Secure Defense Path]: Parameterized query
  async searchSecure(searchTerm) {
    const sql = `
      ${TOUR_SELECT_WITH_RELATIONS}
      WHERE t.is_secret = 0 AND (t.title LIKE ? OR t.destination LIKE ? OR t.attractions LIKE ?)
    `;
    const term = `%${searchTerm}%`;
    const tours = await queryAll(sql, [term, term, term]);
    return {
      tours,
      executedSql: 'SELECT t.*, h.*, tr.* FROM tours t LEFT JOIN hotels h ... WHERE t.is_secret = 0 AND (t.title LIKE ? OR t.destination LIKE ? OR t.attractions LIKE ?)'
    };
  }

  async create({
    title,
    destination,
    price,
    duration,
    description,
    image_url,
    is_secret = 0,
    hotel_id = null,
    transport_id = null,
    attractions = '',
    owner_id = null,
  }) {
    const result = await run(
      `INSERT INTO tours (title, destination, price, duration, description, image_url, is_secret, hotel_id, transport_id, attractions, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        destination,
        price,
        duration,
        description,
        image_url,
        is_secret,
        hotel_id ? Number(hotel_id) : null,
        transport_id ? Number(transport_id) : null,
        attractions || '',
        owner_id ? Number(owner_id) : null,
      ]
    );
    return result.lastID;
  }

  async updateById(
    id,
    {
      title,
      destination,
      price,
      duration,
      description,
      image_url,
      is_secret = 0,
      hotel_id = null,
      transport_id = null,
      attractions = '',
    }
  ) {
    const result = await run(
      `UPDATE tours
       SET title = ?, destination = ?, price = ?, duration = ?, description = ?, image_url = ?,
           is_secret = ?, hotel_id = ?, transport_id = ?, attractions = ?
       WHERE id = ?`,
      [
        title,
        destination,
        price,
        duration,
        description,
        image_url,
        is_secret,
        hotel_id ? Number(hotel_id) : null,
        transport_id ? Number(transport_id) : null,
        attractions || '',
        id,
      ]
    );
    return result.changes > 0;
  }

  async deleteById(id) {
    const result = await run('DELETE FROM tours WHERE id = ?', [id]);
    return result.changes > 0;
  }
}

module.exports = new TourRepository();
