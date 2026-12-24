const repo = require('../repositories/provider.repository');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const rentalService = require('../services/rental.service');

const toId = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw ApiError.badRequest('ID không hợp lệ');
  return n;
};

class ProviderController {
  async register(req, res, next) {
    try {
      const { business_name, business_address, business_phone, description } = req.body;
      if (!business_name?.trim() || !business_address?.trim() || !business_phone?.trim()) throw ApiError.badRequest('Vui lòng nhập tên đơn vị, địa chỉ và số điện thoại nhà cung cấp.');
      const existing = await repo.findProfileByUserId(req.user.id);
      if (existing) throw ApiError.badRequest('Tài khoản đã gửi hồ sơ nhà cung cấp.');
      const id = await repo.createProfile({ userId: req.user.id, businessName: business_name.trim(), businessAddress: business_address.trim(), businessPhone: business_phone.trim(), description });
      return ApiResponse.success(res, { id, status: 'pending' }, 'Đã gửi hồ sơ. Vui lòng chờ Admin xét duyệt.', 201);
    } catch (e) { next(e); }
  }
  async listAdmin(req, res, next) {
    try { return ApiResponse.success(res, await repo.list(req.query.status), 'Lấy danh sách nhà cung cấp thành công'); } catch (e) { next(e); }
  }
  async review(req, res, next) {
    try {
      const status = req.body.status;
      if (!['approved', 'rejected', 'suspended'].includes(status)) throw ApiError.badRequest('Trạng thái xét duyệt không hợp lệ.');
      const provider = await repo.findProviderById(req.params.id);
      if (!provider) throw ApiError.notFound('Không tìm thấy hồ sơ nhà cung cấp.');
      await repo.updateStatus(provider.id, status, req.body.reason, req.user.id);
      return ApiResponse.success(res, { id: provider.id, status }, 'Đã cập nhật trạng thái nhà cung cấp.');
    } catch (e) { next(e); }
  }
  async profile(req, res, next) {
    try { return ApiResponse.success(res, req.provider, 'Thông tin nhà cung cấp'); } catch (e) { next(e); }
  }
  // ----- Xe và đơn thuê của nhà cung cấp (dùng chung bảng xe với trang Thuê xe) -----
  async vehicles(req, res, next) {
    try { return ApiResponse.success(res, await rentalService.providerListVehicles(req.provider), 'Danh sách xe cho thuê'); } catch (e) { next(e); }
  }
  async createVehicle(req, res, next) {
    try {
      const data = await rentalService.providerCreateVehicle(req.provider, req.body || {});
      return ApiResponse.success(res, data, 'Thêm xe cho thuê thành công.', 201);
    } catch (e) { next(e); }
  }
  async updateVehicle(req, res, next) {
    try {
      const data = await rentalService.providerUpdateVehicle(req.provider, toId(req.params.id), req.body || {});
      return ApiResponse.success(res, data, 'Cập nhật xe thành công.');
    } catch (e) { next(e); }
  }
  async deleteVehicle(req, res, next) {
    try {
      const r = await rentalService.providerDeleteVehicle(req.provider, toId(req.params.id));
      return ApiResponse.success(res, r, r.hidden ? 'Xe đã có đơn thuê nên được ẩn khỏi danh sách (giữ lịch sử đơn).' : 'Đã xóa xe cho thuê.');
    } catch (e) { next(e); }
  }
  async bookings(req, res, next) {
    try { return ApiResponse.success(res, await rentalService.providerListBookings(req.provider), 'Đơn thuê xe của bạn'); } catch (e) { next(e); }
  }
  async updateBookingStatus(req, res, next) {
    try {
      const data = await rentalService.providerUpdateBookingStatus(req.provider, toId(req.params.id), (req.body || {}).status);
      return ApiResponse.success(res, data, 'Đã cập nhật trạng thái đơn.');
    } catch (e) { next(e); }
  }
}
module.exports = new ProviderController();
