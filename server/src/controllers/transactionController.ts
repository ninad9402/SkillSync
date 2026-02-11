import { Request, Response } from 'express';
import Transaction from '../models/Transaction';

// @desc    Get user transaction history
// @route   GET /api/transactions
// @access  Private
export const getTransactions = async (req: Request, res: Response): Promise<void> => {
    try {
        const transactions = await Transaction.find({ userId: req.user?._id }).sort({ createdAt: -1 });
        res.status(200).json(transactions);
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error });
    }
};
