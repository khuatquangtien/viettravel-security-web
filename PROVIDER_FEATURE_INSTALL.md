# VietTravel – bổ sung Provider (nhà cung cấp cho thuê xe)

## Chức năng có trong gói
- Đăng ký tài khoản Customer hoặc Provider.
- Provider đăng ký kèm tên đơn vị, địa chỉ, số điện thoại và mô tả.
- Hồ sơ Provider ở trạng thái `pending`; chỉ Admin được duyệt/từ chối/tạm khóa/mở khóa.
- Provider đã duyệt có trang `/provider` để thêm, sửa, xóa xe thuộc quyền quản lý của chính mình.
- Danh mục thuê xe công khai tại `/rental-vehicles`: ô tô, xe máy, xe du lịch.
- API Provider xác thực JWT và kiểm tra role/trạng thái ở Backend; thao tác xe luôn giới hạn theo `provider_id`.

## Cài vào project
Giải nén gói này tại thư mục gốc project hiện tại, giữ nguyên cấu trúc `server/` và `client/`, cho phép ghi đè các file được yêu cầu. Sau đó:

```powershell
cd server
npm install
npm run dev
```

Mở terminal thứ hai:

```powershell
cd client
npm install
npm run dev
```

Nếu bạn đã có database `server/database/travel.db`, các bảng `providers` và `rental_vehicles` được tạo bằng `CREATE TABLE IF NOT EXISTS` khi backend khởi động, không xóa dữ liệu cũ.

**Không chạy `npm run seed` trên database đang dùng**, vì seed hiện tại của project có thao tác DROP và tạo lại dữ liệu mẫu. Chỉ dùng seed khi chủ động muốn reset toàn bộ database.

## Dùng thử
1. Mở `/register`, chọn “Nhà cung cấp cho thuê xe” và nhập thông tin đơn vị.
2. Đăng nhập Admin hiện có, vào `/admin/providers` và phê duyệt hồ sơ.
3. Provider đăng nhập lại, mở `/provider`, thêm xe.
4. Khách hàng xem danh mục tại `/rental-vehicles`.

## API mới
- `GET /api/v1/rentals/vehicles?category=car|motorbike|tourist_vehicle` – danh sách xe đã được duyệt.
- `GET /api/v1/providers/admin/applications?status=pending` – Admin xem hồ sơ.
- `PATCH /api/v1/providers/admin/applications/:id/review` – Admin duyệt/từ chối/tạm khóa.
- `GET /api/v1/providers/vehicles` – Provider xem xe của mình.
- `POST /api/v1/providers/vehicles` – thêm xe.
- `PUT /api/v1/providers/vehicles/:id` – sửa xe của mình.
- `DELETE /api/v1/providers/vehicles/:id` – xóa xe của mình.

Gói này bổ sung đăng ký, xét duyệt, quản lý danh mục xe và trang xem xe. Chức năng khách hàng đặt thuê xe, thanh toán tiền thuê và quản lý hợp đồng chưa được triển khai trong gói này.
