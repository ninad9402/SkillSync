import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, CheckCircle2, UserCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

export type OAuthModalProvider = 'google' | 'microsoft' | 'linkedin';

interface OAuthModalProps {
    isOpen: boolean;
    provider: OAuthModalProvider | null;
    onClose: () => void;
}

interface PresetAccount {
    name: string;
    email: string;
    roleDesc?: string;
    avatar: string;
}

const PRESET_ACCOUNTS: Record<OAuthModalProvider, PresetAccount[]> = {
    microsoft: [
        {
            name: 'Sarah Turner',
            email: 'sarah.turner@outlook.com',
            roleDesc: 'Personal Microsoft Account',
            avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
        },
        {
            name: 'Alex Turner',
            email: 'alex.student@outlook.com',
            roleDesc: 'Work or School Account',
            avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        },
    ],
    google: [
        {
            name: 'Alex Rivera',
            email: 'alex.rivera.google@gmail.com',
            roleDesc: 'Google Account',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        },
        {
            name: 'Priya Sharma',
            email: 'priya.developer@gmail.com',
            roleDesc: 'Google Workspace',
            avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        },
    ],
    linkedin: [
        {
            name: 'David Chen',
            email: 'david.chen.pro@linkedin.com',
            roleDesc: 'Senior Software Engineer at TechCorp',
            avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        },
        {
            name: 'Anita Roy',
            email: 'anita.roy@linkedin-member.com',
            roleDesc: 'Product Designer & Mentor',
            avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
        },
    ],
};

