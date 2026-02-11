import express from 'express';
import { updateProgress, getProgress, getUserProgress, getProgressSummary } from '../controllers/progressController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect); // All routes are protected

router.route('/')
    .post(updateProgress)
    .get(getUserProgress);

router.get('/summary', getProgressSummary);
router.get('/:lectureId', getProgress);

export default router;
