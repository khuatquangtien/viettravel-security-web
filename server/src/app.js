const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const envConfig = require('./config/env.config');
const securityModeMiddleware = require('./middlewares/securityMode.middleware');
const errorHandler = require('./middlewares/error.middleware');
const apiRoutes = require('./routes');
const ApiError = require('./utils/ApiError');

const app = express();

// 1. CORS Middleware (hỗ trợ cả Local Vite và Production Deploy)
const allowedOrigins = [
  envConfig.cors.origin,
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || envConfig.isProduction) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  exposedHeaders: ['X-Security-Mode']
}));

// 2. Body Parsing Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// 3. Security Mode Middleware (Detects X-Security-Mode: secure | vulnerable)
app.use(securityModeMiddleware);

// 4. Conditional Helmet Security Headers (OWASP #6 & #9)
app.use((req, res, next) => {
  if (req.isSecureMode) {
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })(req, res, next);
  } else {
    // In Vulnerable Mode, Express explicitly displays X-Powered-By header
    res.setHeader('X-Powered-By', 'Express/5.2.1 (Enterprise Vulnerable Demo)');
    next();
  }
});

// 5. Static Assets
app.use('/public', express.static(path.join(__dirname, '../public')));

// 6. API Routes (Versioned /api/v1 and alias /api)
app.use('/api/v1', apiRoutes);
app.use('/api', apiRoutes);

// Health check root endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'HEALTHY',
    service: 'VietTravel Enterprise Security API',
    securityMode: req.securityMode,
    timestamp: new Date().toISOString()
  });
});

// 6b. Serve React production build (client/dist) when deployed or built
const clientDistPath = path.join(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/health')) {
      return res.sendFile(path.join(clientDistPath, 'index.html'));
    }
    next();
  });
}

// 7. Unmatched Route Handler (404)
app.use((req, res, next) => {
  next(ApiError.notFound(`Endpoint không tồn tại: ${req.method} ${req.originalUrl}`));
});

// 8. Global Centralized Error Handling Middleware
app.use(errorHandler);

module.exports = app;
