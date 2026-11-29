import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import SocialLoginButtons from '../components/auth/SocialLoginButtons';

interface LoginData {
    email: string;
    password: string;
}

const Login: React.FC = () => {
    const { register, handleSubmit } = useForm<LoginData>();
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Show OAuth error from query param (e.g. /login?error=access_denied)
    useEffect(() => {
        const err = searchParams.get('error');
        if (err) toast.error(decodeURIComponent(err).replace(/_/g, ' '));
    }, [searchParams]);

    const onSubmit = async (data: LoginData) => {
        setIsLoading(true);
        try {
            const res = await api.post('/auth/login', data);
            login(res.data);
            toast.success('Welcome back!');
            navigate('/dashboard');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Login failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-background">
            <div className="w-full max-w-[400px] pro-card p-8">
                <div className="flex flex-col space-y-2 text-center mb-8">
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">Welcome back</h1>
                    <p className="text-sm text-muted-foreground">
                        Enter your credentials to access your account
                    </p>
                </div>

                {/* ── Social Login ───────────────────────────────── */}
                <SocialLoginButtons redirectTo={`${window.location.origin}/auth/callback`} />

                {/* ── Divider ────────────────────────────────────── */}
                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-surface px-3 text-muted-foreground tracking-widest">
                            or sign in with email
                        </span>
                    </div>
                </div>

                {/* ── Email / Password ───────────────────────────── */}
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                            Email
                        </label>
                        <input
                            {...register('email', { required: true })}
                            type="email"
                            className="input-field"
                            placeholder="m@example.com"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                            Password
                        </label>
                        <input
                            {...register('password', { required: true })}
                            type="password"
                            className="input-field"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full btn-primary"
                    >
                        {isLoading ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        ) : (
                            'Sign In'
                        )}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-muted-foreground">
                    Don't have an account?{' '}
                    <Link to="/register" className="underline underline-offset-4 hover:text-primary">
                        Sign up
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
