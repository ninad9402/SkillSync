import { Request, Response } from 'express';
import {
  createNotification,
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  CreateNotificationInput,
} from '../services/notificationService';
import { NOTIFICATION_TYPES, ENTITY_TYPES } from '../models/Notification';

// ── GET /api/notifications ──────────────────────────────────────────────────
/**
 * Get all notifications for the authenticated user.
 * Supports pagination via ?page=1&limit=20 query params.
 */
export const getNotifications = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));

    const result = await getUserNotifications(userId, { page, limit });

    res.json({
      notifications: result.notifications,
      pagination: {
        page,
        limit,
        total: result.total,
        pages: result.pages,
      },
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
};

// ── GET /api/notifications/unread-count ─────────────────────────────────────
/**
 * Get the count of unread notifications for the authenticated user.
 */
export const getUnreadNotificationCount = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!._id;
    const count = await getUnreadCount(userId);
    res.json({ unreadCount: count });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ message: 'Failed to fetch unread count' });
  }
};

// ── PUT /api/notifications/:id/read ─────────────────────────────────────────
/**
 * Mark a single notification as read.
 */
export const markNotificationRead = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!._id;
    const notification = await markAsRead(req.params.id as string, userId);

    if (!notification) {
      res.status(404).json({ message: 'Notification not found' });
      return;
    }

    res.json(notification);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Failed to mark notification as read' });
  }
};

// ── PUT /api/notifications/read-all ─────────────────────────────────────────
/**
 * Mark all notifications as read for the authenticated user.
 */
export const markAllNotificationsRead = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!._id;
    const result = await markAllAsRead(userId);
    res.json({ message: 'All notifications marked as read', ...result });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Failed to mark all notifications as read' });
  }
};

// ── DELETE /api/notifications/:id ───────────────────────────────────────────
/**
 * Delete a notification.
 */
export const deleteNotificationById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!._id;
    const notification = await deleteNotification(req.params.id as string, userId);

    if (!notification) {
      res.status(404).json({ message: 'Notification not found' });
      return;
    }

    res.json({ message: 'Notification deleted' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Failed to delete notification' });
  }
};

// ── POST /api/notifications ─────────────────────────────────────────────────
/**
 * Create a notification (internal endpoint).
 * Called by the main server or other services using the x-service-key header,
 * or by an authenticated user (admin use-case).
 */
export const createNotificationHandler = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { recipient, type, title, message, relatedEntity, sender } = req.body;

    // ── Validation ──────────────────────────────────────────────────────
    if (!recipient || !type || !title || !message) {
      res.status(400).json({
        message: 'Missing required fields: recipient, type, title, message',
      });
      return;
    }

    if (!NOTIFICATION_TYPES.includes(type)) {
      res.status(400).json({
        message: `Invalid notification type. Must be one of: ${NOTIFICATION_TYPES.join(', ')}`,
      });
      return;
    }

    if (relatedEntity) {
      if (!relatedEntity.entityType || !relatedEntity.entityId) {
        res.status(400).json({
          message: 'relatedEntity must have both entityType and entityId',
        });
        return;
      }
      if (!ENTITY_TYPES.includes(relatedEntity.entityType)) {
        res.status(400).json({
          message: `Invalid entityType. Must be one of: ${ENTITY_TYPES.join(', ')}`,
        });
        return;
      }
    }

    const input: CreateNotificationInput = {
      recipient,
      type,
      title,
      message,
      relatedEntity,
      sender,
    };

    const notification = await createNotification(input);
    res.status(201).json(notification);
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ message: 'Failed to create notification' });
  }
};