const OAuthModal: React.FC<OAuthModalProps> = ({ isOpen, provider, onClose }) => {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [selectedIdx, setSelectedIdx] = useState<number>(0);
    const [isCustom, setIsCustom] = useState<boolean>(false);
    const [customName, setCustomName] = useState<string>('');
    const [customEmail, setCustomEmail] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    if (!isOpen || !provider) return null;

    const accounts = PRESET_ACCOUNTS[provider];
    const currentAccount = accounts[selectedIdx] || accounts[0];

    const getProviderConfig = () => {
        switch (provider) {
            case 'microsoft':
                return {
                    brandName: 'Microsoft',
                    subtitle: 'Sign in with your Microsoft account',
                    consentText: 'SkillSync will have permission to view your basic profile and email address.',
                    brandLogo: (
                        <svg className="w-6 h-6" viewBox="0 0 23 23" aria-hidden="true">
                            <path fill="#f35325" d="M1 1h10v10H1z" />
                            <path fill="#81bc06" d="M12 1h10v10H12z" />
                            <path fill="#05a6f0" d="M1 12h10v10H1z" />
                            <path fill="#ffba08" d="M12 12h10v10H12z" />
                        </svg>
                    ),
                    domain: 'login.microsoftonline.com',
                    badgeColor: 'border-blue-500/30 text-blue-400 bg-blue-500/10',
                };
            case 'google':
                return {
                    brandName: 'Google',
                    subtitle: 'Choose an account to continue to SkillSync',
                    consentText: 'To continue, Google will share your name, email address, and language preference with SkillSync.',
                    brandLogo: (
                        <svg className="w-6 h-6" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                                fill="#4285F4"
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                                fill="#34A853"
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                                fill="#FBBC05"
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                            />
                            <path
                                fill="#EA4335"
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                            />
                        </svg>
                    ),
                    domain: 'accounts.google.com',
                    badgeColor: 'border-amber-500/30 text-amber-400 bg-amber-500/10',
                };
            case 'linkedin':
                return {
                    brandName: 'LinkedIn',
                    subtitle: 'Sign in with LinkedIn OpenID Connect',
                    consentText: 'SkillSync is requesting access to your full name, email, and professional profile photo.',
                    brandLogo: (
                        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#0A66C2" aria-hidden="true">
                            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                        </svg>
                    ),
                    domain: 'linkedin.com/oauth',
                    badgeColor: 'border-blue-400/30 text-blue-400 bg-blue-400/10',
                };
        }
    };

    const config = getProviderConfig();

    const handleConfirmLogin = async () => {
        setIsSubmitting(true);
        try {
            const finalName = isCustom ? customName || 'Guest User' : currentAccount.name;
            const finalEmail = isCustom
                ? customEmail || `user@${provider}.com`
                : currentAccount.email;
            const finalPhoto = isCustom ? '' : currentAccount.avatar;

            // Send to social auth API
            const res = await api.post('/auth/oauth/social-login', {
                provider,
                name: finalName,
                email: finalEmail,
                profilePhoto: finalPhoto,
            });

            login(res.data);
            toast.success(`Welcome, ${res.data.name}! 🎉`);
            onClose();
            navigate('/dashboard');
        } catch (err: any) {
            console.error('OAuth sign in error:', err);
            toast.error(err?.response?.data?.message || 'Authentication failed');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 15 }}
                    transition={{ duration: 0.2 }}
                    className="relative w-full max-w-md rounded-2xl bg-[#18181b] border border-white/10 shadow-2xl overflow-hidden text-white"
                >
                    {/* Top Simulated Browser Bar */}
                    <div className="flex items-center justify-between px-4 py-2.5 bg-black/40 border-b border-white/5 text-xs text-zinc-400">
                        <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
                            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 inline-block" />
                            <span className="w-2.5 h-2.5 rounded-full bg-green-500/80 inline-block" />
                            <span className="ml-2 flex items-center gap-1 font-mono text-[11px] text-zinc-300 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                                https://{config.domain}
                            </span>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Header */}
                    <div className="p-6 pb-4 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-3 shadow-inner">
                            {config.brandLogo}
                        </div>
                        <h2 className="text-xl font-bold tracking-tight text-white flex items-center justify-center gap-2">
                            Sign in with {config.brandName}
                        </h2>
                        <p className="text-xs text-zinc-400 mt-1">{config.subtitle}</p>
                    </div>

                    {/* Account Selector */}
                    <div className="px-6 py-2 space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                            Select Account:
                        </p>

                        {accounts.map((acc, idx) => {
                            const isSelected = !isCustom && selectedIdx === idx;
                            return (
                                <div
                                    key={acc.email}
                                    onClick={() => {
                                        setIsCustom(false);
                                        setSelectedIdx(idx);
                                    }}
                                    className={`
                                        flex items-center gap-3 p-3 rounded-xl cursor-pointer border transition-all
                                        ${
                                            isSelected
                                                ? 'bg-primary/10 border-primary/50 ring-1 ring-primary/40 shadow-lg shadow-primary/5'
                                                : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/15'
                                        }
                                    `}
                                >
                                    <img
                                        src={acc.avatar}
                                        alt={acc.name}
                                        className="w-10 h-10 rounded-full object-cover ring-2 ring-white/10"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <p className="text-sm font-semibold text-white truncate">
                                                {acc.name}
                                            </p>
                                            {isSelected && (
                                                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                                            )}
                                        </div>
                                        <p className="text-xs text-zinc-400 truncate">{acc.email}</p>
                                        <span className="text-[10px] text-zinc-500 block">
                                            {acc.roleDesc}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}

                        {/* Custom Account Option */}
                        <div
                            onClick={() => setIsCustom(true)}
                            className={`
                                p-3 rounded-xl cursor-pointer border transition-all
                                ${
                                    isCustom
                                        ? 'bg-primary/10 border-primary/50 ring-1 ring-primary/40 shadow-lg'
                                        : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/15'
                                }
                            `}
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-zinc-300">
                                    <UserCheck className="w-5 h-5 text-zinc-400" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-white">
                                        Use a different account
                                    </p>
                                    <p className="text-xs text-zinc-400">
                                        Type any custom name or email
                                    </p>
                                </div>
                                {isCustom && <CheckCircle2 className="w-4 h-4 text-primary" />}
                            </div>

                            {isCustom && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    className="mt-3 pt-3 border-t border-white/10 space-y-2"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <input
                                        type="text"
                                        placeholder="Full Name (e.g. John Doe)"
                                        value={customName}
                                        onChange={(e) => setCustomName(e.target.value)}
                                        className="w-full h-9 px-3 text-xs rounded-lg bg-black/50 border border-white/15 text-white placeholder-zinc-500 focus:outline-none focus:border-primary"
                                    />
                                    <input
                                        type="email"
                                        placeholder={`Email (e.g. user@${provider}.com)`}
                                        value={customEmail}
                                        onChange={(e) => setCustomEmail(e.target.value)}
                                        className="w-full h-9 px-3 text-xs rounded-lg bg-black/50 border border-white/15 text-white placeholder-zinc-500 focus:outline-none focus:border-primary"
                                    />
                                </motion.div>
                            )}
                        </div>
                    </div>

                    {/* Permissions Notice */}
                    <div className="px-6 py-3">
                        <div className="p-3 rounded-xl bg-black/30 border border-white/5 text-[11px] text-zinc-400 leading-relaxed flex items-start gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{config.consentText}</span>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="p-6 pt-2 flex items-center gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="flex-1 h-11 rounded-xl border border-white/10 bg-white/5 text-sm font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition-all disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirmLogin}
                            disabled={isSubmitting}
                            className="flex-1 h-11 rounded-xl bg-primary text-black text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20 disabled:opacity-50 active:scale-[0.98]"
                        >
                            {isSubmitting ? (
                                <span className="flex items-center gap-2">
                                    <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                                    <span>Authorizing…</span>
                                </span>
                            ) : (
                                <>
                                    <span>Continue</span>
                                    <ArrowRight className="w-4 h-4" />
                                </>
                            )}
                        </button>
                    </div>

                    {/* Footer branding */}
                    <div className="px-6 py-2.5 bg-black/40 border-t border-white/5 text-center text-[10px] text-zinc-500">
                        Secured by {config.brandName} OAuth 2.0 & SkillSync Identity
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default OAuthModal;
