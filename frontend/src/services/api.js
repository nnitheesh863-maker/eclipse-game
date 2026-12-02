import { STORAGE_KEYS } from '../utils/Constants.js';

const DEFAULT_API_BASE = import.meta.env?.PROD ? '/api' : 'http://localhost:4000/api';
const BASE_URL = (import.meta.env?.VITE_API_URL || DEFAULT_API_BASE).replace(/\/$/, '');

class ApiClient {
  getToken() {
    try {
      return localStorage.getItem(STORAGE_KEYS.token) || '';
    } catch {
      return '';
    }
  }

  async request(path, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  register(payload) {
    return this.request('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
  }

  login(payload) {
    return this.request('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
  }

  logout() {
    return this.request('/auth/logout', { method: 'POST' });
  }

  getProfile() {
    return this.request('/player/profile');
  }

  updateProfile(payload) {
    return this.request('/player/profile', { method: 'PATCH', body: JSON.stringify(payload) });
  }

  getStats() {
    return this.request('/player/stats');
  }

  getLevels() {
    return this.request('/game/levels');
  }

  saveProgress(payload) {
    return this.request('/game/progress', { method: 'POST', body: JSON.stringify(payload) });
  }

  startSession(levelId, difficulty) {
    return this.request('/game/sessions/start', {
      method: 'POST',
      body: JSON.stringify({ levelId, difficulty }),
    });
  }

  submitCompletion(payload) {
    return this.request('/game/sessions/complete', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getLeaderboard(page = 1, limit = 15) {
    return this.request(`/leaderboard?page=${page}&limit=${limit}`);
  }

  getMyRanking() {
    return this.request('/leaderboard/me');
  }
}

export const api = new ApiClient();
