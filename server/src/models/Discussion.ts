import mongoose, { Schema, Document } from 'mongoose';

export interface IDiscussion extends Document {
    user: mongoose.Types.ObjectId;
    lecture?: mongoose.Types.ObjectId; // Optional: if null, it's a global/general post
    content: string;
    parent?: mongoose.Types.ObjectId; // For threading (replies)
    likes: mongoose.Types.ObjectId[];
    createdAt: Date;
    updatedAt: Date;
}

const DiscussionSchema: Schema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lecture: { type: Schema.Types.ObjectId, ref: 'Lecture' }, // if null, it's a platform-wide post
    content: { type: String, required: true },
    parent: { type: Schema.Types.ObjectId, ref: 'Discussion', default: null },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }]
}, {
    timestamps: true
});

// Virtual for reply count
DiscussionSchema.virtual('replyCount', {
    ref: 'Discussion',
    localField: '_id',
    foreignField: 'parent',
    count: true
});

DiscussionSchema.set('toJSON', { virtuals: true });
DiscussionSchema.set('toObject', { virtuals: true });

export default mongoose.model<IDiscussion>('Discussion', DiscussionSchema);
