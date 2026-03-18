import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import type { User } from '../types';
import toast from 'react-hot-toast';
import Skeleton from '../components/common/ui/Skeleton';
import { Mail, Briefcase, Star, Clock, Shield, Camera, Loader2 } from 'lucide-react';
import Button from '../components/common/ui/Button';
import BarterRequestModal from '../components/features/BarterRequestModal';

const Profile: React.FC = () => {
    const { userId } = useParams<{ userId: string }>();
    const { user: currentUser } = useAuth();
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const { data } = await api.get(`/users/${userId}`);
                setUser(data);
            } catch (error) {
                console.error("Failed to fetch user profile", error);
            } finally {
                setLoading(false);
            }
        };

        if (userId) {
            fetchUser();
        }
    }, [userId]);

    const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('photo', file);

        setIsUploadingPhoto(true);
        try {
            const { data } = await api.post('/users/profile-photo', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setUser(prev => prev ? { ...prev, profilePhoto: data.profilePhoto } : null);
            toast.success('Profile photo updated successfully!');
        } catch (error) {
            console.error('Failed to upload photo:', error);
            toast.error('Failed to update profile photo.');
        } finally {
            setIsUploadingPhoto(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#09090b] text-white pt-24 px-4 pb-12 flex justify-center">
                <div className="max-w-4xl w-full space-y-8">
                    <Skeleton height="300px" className="rounded-3xl" />
                    <div className="flex gap-6">
                        <Skeleton width="150px" height="150px" className="rounded-full" />
                        <div className="space-y-4 flex-1">
                            <Skeleton width="60%" height="40px" />
                            <Skeleton width="40%" height="20px" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center text-white">
                <div className="text-center">
                    <h2 className="text-3xl font-bold mb-2">User Not Found</h2>
                    <p className="text-zinc-400">The user you are looking for does not exist.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#09090b] text-white pb-20">
            {/* Banner */}
            <div className="h-64 md:h-80 bg-gradient-to-r from-primary/20 via-purple-900/40 to-blue-900/20 relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] to-transparent" />
            </div>

            <div className="max-w-5xl mx-auto px-4 -mt-32 relative z-10">
                <div className="flex flex-col md:flex-row items-end md:items-start gap-8 mb-8">
                    {/* Avatar */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="relative"
                    >
                        <div className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-[#09090b] bg-zinc-800 flex items-center justify-center shadow-2xl overflow-hidden relative group">
                            {user.profilePhoto ? (
                                <img 
                                    src={user.profilePhoto.startsWith('http') ? user.profilePhoto : `http://localhost:5001${user.profilePhoto.startsWith('/') ? '' : '/'}${user.profilePhoto}`} 
                                    alt={user.name} 
                                    className="w-full h-full object-cover" 
                                />
                            ) : (
                                <span className="text-4xl font-bold text-zinc-500 uppercase">{user.name.charAt(0)}</span>
                            )}

                            {/* Upload Overlay (Only visible to profile owner) */}
                            {currentUser?._id === user._id && (
                                <label className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white">
                                    {isUploadingPhoto ? (
                                        <Loader2 className="w-8 h-8 animate-spin" />
                                    ) : (
                                        <>
                                            <Camera className="w-8 h-8 mb-1" />
                                            <span className="text-xs font-medium">Update Photo</span>
                                        </>
                                    )}
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handlePhotoUpload}
                                        ref={fileInputRef}
                                        disabled={isUploadingPhoto}
                                    />
                                </label>
                            )}
                        </div>
                        <div className="absolute bottom-2 right-2 bg-[#09090b] rounded-full p-1.5 border border-zinc-800 shadow-lg pointer-events-none">
                            <Shield className="w-5 h-5 text-green-500 fill-current" />
                        </div>
                    </motion.div>

                    {/* Info */}
                    <div className="flex-1 pb-4">
                        <motion.h1
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-4xl md:text-5xl font-bold text-white mb-2"
                        >
                            {user.name}
                        </motion.h1>
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="flex flex-wrap items-center gap-4 text-zinc-400 text-sm md:text-base"
                        >
                            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800/50 border border-white/5">
                                <Star className="w-4 h-4 text-yellow-500 fill-current" />
                                <span className="font-bold text-white">{user.averageRating?.toFixed(1) || "New"}</span> Rating
                            </span>
                            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800/50 border border-white/5">
                                <Briefcase className="w-4 h-4 text-primary" />
                                {user.experienceLevel}
                            </span>
                            {user.role === 'admin' && (
                                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 font-bold">
                                    <Shield className="w-3.5 h-3.5" /> Admin
                                </span>
                            )}
                        </motion.div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex gap-3 mb-4 md:mb-0"
                    >
                        {user && currentUser?._id !== user._id && (
                            <Button
                                variant="primary"
                                leftIcon={<Mail className="w-4 h-4" />}
                                onClick={() => setIsRequestModalOpen(true)}
                            >
                                Message / Request
                            </Button>
                        )}
                    </motion.div>
                </div>

                {/* Content Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Left Column */}
                    <div className="space-y-6">
                        {/* Offered Skills */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-zinc-900/50 border border-white/5 rounded-3xl p-6 backdrop-blur-sm"
                        >
                            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                <Star className="w-4 h-4 text-primary" /> Skills Offered
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {user.skillsOffered.map((skill, i) => (
                                    <span key={i} className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-lg border border-primary/20">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </motion.div>

                        {/* Wanted Skills */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="bg-zinc-900/50 border border-white/5 rounded-3xl p-6 backdrop-blur-sm"
                        >
                            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                <Clock className="w-4 h-4 text-zinc-400" /> Interested In
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {user.skillsWanted.map((skill, i) => (
                                    <span key={i} className="px-3 py-1 bg-zinc-800/50 text-zinc-300 text-xs font-bold rounded-lg border border-white/5">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </motion.div>
                    </div>

                    {/* Right Column (Stats/Details) */}
                    <div className="md:col-span-2 space-y-6">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 }}
                            className="bg-zinc-900/50 border border-white/5 rounded-3xl p-8 backdrop-blur-sm"
                        >
                            <h3 className="text-xl font-bold text-white mb-6">About</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div className="p-4 rounded-2xl bg-black/20 border border-white/5">
                                    <div className="text-zinc-500 text-xs uppercase font-bold tracking-wider mb-1">Availability</div>
                                    <div className="text-white font-medium">{user.availability || "Not specified"}</div>
                                </div>
                                <div className="p-4 rounded-2xl bg-black/20 border border-white/5">
                                    <div className="text-zinc-500 text-xs uppercase font-bold tracking-wider mb-1">Joined</div>
                                    <div className="text-white font-medium">Member since 2024</div>
                                </div>
                                <div className="p-4 rounded-2xl bg-black/20 border border-white/5">
                                    <div className="text-zinc-500 text-xs uppercase font-bold tracking-wider mb-1">Total Credits</div>
                                    <div className="text-primary font-bold font-mono">{user.credits}</div>
                                </div>
                                <div className="p-4 rounded-2xl bg-black/20 border border-white/5">
                                    <div className="text-zinc-500 text-xs uppercase font-bold tracking-wider mb-1">Unlocked Lectures</div>
                                    <div className="text-white font-medium">{user.unlockedLectures.length}</div>
                                </div>
                            </div>
                        </motion.div>

                        {/* Placeholder for Recent Activity or Reviews */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5 }}
                            className="opacity-50 pointer-events-none p-8 rounded-3xl border-2 border-dashed border-zinc-800 text-center"
                        >
                            <p className="text-zinc-600 font-medium">Recent Activity & Reviews coming soon...</p>
                        </motion.div>
                    </div>
                </div>
            </div>

            {user && (
                <BarterRequestModal
                    isOpen={isRequestModalOpen}
                    onClose={() => setIsRequestModalOpen(false)}
                    targetUser={user}
                />
            )}
        </div>
    );
};

export default Profile;
