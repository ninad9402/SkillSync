import { Request, Response } from 'express';
import Stripe from 'stripe';
import User from '../models/User';

const stripeKey = process.env.STRIPE_SECRET_KEY || 'sk_test_mock_placeholder_key';
const stripe = new Stripe(stripeKey, {
    // apiVersion: '2025-12-15.clover',
} as any);

// @desc    Create Payment Intent
// @route   POST /api/payments/create-intent
// @access  Private
export const createPaymentIntent = async (req: Request, res: Response) => {
    try {
        const { amount, credits } = req.body;

        // amount is in cents! (e.g. $10.00 = 1000)

        const paymentIntent = await stripe.paymentIntents.create({
            amount,
            currency: 'usd',
            metadata: {
                userId: req.user._id.toString(),
                credits: credits.toString(),
            },
        });

        res.send({
            clientSecret: paymentIntent.client_secret,
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Webhook to handle successful payment
// @route   POST /api/payments/webhook
// @access  Public
export const handleStripeWebhook = async (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'] as string;
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret!);
    } catch (err: any) {
        res.status(400).send(`Webhook Error: ${err.message}`);
        return;
    }

    // Handle the event
    if (event.type === 'payment_intent.succeeded') {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;

        const userId = paymentIntent.metadata.userId;
        const creditsToAdd = Number(paymentIntent.metadata.credits);

        if (userId && creditsToAdd) {
            try {
                const user = await User.findById(userId);
                if (user) {
                    user.credits += creditsToAdd;
                    await user.save();
                    console.log(`Add ${creditsToAdd} credits to user ${userId}`);
                }
            } catch (error) {
                console.error('Error updating user credits', error);
            }
        }
    }

    res.json({ received: true });
};
