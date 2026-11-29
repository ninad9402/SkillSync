import mongoose from 'mongoose';
import Notification, {
  INotification,
  NotificationType,
  EntityType,
} from '../models/Notification';

// ── Input types ─────────────────────────────────────────────────────────────
export interface CreateNotificationInput {
  recipient: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntity?: {
    entityType: EntityType;
    entityId: string;
  };
  sender?: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

// ── Service functions ───────────────────────────────────────────────────────

/**
 * Create a new notification.
 */
export const createNotification = async (
  input: CreateNotificationInput
): Promise<INotification> => {
  const notification = await Notification.create({
    recipient: new mongoose.Types.ObjectId(input.recipient),
    type: input.type,
    title: input.title,
    message: input.message,
    relatedEntity: input.relatedEntity
      ? {
          entityType: input.relatedEntity.entityType,
          entityId: new mongoose.Types.ObjectId(input.relatedEntity.entityId),
        }
      : undefined,
    sender: input.sender
      ? new mongoose.Types.ObjectId(input.sender)
      : undefined,
  });

  return notification;
};

/**
 * Get paginated notifications for a user, sorted newest first.
 */
export const getUserNotifications = async (
  userId: string,
  { page, limit }: PaginationOptions
): Promise<{ notifications: INotification[]; total: number; pages: number }> => {
  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    Notification.find({ recipient: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean<INotification[]>(),
    Notification.countDocuments({ recipient: userId }),
  ]);

  return {
    notifications,
    total,
    pages: Math.ceil(total / limit),
  };
};

/**
 * Count unread notifications for a user.
 */
export const getUnreadCount = async (userId: string): Promise<number> => {
  return Notification.countDocuments({ recipient: userId, isRead: false });
};

/**
 * Mark a single notification as read.
 * Returns null if not found or the notification does not belong to the user.
 */
export const markAsRead = async (
  notificationId: string,
  userId: string
): Promise<INotification | null> => {
  return Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { isRead: true },
    { new: true }
  );
};

/**
 * Mark all notifications as read for a user.
 */
export const markAllAsRead = async (
  userId: string
): Promise<{ modifiedCount: number }> => {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true }
  );
  return { modifiedCount: result.modifiedCount };
};

/**
 * Delete a notification.
 * Returns null if not found or the notification does not belong to the user.
 */
export const deleteNotification = async (
  notificationId: string,
  userId: string
): Promise<INotification | null> => {
  return Notification.findOneAndDelete({
    _id: notificationId,
    recipient: userId,
  });
};
