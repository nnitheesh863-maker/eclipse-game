import { dataStore } from '../services/dataStore.js';

export async function getLeaderboard(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const result = await dataStore.getLeaderboardPage(page, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getMyRanking(req, res, next) {
  try {
    const ranking = await dataStore.getPlayerRank(req.user.id);
    res.json({ ranking });
  } catch (err) {
    next(err);
  }
}
