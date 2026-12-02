import http from 'node:http';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';
import { attachSocketServer } from './sockets/gameSocket.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  try {
    await connectDatabase();
  } catch {
    logger.warn('Starting server without MongoDB Atlas connection; using in-memory store');
  }

  const app = createApp();
  const httpServer = http.createServer(app);
  attachSocketServer(httpServer);

  httpServer.listen(env.port, () => {
    logger.info('Eclipse Astrolabe backend listening', { port: env.port, env: env.nodeEnv });
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully`);
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap();
