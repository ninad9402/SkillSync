import mongoose, { Document, Schema } from 'mongoose';

/**
 * Read-only reference to the Lecture model from the main monolith.
 */

export interface ILecture extends Document {
  title: string;
  subject: string;
  description?: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  tags: string[];
  videoUrl: string;
  durationHours: number;
  creditCost: number;
  creditReward: number;
  uploader: mongoose.Types.ObjectId;
  status: 'pending' | 'approved' | 'rejected';
  averageRating: number;
  reviewsCount: number;
  viewsCount: number;
  unlockCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const LectureSchema: Schema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    tags: [{ type: String }],
    subject: { type: String, required: true },
    videoUrl: { type: String, required: true },
    durationHours: { type: Number, required: true },
    creditCost: { type: Number, required: true },
    creditReward: { type: Number, required: true },
    uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    averageRating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    viewsCount: { type: Number, default: 0 },
    unlockCount: { type: Number, default: 0 },
    aiInfo: {
      summary: String,
      keyPoints: [String],
      quiz: [{
        question: String,
        options: [String],
        correctAnswer: Number,
      }],
      flashcards: [{
        front: String,
        back: String,
      }],
      generatedAt: Date,
    },
  },
  { timestamps: true }
);

const Lecture = mongoose.model<ILecture>('Lecture', LectureSchema);
export default Lecture;
