import { Router } from 'express';
import { protect } from '../middleware/authMiddleware';
import {
  getPlatformAnalytics,
  getUserAnalyticsHandler,
  getTrending,
} from '../controllers/analyticsController';

const router = Router();

// Platform stats — public
router.get('/platform', getPlatformAnalytics);

// User-specific analytics — authenticated (users see their own, admins see any)
router.get('/user/:userId', protect, getUserAnalyticsHandler);

// Trending data — public
router.get('/trending', getTrending);

export default router;
