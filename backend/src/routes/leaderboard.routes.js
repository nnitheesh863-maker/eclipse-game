import { Router } from 'express';
import { getLeaderboard, getMyRanking } from '../controllers/leaderboard.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', getLeaderboard);
router.get('/me', requireAuth, getMyRanking);

export default router;
