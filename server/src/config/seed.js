const { exec, run, db } = require('./db');
const bcrypt = require('bcryptjs');
const rentalSchema = require('./rental.schema');

const initDatabase = async () => {
  console.log('--- Initializing Database Tables with Travel & Transport Dataset ---');

  // Create tables
  await exec(`
    DROP TABLE IF EXISTS video_comments;
    DROP TABLE IF EXISTS video_likes;
    DROP TABLE IF EXISTS videos;
    DROP TABLE IF EXISTS password_otps;
    DROP TABLE IF EXISTS hotel_bookings;
    DROP TABLE IF EXISTS hotel_rooms;
    DROP TABLE IF EXISTS hotels;
    DROP TABLE IF EXISTS rental_bookings;
    DROP TABLE IF EXISTS rental_vehicles;
    DROP TABLE IF EXISTS providers;
    DROP TABLE IF EXISTS transport_bookings;
    DROP TABLE IF EXISTS transports;
    DROP TABLE IF EXISTS reviews;
    DROP TABLE IF EXISTS bookings;
    DROP TABLE IF EXISTS tours;
    DROP TABLE IF EXISTS users;
    DROP TABLE IF EXISTS settings;

    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      password_plain TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT,
      role TEXT NOT NULL DEFAULT 'customer',
      passport_number TEXT,
      phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE password_otps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      otp_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      used INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    -- NEW: Bảng Video ngắn kiểu TikTok (Reels Du Lịch 1-2 phút)
    CREATE TABLE videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      location TEXT,
      video_url TEXT NOT NULL,
      thumbnail_url TEXT,
      duration_seconds INTEGER NOT NULL DEFAULT 60,
      tour_id INTEGER,
      views_count INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (tour_id) REFERENCES tours(id)
    );

    CREATE TABLE video_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(video_id, user_id),
      FOREIGN KEY (video_id) REFERENCES videos(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE video_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (video_id) REFERENCES videos(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE tours (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      destination TEXT NOT NULL,
      price INTEGER NOT NULL,
      duration TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      is_secret INTEGER DEFAULT 0,
      hotel_id INTEGER,
      transport_id INTEGER,
      attractions TEXT,
      owner_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (hotel_id) REFERENCES hotels(id),
      FOREIGN KEY (transport_id) REFERENCES transports(id),
      FOREIGN KEY (owner_id) REFERENCES users(id)
    );

    CREATE TABLE bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      tour_id INTEGER NOT NULL,
      booking_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'CONFIRMED',
      credit_card TEXT,
      notes TEXT,
      payment_method TEXT DEFAULT 'CARD',
      payment_code TEXT,
      paid_amount INTEGER DEFAULT 0,
      sepay_transaction_id TEXT,
      total_price INTEGER,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (tour_id) REFERENCES tours(id)
    );

    CREATE TABLE reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tour_id INTEGER NOT NULL,
      user_id INTEGER,
      author_name TEXT NOT NULL,
      rating INTEGER DEFAULT 5,
      comment TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tour_id) REFERENCES tours(id)
    );

    CREATE TABLE settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    -- NEW: Bảng Vé Máy Bay & Phương Tiện Di Chuyển
    CREATE TABLE transports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL, -- 'FLIGHT' | 'TRAIN' | 'COACH'
      operator TEXT NOT NULL, -- Hãng bay / Nhà xe / Đường sắt
      code TEXT NOT NULL, -- Mã chuyến: VN-214, VJ-152, SE-1, PT-88
      origin TEXT NOT NULL, -- Nơi đi
      destination TEXT NOT NULL, -- Nơi đến
      departure_time TEXT NOT NULL, -- Giờ đi
      arrival_time TEXT NOT NULL, -- Giờ đến
      duration TEXT NOT NULL, -- Thời lượng
      price INTEGER NOT NULL, -- Giá vé (VNĐ)
      available_seats INTEGER NOT NULL DEFAULT 40,
      cabin_class TEXT DEFAULT 'Phổ thông', -- Phổ thông / Thương gia / Giường nằm / VIP
      image_url TEXT,
      owner_id INTEGER,
      tour_id INTEGER, -- phương tiện đi tới điểm đến của tour nào (NULL = không gắn tour)
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id)
    );

    -- NEW: Bảng Đặt Vé Phương Tiện
    CREATE TABLE transport_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      transport_id INTEGER NOT NULL,
      passenger_name TEXT NOT NULL,
      passenger_id_card TEXT,
      seat_number TEXT NOT NULL,
      booking_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'CONFIRMED', -- 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
      total_price INTEGER NOT NULL,
      credit_card TEXT,
      notes TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (transport_id) REFERENCES transports(id)
    );

    -- NEW: Bảng Khách Sạn & Khu Nghỉ Dưỡng
    CREATE TABLE hotels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      stars INTEGER NOT NULL DEFAULT 4,
      room_type TEXT NOT NULL DEFAULT 'Deluxe Hướng Phố',
      price_per_night INTEGER NOT NULL,
      available_rooms INTEGER NOT NULL DEFAULT 15,
      amenities TEXT,
      description TEXT,
      image_url TEXT,
      owner_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id)
    );

    -- NEW: Bảng Loại Phòng Khách Sạn (2 người, 4 người, 6 người...)
    CREATE TABLE hotel_rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL,
      room_name TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 2,
      bed_info TEXT DEFAULT '1 giường đôi lớn',
      price_per_night INTEGER NOT NULL,
      available_rooms INTEGER NOT NULL DEFAULT 6,
      FOREIGN KEY (hotel_id) REFERENCES hotels(id)
    );

    -- NEW: Bảng Đặt Phòng Khách Sạn (Hỗ trợ Thẻ & VietQR SePay)
    CREATE TABLE hotel_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      hotel_id INTEGER NOT NULL,
      room_id INTEGER,
      room_name TEXT,
      guests INTEGER NOT NULL DEFAULT 2,
      guest_name TEXT NOT NULL,
      guest_phone TEXT,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      nights INTEGER NOT NULL DEFAULT 1,
      rooms INTEGER NOT NULL DEFAULT 1,
      total_price INTEGER NOT NULL,
      booking_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'CONFIRMED', -- 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
      credit_card TEXT,
      notes TEXT,
      payment_method TEXT DEFAULT 'CARD', -- 'CARD' | 'QR'
      payment_code TEXT,
      paid_amount INTEGER DEFAULT 0,
      sepay_transaction_id TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (hotel_id) REFERENCES hotels(id),
      FOREIGN KEY (room_id) REFERENCES hotel_rooms(id)
    );
  `);

  await exec(rentalSchema);
  console.log('Tables created successfully.');

  // Initialize security mode default to 'vulnerable'
  await run(`INSERT INTO settings (key, value) VALUES ('security_mode', 'vulnerable');`);

  // Hash passwords
  const adminHash = await bcrypt.hash('admin123', 10);
  const userHash = await bcrypt.hash('password123', 10);
  const providerHash = await bcrypt.hash('provider123', 10);

  // 1. Insert Users (IDs 1..13 + 14=provider1, 15=provider2)
  const users = [
    ['admin', adminHash, 'admin123', 'Quản Trị Viên Hệ Thống', 'admin.viettravel@gmail.com', 'admin', 'PASSPORT-ADMIN-01', '0988888888'],
    ['nguyenvana', userHash, 'password123', 'Nguyễn Văn A', 'nguyenvana@gmail.com', 'customer', 'B1234567', '0901234567'],
    ['tranthib', userHash, 'password123', 'Trần Thị B', 'tranthib@gmail.com', 'customer', 'C7654321', '0912345678'],
    ['lethic', userHash, 'password123', 'Lê Thị Cúc', 'lethic@gmail.com', 'customer', 'D9988112', '0923456789'],
    ['phamvand', userHash, 'password123', 'Phạm Văn Dũng', 'phamvand@gmail.com', 'customer', 'E4455667', '0934567890'],
    ['hoangthie', userHash, 'password123', 'Hoàng Thị Én', 'hoangthie@gmail.com', 'customer', 'F3322110', '0945678901'],
    ['vuvang', userHash, 'password123', 'Vũ Văn Giang', 'vuvang@gmail.com', 'customer', 'G7788990', '0956789012'],
    ['dangthih', userHash, 'password123', 'Đặng Thị Hoa', 'dangthih@gmail.com', 'customer', 'H1122334', '0967890123'],
    ['buivani', userHash, 'password123', 'Bùi Văn Hùng', 'buivani@gmail.com', 'customer', 'I5566778', '0978901234'],
    ['nguyenmank', userHash, 'password123', 'Nguyễn Mạnh Khôi', 'nguyenmank@gmail.com', 'customer', 'K9900112', '0989012345'],
    ['tranlanl', userHash, 'password123', 'Trần Lan Linh', 'tranlanl@gmail.com', 'customer', 'L3344556', '0990123456'],
    ['dothim', userHash, 'password123', 'Đỗ Thị Mai', 'dothim@gmail.com', 'customer', 'M7788991', '0909876543'],
    ['phanvant', userHash, 'password123', 'Phan Văn Tiến', 'phanvant@gmail.com', 'customer', 'T1234987', '0918765432'],
    ['provider1', providerHash, 'provider123', 'Đối Tác Lữ Hành Miền Bắc', 'provider1.viettravel@gmail.com', 'provider', 'PROV-001', '0905111222'],
    ['provider2', providerHash, 'provider123', 'Đối Tác Nghỉ Dưỡng Miền Nam', 'provider2.viettravel@gmail.com', 'provider', 'PROV-002', '0905333444']
  ];

  for (const u of users) {
    await run(
      `INSERT INTO users (username, password_hash, password_plain, full_name, email, role, passport_number, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      u
    );
  }
  console.log(`Inserted ${users.length} users.`);
  // 1b. Hồ sơ nhà cung cấp cho thuê xe (bảng providers): provider1, provider2 đã duyệt + 1 hồ sơ chờ duyệt để demo Admin duyệt
  const providerProfiles = [
    // [id tài khoản, tên đơn vị, địa chỉ, điện thoại, giới thiệu, trạng thái hồ sơ]
    [14, 'Đối Tác Lữ Hành Miền Bắc', 'Hà Nội', '0905111222', 'Cho thuê xe đạp, xe máy tại Hà Nội, Hạ Long, Sa Pa, Ninh Bình và Hà Giang.', 'approved'],
    [15, 'Đối Tác Nghỉ Dưỡng Miền Nam', 'TP. Hồ Chí Minh', '0905333444', 'Cho thuê xe đạp, xe máy tại Đà Nẵng, Huế, Quy Nhơn, Nha Trang, Đà Lạt, Phú Quốc, Côn Đảo và Cần Thơ.', 'approved']
  ];
  const providerUsernameById = { 14: 'provider1', 15: 'provider2' };
  const pendingUser = await run(
    `INSERT INTO users (username, password_hash, password_plain, full_name, email, role, passport_number, phone)
     VALUES (?, ?, ?, ?, ?, 'provider', NULL, ?)`,
    ['nhacungcap_moi', providerHash, 'provider123', 'Phạm Văn Mới', 'nhacungcap.moi@gmail.com', '0911000004']
  );
  providerProfiles.push([pendingUser.lastID, 'Cho thuê xe Hoàng Gia', '99 Lê Lợi, Huế', '0911000004', 'Hồ sơ mới đăng ký, đang chờ Admin xét duyệt.', 'pending']);
  providerUsernameById[pendingUser.lastID] = 'nhacungcap_moi';
  const providerIdByUsername = {};
  for (const [userId, business, address, phone, desc, status] of providerProfiles) {
    const p = await run(
      `INSERT INTO providers (user_id, business_name, business_address, business_phone, description, status, reviewed_by, reviewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ${status === 'approved' ? 'CURRENT_TIMESTAMP' : 'NULL'})`,
      [userId, business, address, phone, desc, status, status === 'approved' ? 1 : null]
    );
    providerIdByUsername[providerUsernameById[userId]] = p.lastID;
  }
  console.log(`Inserted ${providerProfiles.length} provider profiles (2 approved, 1 pending).`);

  // 2. Insert Tours (kèm hotel_id, transport_id và danh sách điểm tham quan)
  const tours = [
    ['Du lịch Đà Lạt 3N2Đ - Thành phố ngàn hoa', 'Đà Lạt', 2000, '3 ngày 2 đêm', 'Khám phá thung lũng tình yêu, đỉnh Langbiang thơ mộng, thưởng thức cà phê view đồi thông.', 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=800&auto=format&fit=crop', 0, 1, 3, 'Thung lũng Tình Yêu, Đỉnh Langbiang, Hồ Xuân Hương, Đồi chè Cầu Đất, Chợ đêm Đà Lạt'],
    ['Khám phá Vịnh Hạ Long 2N1Đ - Du thuyền 5 sao', 'Hạ Long', 3, '2 ngày 1 đêm', 'Trải nghiệm du thuyền vịnh Hạ Long sang trọng, chèo thuyền kayak qua hang động kỳ vĩ.', 'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop', 0, 6, 1, 'Hang Sửng Sốt, Đảo Titop, Hang Luồn (Kayak), Làng chài Cửa Vạn'],
    ['Tour Phú Quốc 4N3Đ - Thiên đường biển đảo', 'Phú Quốc', 4, '4 ngày 3 đêm', 'Tắm biển Bãi Sao ngắm hoàng hôn Sunset Sanato, cáp treo Hòn Thơm vượt biển dài nhất thế giới.', 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=800&auto=format&fit=crop', 0, 3, 4, 'Bãi Sao, Cáp treo Hòn Thơm, Sunset Sanato, Grand World Phú Quốc, Chợ đêm Dương Đông'],
    ['Khám phá Đà Nẵng - Hội An - Bà Nà Hills 4N3Đ', 'Đà Nẵng', 3900000, '4 ngày 3 đêm', 'Check-in Cầu Vàng, du ngoạn phố cổ Hội An rực rỡ đèn lồng về đêm, thưởng thức ẩm thực miền Trung.', 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&auto=format&fit=crop', 0, 2, 2, 'Cầu Vàng Bà Nà Hills, Phố cổ Hội An, Bán đảo Sơn Trà, Bãi biển Mỹ Khê, Cầu Rồng'],
    ['[NỘI BỘ - BẢO MẬT] Chuyến Nghỉ Dưỡng Lãnh Đạo Cao Cấp', 'Côn Đảo', 15000000, '5 ngày 4 đêm', 'Lịch trình nội bộ mật dành riêng cho ban giám đốc và đối tác VIP cấp cao. Không công khai ra ngoài.', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop', 1, 2, 6, 'Vịnh Côn Sơn, Bãi Đầm Trầu, Hòn Bảy Cạnh'],
    ['Chinh phục Fansipan Sa Pa 3N2Đ - Mùa săn mây', 'Sa Pa', 2850000, '3 ngày 2 đêm', 'Chinh phục nóc nhà Đông Dương, thăm bản Cát Cát, trải nghiệm văn hóa Tây Bắc đặc sắc.', 'https://images.unsplash.com/photo-1570789210967-2cac24afeb00?w=800&auto=format&fit=crop', 0, 4, 12, 'Đỉnh Fansipan Legend, Bản Cát Cát, Nhà thờ Đá Sa Pa, Đèo Ô Quy Hồ, Thung lũng Mường Hoa'],
    ['Di sản Cố đô Huế 3N2Đ - Lăng tẩm hoàng cung & Sông Hương', 'Huế', 2600000, '3 ngày 2 đêm', 'Tham quan Đại Nội Huế, chùa Thiên Mụ, nghe ca Huế trên sông Hương và thưởng thức ẩm thực cung đình.', 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=800&auto=format&fit=crop', 0, 9, 10, 'Đại Nội Kinh thành Huế, Chùa Thiên Mụ, Lăng Khải Định, Sông Hương, Cầu Trường Tiền'],
    ['Nha Trang Biển Xanh 4N3Đ - VinWonders & Lặn san hô', 'Nha Trang', 3600000, '4 ngày 3 đêm', 'Nghỉ dưỡng vịnh Nha Trang xinh đẹp, vui chơi thả ga tại VinWonders và lặn ngắm san hô Hòn Mun.', 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop', 0, 5, 5, 'VinWonders Hòn Tre, Khu bảo tồn Hòn Mun, Tháp Bà Ponagar, Viện Hải dương học'],
    ['Tuyệt cảnh Quy Nhơn - Kỳ Co - Eo Gió 3N2Đ', 'Quy Nhơn', 3150000, '3 ngày 2 đêm', 'Check-in Maldives thu nhỏ Kỳ Co, con đường ven biển Eo Gió hùng vĩ và bãi tắm Hoàng Hậu.', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop', 0, 7, 8, 'Bãi biển Kỳ Co, Eo Gió, Ghềnh Ráng Tiên Sa, Tháp Đôi Quy Nhơn'],
    ['Ninh Bình Di sản Tràng An - Hang Múa - Bái Đính 2N1Đ', 'Ninh Bình', 1950000, '2 ngày 1 đêm', 'Chèo thuyền xuôi dòng Tràng An kỳ vĩ, chinh phục đỉnh Hang Múa ngắm trọn vẹn Tam Cốc.', 'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop', 0, 6, 13, 'Quần thể danh thắng Tràng An, Đỉnh Hang Múa, Chùa Bái Đính, Cố đô Hoa Lư'],
    ['Hà Giang Mùa Hoa Tam Giác Mạch 3N2Đ - Mã Pí Lèng', 'Hà Giang', 2750000, '3 ngày 2 đêm', 'Vượt dốc Bắc Sum, ngắm dòng sông Nho Quế xanh ngọc bích từ hẻm Tu Sản, dạo bước phố cổ Đồng Văn.', 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop', 0, 4, 12, 'Đèo Mã Pí Lèng, Sông Nho Quế - Hẻm Tu Sản, Cột cờ Lũng Cú, Phố cổ Đồng Văn'],
    ['Miền Tây Sông Nước Cần Thơ - Bến Tre 2N1Đ', 'Cần Thơ', 1800000, '2 ngày 1 đêm', 'Trải nghiệm chợ nổi Cái Răng tấp nập lúc rạng sáng, thưởng thức trái cây miệt vườn và đờn ca tài tử.', 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=800&auto=format&fit=crop', 0, 10, 11, 'Chợ nổi Cái Răng, Bến Ninh Kiều, Nhà cổ Bình Thủy, Cồn Phụng Bến Tre']
  ];

  for (let i = 0; i < tours.length; i++) {
    const ownerId = i % 2 === 0 ? 14 : 15; // provider1 (14) & provider2 (15)
    await run(
      `INSERT INTO tours (title, destination, price, duration, description, image_url, is_secret, hotel_id, transport_id, attractions, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...tours[i], ownerId]
    );
  }
  console.log(`Inserted ${tours.length} tours.`);

  // 3. Insert Bookings (Tours)
  const bookings = [
    [101, 2, 1, '2026-02-14 09:30:00', 'CONFIRMED', '4532-1234-5678-9012', 'Yêu cầu phòng khách sạn tầng cao view thung lũng.'],
    [102, 3, 2, '2026-03-20 14:15:00', 'CONFIRMED', '5421-9876-5432-1098', 'Yêu cầu ăn chay trong các bữa chính trên du thuyền.']
  ];

  const statuses = ['CONFIRMED', 'CONFIRMED', 'CONFIRMED', 'COMPLETED', 'COMPLETED', 'CANCELLED', 'PENDING'];
  const notesPool = [
    'Đặt xe đưa đón sân bay tận nơi',
    'Phòng đôi hướng biển tầng cao',
    'Gia đình có trẻ em 5 tuổi, xin thêm giường phụ',
    'Yêu cầu suất ăn chay không cay',
    'Kỷ niệm ngày cưới, nhờ chuẩn bị hoa tươi',
    'Thanh toán qua thẻ Visa doanh nghiệp',
    null, null, null
  ];

  const monthlyCounts = [8, 10, 11, 15, 17, 19, 21, 16, 12, 14, 15];
  let currentId = 103;

  for (let m = 0; m < monthlyCounts.length; m++) {
    const monthNum = String(m + 1).padStart(2, '0');
    const count = monthlyCounts[m];

    for (let i = 0; i < count; i++) {
      const day = String(Math.floor(Math.random() * 27) + 1).padStart(2, '0');
      const hour = String(Math.floor(Math.random() * 14) + 8).padStart(2, '0');
      const minute = String(Math.floor(Math.random() * 59)).padStart(2, '0');
      const dateStr = `2026-${monthNum}-${day} ${hour}:${minute}:00`;

      const userId = Math.floor(Math.random() * 12) + 2;
      const popularTours = [1, 2, 3, 3, 4, 4, 6, 8, 8, 9, 10, 11, 12];
      const tourId = popularTours[Math.floor(Math.random() * popularTours.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const cardLast = String(1000 + Math.floor(Math.random() * 9000));
      const creditCard = `4111-2222-3333-${cardLast}`;
      const notes = notesPool[Math.floor(Math.random() * notesPool.length)];

      bookings.push([currentId++, userId, tourId, dateStr, status, creditCard, notes]);
    }
  }

  for (const b of bookings) {
    await run(
      `INSERT INTO bookings (id, user_id, tour_id, booking_date, status, credit_card, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      b
    );
  }
  console.log(`Inserted ${bookings.length} tour bookings.`);

  // 4. Insert Reviews (Nhiều đánh giá thực tế cho tất cả các tour)
  const reviews = [
    // Tour 1: Đà Lạt
    [1, 2, 'Nguyễn Văn A', 5, 'Chuyến đi rất vui, hướng dẫn viên nhiệt tình, cảnh đẹp tuyệt vời!', '2026-02-18 10:00:00'],
    [1, 3, 'Trần Thị B', 4, 'Khách sạn sạch sẽ, đồ ăn ngon, sẽ ủng hộ tiếp trong chuyến sau.', '2026-02-20 16:30:00'],
    [1, 12, 'Đỗ Thị Mai', 3, 'Cảnh Đà Lạt đẹp nhưng đợt đi trúng ngày mưa nên chưa đi hết các điểm.', '2026-07-04 12:00:00'],
    [1, 4, 'Lê Thị Cúc', 5, 'Săn mây ở đồi chè Cầu Đất sáng sớm cực kỳ đáng giá, không khí se lạnh dễ chịu lắm.', '2026-08-14 09:20:00'],
    [1, 8, 'Đặng Thị Hoa', 5, 'Lịch trình hợp lý không bị gấp gáp, buổi tối đi chợ đêm Đà Lạt ăn bánh tráng nướng siêu ngon.', '2026-09-11 20:15:00'],
    [1, 10, 'Nguyễn Mạnh Khôi', 4, 'Xe đưa đón đúng giờ, phòng view đồi thông rất chill, phù hợp đi cùng gia đình.', '2026-10-03 14:40:00'],

    // Tour 2: Vịnh Hạ Long
    [2, 6, 'Hoàng Thị Én', 5, 'Du thuyền vịnh Hạ Long 5 sao phục vụ chu đáo, phòng ngủ sang trọng.', '2026-06-15 19:10:00'],
    [2, 2, 'Nguyễn Văn A', 5, 'Chèo kayak xuyên Hang Luồn rất thú vị, bữa tối hải sản trên boong tàu quá đỉnh!', '2026-07-19 11:30:00'],
    [2, 5, 'Phạm Văn Dũng', 5, 'Leo lên đỉnh đảo Titop ngắm toàn cảnh vịnh đẹp choáng ngợp, nhân viên thân thiện.', '2026-08-22 15:05:00'],
    [2, 9, 'Bùi Văn Hùng', 4, 'Hang Sửng Sốt rộng và đẹp, chỉ hơi đông khách vào cuối tuần nhưng nhìn chung rất hài lòng.', '2026-09-30 18:20:00'],
    [2, 11, 'Trần Lan Linh', 5, 'Bình minh trên vịnh yên bình vô cùng, gia đình mình ai cũng khen tour này.', '2026-10-12 08:45:00'],

    // Tour 3: Phú Quốc
    [3, 4, 'Lê Thị Cúc', 5, 'Phú Quốc tuyệt đẹp, hoàng hôn Sunset Sanato xuất sắc, cáp treo đi rất êm.', '2026-04-12 11:20:00'],
    [3, 3, 'Trần Thị B', 5, 'Bãi Sao cát trắng mịn, nước trong vắt, đi cáp treo Hòn Thơm ngắm biển từ trên cao mê luôn.', '2026-05-25 16:10:00'],
    [3, 7, 'Vũ Văn Giang', 4, 'Grand World buổi tối sôi động, ăn hải sản chợ đêm Dương Đông tươi ngon giá hợp lý.', '2026-06-28 21:00:00'],
    [3, 13, 'Phan Văn Tiến', 5, 'Resort gần biển, bể bơi đẹp, hướng dẫn viên chụp ảnh cho đoàn cực có tâm!', '2026-08-05 13:30:00'],
    [3, 6, 'Hoàng Thị Én', 5, 'Chuyến nghỉ dưỡng 4N3Đ quá trọn vẹn, chắc chắn sẽ quay lại đảo ngọc lần nữa.', '2026-10-20 10:15:00'],

    // Tour 4: Đà Nẵng - Hội An
    [4, 5, 'Phạm Văn Dũng', 5, 'Bà Nà Hills và Cầu Vàng rất ấn tượng. Hướng dẫn viên thuyết minh rất hay!', '2026-05-02 08:45:00'],
    [4, 13, 'Phan Văn Tiến', 4, 'Đồ ăn Hội An rất hợp khẩu vị, buổi tối đi thuyền thả đèn hoa đăng rất lung linh.', '2026-10-25 17:50:00'],
    [4, 2, 'Nguyễn Văn A', 5, 'Biển Mỹ Khê sạch đẹp, tối thứ 7 còn được xem Cầu Rồng phun lửa cực đã.', '2026-06-11 21:30:00'],
    [4, 8, 'Đặng Thị Hoa', 5, 'Lịch trình kết hợp Đà Nẵng - Hội An rất vừa vặn, mì Quảng và cao lầu ngon xuất sắc.', '2026-07-29 14:20:00'],
    [4, 12, 'Đỗ Thị Mai', 5, 'Đi cùng bố mẹ lớn tuổi nhưng mọi người đều thấy thoải mái, xe mới và máy lạnh mát.', '2026-09-14 09:50:00'],

    // Tour 6: Sa Pa
    [6, 8, 'Đặng Thị Hoa', 5, 'Săn mây Fansipan thành công, view đỉnh núi hùng vĩ, thời tiết mát lạnh.', '2026-08-10 18:00:00'],
    [6, 3, 'Trần Thị B', 5, 'Bản Cát Cát đẹp như cổ tích, thuê trang phục dân tộc chụp ảnh lên hình siêu xinh.', '2026-09-02 15:25:00'],
    [6, 7, 'Vũ Văn Giang', 4, 'Đèo Ô Quy Hồ hùng vĩ, tối ăn lẩu cá hồi Sa Pa ấm bụng tuyệt vời.', '2026-09-19 20:40:00'],
    [6, 10, 'Nguyễn Mạnh Khôi', 5, 'Khách sạn ngay trung tâm thị xã, đi bộ ra Nhà thờ Đá rất tiện, phục vụ 10 điểm.', '2026-10-08 11:10:00'],
    [6, 4, 'Lê Thị Cúc', 5, 'Cáp treo lên nóc nhà Đông Dương nhanh và an toàn, hướng dẫn viên am hiểu văn hóa bản địa.', '2026-10-29 16:05:00'],

    // Tour 7: Huế
    [7, 5, 'Phạm Văn Dũng', 5, 'Đại Nội Huế cổ kính và uy nghiêm, nghe thuyết minh lịch sử rất cuốn hút.', '2026-05-18 10:30:00'],
    [7, 11, 'Trần Lan Linh', 5, 'Tối đi thuyền rồng nghe ca Huế trên sông Hương rất sâu lắng và đáng nhớ.', '2026-06-22 21:15:00'],
    [7, 2, 'Nguyễn Văn A', 4, 'Bún bò Huế, bánh bèo, chè hẻm ăn món nào cũng ngon mà giá lại siêu rẻ.', '2026-08-03 13:45:00'],
    [7, 9, 'Bùi Văn Hùng', 5, 'Lăng Khải Định kiến trúc tinh xảo, chùa Thiên Mụ thanh tịnh, tour tổ chức rất chu đáo.', '2026-09-17 16:20:00'],
    [7, 12, 'Đỗ Thị Mai', 5, 'Nhịp sống ở Huế nhẹ nhàng, đi tour này về thấy thư giãn hẳn, rất đáng trải nghiệm.', '2026-10-15 09:00:00'],

    // Tour 8: Nha Trang
    [8, 7, 'Vũ Văn Giang', 4, 'Nha Trang biển đẹp, VinWonders chơi cả ngày không chán, giá hợp lý.', '2026-07-22 14:00:00'],
    [8, 6, 'Hoàng Thị Én', 5, 'Lặn ngắm san hô ở Hòn Mun nước trong xanh, thấy rất nhiều cá màu sắc đẹp.', '2026-08-08 17:10:00'],
    [8, 3, 'Trần Thị B', 5, 'Tháp Bà Ponagar và Viện Hải dương học rất thú vị, trẻ con nhà mình thích mê.', '2026-08-29 11:50:00'],
    [8, 13, 'Phan Văn Tiến', 5, 'Hải sản Nha Trang tươi rói, nem nướng Ninh Hòa ngon khó cưỡng, HDV siêu vui tính.', '2026-09-21 19:30:00'],
    [8, 4, 'Lê Thị Cúc', 4, 'Cáp treo vượt biển sang Hòn Tre view đẹp, resort tiện nghi sạch sẽ.', '2026-10-11 15:40:00'],

    // Tour 9: Quy Nhơn
    [9, 10, 'Nguyễn Mạnh Khôi', 5, 'Eo Gió Quy Nhơn hùng vĩ, hải sản tươi ngon và giá rất mềm!', '2026-09-28 15:40:00'],
    [9, 2, 'Nguyễn Văn A', 5, 'Biển Kỳ Co trong xanh đúng chuẩn Maldives Việt Nam, chụp góc nào cũng đẹp.', '2026-06-14 12:15:00'],
    [9, 8, 'Đặng Thị Hoa', 5, 'Đi cano ra đảo êm ru, người dân Quy Nhơn hiền hòa mến khách lắm.', '2026-07-30 16:45:00'],
    [9, 5, 'Phạm Văn Dũng', 4, 'Bánh xèo tôm nhảy và bún chả cá Quy Nhơn ngon tuyệt, lịch trình không bị mệt.', '2026-08-25 19:00:00'],
    [9, 11, 'Trần Lan Linh', 5, 'Ghềnh Ráng Tiên Sa và bãi tắm Hoàng Hậu rất thơ mộng, rất đáng để đi 3N2Đ.', '2026-10-19 10:25:00'],

    // Tour 10: Ninh Bình
    [10, 9, 'Bùi Văn Hùng', 4, 'Tràng An chèo thuyền ngắm cảnh rất thanh bình, Hang Múa chụp ảnh siêu đẹp.', '2026-09-05 09:15:00'],
    [10, 4, 'Lê Thị Cúc', 5, 'Chùa Bái Đính rộng lớn và trang nghiêm, leo 500 bậc Hang Múa hơi mệt nhưng view cực xứng đáng.', '2026-05-11 16:00:00'],
    [10, 6, 'Hoàng Thị Én', 5, 'Đặc sản thịt dê cơm cháy Ninh Bình rất ngon, xe limousine từ Hà Nội đi chỉ hơn 1 tiếng.', '2026-07-17 13:20:00'],
    [10, 12, 'Đỗ Thị Mai', 5, 'Cố đô Hoa Lư nhiều dấu ấn lịch sử, phù hợp đi đổi gió cuối tuần 2N1Đ.', '2026-08-27 18:10:00'],
    [10, 3, 'Trần Thị B', 5, 'Cô chèo đò ở Tràng An thân thiện, kể chuyện rất duyên, cả nhà đều vui.', '2026-10-09 11:35:00'],

    // Tour 11: Hà Giang
    [11, 11, 'Trần Lan Linh', 5, 'Mã Pí Lèng và hẻm Tu Sản đẹp như tranh vẽ, tour tổ chức rất chuyên nghiệp.', '2026-10-18 20:30:00'],
    [11, 2, 'Nguyễn Văn A', 5, 'Đi thuyền trên sông Nho Quế nước xanh ngọc bích đẹp ngỡ ngàng, tài xế chạy đèo cực kỳ vững tay.', '2026-09-12 17:20:00'],
    [11, 5, 'Phạm Văn Dũng', 5, 'Check-in Cột cờ Lũng Cú cảm giác rất tự hào, phố cổ Đồng Văn buổi tối nhộn nhịp ấm cúng.', '2026-09-26 21:05:00'],
    [11, 7, 'Vũ Văn Giang', 5, 'Mùa hoa tam giác mạch nở rộ khắp sườn đồi, thuê thêm xe máy chạy quanh Đồng Văn cực đã!', '2026-10-06 14:50:00'],
    [11, 10, 'Nguyễn Mạnh Khôi', 4, 'Đường đèo hơi ngoằn ngoèo nhưng cảnh sắc Tây Bắc quá xứng đáng, thắng cố và lẩu gà đen rất ngon.', '2026-10-22 19:15:00'],
    [11, 8, 'Đặng Thị Hoa', 5, 'Hướng dẫn viên bản địa siêu nhiệt tình, hỗ trợ đoàn từ A đến Z, 5 sao không bàn cãi!', '2026-10-30 09:40:00'],

    // Tour 12: Cần Thơ - Miền Tây
    [12, 13, 'Phan Văn Tiến', 5, 'Đi chợ nổi Cái Răng lúc bình minh ăn hủ tiếu trên ghe là trải nghiệm cực kỳ thú vị!', '2026-06-08 09:30:00'],
    [12, 6, 'Hoàng Thị Én', 5, 'Vườn trái cây sum suê ăn tại chỗ tươi ngon, nghe đờn ca tài tử rất đậm chất miền Tây.', '2026-07-14 15:10:00'],
    [12, 9, 'Bùi Văn Hùng', 4, 'Bến Ninh Kiều buổi tối mát mẻ, nhà cổ Bình Thủy đẹp và giữ nguyên nét xưa.', '2026-08-19 20:00:00'],
    [12, 3, 'Trần Thị B', 5, 'Người miền Tây dễ thương hào sảng, đồ ăn ngon rẻ, tour 2N1Đ nhẹ nhàng rất hợp đi cuối tuần.', '2026-09-24 11:45:00'],
    [12, 12, 'Đỗ Thị Mai', 5, 'Lần đầu đi Cồn Phụng chèo xuồng ba lá dưới rặng dừa nước, vui và mát rượi luôn.', '2026-10-16 16:30:00']
  ];

  for (const r of reviews) {
    await run(
      `INSERT INTO reviews (tour_id, user_id, author_name, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      r
    );
  }
  console.log(`Inserted ${reviews.length} reviews.`);

  // 5. NEW: Insert Transports (Flights, Trains, Coaches)
  const transports = [
    // Flights (Máy bay)
    ['FLIGHT', 'Vietnam Airlines', 'VN-214', 'Hà Nội (HAN)', 'TP. Hồ Chí Minh (SGN)', '06:00', '08:15', '2h 15m', 2250000, 48, 'Phổ thông', 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Vietjet Air', 'VJ-152', 'TP. Hồ Chí Minh (SGN)', 'Đà Nẵng (DAD)', '09:15', '10:35', '1h 20m', 1250000, 60, 'Tiết kiệm', 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Bamboo Airways', 'QH-302', 'Hà Nội (HAN)', 'Đà Lạt (DLI)', '11:30', '13:20', '1h 50m', 1850000, 32, 'Thương gia', 'https://images.unsplash.com/photo-1506015391300-4802dc74de2e?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Vietnam Airlines', 'VN-1823', 'TP. Hồ Chí Minh (SGN)', 'Phú Quốc (PQC)', '07:45', '08:50', '1h 05m', 1450000, 52, 'Phổ thông', 'https://images.unsplash.com/photo-1517479149777-5f3b1511d5ad?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Vietjet Air', 'VJ-771', 'Hà Nội (HAN)', 'Nha Trang (CXR)', '14:20', '16:15', '1h 55m', 1650000, 45, 'Phổ thông', 'https://images.unsplash.com/photo-1520437358207-323b43b50729?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Vietnam Airlines', 'VN-240', 'TP. Hồ Chí Minh (SGN)', 'Hà Nội (HAN)', '17:00', '19:15', '2h 15m', 2450000, 20, 'Thương gia', 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Bamboo Airways', 'QH-129', 'Đà Nẵng (DAD)', 'Phú Quốc (PQC)', '08:30', '10:15', '1h 45m', 1780000, 38, 'Phổ thông', 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&auto=format&fit=crop'],
    
    // Trains (Tàu hỏa)
    ['TRAIN', 'Đường Sắt Việt Nam', 'SE-1', 'Hà Nội (Ga Hà Nội)', 'Đà Nẵng (Ga Đà Nẵng)', '19:30', '11:45 (+1)', '16h 15m', 980000, 28, 'Khoang 4 Giường nằm', 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=800&auto=format&fit=crop'],
    ['TRAIN', 'Đường Sắt Việt Nam', 'SNT2', 'TP. Hồ Chí Minh (Ga Sài Gòn)', 'Nha Trang (Ga Nha Trang)', '20:30', '05:30 (+1)', '9h 00m', 750000, 36, 'Khoang 4 Giường nằm VIP', 'https://images.unsplash.com/photo-1532105956626-9569c03602f6?w=800&auto=format&fit=crop'],
    ['TRAIN', 'Đường Sắt Việt Nam', 'SE-3', 'Hà Nội (Ga Hà Nội)', 'Huế (Ga Huế)', '21:00', '10:30 (+1)', '13h 30m', 850000, 24, 'Giường mềm điều hòa', 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=800&auto=format&fit=crop'],
    
    // Coaches (Xe Limousine VIP)
    ['COACH', 'Phương Trang FUTA Bus', 'PT-VIP24', 'TP. Hồ Chí Minh (Bến xe Miền Đông)', 'Đà Lạt (Bến xe Đà Lạt)', '23:00', '05:30 (+1)', '6h 30m', 420000, 22, 'Phòng nằm VIP 24 chỗ', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop'],
    ['COACH', 'Sao Việt Limousine', 'SV-SAP01', 'Hà Nội (Văn phòng Mỹ Đình)', 'Sa Pa (Bến xe Sa Pa)', '06:30', '12:00', '5h 30m', 450000, 18, 'Cung điện di động VIP', 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=800&auto=format&fit=crop'],
    ['COACH', 'Tràng An Limousine', 'TA-NB09', 'Hà Nội (Rạp xiếc Trung Ương)', 'Ninh Bình (Bến thuyền Tràng An)', '08:00', '09:30', '1h 30m', 250000, 9, 'Ghế thương gia 9 chỗ', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop'],
    ['COACH', 'Cúc Tùng Limousine', 'CT-NT11', 'TP. Hồ Chí Minh (Quận 1)', 'Nha Trang (Đường 23/10)', '21:30', '05:30 (+1)', '8h 00m', 490000, 21, 'Cabin riêng tư Massage', 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=800&auto=format&fit=crop'],

    // Bổ sung để mọi điểm đến của tour đều có phương tiện di chuyển (id 15 trở đi)
    ['COACH', 'Hạ Long Express Limousine', 'HL-LX08', 'Hà Nội (Bến xe Mỹ Đình)', 'Hạ Long (Bến xe Bãi Cháy)', '07:00', '10:30', '3h 30m', 280000, 20, 'Limousine 22 chỗ', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Vietnam Airlines', 'VN-1357', 'TP. Hồ Chí Minh (SGN)', 'Quy Nhơn (UIH)', '10:10', '11:30', '1h 20m', 1550000, 40, 'Phổ thông', 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop'],
    ['TRAIN', 'Đường Sắt Việt Nam', 'SE-7', 'Hà Nội (Ga Hà Nội)', 'Quy Nhơn (Ga Diêu Trì)', '19:00', '13:30 (+1)', '18h 30m', 1050000, 26, 'Giường nằm điều hòa', 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=800&auto=format&fit=crop'],
    ['COACH', 'Hà Giang Limousine', 'HG-LM12', 'Hà Nội (Bến xe Mỹ Đình)', 'Hà Giang (Bến xe Hà Giang)', '06:00', '12:30', '6h 30m', 350000, 18, 'Limousine cabin', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Vietjet Air', 'VJ-1330', 'TP. Hồ Chí Minh (SGN)', 'Côn Đảo (VCS)', '08:00', '09:00', '1h 00m', 1950000, 30, 'Phổ thông', 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop'],
    ['COACH', 'Cần Thơ Limousine', 'CT-LM05', 'TP. Hồ Chí Minh (Bến xe Miền Tây)', 'Cần Thơ (Bến xe Cần Thơ)', '06:30', '10:30', '4h 00m', 210000, 24, 'Ghế ngả 24 chỗ', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Vietnam Airlines', 'VN-1220', 'Hà Nội (HAN)', 'Cần Thơ (VCA)', '09:00', '11:10', '2h 10m', 2100000, 36, 'Phổ thông', 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop'],
    ['FLIGHT', 'Vietjet Air', 'VJ-348', 'Hà Nội (HAN)', 'Huế (HUI)', '13:15', '14:35', '1h 20m', 1350000, 44, 'Phổ thông', 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop'],
    ['TRAIN', 'Đường Sắt Việt Nam', 'SP-1', 'Hà Nội (Ga Hà Nội)', 'Sa Pa (Ga Lào Cai)', '21:35', '05:30 (+1)', '7h 55m', 720000, 30, 'Giường nằm VIP', 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=800&auto=format&fit=crop'],
    ['TRAIN', 'Đường Sắt Việt Nam', 'SE-9', 'Hà Nội (Ga Hà Nội)', 'Ninh Bình (Ga Ninh Bình)', '07:00', '09:00', '2h 00m', 180000, 40, 'Ghế mềm điều hòa', 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=800&auto=format&fit=crop']
  ];

  for (let i = 0; i < transports.length; i++) {
    const ownerId = i % 2 === 0 ? 14 : 15;
    await run(
      `INSERT INTO transports (type, operator, code, origin, destination, departure_time, arrival_time, duration, price, available_seats, cabin_class, image_url, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...transports[i], ownerId]
    );
  }
  // Gắn mỗi chuyến với tour có điểm đến trùng tên thành phố (VD: 'Đà Lạt (DLI)' -> tour Đà Lạt)
  await run(`UPDATE transports SET tour_id = (
    SELECT t.id FROM tours t WHERE transports.destination LIKE t.destination || '%' ORDER BY t.id LIMIT 1)`);
  console.log(`Inserted ${transports.length} transport schedules (Flights, Trains, Coaches).`);

  // 6. NEW: Insert Transport Bookings (For nguyenvana, tranthib, and others)
  const transportBookings = [
    [1, 2, 1, 'Nguyễn Văn A', '001200012345', '12A', '2026-03-10 08:30:00', 'CONFIRMED', 2250000, '4532-1234-5678-9012', 'Chọn chỗ ngồi cạnh cửa sổ'],
    [2, 3, 2, 'Trần Thị B', '001200067890', '08B', '2026-04-15 11:20:00', 'CONFIRMED', 1250000, '5421-9876-5432-1098', 'Hành lý ký gửi 20kg'],
    [3, 4, 3, 'Lê Thị Cúc', '001200099881', '03F', '2026-05-20 14:00:00', 'CONFIRMED', 1850000, '4111-2222-3333-1111', 'Suất ăn nhẹ'],
    [4, 5, 8, 'Phạm Văn Dũng', '001200044556', 'K02-G04', '2026-06-12 16:45:00', 'CONFIRMED', 980000, '4111-2222-3333-2222', 'Giường tầng 1'],
    [5, 6, 11, 'Hoàng Thị Én', '001200033221', 'P-06', '2026-07-08 19:10:00', 'CONFIRMED', 420000, '4111-2222-3333-3333', 'Đi chuyến đêm'],
    [6, 7, 4, 'Vũ Văn Giang', '001200077889', '15C', '2026-08-18 09:15:00', 'CONFIRMED', 1450000, '4111-2222-3333-4444', null],
    [7, 8, 12, 'Đặng Thị Hoa', '001200011223', 'VIP-02', '2026-09-02 07:30:00', 'CONFIRMED', 450000, '4111-2222-3333-5555', 'Đón tại Nhà Hát Lớn'],
    [8, 2, 11, 'Nguyễn Văn A', '001200012345', 'P-12', '2026-09-25 15:40:00', 'CONFIRMED', 420000, '4532-1234-5678-9012', 'Chuyến đi nghỉ dưỡng Đà Lạt'],
    [9, 9, 5, 'Bùi Văn Hùng', '001200055667', '21D', '2026-10-10 10:00:00', 'CONFIRMED', 1650000, '4111-2222-3333-6666', null],
    [10, 10, 6, 'Nguyễn Mạnh Khôi', '001200099001', '01A', '2026-10-28 18:20:00', 'CONFIRMED', 2450000, '4111-2222-3333-7777', 'Vé thương gia']
  ];

  for (const tb of transportBookings) {
    await run(
      `INSERT INTO transport_bookings (id, user_id, transport_id, passenger_name, passenger_id_card, seat_number, booking_date, status, total_price, credit_card, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      tb
    );
  }
  console.log(`Inserted ${transportBookings.length} transport bookings.`);

  // 7. NEW: Insert Hotels
  const hotels = [
    [
      'Dalat Palace Heritage Hotel',
      'Đà Lạt',
      '02 Trần Phú, Phường 3, TP. Đà Lạt',
      5,
      'Luxury View Hồ Xuân Hương',
      2850000,
      14,
      'Wi-Fi miễn phí, Ăn sáng Buffet, Spa cao cấp, Sân vườn cổ điển, Đưa đón sân bay',
      'Khách sạn di sản 5 sao kiến trúc Pháp cổ điển nằm ngay trung tâm Đà Lạt, tầm nhìn ôm trọn Hồ Xuân Hương thơ mộng.',
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop'
    ],
    [
      'InterContinental Danang Sun Peninsula Resort',
      'Đà Nẵng',
      'Bãi Bắc, Bán đảo Sơn Trà, Đà Nẵng',
      5,
      'Resort Classic Hướng Biển',
      6500000,
      8,
      'Bãi biển riêng, Hồ bơi vô cực, Ăn sáng Buffet, Spa, Nhà hàng Michelin',
      'Khu nghỉ dưỡng 5 sao đẳng cấp thế giới ẩn mình giữa thiên nhiên bán đảo Sơn Trà với tầm nhìn tuyệt đẹp ra vịnh biển.',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop'
    ],
    [
      'JW Marriott Phu Quoc Emerald Bay',
      'Phú Quốc',
      'Bãi Khem, An Thới, TP. Phú Quốc',
      5,
      'Emerald Bay Front Suite',
      5200000,
      10,
      'Bãi biển riêng, Hồ bơi vỏ sò, Ăn sáng Buffet, Gym 24/7, Kid Club',
      'Kiệt tác kiến trúc bên bờ Bãi Khem cát trắng mịn như kem, trải nghiệm nghỉ dưỡng sang trọng bậc nhất đảo ngọc Phú Quốc.',
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&auto=format&fit=crop'
    ],
    [
      'Hotel de la Coupole - MGallery Sapa',
      'Sa Pa',
      '01 Hoàng Liên, Thị xã Sa Pa, Lào Cai',
      5,
      'Classic Balcony View Núi',
      3400000,
      12,
      'Hồ bơi nước nóng trong nhà, Ăn sáng Buffet, Bar tầng thượng, Ga tàu hỏa Mường Hoa',
      'Sự giao thoa hoàn mỹ giữa thời trang cao cấp Pháp và sắc màu văn hóa Tây Bắc, kết nối trực tiếp ga tàu leo núi Fansipan.',
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&auto=format&fit=crop'
    ],
    [
      'Vinpearl Resort & Spa Nha Trang Bay',
      'Nha Trang',
      'Đảo Hòn Tre, Vĩnh Nguyên, Nha Trang',
      5,
      'Deluxe Ocean View',
      3100000,
      18,
      'Bãi biển riêng, Hồ bơi ngoài trời, Cano đưa đón, Ăn sáng Buffet, Spa trên biển',
      'Khu nghỉ dưỡng hình cánh cung hướng ra vịnh Nha Trang xanh biếc, thuận tiện vui chơi tại công viên giải trí VinWonders.',
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&auto=format&fit=crop'
    ],
    [
      'Sofitel Legend Metropole Hanoi',
      'Hà Nội',
      '15 Ngô Quyền, Quận Hoàn Kiếm, Hà Nội',
      5,
      'Premium Heritage Room',
      4900000,
      9,
      'Hồ bơi nước ấm, Ăn sáng Buffet, Spa, Nhà hàng Pháp, Vị trí trung tâm',
      'Biểu tượng khách sạn lịch sử hơn 120 năm ngay sát Nhà hát Lớn và Hồ Hoàn Kiếm, dịch vụ chuẩn 5 sao quốc tế.',
      'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800&auto=format&fit=crop'
    ],
    [
      'Sala Danang Beach Hotel',
      'Đà Nẵng',
      '36-38 Lâm Hoành, Sơn Trà, Đà Nẵng',
      4,
      'Superior Hướng Biển Mỹ Khê',
      1450000,
      22,
      'Hồ bơi vô cực tầng thượng, Wi-Fi miễn phí, Ăn sáng Buffet, Phòng Gym',
      'Khách sạn 4 sao hiện đại cách bãi biển Mỹ Khê chỉ 2 phút đi bộ, nổi tiếng với hồ bơi vô cực ngắm toàn cảnh thành phố.',
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&auto=format&fit=crop'
    ],
    [
      'Terracotta Hotel & Resort Dalat',
      'Đà Lạt',
      'Phân khu chức năng 7.9, KDL Hồ Tuyền Lâm, Đà Lạt',
      4,
      'Standard View Rừng Thông',
      1350000,
      25,
      'Hồ bơi trong nhà, Ăn sáng Buffet, Sân tennis, Vườn hoa, Bãi đỗ xe miễn phí',
      'Ẩn mình giữa rừng thông xanh mát bên bờ Hồ Tuyền Lâm yên bình, lý tưởng cho kỳ nghỉ thư giãn cuối tuần.',
      'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=800&auto=format&fit=crop'
    ],
    [
      'Almanity Hoi An Resort & Spa',
      'Hội An',
      '326 Lý Thường Kiệt, TP. Hội An, Quảng Nam',
      4,
      'My Spirit Deluxe',
      1850000,
      16,
      'Hồ bơi trung tâm, Spa trị liệu, Xe đạp miễn phí, Ăn sáng Buffet',
      'Khu nghỉ dưỡng mang phong cách kiến trúc phố cổ thanh lịch, chỉ cách Phố cổ Hội An vài phút đạp xe.',
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&auto=format&fit=crop'
    ],
    [
      'The Myst Dong Khoi',
      'TP. Hồ Chí Minh',
      '6-8 Hồ Huấn Nghiệp, Quận 1, TP. Hồ Chí Minh',
      5,
      'Dong Khoi Balcony Room',
      3250000,
      11,
      'Hồ bơi sân thượng, Bồn tắm ngoài trời, Ăn sáng Buffet, Trà chiều miễn phí',
      'Khách sạn boutique 5 sao đậm chất nghệ thuật Sài Gòn xưa giữa lòng Quận 1 sầm uất, ban công riêng phủ đầy cây xanh.',
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800&auto=format&fit=crop'
    ]
  ];

  for (let idx = 0; idx < hotels.length; idx++) {
    const h = hotels[idx];
    const ownerId = idx % 2 === 0 ? 14 : 15;
    const res = await run(
      `INSERT INTO hotels (name, city, address, stars, room_type, price_per_night, available_rooms, amenities, description, image_url, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [...h, ownerId]
    );
    const hotelId = res.lastID;
    const basePrice = Number(h[5]);
    const baseRoomType = h[4];

    // Seed 3 hạng phòng theo sức chứa: 2 người, 4 người, 6 người
    const roomTiers = [
      [hotelId, `${baseRoomType} (2 người)`, 2, '1 giường King hoặc 2 giường đơn', basePrice, 8],
      [hotelId, `Family Suite Gia Đình (4 người)`, 4, '2 giường đôi Queen lớn, phòng khách riêng', Math.round((basePrice * 1.65) / 50000) * 50000, 5],
      [hotelId, `Grand Group Suite / Villa (6 người)`, 6, '3 giường King, ban công panorama & bếp nhỏ', Math.round((basePrice * 2.35) / 50000) * 50000, 3],
    ];

    for (const rt of roomTiers) {
      await run(
        `INSERT INTO hotel_rooms (hotel_id, room_name, capacity, bed_info, price_per_night, available_rooms)
         VALUES (?, ?, ?, ?, ?, ?)`,
        rt
      );
    }
  }
  console.log(`Inserted ${hotels.length} hotels with ${hotels.length * 3} room types (2, 4, 6 guests).`);

  // 8. NEW: Insert Sample Hotel Bookings
  const hotelBookings = [
    [1, 2, 1, 1, 'Luxury View Hồ Xuân Hương (2 người)', 2, 'Nguyễn Văn A', '0901234567', '2026-05-10', '2026-05-12', 2, 1, 5700000, '2026-04-20 10:15:00', 'CONFIRMED', '4532-1234-5678-9012', 'Phòng tầng cao view hồ', 'CARD', null, 5700000, null],
    [2, 3, 7, 20, 'Family Suite Gia Đình (4 người)', 4, 'Trần Thị B', '0912345678', '2026-06-01', '2026-06-04', 3, 1, 7200000, '2026-05-15 14:30:00', 'CONFIRMED', 'VIETQR-SEPAY', 'Gia đình 4 người, check-in sớm 12h', 'QR', 'VTH2', 7200000, 'SEPAY-SEED-H2']
  ];

  for (const hb of hotelBookings) {
    await run(
      `INSERT INTO hotel_bookings (id, user_id, hotel_id, room_id, room_name, guests, guest_name, guest_phone, check_in, check_out, nights, rooms, total_price, booking_date, status, credit_card, notes, payment_method, payment_code, paid_amount, sepay_transaction_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      hb
    );
  }
  console.log(`Inserted ${hotelBookings.length} hotel bookings.`);

  // 9. NEW: Insert Short Travel Videos (TikTok-style Reels 1-2 min)
  const videos = [
    [
      14,
      'Săn mây bình minh Đà Lạt — Đồi chè Cầu Đất đẹp mê hồn ☁️🌲',
      'Trải nghiệm 60 giây săn mây buổi sớm tại Đà Lạt, uống cà phê nóng giữa rừng thông và check-in Hồ Xuân Hương.',
      'Đà Lạt',
      'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
      'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=800&auto=format&fit=crop',
      60,
      1,
      1280
    ],
    [
      15,
      'Hoàng hôn biển đảo Phú Quốc & Cáp treo Hòn Thơm 🌅🏝️',
      'Nước biển trong xanh như ngọc tại Bãi Sao, ngắm hoàng hôn rực rỡ ở Sunset Sanato — đi là nhớ mãi!',
      'Phú Quốc',
      'https://vjs.zencdn.net/v/oceans.mp4',
      'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=800&auto=format&fit=crop',
      60,
      3,
      2450
    ],
    [
      14,
      'Check-in Cầu Vàng Bà Nà Hills & Phố cổ Hội An về đêm ✨🏮',
      'Một ngày trọn vẹn từ mây trắng Bà Nà đến ánh đèn lồng lung linh phố cổ Hội An.',
      'Đà Nẵng - Hội An',
      'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&auto=format&fit=crop',
      75,
      4,
      1890
    ],
    [
      15,
      'Du thuyền 5 sao Vịnh Hạ Long — Chèo Kayak xuyên hang động 🚤🌊',
      'Hành trình 2N1Đ ngủ đêm trên du thuyền giữa kỳ quan thiên nhiên thế giới Vịnh Hạ Long.',
      'Hạ Long',
      'https://test-videos.co.uk/vids/jellyfish/mp4/h264/360/Jellyfish_360_10s_1MB.mp4',
      'https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop',
      90,
      2,
      3120
    ]
  ];

  for (const v of videos) {
    await run(
      `INSERT INTO videos (user_id, title, description, location, video_url, thumbnail_url, duration_seconds, tour_id, views_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      v
    );
  }
  console.log(`Inserted ${videos.length} short travel videos.`);

  // Sample Likes
  const videoLikes = [
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 2], [2, 3], [2, 6],
    [3, 3], [3, 4],
    [4, 2], [4, 5], [4, 7]
  ];
  for (const vl of videoLikes) {
    await run(`INSERT OR IGNORE INTO video_likes (video_id, user_id) VALUES (?, ?)`, vl);
  }

  // Sample Comments
  const videoComments = [
    [1, 2, 'Nguyễn Văn A', 'Đà Lạt mùa này săn mây đẹp quá, cuối tuần này đặt tour đi luôn!'],
    [1, 3, 'Trần Thị B', 'Khách sạn Dalat Palace trong tour này view hồ siêu đỉnh luôn ạ 😍'],
    [2, 4, 'Lê Thị Cúc', 'Phú Quốc nước trong thật sự, cáp treo Hòn Thơm đi cực đã!'],
    [3, 5, 'Phạm Văn Dũng', 'Hội An buổi tối thả đèn hoa đăng lung linh lắm mọi người ơi.'],
    [4, 2, 'Nguyễn Văn A', 'Chèo kayak ở Vịnh Hạ Long là trải nghiệm đáng thử nhất năm!']
  ];
  for (const vc of videoComments) {
    await run(
      `INSERT INTO video_comments (video_id, user_id, author_name, content) VALUES (?, ?, ?, ?)`,
      vc
    );
  }
  console.log(`Inserted ${videoComments.length} video comments.`);

  // 10. NEW: Xe đạp / xe máy cho thuê + đơn thuê mẫu (ngày tính tương đối so với hôm nay)
  // Xe máy: chỉ cho thuê MỘT loại là Honda Wave Alpha (xe số) ở mọi điểm đến của tour.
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
  // Mỗi điểm đến thuộc một nhà cung cấp (khớp với mô tả của provider1 và provider2)
  const providerOfPlace = {
    'Hà Nội': 'provider1', 'Hạ Long': 'provider1', 'Sa Pa': 'provider1', 'Ninh Bình': 'provider1', 'Hà Giang': 'provider1',
    'Đà Nẵng': 'provider2', 'Huế': 'provider2', 'Quy Nhơn': 'provider2', 'Nha Trang': 'provider2',
    'Đà Lạt': 'provider2', 'Phú Quốc': 'provider2', 'Côn Đảo': 'provider2', 'Cần Thơ': 'provider2'
  };
  for (const v of rentalVehicles) {
    await run(
      `INSERT INTO rental_vehicles (type, name, location, price_per_day, quantity, description, image_url, provider_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [...v, providerIdByUsername[providerOfPlace[v[2]]] || null]
    );
  }

  const ymd = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  // [user, tên xe, điểm nhận xe, số lượng, ngày nhận (so với hôm nay), số ngày, trạng thái, ghi chú, tour đi kèm (null = thuê lẻ)]
  const rentalBookings = [
    [2, 'Xe đạp địa hình Giant', 'Đà Lạt', 2, -30, 3, 'COMPLETED', null, 1],
    [3, 'Xe đạp thành phố Hội An', 'Đà Nẵng', 1, -20, 2, 'COMPLETED', null, 4],
    [4, WAVE, 'Đà Nẵng', 1, -12, 4, 'COMPLETED', 'Nhận xe tại cửa hàng', null],
    [5, WAVE, 'Hà Giang', 2, -9, 3, 'CANCELLED', null, null],
    [6, 'Xe đạp đôi ven hồ', 'Hà Nội', 1, -3, 2, 'COMPLETED', null, null],
    [7, WAVE, 'Hà Giang', 1, 2, 5, 'CONFIRMED', 'Có bằng lái A1', 11],
    [8, WAVE, 'Nha Trang', 2, 5, 3, 'CONFIRMED', null, 8],
    [9, WAVE, 'Phú Quốc', 2, 7, 4, 'PENDING', null, 3],
    [10, 'Xe đạp địa hình Giant', 'Đà Lạt', 3, 10, 2, 'PENDING', 'Nhóm bạn 3 người', null],
    [2, WAVE, 'Hà Giang', 2, 14, 3, 'CONFIRMED', null, null],
    [11, WAVE, 'Đà Nẵng', 1, 21, 2, 'PENDING', null, null],
    [12, 'Xe đạp thành phố Hội An', 'Đà Nẵng', 2, 30, 3, 'CONFIRMED', null, null],
    [13, 'Xe đạp dạo phố cổ Huế', 'Huế', 2, 4, 2, 'CONFIRMED', null, 7],
    [3, WAVE, 'Quy Nhơn', 1, 9, 3, 'PENDING', null, 9]
  ];
  for (const [userId, name, place, qty, startOffset, days, status, note, tourId] of rentalBookings) {
    const index = rentalVehicles.findIndex((v) => v[1] === name && v[2] === place);
    if (index < 0) throw new Error(`Không tìm thấy xe "${name}" tại ${place} khi tạo đơn thuê mẫu`);
    await run(
      `INSERT INTO rental_bookings (user_id, vehicle_id, tour_id, quantity, start_date, end_date, total_days, total_amount, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, index + 1, tourId, qty, ymd(startOffset), ymd(startOffset + days - 1), days,
       rentalVehicles[index][3] * qty * days, status, note]
    );
  }
  console.log(`Inserted ${rentalVehicles.length} rental vehicles and ${rentalBookings.length} rental bookings.`);

  console.log('--- Database seeding completed successfully! ---');
  db.close();
};

initDatabase().catch(err => {
  console.error('Failed to seed database:', err);
  process.exit(1);
});
