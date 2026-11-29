/**
 * Notification Client — integration helper for the main SkillSync server.
 *
 * Import this module in the main server to fire-and-forget notifications
 * to the Notification Service without coupling domain logic to HTTP calls.
 *
 * Usage (in the main server):
 *   import { notifyBarterRequest } from '../../services/notification-service/src/client/notificationClient';
 *   await notifyBarterRequest(senderId, receiverId, barterRequestId);
 *
 * Environment variables expected (on the main server side):
 *   NOTIFICATION_SERVICE_URL  — e.g. http://localhost:5001  (defaults to this)
 *   SERVICE_API_KEY           — shared secret for service-to-service auth
 */

// ── Types ───────────────────────────────────────────────────────────────────
type NotificationType =
  | 'barter_request'
  | 'barter_accepted'
  | 'barter_rejected'
  | 'barter_completed'
  | 'new_review'
  | 'lecture_approved'
  | 'lecture_rejected'
  | 'credit_earned'
  | 'credit_spent'
  | 'new_discussion_reply';

type EntityType = 'BarterRequest' | 'Lecture' | 'Review' | 'Discussion' | 'Transaction';

interface CreateNotificationPayload {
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

// ── Config ──────────────────────────────────────────────────────────────────
const BASE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5001';
const SERVICE_KEY = process.env.SERVICE_API_KEY || '';

// ── Core helper ─────────────────────────────────────────────────────────────
/**
 * Send a notification to the Notification Service.
 * Uses the native `fetch` API (Node 18+). Fire-and-forget: logs errors but
 * never throws so the calling flow is not disrupted.
 */
const sendNotification = async (payload: CreateNotificationPayload): Promise<void> => {
  try {
    const response = await fetch(`${BASE_URL}/api/notifications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-service-key': SERVICE_KEY,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error(`[NotificationClient] Failed (${response.status}): ${body}`);
    }
  } catch (error) {
    console.error('[NotificationClient] Error sending notification:', error);
  }
};

// ── Barter notifications ────────────────────────────────────────────────────

/** Notify receiver that someone sent them a barter request. */
export const notifyBarterRequest = async (
  senderId: string,
  receiverId: string,
  barterRequestId: string
): Promise<void> => {
  await sendNotification({
    recipient: receiverId,
    type: 'barter_request',
    title: 'New Barter Request',
    message: 'You have received a new skill barter request.',
    relatedEntity: { entityType: 'BarterRequest', entityId: barterRequestId },
    sender: senderId,
  });
};

/** Notify sender that their barter request was accepted. */
export const notifyBarterAccepted = async (
  acceptorId: string,
  senderId: string,
  barterRequestId: string
): Promise<void> => {
  await sendNotification({
    recipient: senderId,
    type: 'barter_accepted',
    title: 'Barter Request Accepted',
    message: 'Your barter request has been accepted!',
    relatedEntity: { entityType: 'BarterRequest', entityId: barterRequestId },
    sender: acceptorId,
  });
};

/** Notify sender that their barter request was rejected. */
export const notifyBarterRejected = async (
  rejectorId: string,
  senderId: string,
  barterRequestId: string
): Promise<void> => {
  await sendNotification({
    recipient: senderId,
    type: 'barter_rejected',
    title: 'Barter Request Rejected',
    message: 'Your barter request has been rejected.',
    relatedEntity: { entityType: 'BarterRequest', entityId: barterRequestId },
    sender: rejectorId,
  });
};

/** Notify both parties that a barter exchange is completed. */
export const notifyBarterCompleted = async (
  completerId: string,
  otherPartyId: string,
  barterRequestId: string
): Promise<void> => {
  await sendNotification({
    recipient: otherPartyId,
    type: 'barter_completed',
    title: 'Barter Exchange Completed',
    message: 'A barter exchange you were part of has been completed.',
    relatedEntity: { entityType: 'BarterRequest', entityId: barterRequestId },
    sender: completerId,
  });
};

// ── Review notifications ────────────────────────────────────────────────────

/** Notify a lecture uploader that they received a new review. */
export const notifyReview = async (
  reviewerId: string,
  lectureUploaderId: string,
  lectureId: string,
  reviewId: string
): Promise<void> => {
  await sendNotification({
    recipient: lectureUploaderId,
    type: 'new_review',
    title: 'New Review Received',
    message: 'Someone reviewed your lecture.',
    relatedEntity: { entityType: 'Review', entityId: reviewId },
    sender: reviewerId,
  });
};

// ── Lecture moderation notifications ────────────────────────────────────────

/** Notify uploader that their lecture was approved. */
export const notifyLectureApproved = async (
  uploaderId: string,
  lectureId: string
): Promise<void> => {
  await sendNotification({
    recipient: uploaderId,
    type: 'lecture_approved',
    title: 'Lecture Approved',
    message: 'Your lecture has been approved and is now live!',
    relatedEntity: { entityType: 'Lecture', entityId: lectureId },
  });
};

/** Notify uploader that their lecture was rejected. */
export const notifyLectureRejected = async (
  uploaderId: string,
  lectureId: string
): Promise<void> => {
  await sendNotification({
    recipient: uploaderId,
    type: 'lecture_rejected',
    title: 'Lecture Rejected',
    message: 'Your lecture submission has been rejected. Please review and re-submit.',
    relatedEntity: { entityType: 'Lecture', entityId: lectureId },
  });
};

// ── Credit notifications ────────────────────────────────────────────────────

/** Notify user that they earned credits. */
export const notifyCreditEarned = async (
  userId: string,
  amount: number,
  transactionId: string
): Promise<void> => {
  await sendNotification({
    recipient: userId,
    type: 'credit_earned',
    title: 'Credits Earned',
    message: `You earned ${amount} credit${amount !== 1 ? 's' : ''}!`,
    relatedEntity: { entityType: 'Transaction', entityId: transactionId },
  });
};

/** Notify user that they spent credits. */
export const notifyCreditSpent = async (
  userId: string,
  amount: number,
  transactionId: string
): Promise<void> => {
  await sendNotification({
    recipient: userId,
    type: 'credit_spent',
    title: 'Credits Spent',
    message: `You spent ${amount} credit${amount !== 1 ? 's' : ''}.`,
    relatedEntity: { entityType: 'Transaction', entityId: transactionId },
  });
};

// ── Discussion notifications ────────────────────────────────────────────────

/** Notify a user about a new reply in a discussion they participate in. */
export const notifyDiscussionReply = async (
  replierId: string,
  recipientId: string,
  discussionId: string
): Promise<void> => {
  await sendNotification({
    recipient: recipientId,
    type: 'new_discussion_reply',
    title: 'New Discussion Reply',
    message: 'Someone replied to a discussion you are part of.',
    relatedEntity: { entityType: 'Discussion', entityId: discussionId },
    sender: replierId,
  });
};
