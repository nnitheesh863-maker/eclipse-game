import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let connectionPromise = null;
let connected = false;

export async function connectDatabase() {
  if (connected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!env.mongodbUri) {
    logger.warn('MONGODB_URI is not set — running with in-memory fallback store');
    return null;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(env.mongodbUri, {
        maxPoolSize: env.isProduction ? 10 : 20,
        minPoolSize: env.isProduction ? 0 : 2,
        serverSelectionTimeoutMS: 5000,
        maxIdleTimeMS: 60000,
      })
      .then((conn) => {
        connected = true;
        logger.info('Connected to MongoDB Atlas');
        return conn.connection;
      })
      .catch((err) => {
        connectionPromise = null;
        connected = false;
        logger.error('MongoDB connection failed', { error: err.message });
        throw err;
      });
  }

  return connectionPromise;
}

export function isDatabaseConnected() {
  return connected && mongoose.connection.readyState === 1;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    connected = false;
    connectionPromise = null;
    logger.info('Disconnected from MongoDB');
  }
}
