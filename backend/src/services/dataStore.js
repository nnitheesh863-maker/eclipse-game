import crypto from 'node:crypto';
import { isDatabaseConnected } from '../config/database.js';
import { User } from '../models/User.js';
import { PlayerProfile } from '../models/PlayerProfile.js';
import { GameProgress } from '../models/GameProgress.js';
import { GameSession } from '../models/GameSession.js';
import { Leaderboard } from '../models/Leaderboard.js';

function newId() {
  return crypto.randomBytes(12).toString('hex');
}

// Structured in-memory fallback used only when MONGODB_URI is not configured
const mem = {
  users: [],
  profiles: [],
  progress: [],
  sessions: [],
  leaderboard: [],
};

export const dataStore = {
  resetMemory() {
    mem.users = [];
    mem.profiles = [];
    mem.progress = [];
    mem.sessions = [];
    mem.leaderboard = [];
  },

  async findUserByEmail(email, includePassword = false) {
    if (isDatabaseConnected()) {
      const q = User.findOne({ email });
      if (includePassword) q.select('+passwordHash');
      return q.lean();
    }
    const u = mem.users.find((x) => x.email === email);
    if (!u) return null;
    if (includePassword) return { ...u };
    const { passwordHash, ...rest } = u;
    return rest;
  },

  async findUserByUsername(username) {
    if (isDatabaseConnected()) {
      return User.findOne({ username }).lean();
    }
    return mem.users.find((x) => x.username.toLowerCase() === username.toLowerCase()) || null;
  },

  async createUserWithProfile({ username, email, passwordHash }) {
    if (isDatabaseConnected()) {
      const user = await User.create({ username, email, passwordHash });
      const profile = await PlayerProfile.create({
        userId: user._id,
        displayName: username,
        avatar: 'astrolabe-gold',
        totalScore: 0,
        completedLevels: [],
        achievements: [],
      });
      await GameProgress.create({
        userId: user._id,
        levelId: 1,
        unlocked: true,
        completed: false,
      });
      await Leaderboard.create({
        userId: user._id,
        username,
        totalScore: 0,
        completedLevels: 0,
      });
      return {
        user: { _id: user._id, username: user.username, email: user.email, createdAt: user.createdAt },
        profile: profile.toObject(),
      };
    }

    const userId = newId();
    const user = { _id: userId, username, email, passwordHash, createdAt: new Date() };
    mem.users.push(user);

    const profile = {
      _id: newId(),
      userId,
      displayName: username,
      avatar: 'astrolabe-gold',
      totalScore: 0,
      completedLevels: [],
      achievements: [],
    };
    mem.profiles.push(profile);
    mem.progress.push({
      _id: newId(),
      userId,
      levelId: 1,
      unlocked: true,
      completed: false,
      bestScore: 0,
      bestCompletionTime: null,
      alignmentAccuracy: 0,
      starsEarned: 0,
      updatedAt: new Date(),
    });
    mem.leaderboard.push({
      _id: newId(),
      userId,
      username,
      totalScore: 0,
      completedLevels: 0,
      updatedAt: new Date(),
    });

    const { passwordHash: _ph, ...safeUser } = user;
    return { user: safeUser, profile };
  },

  async getProfileAndProgress(userId) {
    if (isDatabaseConnected()) {
      const [profile, progress] = await Promise.all([
        PlayerProfile.findOne({ userId }).lean(),
        GameProgress.find({ userId }).sort({ levelId: 1 }).lean(),
      ]);
      return { profile, progress };
    }
    const profile = mem.profiles.find((p) => String(p.userId) === String(userId)) || null;
    const progress = mem.progress
      .filter((p) => String(p.userId) === String(userId))
      .sort((a, b) => a.levelId - b.levelId);
    return { profile, progress };
  },

  async updateProfile(userId, updates) {
    if (isDatabaseConnected()) {
      return PlayerProfile.findOneAndUpdate(
        { userId },
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
    }
    const profile = mem.profiles.find((p) => String(p.userId) === String(userId));
    if (!profile) return null;
    Object.assign(profile, updates);
    return { ...profile };
  },

  async getPlayerSessions(userId) {
    if (isDatabaseConnected()) {
      return GameSession.find({ userId }).sort({ startTime: -1 }).limit(30).lean();
    }
    return mem.sessions
      .filter((s) => String(s.userId) === String(userId))
      .sort((a, b) => b.startTime - a.startTime)
      .slice(0, 30);
  },

  async createSession({ userId, levelId, difficulty }) {
    if (isDatabaseConnected()) {
      return (await GameSession.create({ userId, levelId, difficulty, sessionStatus: 'active' })).toObject();
    }
    const session = {
      _id: newId(),
      userId,
      levelId,
      difficulty,
      sessionStatus: 'active',
      startTime: new Date(),
      endTime: null,
      finalScore: 0,
      alignmentAccuracy: 0,
    };
    mem.sessions.push(session);
    return session;
  },

  async finishSession(sessionId, userId, updates) {
    if (!sessionId) return null;
    if (isDatabaseConnected()) {
      return GameSession.findOneAndUpdate(
        { _id: sessionId, userId },
        { $set: updates },
        { new: true }
      ).lean();
    }
    const s = mem.sessions.find((x) => String(x._id) === String(sessionId) && String(x.userId) === String(userId));
    if (!s) return null;
    Object.assign(s, updates);
    return { ...s };
  },

  async upsertLevelProgress(userId, levelId, data) {
    if (isDatabaseConnected()) {
      const existing = await GameProgress.findOne({ userId, levelId }).lean();
      const next = {
        unlocked: existing?.unlocked || Boolean(data.unlocked) || Boolean(data.completed),
        completed: existing?.completed || Boolean(data.completed),
        bestScore: Math.max(existing?.bestScore || 0, data.bestScore || 0),
        bestCompletionTime:
          data.bestCompletionTime != null
            ? existing?.bestCompletionTime != null
              ? Math.min(existing.bestCompletionTime, data.bestCompletionTime)
              : data.bestCompletionTime
            : existing?.bestCompletionTime ?? null,
        alignmentAccuracy: Math.max(existing?.alignmentAccuracy || 0, data.alignmentAccuracy || 0),
        starsEarned: Math.max(existing?.starsEarned || 0, data.starsEarned || 0),
      };
      return GameProgress.findOneAndUpdate(
        { userId, levelId },
        { $set: next },
        { upsert: true, new: true }
      ).lean();
    }

    let row = mem.progress.find((p) => String(p.userId) === String(userId) && p.levelId === levelId);
    if (!row) {
      row = {
        _id: newId(),
        userId,
        levelId,
        unlocked: true,
        completed: false,
        bestScore: 0,
        bestCompletionTime: null,
        alignmentAccuracy: 0,
        starsEarned: 0,
        updatedAt: new Date(),
      };
      mem.progress.push(row);
    }
    row.unlocked = row.unlocked || Boolean(data.unlocked) || Boolean(data.completed);
    row.completed = row.completed || Boolean(data.completed);
    row.bestScore = Math.max(row.bestScore, data.bestScore || 0);
    if (data.bestCompletionTime != null) {
      row.bestCompletionTime =
        row.bestCompletionTime != null
          ? Math.min(row.bestCompletionTime, data.bestCompletionTime)
          : data.bestCompletionTime;
    }
    row.alignmentAccuracy = Math.max(row.alignmentAccuracy, data.alignmentAccuracy || 0);
    row.starsEarned = Math.max(row.starsEarned, data.starsEarned || 0);
    row.updatedAt = new Date();
    return { ...row };
  },

  async recalculateProfileAndLeaderboard(userId, username, newAchievements = []) {
    if (isDatabaseConnected()) {
      const allProgress = await GameProgress.find({ userId }).lean();
      const completedLevels = allProgress.filter((p) => p.completed).map((p) => p.levelId);
      const totalScore = allProgress.reduce((sum, p) => sum + (p.bestScore || 0), 0);

      const profile = await PlayerProfile.findOneAndUpdate(
        { userId },
        {
          $set: { totalScore, completedLevels },
          ...(newAchievements.length ? { $addToSet: { achievements: { $each: newAchievements } } } : {}),
        },
        { new: true }
      ).lean();

      await Leaderboard.findOneAndUpdate(
        { userId },
        {
          $set: {
            username: profile?.displayName || username,
            totalScore,
            completedLevels: completedLevels.length,
          },
        },
        { upsert: true, new: true }
      );
      return { profile, totalScore, completedCount: completedLevels.length };
    }

    const allProgress = mem.progress.filter((p) => String(p.userId) === String(userId));
    const completedLevels = allProgress.filter((p) => p.completed).map((p) => p.levelId);
    const totalScore = allProgress.reduce((sum, p) => sum + (p.bestScore || 0), 0);

    const profile = mem.profiles.find((p) => String(p.userId) === String(userId));
    if (profile) {
      profile.totalScore = totalScore;
      profile.completedLevels = completedLevels;
      for (const a of newAchievements) {
        if (!profile.achievements.includes(a)) profile.achievements.push(a);
      }
    }

    let lb = mem.leaderboard.find((l) => String(l.userId) === String(userId));
    if (!lb) {
      lb = { _id: newId(), userId, username, totalScore, completedLevels: completedLevels.length, updatedAt: new Date() };
      mem.leaderboard.push(lb);
    } else {
      lb.totalScore = totalScore;
      lb.completedLevels = completedLevels.length;
      lb.updatedAt = new Date();
    }

    return { profile, totalScore, completedCount: completedLevels.length };
  },

  async getLeaderboardPage(page = 1, limit = 15) {
    const skip = (page - 1) * limit;
    if (isDatabaseConnected()) {
      const [items, total] = await Promise.all([
        Leaderboard.find({})
          .sort({ totalScore: -1, completedLevels: -1, updatedAt: 1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Leaderboard.countDocuments({}),
      ]);
      return { items, total, page, limit };
    }

    const sorted = [...mem.leaderboard].sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.completedLevels !== a.completedLevels) return b.completedLevels - a.completedLevels;
      return new Date(a.updatedAt) - new Date(b.updatedAt);
    });
    return {
      items: sorted.slice(skip, skip + limit),
      total: sorted.length,
      page,
      limit,
    };
  },

  async getPlayerRank(userId) {
    if (isDatabaseConnected()) {
      const entry = await Leaderboard.findOne({ userId }).lean();
      if (!entry) return null;
      const ahead = await Leaderboard.countDocuments({
        $or: [
          { totalScore: { $gt: entry.totalScore } },
          { totalScore: entry.totalScore, completedLevels: { $gt: entry.completedLevels } },
        ],
      });
      return { rank: ahead + 1, ...entry };
    }

    const sorted = [...mem.leaderboard].sort((a, b) => b.totalScore - a.totalScore);
    const idx = sorted.findIndex((x) => String(x.userId) === String(userId));
    if (idx === -1) return null;
    return { rank: idx + 1, ...sorted[idx] };
  },
};
