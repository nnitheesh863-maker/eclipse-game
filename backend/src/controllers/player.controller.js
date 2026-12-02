import { updateProfileSchema } from '../validators/schemas.js';
import { dataStore } from '../services/dataStore.js';
import { NotFoundError } from '../utils/errors.js';

export async function getProfile(req, res, next) {
  try {
    const { profile, progress } = await dataStore.getProfileAndProgress(req.user.id);
    if (!profile) throw new NotFoundError('Player profile not found');
    res.json({ profile, progress });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const updates = updateProfileSchema.parse(req.body);
    const profile = await dataStore.updateProfile(req.user.id, updates);
    if (!profile) throw new NotFoundError('Player profile not found');
    res.json({ profile });
  } catch (err) {
    next(err);
  }
}

export async function getPlayerStats(req, res, next) {
  try {
    const [{ profile, progress }, sessions, ranking] = await Promise.all([
      dataStore.getProfileAndProgress(req.user.id),
      dataStore.getPlayerSessions(req.user.id),
      dataStore.getPlayerRank(req.user.id),
    ]);
    if (!profile) throw new NotFoundError('Player profile not found');
    res.json({ profile, progress, recentSessions: sessions, ranking });
  } catch (err) {
    next(err);
  }
}
