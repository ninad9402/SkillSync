import mongoose, { Document, Schema } from 'mongoose';

/**
 * LearningStreak — owned by this analytics service.
 * Tracks daily learning activity and streak data for gamification.
 */

export interface IActivityEntry {
  date: Date;
  activities: string[];
}

export interface ILearningStreak extends Document {
  userId: mongoose.Types.ObjectId;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: Date;
  totalActiveDays: number;
  activityLog: IActivityEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const ActivityEntrySchema = new Schema(
  {
    date: { type: Date, required: true },
    activities: [{ type: String }],
  },
  { _id: false }
);

const LearningStreakSchema: Schema = new Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastActivityDate: { type: Date },
    totalActiveDays: { type: Number, default: 0 },
    activityLog: {
      type: [ActivityEntrySchema],
      validate: {
        validator: (v: IActivityEntry[]) => v.length <= 30,
        message: 'Activity log cannot exceed 30 entries',
      },
    },
  },
  { timestamps: true }
);

// Index for leaderboard queries (descending streak)
LearningStreakSchema.index({ currentStreak: -1 });

const LearningStreak = mongoose.model<ILearningStreak>('LearningStreak', LearningStreakSchema);
export default LearningStreak;
