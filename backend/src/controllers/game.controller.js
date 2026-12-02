import { ACHIEVEMENTS, LEVEL_METADATA, computeLevelScore } from '../../../shared/gameConstants.js';
import { saveProgressSchema, startSessionSchema, completeSessionSchema } from '../validators/schemas.js';
import { dataStore } from '../services/dataStore.js';
import { NotFoundError } from '../utils/errors.js';
import { emitLeaderboardUpdate, emitAchievementUnlocked } from '../sockets/gameSocket.js';

export function getLevels(_req, res) {
  res.json({ levels: LEVEL_METADATA });
}

export function getLevelConfig(req, res, next) {
  const levelId = Number(req.params.levelId);
  const level = LEVEL_METADATA.find((l) => l.id === levelId);
  if (!level) return next(new NotFoundError(`Level ${levelId} not found`));
  return res.json({ level });
}

export async function saveProgress(req, res, next) {
  try {
    const body = saveProgressSchema.parse(req.body);
    const saved = await dataStore.upsertLevelProgress(req.user.id, body.levelId, body);
    const summary = await dataStore.recalculateProfileAndLeaderboard(req.user.id, req.user.username);
    res.json({ progress: saved, totalScore: summary.totalScore });
  } catch (err) {
    next(err);
  }
}

export async function startSession(req, res, next) {
  try {
    const body = startSessionSchema.parse(req.body);
    const session = await dataStore.createSession({
      userId: req.user.id,
      levelId: body.levelId,
      difficulty: body.difficulty,
    });
    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
}

export async function submitCompletion(req, res, next) {
  try {
    const body = completeSessionSchema.parse(req.body);
    const levelMeta = LEVEL_METADATA.find((l) => l.id === body.levelId);
    if (!levelMeta) throw new NotFoundError(`Level ${body.levelId} not found`);

    // Server-authoritative score calculation prevents client score tampering
    const authoritativeScore = computeLevelScore({
      levelId: body.levelId,
      difficulty: body.difficulty,
      remainingSeconds: Math.min(body.remainingSeconds, levelMeta.dawnCountdownSeconds * 1.5),
      accuracy: body.accuracy,
      falls: body.falls,
    });

    const starsEarned =
      body.accuracy >= 90 && body.falls === 0 ? 3 : body.accuracy >= 75 ? 2 : 1;

    await dataStore.finishSession(body.sessionId, req.user.id, {
      sessionStatus: 'completed',
      endTime: new Date(),
      finalScore: authoritativeScore,
      alignmentAccuracy: body.accuracy,
    });

    const progress = await dataStore.upsertLevelProgress(req.user.id, body.levelId, {
      unlocked: true,
      completed: true,
      bestScore: authoritativeScore,
      bestCompletionTime: body.completionTime,
      alignmentAccuracy: body.accuracy,
      starsEarned,
    });

    if (body.levelId < 5) {
      await dataStore.upsertLevelProgress(req.user.id, body.levelId + 1, { unlocked: true });
    }

    const { profile: beforeProfile } = await dataStore.getProfileAndProgress(req.user.id);
    const owned = new Set(beforeProfile?.achievements || []);
    const candidateAchievements = [];

    if (body.levelId === 1 && !owned.has(ACHIEVEMENTS.FIRST_BEACON.id)) {
      candidateAchievements.push(ACHIEVEMENTS.FIRST_BEACON.id);
    }
    if (body.accuracy >= 95 && !owned.has(ACHIEVEMENTS.UMBRA_ADEPT.id)) {
      candidateAchievements.push(ACHIEVEMENTS.UMBRA_ADEPT.id);
    }
    if (body.falls === 0 && !owned.has(ACHIEVEMENTS.FLEET_FOOTED.id)) {
      candidateAchievements.push(ACHIEVEMENTS.FLEET_FOOTED.id);
    }
    if (body.levelId === 5 && !owned.has(ACHIEVEMENTS.ECLIPSE_MASTER.id)) {
      candidateAchievements.push(ACHIEVEMENTS.ECLIPSE_MASTER.id);
    }

    const summary = await dataStore.recalculateProfileAndLeaderboard(
      req.user.id,
      req.user.username,
      candidateAchievements
    );

    // Emit real-time leaderboard & achievement notifications
    const lbPage = await dataStore.getLeaderboardPage(1, 15);
    emitLeaderboardUpdate(lbPage.items);
    for (const achId of candidateAchievements) {
      emitAchievementUnlocked(req.user.id, ACHIEVEMENTS[achId]);
    }

    res.json({
      score: authoritativeScore,
      starsEarned,
      progress,
      totalScore: summary.totalScore,
      achievementsUnlocked: candidateAchievements.map((id) => ACHIEVEMENTS[id]),
    });
  } catch (err) {
    next(err);
  }
}
