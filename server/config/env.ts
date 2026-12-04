import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

const rawOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  authSecret: (process.env.AUTH_SECRET || '').trim() || runtimeFallbackSecret,
  adminPasscode: (process.env.ADMIN_PASSCODE || '').trim(),
  appUrl: (process.env.APP_URL || 'http://localhost:3000').trim(),
  frontendOrigins: rawOrigins,
  serveStatic: process.env.SERVE_STATIC !== 'false',
};
