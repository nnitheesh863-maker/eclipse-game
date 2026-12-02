import { STORAGE_KEYS } from '../utils/Constants.js';
import { api } from './api.js';

class AuthService {
  constructor() {
    this.user = this._loadStoredUser();
  }

  _loadStoredUser() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.user);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  _saveSession(token, user) {
    this.user = user;
    try {
      localStorage.setItem(STORAGE_KEYS.token, token);
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    } catch {
      // Ignore storage failures
    }
  }

  getUser() {
    return this.user;
  }

  isAuthenticated() {
    return Boolean(api.getToken() && this.user);
  }

  async register({ username, email, password }) {
    const res = await api.register({ username, email, password });
    if (res.token && res.user) {
      this._saveSession(res.token, res.user);
    }
    return res;
  }

  async login({ email, password }) {
    const res = await api.login({ email, password });
    if (res.token && res.user) {
      this._saveSession(res.token, res.user);
    }
    return res;
  }

  async logout() {
    try {
      if (this.isAuthenticated()) {
        await api.logout();
      }
    } catch {
      // Proceed clearing local token even if server unreachable
    }
    this.user = null;
    try {
      localStorage.removeItem(STORAGE_KEYS.token);
      localStorage.removeItem(STORAGE_KEYS.user);
    } catch {
      // Ignore
    }
  }
}

export const auth = new AuthService();
