import express from 'express';
import { protect } from '../middleware/authMiddleware';
import { createPaymentIntent, handleStripeWebhook } from '../controllers/paymentController';

const router = express.Router();

router.post('/create-intent', protect, createPaymentIntent);
router.post('/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);

export default router;
