import { Router } from 'express';
import { protect } from '../middleware/authMiddleware';
import {
  getCurrentStreak,
  logStreakActivity,
  getStreakLeaderboard,
} from '../controllers/streakController';

const router = Router();

// Get authenticated user's streak
router.get('/', protect, getCurrentStreak);

// Log an activity for today
router.post('/log', protect, logStreakActivity);

// Leaderboard — public
router.get('/leaderboard', getStreakLeaderboard);

export default router;
