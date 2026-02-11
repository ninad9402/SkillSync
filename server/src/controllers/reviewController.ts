import { Request, Response } from 'express';
import Review from '../models/Review';
import User from '../models/User';
import BarterRequest from '../models/BarterRequest';

// @desc    Create a review
// @route   POST /api/reviews
// @access  Private
export const createReview = async (req: Request, res: Response): Promise<void> => {
    const { recipientId, barterRequestId, rating, comment } = req.body;

    // Check if barter request exists and is completed
    const barterRequest = await BarterRequest.findOne({
        _id: barterRequestId,
        status: 'completed'
    });

    if (!barterRequest) {
        res.status(400).json({ message: 'Barter request not found or not completed' });
        return;
    }

    // Ensure user was part of the barter
    if (
        barterRequest.sender.toString() !== req.user._id.toString() &&
        barterRequest.receiver.toString() !== req.user._id.toString()
    ) {
        res.status(401).json({ message: 'Not authorized to review this barter' });
        return;
    }

    // Check if review already exists
    const reviewExists = await Review.findOne({
        reviewer: req.user._id,
        barterRequest: barterRequestId,
    });

    if (reviewExists) {
        res.status(400).json({ message: 'Review already submitted' });
        return;
    }

    const review = await Review.create({
        reviewer: req.user._id,
        recipient: recipientId,
        barterRequest: barterRequestId,
        rating,
        comment,
    });

    // Update average rating for recipient
    const reviews = await Review.find({ recipient: recipientId });
    const avg = reviews.reduce((acc, item) => item.rating + acc, 0) / reviews.length;

    try {
        await User.findByIdAndUpdate(recipientId, { averageRating: avg });
    } catch (err) {
        console.error(err);
    }

    res.status(201).json(review);
};

// @desc    Get reviews for a user
// @route   GET /api/reviews/:userId
// @access  Public
export const getUserReviews = async (req: Request, res: Response): Promise<void> => {
    const reviews = await Review.find({ recipient: req.params.userId } as any)
        .populate('reviewer', 'name profilePhoto')
        .sort({ createdAt: -1 });
    res.json(reviews);
};
