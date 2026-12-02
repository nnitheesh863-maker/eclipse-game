import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const DEFAULT_DEV_SECRET = 'eclipse-astrolabe-dev-jwt-secret-change-in-production-64ch';

if (NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required in production');
}

const vercelOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : '',
].filter(Boolean);

export const env = Object.freeze({
  nodeEnv: NODE_ENV,
  isProduction: NODE_ENV === 'production',
  port: Number(process.env.PORT || 4000),
  mongodbUri: process.env.MONGODB_URI || process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || DEFAULT_DEV_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: Array.from(
    new Set([
      ...(process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
        .split(',')
        .map((url) => url.trim())
        .filter(Boolean),
      ...vercelOrigins,
    ])
  ),
  redisUrl: process.env.REDIS_URL || '',
});
