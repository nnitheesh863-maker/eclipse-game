import { STORAGE_KEYS } from '../utils/Constants.js';
import { LEVEL_METADATA, computeLevelScore } from '../shared/gameConstants.js';

const DEFAULT_API_BASE = import.meta.env?.PROD ? '/api' : 'http://localhost:4000/api';
const BASE_URL = (import.meta.env?.VITE_API_URL || DEFAULT_API_BASE).replace(/\/$/, '');
const LOCAL_USERS_KEY = 'eclipse_astrolabe_local_users';
const LOCAL_LB_KEY = 'eclipse_astrolabe_local_leaderboard';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage limits
  }
}

class ApiClient {
  constructor() {
    this.backendReachable = null;
  }

  getToken() {
    try {
      return localStorage.getItem(STORAGE_KEYS.token) || '';
    } catch {
      return '';
    }
  }

  async checkHealth(timeoutMs = 1200) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${BASE_URL}/health`, { signal: controller.signal });
      this.backendReachable = res.ok;
      return res.ok;
    } catch {
      this.backendReachable = false;
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  async request(path, options = {}, offlineFallback = null) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    try {
      const res = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers,
      });

      this.backendReachable = true;
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Request failed (${res.status})`);
      }
      return data;
    } catch (err) {
      const isNetworkDown =
        err instanceof TypeError ||
        /failed to fetch|network|abort|connection/i.test(err?.message || '');
      if (isNetworkDown) {
        this.backendReachable = false;
        if (typeof offlineFallback === 'function') {
          return offlineFallback();
        }
      }
      throw err;
    }
  }

  register({ username, email, password }) {
    return this.request(
      '/auth/register',
      { method: 'POST', body: JSON.stringify({ username, email, password }) },
      () => {
        const users = readJson(LOCAL_USERS_KEY, []);
        if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
          throw new Error('An account with that email already exists locally');
        }
        const user = {
          _id: `local_${Date.now()}`,
          username,
          email: email.toLowerCase(),
          password,
        };
        users.push(user);
        writeJson(LOCAL_USERS_KEY, users);
        const { password: _p, ...safeUser } = user;
        return {
          token: `local-token-${user._id}`,
          user: safeUser,
          offlineMode: true,
        };
      }
    );
  }

  login({ email, password }) {
    return this.request(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      () => {
        const users = readJson(LOCAL_USERS_KEY, []);
        const found = users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
        );
        if (!found) {
          throw new Error('Offline mode: invalid local credentials (or start backend server)');
        }
        const { password: _p, ...safeUser } = found;
        return {
          token: `local-token-${found._id}`,
          user: safeUser,
          offlineMode: true,
        };
      }
    );
  }

  logout() {
    return this.request('/auth/logout', { method: 'POST' }, () => ({ ok: true }));
  }

  getProfile() {
    return this.request('/player/profile', {}, () => ({ profile: null, progress: [] }));
  }

  updateProfile(payload) {
    return this.request('/player/profile', { method: 'PATCH', body: JSON.stringify(payload) });
  }

  getStats() {
    return this.request('/player/stats');
  }

  getLevels() {
    return this.request('/game/levels', {}, () => ({ levels: LEVEL_METADATA }));
  }

  saveProgress(payload) {
    return this.request('/game/progress', { method: 'POST', body: JSON.stringify(payload) }, () => ({
      progress: payload,
    }));
  }

  startSession(levelId, difficulty) {
    return this.request(
      '/game/sessions/start',
      {
        method: 'POST',
        body: JSON.stringify({ levelId, difficulty }),
      },
      () => ({ session: { _id: `local_sess_${Date.now()}`, levelId, difficulty } })
    );
  }

  submitCompletion(payload) {
    return this.request(
      '/game/sessions/complete',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      () => {
        const score = computeLevelScore(payload);
        const user = readJson(STORAGE_KEYS.user, null);
        if (user) {
          const lb = readJson(LOCAL_LB_KEY, []);
          const existing = lb.find((x) => x.username === user.username);
          const progress = readJson(STORAGE_KEYS.localProgress, { completedLevels: {} });
          const completedCount = Object.values(progress.completedLevels || {}).filter(
            (c) => c.completed
          ).length;
          const totalScore = Object.values(progress.completedLevels || {}).reduce(
            (acc, c) => acc + (c.bestScore || 0),
            0
          );
          if (existing) {
            existing.totalScore = Math.max(existing.totalScore, totalScore || score);
            existing.completedLevels = Math.max(existing.completedLevels, completedCount || 1);
          } else {
            lb.push({
              username: user.username,
              totalScore: totalScore || score,
              completedLevels: completedCount || 1,
            });
          }
          lb.sort((a, b) => b.totalScore - a.totalScore);
          writeJson(LOCAL_LB_KEY, lb);
        }
        return { score, offlineMode: true, achievementsUnlocked: [] };
      }
    );
  }

  getLeaderboard(page = 1, limit = 15) {
    return this.request(`/leaderboard?page=${page}&limit=${limit}`, {}, () => {
      const items = readJson(LOCAL_LB_KEY, []);
      return { items: items.slice(0, limit), total: items.length, page, limit, offlineMode: true };
    });
  }

  getMyRanking() {
    return this.request('/leaderboard/me', {}, () => ({ ranking: null }));
  }
}

export const api = new ApiClient();
