import { Router } from 'express';
import { getProfile, updateProfile, getPlayerStats } from '../controllers/player.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/profile', getProfile);
router.patch('/profile', updateProfile);
router.get('/stats', getPlayerStats);

export default router;
