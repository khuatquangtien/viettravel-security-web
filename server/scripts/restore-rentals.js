// Khôi phục xe cho thuê và nhà cung cấp mẫu. CHỈ THÊM dữ liệu, không xóa và không sửa dữ liệu đang có.
// Chạy trong thư mục server:  node scripts/restore-rentals.js
const path = require('path');
const sqlite3 = require('sqlite3');
const bcrypt = require('bcryptjs');

const db = new sqlite3.Database(path.resolve(__dirname, '../database/travel.db'), sqlite3.OPEN_READWRITE);
const run = (sql, p = []) => new Promise((ok, no) => db.run(sql, p, function (e) { e ? no(e) : ok(this); }));
const all = (sql, p = []) => new Promise((ok, no) => db.all(sql, p, (e, r) => (e ? no(e) : ok(r))));

// Dữ liệu dưới đây chép nguyên từ src/config/seed.js
  const providerAccounts = [
    // [tài khoản, người đại diện, tên đơn vị, địa chỉ, điện thoại, trạng thái hồ sơ, giới thiệu]
    ['nhacungcap_trungbo', 'Nguyễn Văn Trung', 'Cho thuê xe Miền Trung', '25 Nguyễn Văn Linh, Đà Nẵng', '0911000001', 'approved', 'Xe đạp, xe máy tại Đà Nẵng, Huế, Quy Nhơn và Nha Trang.'],
    ['nhacungcap_bacbo', 'Trần Thị Bắc', 'Cho thuê xe Miền Bắc', '10 Phố Huế, Hà Nội', '0911000002', 'approved', 'Xe đạp, xe máy tại Hà Nội, Hạ Long, Sa Pa, Ninh Bình và Hà Giang.'],
    ['nhacungcap_namdao', 'Lê Văn Nam', 'Cho thuê xe Nam Bộ & Đảo', '8 Trần Phú, Đà Lạt', '0911000003', 'approved', 'Xe đạp, xe máy tại Đà Lạt, Phú Quốc, Côn Đảo và Cần Thơ.'],
    ['nhacungcap_moi', 'Phạm Văn Mới', 'Cho thuê xe Hoàng Gia', '99 Lê Lợi, Huế', '0911000004', 'pending', 'Hồ sơ mới đăng ký, đang chờ Admin xét duyệt.']
  ];
  const IMG = 'https://images.unsplash.com/';
  const WAVE = 'Xe số Honda Wave Alpha';
  const wavePlaces = [
    // [điểm đến, giá/ngày, gợi ý sử dụng]
    ['Đà Lạt', 130000, 'đi đồi thông, hồ Tuyền Lâm và đường hoa'],
    ['Hạ Long', 120000, 'dạo bờ vịnh Bãi Cháy và các điểm ngắm vịnh'],
    ['Phú Quốc', 140000, 'khám phá đảo, bãi Sao và Hòn Thơm'],
    ['Đà Nẵng', 120000, 'đi Sơn Trà, biển Mỹ Khê và phố cổ Hội An'],
    ['Côn Đảo', 150000, 'dạo quanh đảo, nghĩa trang Hàng Dương và bãi Đầm Trầu'],
    ['Sa Pa', 130000, 'đi bản Cát Cát, Tả Van và các cung đường núi'],
    ['Huế', 110000, 'đi Đại Nội, lăng tẩm và chùa Thiên Mụ'],
    ['Nha Trang', 120000, 'chạy dọc biển Trần Phú và các đảo, bãi tắm'],
    ['Quy Nhơn', 120000, 'đi Eo Gió, Kỳ Co và bán đảo Phương Mai'],
    ['Ninh Bình', 110000, 'đi Tràng An, Hang Múa và chùa Bái Đính'],
    ['Hà Giang', 120000, 'vượt đèo Mã Pí Lèng và các cung đường Đồng Văn'],
    ['Cần Thơ', 110000, 'đi chợ nổi Cái Răng, vườn trái cây và bến Ninh Kiều'],
  ];
  const rentalVehicles = [
    ['BICYCLE', 'Xe đạp địa hình Giant',     'Đà Lạt',    80000,  10, 'Xe đạp địa hình 21 tốc độ, phù hợp đường đồi, kèm mũ bảo hiểm và khóa.', IMG + 'photo-1485965120184-e220f721d03e?w=800&auto=format&fit=crop'],
    ['BICYCLE', 'Xe đạp thành phố Hội An',   'Đà Nẵng',   50000,  15, 'Xe đạp dạo phố cổ Hội An và làng rau Trà Quế, có giỏ trước.',            IMG + 'photo-1507035895480-2b3156c31fc8?w=800&auto=format&fit=crop'],
    ['TANDEM',  'Xe đạp đôi ven hồ',         'Hà Nội',    150000, 4,  'Xe đạp đôi cho hai người, đạp quanh Hồ Tây và Hồ Gươm.',                IMG + 'photo-1571068316344-75bc76f77890?w=800&auto=format&fit=crop'],
    // Honda Wave Alpha ở mọi điểm đến (ảnh gắn theo tên file xe-so-honda-wave-alpha trong client/public/images/vehicles)
    ...wavePlaces.map(([place, price, use]) => [
      'MOTORBIKE', WAVE, place, price, 12,
      `Xe số Honda Wave Alpha bền bỉ, tiết kiệm xăng, ${use}. Kèm mũ bảo hiểm.`, null
    ]),
    ['BICYCLE', 'Xe đạp dạo phố cổ Huế',     'Huế',       60000,  10, 'Xe đạp thong thả quanh Đại Nội và bờ sông Hương.',                       IMG + 'photo-1507035895480-2b3156c31fc8?w=800&auto=format&fit=crop'],
    ['BICYCLE', 'Xe đạp quanh Tràng An',     'Ninh Bình', 60000,  12, 'Xe đạp đi Tam Cốc, Bích Động giữa cánh đồng lúa.',                       IMG + 'photo-1485965120184-e220f721d03e?w=800&auto=format&fit=crop'],
    ['BICYCLE', 'Xe đạp dạo biển Bãi Cháy',  'Hạ Long',   70000,  10, 'Xe đạp dạo bờ vịnh và công viên Sun World.',                             IMG + 'photo-1507035895480-2b3156c31fc8?w=800&auto=format&fit=crop'],
    ['BICYCLE', 'Xe đạp miệt vườn',          'Cần Thơ',   50000,  12, 'Xe đạp đi vườn trái cây và ghé chợ nổi Cái Răng.',                      IMG + 'photo-1571068316344-75bc76f77890?w=800&auto=format&fit=crop']
  ];
  const providerOfPlace = {
    'Đà Nẵng': 'nhacungcap_trungbo', 'Huế': 'nhacungcap_trungbo', 'Quy Nhơn': 'nhacungcap_trungbo', 'Nha Trang': 'nhacungcap_trungbo',
    'Hà Nội': 'nhacungcap_bacbo', 'Hạ Long': 'nhacungcap_bacbo', 'Sa Pa': 'nhacungcap_bacbo', 'Ninh Bình': 'nhacungcap_bacbo', 'Hà Giang': 'nhacungcap_bacbo',
    'Đà Lạt': 'nhacungcap_namdao', 'Phú Quốc': 'nhacungcap_namdao', 'Côn Đảo': 'nhacungcap_namdao', 'Cần Thơ': 'nhacungcap_namdao'
  };

