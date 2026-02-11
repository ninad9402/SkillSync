import mongoose, { Document, Schema } from 'mongoose';

export interface ILectureNote extends Document {
    user: mongoose.Types.ObjectId;
    lecture: mongoose.Types.ObjectId;
    timestampSeconds: number;
    text: string;
    isHighlight: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const LectureNoteSchema: Schema = new Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        lecture: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
        timestampSeconds: { type: Number, required: true },
        text: { type: String, required: true },
        isHighlight: { type: Boolean, default: false }
    },
    { timestamps: true }
);

LectureNoteSchema.index({ user: 1, lecture: 1 });
LectureNoteSchema.index({ text: 'text' });

export default mongoose.model<ILectureNote>('LectureNote', LectureNoteSchema);
