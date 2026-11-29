import { Router } from 'express';
import { protect } from '../middleware/authMiddleware';
import {
  getRecommendedUsers,
  getRecommendedLectures,
} from '../controllers/recommendationController';

const router = Router();

// All recommendation endpoints require authentication
router.get('/users', protect, getRecommendedUsers);
router.get('/lectures', protect, getRecommendedLectures);

export default router;
