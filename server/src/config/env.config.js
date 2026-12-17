require('dotenv').config();

const envConfig = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  jwt: {
    secret: process.env.JWT_SECRET || 'enterprise_super_secret_travel_key_2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5174',
  },
  db: {
    path: process.env.DB_PATH || 'database/travel.db',
  },
  sepay: {
    bankCode: process.env.SEPAY_BANK_CODE || 'MB',
    accountNumber: process.env.SEPAY_ACCOUNT_NUMBER || '',
    accountName: process.env.SEPAY_ACCOUNT_NAME || 'VIETTRAVEL ENTERPRISE',
    webhookApiKey: process.env.SEPAY_WEBHOOK_API_KEY || '',
    testAmount: Number(process.env.SEPAY_QR_TEST_AMOUNT || 0),
  },
  smtp: {
    user: process.env.SMTP_USER || '',
    appPassword: process.env.SMTP_APP_PASSWORD || '',
    fromName: process.env.SMTP_FROM_NAME || 'VietTravel Security',
  },
};

module.exports = envConfig;
