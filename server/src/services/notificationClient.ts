/**
 * Notification Client for SkillSync Monolith Server
 * Fires asynchronous notifications to the Notification Microservice (Port 5001)
 */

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

const BASE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5001';
const SERVICE_KEY = process.env.SERVICE_API_KEY || 'skillsync_service_secret_key_12345';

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
    } else {
      console.log(`[NotificationClient] Sent notification: ${payload.type} to ${payload.recipient}`);
    }
  } catch (error) {
    console.error('[NotificationClient] Error sending notification:', (error as Error).message);
  }
};

export const notifyBarterRequest = async (
  senderId: string,
  receiverId: string,
  barterRequestId: string,
  skillOffered: string,
  skillRequested: string
): Promise<void> => {
  await sendNotification({
    recipient: receiverId,
    type: 'barter_request',
    title: 'New Skill Barter Request!',
    message: `A user wants to learn ${skillRequested} from you and offered ${skillOffered}.`,
    relatedEntity: { entityType: 'BarterRequest', entityId: barterRequestId },
    sender: senderId,
  });
};

export const notifyBarterAccepted = async (
  acceptorId: string,
  senderId: string,
  barterRequestId: string
): Promise<void> => {
  await sendNotification({
    recipient: senderId,
    type: 'barter_accepted',
    title: 'Barter Request Accepted! 🎉',
    message: 'Your skill barter request has been accepted. You can now start collaborating!',
    relatedEntity: { entityType: 'BarterRequest', entityId: barterRequestId },
    sender: acceptorId,
  });
};

export const notifyBarterRejected = async (
  rejectorId: string,
  senderId: string,
  barterRequestId: string
): Promise<void> => {
  await sendNotification({
    recipient: senderId,
    type: 'barter_rejected',
    title: 'Barter Request Rejected',
    message: 'Your barter request was not accepted at this time.',
    relatedEntity: { entityType: 'BarterRequest', entityId: barterRequestId },
    sender: rejectorId,
  });
};

export const notifyBarterCompleted = async (
  completerId: string,
  otherPartyId: string,
  barterRequestId: string
): Promise<void> => {
  await sendNotification({
    recipient: otherPartyId,
    type: 'barter_completed',
    title: 'Barter Completed! 🌟',
    message: 'Your skill exchange has been marked as completed. Please leave a review!',
    relatedEntity: { entityType: 'BarterRequest', entityId: barterRequestId },
    sender: completerId,
  });
};
