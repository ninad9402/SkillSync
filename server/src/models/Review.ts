import mongoose, { Document, Schema } from 'mongoose';

export interface IReview extends Document {
    reviewer: mongoose.Types.ObjectId;
    lecture?: mongoose.Types.ObjectId;
    recipient?: mongoose.Types.ObjectId;
    barterRequest?: mongoose.Types.ObjectId;
    rating: number; // 1-5
    comment: string;
    createdAt: Date;
}

const reviewSchema: Schema = new Schema({
    reviewer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    lecture: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Lecture',
        required: false,
    },
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false,
    },
    barterRequest: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'BarterRequest',
        required: false,
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    comment: {
        type: String,
        required: true,
        trim: true,
        maxLength: 500,
    },
}, {
    timestamps: true,
});

const Review = mongoose.model<IReview>('Review', reviewSchema);

export default Review;
