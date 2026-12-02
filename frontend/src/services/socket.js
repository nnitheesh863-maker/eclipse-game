import { io } from 'socket.io-client';
import { api } from './api.js';

const SOCKET_URL = import.meta.env?.VITE_SOCKET_URL || 'http://localhost:4000';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
  }

  connect() {
    if (this.socket) {
      this.socket.auth = { token: api.getToken() };
      if (!this.socket.connected) this.socket.connect();
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1200,
      transports: ['websocket', 'polling'],
      auth: {
        token: api.getToken(),
      },
    });

    this.socket.on('connect', () => {
      this._emitLocal('connection:status', { connected: true });
    });

    this.socket.on('disconnect', () => {
      this._emitLocal('connection:status', { connected: false });
    });

    this.socket.on('leaderboard:updated', (data) => {
      this._emitLocal('leaderboard:updated', data);
    });

    this.socket.on('achievement:unlocked', (data) => {
      this._emitLocal('achievement:unlocked', data);
    });

    return this.socket;
  }

  emitSessionStatus(statusPayload) {
    if (this.socket?.connected) {
      this.socket.emit('session:status', statusPayload);
    }
  }

  on(event, cb) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(cb);
    return () => this.listeners.get(event)?.delete(cb);
  }

  _emitLocal(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const cb of set) cb(payload);
  }
}

export const socketService = new SocketService();
