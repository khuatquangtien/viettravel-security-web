const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

// Role-Based Access Control (RBAC) Middleware
// Supports one or multiple allowed roles: requireRole(ROLES.ADMIN) or requireRole(ROLES.ADMIN, ROLES.PROVIDER)
// [OWASP #8: Failure to Restrict URL Access]
const requireRole = (...allowedRoles) => {
  const roles = allowedRoles.flat();

  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Yêu cầu đăng nhập trước khi thực hiện.'));
    }

    if (req.isSecureMode) {
      // SECURE: Enforce role check on backend
      if (!roles.includes(req.user.role)) {
        logger.security(
          'RBAC Blocked',
          `User ${req.user.username} [${req.user.role}] attempted action requiring [${roles.join(', ')}]`
        );
        return next(
          ApiError.forbidden(`Truy cập bị từ chối: Cần quyền [${roles.join(' / ')}] để thực hiện.`)
        );
      }
      next();
    } else {
      // VULNERABLE: Bypasses check (backend assumes only frontend hides the button!)
      logger.security(
        'RBAC Bypassed',
        `User ${req.user.username} [${req.user.role}] accessed [${roles.join(', ')}] endpoint: ${req.originalUrl}`
      );
      next();
    }
  };
};

module.exports = requireRole;
