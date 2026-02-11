import mongoose, { Document, Schema } from 'mongoose';

export interface ILectureProgress extends Document {
    user: mongoose.Types.ObjectId;
    lecture: mongoose.Types.ObjectId;
    watchedSeconds: number;
    isCompleted: boolean;
    lastWatched: Date;
}

const LectureProgressSchema: Schema = new Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    lecture: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Lecture',
        required: true
    },
    watchedSeconds: {
        type: Number,
        default: 0
    },
    isCompleted: {
        type: Boolean,
        default: false
    },
    lastWatched: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Compound index to ensure unique user-lecture pair
LectureProgressSchema.index({ user: 1, lecture: 1 }, { unique: true });

export default mongoose.model<ILectureProgress>('LectureProgress', LectureProgressSchema);
