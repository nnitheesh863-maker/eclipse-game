import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { verifyToken } from '../middleware/auth.middleware.js';
import { logger } from '../utils/logger.js';

let ioInstance = null;

export function attachSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrls,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      socket.data.userId = null;
      return next();
    }
    try {
      const payload = verifyToken(token);
      socket.data.userId = payload.sub;
      socket.data.username = payload.username;
    } catch {
      socket.data.userId = null;
    }
    return next();
  });

  ioInstance.on('connection', (socket) => {
    if (socket.data.userId) {
      socket.join(`user:${socket.data.userId}`);
    }

    socket.on('session:status', (payload) => {
      if (!payload || typeof payload !== 'object') return;
      socket.broadcast.emit('observatory:activity', {
        username: socket.data.username || 'Explorer',
        levelId: Number(payload.levelId) || 1,
        status: String(payload.status || 'active'),
      });
    });

    socket.on('disconnect', (reason) => {
      logger.info('Socket disconnected', { socketId: socket.id, reason });
    });
  });

  return ioInstance;
}

export function emitLeaderboardUpdate(items) {
  if (!ioInstance) return;
  ioInstance.emit('leaderboard:updated', items);
}

export function emitAchievementUnlocked(userId, achievement) {
  if (!ioInstance || !achievement) return;
  ioInstance.to(`user:${userId}`).emit('achievement:unlocked', achievement);
}
