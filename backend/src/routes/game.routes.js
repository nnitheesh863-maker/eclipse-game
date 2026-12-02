import { Router } from 'express';
import {
  getLevels,
  getLevelConfig,
  saveProgress,
  startSession,
  submitCompletion,
} from '../controllers/game.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/levels', getLevels);
router.get('/levels/:levelId', getLevelConfig);
router.post('/progress', requireAuth, saveProgress);
router.post('/sessions/start', requireAuth, startSession);
router.post('/sessions/complete', requireAuth, submitCompletion);

export default router;
