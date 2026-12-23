const fs = require('fs');
const path = require('path');

/**
 * Gắn ảnh thật cho xe cho thuê theo QUY ƯỚC TÊN FILE.
 * Bỏ ảnh vào client/public/images/vehicles/ với tên trùng "mã ảnh" của xe (xem README.txt trong thư mục đó),
 * khởi động lại server là xe tự có ảnh. Không có file thì để trống (không dùng ảnh sai).
 */
const DIRS = [
  path.resolve(__dirname, '../../../client/public/images/vehicles'),
  path.resolve(__dirname, '../../../client/dist/images/vehicles'),
];
const EXTS = ['jpg', 'jpeg', 'png', 'webp'];

const slugify = (s) => String(s)
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Mã ảnh của xe = tên xe viết thường, không dấu, nối bằng dấu gạch ngang (VD: xe-ga-honda-vision)
const photoKey = (v) => slugify(v.name);

const findPhoto = (key) => {
  for (const dir of DIRS) {
    for (const ext of EXTS) {
      if (fs.existsSync(path.join(dir, `${key}.${ext}`))) return `/images/vehicles/${key}.${ext}`;
    }
  }
  return null;
};

function syncVehicleImages(db) {
  // Xóa các ảnh đã gắn nhầm trước đây (ảnh minh họa ô tô vẽ tay, ảnh xe ga/xe số chọn sai)
  db.run(`UPDATE rental_vehicles SET image_url = NULL
          WHERE image_url LIKE '/images/cars/oto-%'
             OR (type IN ('SCOOTER', 'MOTORBIKE') AND image_url LIKE 'https://images.unsplash.com/photo-1558981%')`, () => {
    db.all('SELECT id, type, name, image_url FROM rental_vehicles', (err, rows) => {
      if (err || !rows) return;
      rows.forEach((v) => {
        const url = findPhoto(photoKey(v));
        if (url && v.image_url !== url) db.run('UPDATE rental_vehicles SET image_url = ? WHERE id = ?', [url, v.id], () => {});
      });
    });
  });
}

module.exports = { syncVehicleImages, photoKey };
