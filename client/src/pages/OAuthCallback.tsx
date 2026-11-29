import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';

const OAuthCallback: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { login } = useAuth();
    const [status, setStatus] = useState<'loading' | 'error'>('loading');
    const [errorMsg, setErrorMsg] = useState('');
    const ran = useRef(false);

    useEffect(() => {
        if (ran.current) return;
        ran.current = true;

        const handle = async () => {
            try {
                // If there's an explicit error passed from OAuth provider
                const errorDesc = searchParams.get('error_description') || searchParams.get('error');
                if (errorDesc) {
                    throw new Error(decodeURIComponent(errorDesc).replace(/\+/g, ' '));
                }

                // 1. Let Supabase exchange the PKCE code or read hash fragment
                let session = null;
                const code = searchParams.get('code');

                if (code) {
                    const { data: exchangeData, error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
                    if (!exchangeErr && exchangeData?.session) {
                        session = exchangeData.session;
                    }
                }

                if (!session) {
                    const { data } = await supabase.auth.getSession();
                    session = data.session;
                }

                if (!session) {
                    // Give Supabase hash detector a moment and retry
                    await new Promise((r) => setTimeout(r, 1200));
                    const retry = await supabase.auth.getSession();
                    session = retry.data.session;
                }

                if (!session?.user) {
                    throw new Error('Unable to retrieve user session from provider. Please try signing in again.');
                }

                const { user } = session;
                const provider = user.app_metadata?.provider || 'google';

                // Real email returned by the OAuth provider
                const email =
                    user.email ||
                    user.user_metadata?.email ||
                    user.user_metadata?.preferred_username ||
                    user.user_metadata?.userPrincipalName ||
                    `user_${user.id.slice(0, 8)}@outlook.com`;

                // Real name returned by the OAuth provider
                const name =
                    user.user_metadata?.full_name ||
                    user.user_metadata?.name ||
                    user.user_metadata?.display_name ||
                    email.split('@')[0];

                const profilePhoto = user.user_metadata?.avatar_url || user.user_metadata?.picture || '';
                const providerId = user.id;

                const providerMap: Record<string, string> = {
                    google: 'google',
                    azure: 'microsoft',
                    microsoft: 'microsoft',
                    linkedin_oidc: 'linkedin',
                    linkedin: 'linkedin',
                };
                const mappedProvider = providerMap[provider] || 'google';

                // Bridge to SkillSync backend: create/update user in MongoDB & issue JWT
                const res = await api.post('/auth/oauth/social-login', {
                    provider: mappedProvider,
                    email,
                    name,
                    profilePhoto,
                    providerId,
                });

                login(res.data);
                toast.success(`Welcome back, ${res.data.name || name}! 🎉`);
                navigate('/dashboard', { replace: true });
            } catch (err: any) {
                console.error('OAuth callback error:', err);
                const msg = err?.response?.data?.message || err?.message || 'Authentication failed';
                setErrorMsg(msg);
                setStatus('error');
                toast.error(msg);
            }
        };

        handle();
    }, [navigate, login, searchParams]);

    if (status === 'error') {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 px-4">
                <div className="pro-card p-8 max-w-md w-full text-center space-y-4">
                    <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto">
                        <svg className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>
                    <h2 className="text-lg font-semibold text-foreground">Sign-in Failed</h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">{errorMsg}</p>
                    <button
                        onClick={() => navigate('/login', { replace: true })}
                        className="btn-primary w-full"
                    >
                        Back to Login
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6">
            <div className="pro-card p-10 flex flex-col items-center gap-5">
                <div className="relative w-16 h-16">
                    <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
                    <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin" />
                </div>
                <div className="text-center">
                    <p className="text-base font-semibold text-foreground">Authenticating…</p>
                    <p className="text-xs text-muted-foreground mt-1">Completing sign-in with SkillSync</p>
                </div>
            </div>
        </div>
    );
};

export default OAuthCallback;
