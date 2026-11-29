import React, { useState } from 'react';
import { supabase, type OAuthProvider } from '../../lib/supabaseClient';
import toast from 'react-hot-toast';

interface SocialLoginButtonsProps {
    redirectTo?: string;
}

const PROVIDERS: { id: OAuthProvider; label: string; name: string; icon: React.ReactNode }[] = [
    {
        id: 'google',
        label: 'Continue with Google',
        name: 'Google',
        icon: (
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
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
    },
    {
        id: 'azure',
        label: 'Continue with Microsoft',
        name: 'Microsoft',
        icon: (
            <svg className="w-5 h-5" viewBox="0 0 23 23" aria-hidden="true">
                <path fill="#f35325" d="M1 1h10v10H1z" />
                <path fill="#81bc06" d="M12 1h10v10H12z" />
                <path fill="#05a6f0" d="M1 12h10v10H1z" />
                <path fill="#ffba08" d="M12 12h10v10H12z" />
            </svg>
        ),
    },
    {
        id: 'linkedin_oidc',
        label: 'Continue with LinkedIn',
        name: 'LinkedIn',
        icon: (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="#0A66C2" aria-hidden="true">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
        ),
    },
];

const SocialLoginButtons: React.FC<SocialLoginButtonsProps> = ({ redirectTo }) => {
    const [loading, setLoading] = useState<OAuthProvider | null>(null);

    const handleOAuth = async (provider: OAuthProvider, displayName: string) => {
        setLoading(provider);

        try {
            const callbackUrl = redirectTo || `${window.location.origin}/auth/callback`;

            const queryParams: Record<string, string> = {};
            if (provider === 'azure') {
                // prompt=select_account forces Microsoft to show the email and password sign-in screen
                queryParams.prompt = 'select_account';
            } else if (provider === 'google') {
                queryParams.prompt = 'select_account';
            }

            const { data, error } = await supabase.auth.signInWithOAuth({
                provider,
                options: {
                    redirectTo: callbackUrl,
                    scopes: provider === 'azure' ? 'openid email profile' : undefined,
                    queryParams,
                },
            });

            if (error) {
                toast.error(error.message || `${displayName} sign-in failed`);
                setLoading(null);
                return;
            }

            // Redirect browser directly to Microsoft, Google, or LinkedIn login page
            if (data?.url) {
                window.location.href = data.url;
            }
        } catch (err: any) {
            console.error('OAuth redirect error:', err);
            toast.error(err?.message || `${displayName} sign-in failed`);
            setLoading(null);
        }
    };

    return (
        <div className="space-y-3">
            {PROVIDERS.map((p) => (
                <button
                    key={p.id}
                    type="button"
                    onClick={() => handleOAuth(p.id, p.name)}
                    disabled={!!loading}
                    className="
                        w-full flex items-center justify-center gap-3
                        h-10 px-4 rounded-md
                        border border-border bg-transparent
                        text-sm font-medium text-foreground
                        hover:bg-surfaceHighlight hover:border-primary/40
                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary
                        disabled:pointer-events-none disabled:opacity-50
                        transition-all duration-150
                        cursor-pointer active:scale-[0.99]
                        relative
                    "
                    aria-label={loading === p.id ? `Opening ${p.name}…` : p.label}
                >
                    {loading === p.id ? (
                        <span className="flex items-center gap-2">
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                            <span className="text-xs text-muted-foreground">Opening {p.name}…</span>
                        </span>
                    ) : (
                        <>
                            {p.icon}
                            <span>{p.label}</span>
                        </>
                    )}
                </button>
            ))}
        </div>
    );
};

export default SocialLoginButtons;