async function main() {
  const [{ n }] = await all('SELECT COUNT(*) AS n FROM rental_vehicles');
  if (n > 0) return console.log(`Bảng rental_vehicles đã có ${n} xe, không làm gì.`);

  const hash = await bcrypt.hash('provider123', 10);
  await run('BEGIN');
  try {
    const providerIds = {};
    for (const [username, fullName, business, address, phone, status, desc] of providerAccounts) {
      let [user] = await all('SELECT id, role FROM users WHERE username = ?', [username]);
      if (user && user.role !== 'provider') throw new Error(`Tài khoản ${username} đã tồn tại với vai trò khác`);
      if (!user) {
        const r = await run(
          `INSERT INTO users (username, password_hash, password_plain, full_name, role, phone) VALUES (?, ?, 'provider123', ?, 'provider', ?)`,
          [username, hash, fullName, phone]);
        user = { id: r.lastID };
      }
      let [profile] = await all('SELECT id FROM providers WHERE user_id = ?', [user.id]);
      if (!profile) {
        const r = await run(
          `INSERT INTO providers (user_id, business_name, business_address, business_phone, description, status) VALUES (?, ?, ?, ?, ?, ?)`,
          [user.id, business, address, phone, desc, status]);
        profile = { id: r.lastID };
      }
      providerIds[username] = profile.id;
    }

    // Giữ id 1, 2, 3... như seed.js để các đơn thuê cũ nối lại đúng xe
    for (const [i, v] of rentalVehicles.entries()) {
      await run(
        `INSERT INTO rental_vehicles (id, type, name, location, price_per_day, quantity, description, image_url, provider_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [i + 1, ...v, providerIds[providerOfPlace[v[2]]] || null]);
    }
    await run('COMMIT');
  } catch (e) {
    await run('ROLLBACK');
    throw e;
  }
  console.log(`Đã thêm ${rentalVehicles.length} xe.`);

  const odd = await all(`SELECT b.id FROM rental_bookings b LEFT JOIN rental_vehicles v ON v.id = b.vehicle_id
    WHERE v.id IS NULL OR b.total_amount != v.price_per_day * b.quantity * b.total_days`);
  if (odd.length) console.log(`Lưu ý: các đơn thuê cũ sau không khớp giá xe, hãy kiểm tra: ${odd.map((b) => b.id).join(', ')}`);
}

main().catch((e) => { console.error('Lỗi:', e.message); process.exitCode = 1; }).finally(() => db.close());
