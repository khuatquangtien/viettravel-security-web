const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const providerRepository = require('../repositories/provider.repository');
const envConfig = require('../config/env.config');
const ApiError = require('../utils/ApiError');

module.exports = async (req, res, next) => {
  const token = (req.headers.authorization || '').split(' ')[1];
  if (!token) return next(ApiError.unauthorized('Vui lòng đăng nhập tài khoản nhà cung cấp.'));
  try {
    const decoded = jwt.verify(token, envConfig.jwt.secret);
    const user = await userRepository.findById(decoded.id);
    if (!user || user.role !== 'provider') return next(ApiError.forbidden('Chức năng chỉ dành cho nhà cung cấp.'));
    const profile = await providerRepository.findProfileByUserId(user.id);
    if (!profile || profile.status !== 'approved') return next(ApiError.forbidden('Tài khoản nhà cung cấp chưa được Admin phê duyệt hoặc đang bị khóa.'));
    req.user = user;
    req.provider = profile;
    next();
  } catch (error) {
    next(ApiError.unauthorized('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'));
  }
};
