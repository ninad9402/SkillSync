import { Router } from 'express';
import { protect, serviceOrUserAuth } from '../middleware/authMiddleware';
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotificationById,
  createNotificationHandler,
} from '../controllers/notificationController';

const router = Router();

// ── Internal / service-to-service endpoint ──────────────────────────────────
// POST /api/notifications  — create a notification
// Accepts either x-service-key header OR a valid JWT
router.post('/', serviceOrUserAuth, createNotificationHandler);

// ── User-facing endpoints (JWT required) ────────────────────────────────────
// PUT /read-all must come BEFORE /:id/read so Express doesn't treat "read-all" as an :id
router.put('/read-all', protect, markAllNotificationsRead);

router.get('/', protect, getNotifications);
router.get('/unread-count', protect, getUnreadNotificationCount);
router.put('/:id/read', protect, markNotificationRead);
router.delete('/:id', protect, deleteNotificationById);

export default router;
