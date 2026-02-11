import mongoose, { Document, Schema } from 'mongoose';

export interface ILecture extends Document {
    title: string;
    subject: string;
    description?: string;
    level: 'Beginner' | 'Intermediate' | 'Advanced';
    tags: string[];
    videoUrl: string; // URL to the video file
    durationHours: number;
    creditCost: number; // Cost to unlock (e.g., 5 * duration)
    creditReward: number; // Reward for uploader (e.g., 10 * duration)
    uploader: mongoose.Types.ObjectId;
    status: 'pending' | 'approved' | 'rejected';
    averageRating: number;
    reviewsCount: number;
    viewsCount: number;
    unlockCount: number;
    aiInfo?: {
        summary: string;
        keyPoints: string[];
        quiz: {
            question: string;
            options: string[];
            correctAnswer: number;
        }[];
        flashcards?: {
            front: string;
            back: string;
        }[];
        generatedAt: Date;
    };
}

const LectureSchema: Schema = new Schema(
    {
        title: { type: String, required: true },
        description: { type: String },
        level: {
            type: String,
            enum: ['Beginner', 'Intermediate', 'Advanced'],
            default: 'Beginner'
        },
        tags: [{ type: String }],
        subject: { type: String, required: true },
        videoUrl: { type: String, required: true },
        durationHours: { type: Number, required: true },
        creditCost: { type: Number, required: true }, // Calculated on upload
        creditReward: { type: Number, required: true }, // Calculated on upload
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
                correctAnswer: Number
            }],
            flashcards: [{
                front: String,
                back: String
            }],
            generatedAt: Date
        }
    },
    { timestamps: true }
);

// Add text index for smart search
LectureSchema.index({ title: 'text', subject: 'text', description: 'text', tags: 'text' });

const Lecture = mongoose.model<ILecture>('Lecture', LectureSchema);
export default Lecture;
