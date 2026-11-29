import mongoose, { Document, Schema } from 'mongoose';

// ── Notification type enum ──────────────────────────────────────────────────
export const NOTIFICATION_TYPES = [
  'barter_request',
  'barter_accepted',
  'barter_rejected',
  'barter_completed',
  'new_review',
  'lecture_approved',
  'lecture_rejected',
  'credit_earned',
  'credit_spent',
  'new_discussion_reply',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

// ── Related entity types ────────────────────────────────────────────────────
export const ENTITY_TYPES = [
  'BarterRequest',
  'Lecture',
  'Review',
  'Discussion',
  'Transaction',
] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];

// ── Interfaces ──────────────────────────────────────────────────────────────
export interface IRelatedEntity {
  entityType: EntityType;
  entityId: mongoose.Types.ObjectId;
}

export interface INotification extends Document {
  recipient: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntity?: IRelatedEntity;
  isRead: boolean;
  sender?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ──────────────────────────────────────────────────────────────────
const NotificationSchema: Schema = new Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    relatedEntity: {
      entityType: {
        type: String,
        enum: ENTITY_TYPES,
      },
      entityId: {
        type: mongoose.Schema.Types.ObjectId,
      },
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

// Compound index for efficient queries: unread notifications for a user, newest first
NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
export default Notification;
