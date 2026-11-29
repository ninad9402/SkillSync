import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import SocialLoginButtons from '../components/auth/SocialLoginButtons';

const Register: React.FC = () => {
    const { register, handleSubmit } = useForm();
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth(); // Use login function to set token after register
    const navigate = useNavigate();

    const onSubmit = async (data: any) => {
        setIsLoading(true);
        // Convert comma/space separated skills to arrays
        const payload = {
            ...data,
            skillsOffered: data.skillsOffered.split(',').map((s: string) => s.trim()),
            skillsWanted: data.skillsWanted.split(',').map((s: string) => s.trim()),
        };

        try {
            const res = await api.post('/auth/register', payload);
            login(res.data);
            toast.success('Account created! Welcome.');
            navigate('/dashboard');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Registration failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (

        <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-background">
            <div className="w-full max-w-[500px] pro-card p-8">
                <div className="flex flex-col space-y-2 text-center mb-8">
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">Create an account</h1>
                    <p className="text-sm text-muted-foreground">
                        Join the community of professionals
                    </p>
                </div>

                {/* ── Social Sign-up ─────────────────────────────── */}
                <SocialLoginButtons redirectTo={`${window.location.origin}/auth/callback`} />

                {/* ── Divider ────────────────────────────────────── */}
                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-surface px-3 text-muted-foreground tracking-widest">
                            or sign up with email
                        </span>
                    </div>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium leading-none">Full Name</label>
                            <input {...register('name', { required: true })} className="input-field" placeholder="John Doe" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium leading-none">Email</label>
                            <input {...register('email', { required: true })} type="email" className="input-field" placeholder="m@example.com" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium leading-none">Password</label>
                        <input {...register('password', { required: true })} type="password" className="input-field" />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium leading-none">Skills Offered</label>
                        <input {...register('skillsOffered', { required: true })} className="input-field" placeholder="React, Node.js, UI Design" />
                        <p className="text-[0.8rem] text-muted-foreground">Comma separated values</p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium leading-none">Skills Wanted</label>
                        <input {...register('skillsWanted', { required: true })} className="input-field" placeholder="Marketing, SEO, Sales" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium leading-none">Level</label>
                            <select {...register('experienceLevel')} className="input-field appearance-none cursor-pointer">
                                <option value="Beginner">Beginner</option>
                                <option value="Intermediate">Intermediate</option>
                                <option value="Expert">Expert</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium leading-none">Availability</label>
                            <input {...register('availability')} className="input-field" placeholder="10 hrs/week" />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full btn-primary mt-2"
                    >
                        {isLoading ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        ) : (
                            'Create Account'
                        )}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-muted-foreground">
                    Already have an account?{' '}
                    <Link to="/login" className="underline underline-offset-4 hover:text-primary">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
