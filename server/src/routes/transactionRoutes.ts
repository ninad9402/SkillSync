import express from 'express';
import { getTransactions } from '../controllers/transactionController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.get('/', protect, getTransactions);

export default router;
