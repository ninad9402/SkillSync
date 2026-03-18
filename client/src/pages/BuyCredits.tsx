import React, { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '../components/common/ui/Button';
import { Check, CreditCard, ShieldCheck } from 'lucide-react';

// Replace with your Publishable Key (ensure it's in .env in production)
// Replace with your Publishable Key (ensure it's in .env in production)
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

const CheckoutForm = ({ amount, credits, onSuccess }: { amount: number, credits: number, onSuccess: () => void }) => {
    const stripe = useStripe();
    const elements = useElements();
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!stripe || !elements) return;

        setLoading(true);

        try {
            // 1. Create Payment Intent
            const { data } = await api.post('/payments/create-intent', {
                amount: amount * 100, // Cents
                credits,
            });

            const clientSecret = data.clientSecret;

            // 2. Confirm Card Payment
            const result = await stripe.confirmCardPayment(clientSecret, {
                payment_method: {
                    card: elements.getElement(CardElement)!,
                },
            });

            if (result.error) {
                toast.error(result.error.message || 'Payment failed');
            } else {
                if (result.paymentIntent.status === 'succeeded') {
                    toast.success(`Success! Added ${credits} credits.`);
                    onSuccess();
                }
            }
        } catch (error) {
            console.log(error);
            toast.error('Payment processing failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="p-4 border border-white/10 rounded-xl bg-black/20 focus-within:border-primary/50 transition-colors">
                <CardElement options={{
                    style: {
                        base: {
                            fontSize: '16px',
                            color: '#ffffff', // Dark mode text
                            iconColor: '#a855f7',
                            '::placeholder': {
                                color: '#52525b',
                            },
                        },
                    },
                }} />
            </div>
            <Button
                type="submit"
                disabled={!stripe || loading}
                isLoading={loading}
                variant="primary"
                className="w-full h-12 text-lg"
                leftIcon={<ShieldCheck className="w-5 h-5" />}
            >
                {loading ? 'Processing Securely...' : `Pay $${amount} Securely`}
            </Button>
            <p className="text-center text-xs text-zinc-500 flex items-center justify-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Encrypted by Stripe. Secure payment.
            </p>
        </form>
    );
};

const BuyCredits = () => {
    const { user, updateUser } = useAuth();
    const [selectedPackage, setSelectedPackage] = useState<{ amount: number, credits: number } | null>(null);

    const packages = [
        { credits: 50, amount: 5, popular: false },
        { credits: 100, amount: 9, popular: true }, // Discount!
        { credits: 500, amount: 40, popular: false }, // Big Discount!
    ];

    const handleSuccess = () => {
        // Optimistically update or refetch user
        if (user && selectedPackage) {
            updateUser({ ...user, credits: user.credits + selectedPackage.credits });
        }
        setSelectedPackage(null);
    };

    return (
        <div className="min-h-screen bg-transparent pt-24 px-4 pb-12">
            <div className="max-w-4xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-16"
                >
                    <h1 className="text-4xl font-bold text-white mb-4">Invest in Your Learning</h1>
                    <p className="text-zinc-400 text-lg">Purchase credits to unlock premium lectures instantly.</p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
                    {packages.map((pkg, idx) => (
                        <motion.div
                            key={pkg.credits}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            whileHover={{ scale: 1.03 }}
                            className={`
                                relative p-8 rounded-3xl border-2 transition-all cursor-pointer
                                ${selectedPackage?.credits === pkg.credits
                                    ? 'bg-zinc-900 border-primary shadow-[0_0_30px_rgba(168,85,247,0.2)]'
                                    : 'bg-zinc-900/50 border-white/5 hover:border-white/10'
                                }
                            `}
                            onClick={() => setSelectedPackage(pkg)}
                        >
                            {pkg.popular && (
                                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-primary to-purple-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">
                                    MOST POPULAR
                                </div>
                            )}

                            <div className="text-center mb-6">
                                <h3 className="text-xl font-bold text-zinc-300 mb-2">{pkg.credits} Credits</h3>
                                <div className="text-4xl font-bold text-white flex items-center justify-center gap-1">
                                    <span className="text-2xl text-zinc-500">$</span>{pkg.amount}
                                </div>
                            </div>

                            <ul className="text-sm text-zinc-400 mb-8 space-y-3">
                                <li className="flex items-center gap-3">
                                    <div className="w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                                        <Check className="w-3 h-3 text-green-500" />
                                    </div>
                                    Unlock ~{Math.floor(pkg.credits / 10)} hours
                                </li>
                                <li className="flex items-center gap-3">
                                    <div className="w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                                        <Check className="w-3 h-3 text-green-500" />
                                    </div>
                                    Instant access
                                </li>
                                <li className="flex items-center gap-3">
                                    <div className="w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                                        <Check className="w-3 h-3 text-green-500" />
                                    </div>
                                    Support instructors
                                </li>
                            </ul>

                            <button
                                className={`w-full py-3 rounded-xl font-bold transition-all ${selectedPackage?.credits === pkg.credits
                                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                                    : 'bg-white/5 text-white hover:bg-white/10'
                                    }`}
                            >
                                {selectedPackage?.credits === pkg.credits ? 'Selected' : 'Select Package'}
                            </button>
                        </motion.div>
                    ))}
                </div>

                <AnimatePresence>
                    {selectedPackage && (
                        <motion.div
                            initial={{ opacity: 0, height: 0, scale: 0.95 }}
                            animate={{ opacity: 1, height: 'auto', scale: 1 }}
                            exit={{ opacity: 0, height: 0, scale: 0.95 }}
                            className="max-w-md mx-auto"
                        >
                            <div className="p-8 rounded-3xl bg-zinc-900 border border-white/10 shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-purple-600" />

                                <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                                    <CreditCard className="w-5 h-5 text-primary" /> Complete Purchase
                                </h2>
                                <p className="text-sm text-zinc-400 mb-6 pb-6 border-b border-white/5">
                                    You are buying <span className="text-primary font-bold">{selectedPackage.credits} credits</span> for <span className="text-white font-bold">${selectedPackage.amount}</span>.
                                </p>

                                <Elements stripe={stripePromise}>
                                    <CheckoutForm
                                        amount={selectedPackage.amount}
                                        credits={selectedPackage.credits}
                                        onSuccess={handleSuccess}
                                    />
                                </Elements>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default BuyCredits;
