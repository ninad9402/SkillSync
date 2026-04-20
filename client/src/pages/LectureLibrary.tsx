import React, { useEffect, useState } from 'react';
import api from '../services/api';
import type { Lecture } from '../types';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Lock, Clock, FileText, Search, Filter } from 'lucide-react';
import StarRating from '../components/common/StarRating';
import { motion } from 'framer-motion';
import Button from '../components/common/ui/Button';
import Skeleton from '../components/common/ui/Skeleton';
import { Link } from 'react-router-dom';

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.05
        }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
};

const LectureLibrary: React.FC = () => {
    const { user, updateUser } = useAuth();
    const [lectures, setLectures] = useState<Lecture[]>([]);
    const [loading, setLoading] = useState(true);

    const [searchTerm, setSearchTerm] = useState('');
    const [subject, setSubject] = useState('');
    const [level, setLevel] = useState('');
    const [minRating, setMinRating] = useState('');
    const [sort, setSort] = useState('newest');
    const [minDuration, setMinDuration] = useState('');
    const [maxDuration, setMaxDuration] = useState('');
    const [minCredits, setMinCredits] = useState('');
    const [maxCredits, setMaxCredits] = useState('');
    const [tags, setTags] = useState('');

    const [trending, setTrending] = useState<Lecture[]>([]);
    const [newThisWeek, setNewThisWeek] = useState<Lecture[]>([]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchLectures();
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm, subject, level, minRating, sort, minDuration, maxDuration, minCredits, maxCredits, tags]);

    useEffect(() => {
        fetchTrending();
        fetchNewThisWeek();
    }, []);

    const fetchLectures = async () => {
        try {
            const params: any = {};
            if (searchTerm) params.search = searchTerm;
            if (subject) params.subject = subject;
            if (level) params.level = level;
            if (minRating) params.minRating = minRating;
            if (sort) params.sort = sort;
            if (minDuration) params.minDuration = minDuration;
            if (maxDuration) params.maxDuration = maxDuration;
            if (minCredits) params.minCredits = minCredits;
            if (maxCredits) params.maxCredits = maxCredits;
            if (tags) params.tags = tags;

            const { data } = await api.get('/lectures', { params });
            setLectures(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const fetchTrending = async () => {
        try {
            const { data } = await api.get('/lectures', { params: { sort: 'trending', limit: 6 } });
            setTrending(data);
        } catch (error) {
            console.error(error);
        }
    };

    const fetchNewThisWeek = async () => {
        try {
            const { data } = await api.get('/lectures', { params: { sort: 'new_week', limit: 6 } });
            setNewThisWeek(data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleUnlock = async (lecture: Lecture) => {
        if (!user) return;

        if (user.credits < lecture.creditCost) {
            toast.error(`Not enough credits! Need ${lecture.creditCost}.`);
            return;
        }

        try {
            const { data } = await api.post(`/lectures/${lecture._id}/unlock`);
            toast.success('Lecture unlocked!');
            // Update local user state with new credits and unlocked list
            updateUser({
                ...user,
                credits: data.credits,
                unlockedLectures: [...user.unlockedLectures, lecture._id]
            });
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to unlock');
        }
    };

    return (
        <div className="min-h-screen bg-transparent pt-8 px-4 pb-12">
            <div className="max-w-7xl mx-auto space-y-8">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col gap-6"
                >
                    <div className="flex flex-col md:flex-row justify-between items-end md:items-center">
                        <div>
                            <h1 className="text-4xl font-bold text-white mb-2">Lecture Library</h1>
                            <p className="text-zinc-400 text-lg">Exchange credits for premium knowledge.</p>
                        </div>
                        <div className="h-11 px-4 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-900 border border-white/10 flex items-center justify-center min-w-[140px] shadow-lg">
                            <span className="text-zinc-400 text-xs font-bold uppercase tracking-wider mr-2">Credits</span>
                            <span className="text-primary font-mono font-bold text-lg">{user?.credits || 0}</span>
                        </div>
                    </div>

                    {/* Search & Filter Bar */}
                    <div className="bg-zinc-900/40 border border-white/5 p-4 rounded-2xl flex flex-col gap-4">
                        {/* Search */}
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                            <input
                                type="text"
                                placeholder="Search by title, description, or tags..."
                                className="w-full h-11 pl-10 pr-4 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-white placeholder-zinc-500 outline-none transition-all"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>

                        {/* Filters Group */}
                        <div className="flex flex-wrap gap-3">
                            {/* Subject Filter */}
                            <div className="relative min-w-[150px]">
                                <input
                                    type="text"
                                    placeholder="Subject"
                                    className="w-full h-11 px-4 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-white placeholder-zinc-500 outline-none transition-all"
                                    value={subject}
                                    onChange={(e) => setSubject(e.target.value)}
                                />
                            </div>

                            {/* Level Filter */}
                            <select
                                value={level}
                                onChange={(e) => setLevel(e.target.value)}
                                className="h-11 px-4 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-zinc-300 outline-none transition-all appearance-none cursor-pointer hover:bg-black/60"
                            >
                                <option value="">All Levels</option>
                                <option value="Beginner">Beginner</option>
                                <option value="Intermediate">Intermediate</option>
                                <option value="Advanced">Advanced</option>
                            </select>

                            {/* Rating Filter */}
                            <select
                                value={minRating}
                                onChange={(e) => setMinRating(e.target.value)}
                                className="h-11 px-4 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-zinc-300 outline-none transition-all appearance-none cursor-pointer hover:bg-black/60"
                            >
                                <option value="">Any Rating</option>
                                <option value="4">4+ Stars</option>
                                <option value="3">3+ Stars</option>
                            </select>

                            {/* Sort */}
                            <div className="relative">
                                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                <select
                                    value={sort}
                                    onChange={(e) => setSort(e.target.value)}
                                    className="h-11 pl-10 pr-8 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-zinc-300 outline-none transition-all appearance-none cursor-pointer hover:bg-black/60"
                                >
                                    <option value="newest">Newest</option>
                                    <option value="oldest">Oldest</option>
                                    <option value="popular">Most Popular</option>
                                    <option value="rating">Highest Rated</option>
                                    <option value="trending">Trending</option>
                                    <option value="new_week">New This Week</option>
                                    <option value="duration_desc">Longest</option>
                                    <option value="duration_asc">Shortest</option>
                                    <option value="credits_asc">Lowest Cost</option>
                                    <option value="credits_desc">Highest Cost</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-3 border-t border-white/5 pt-4">
                            <input
                                type="text"
                                placeholder="Tags (comma separated)"
                                className="h-11 px-4 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-white placeholder-zinc-500 outline-none transition-all flex-1 min-w-[200px]"
                                value={tags}
                                onChange={(e) => setTags(e.target.value)}
                            />
                            <input
                                type="number"
                                step="0.5"
                                placeholder="Min hours"
                                className="h-11 px-4 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-white placeholder-zinc-500 outline-none transition-all w-28"
                                value={minDuration}
                                onChange={(e) => setMinDuration(e.target.value)}
                            />
                            <input
                                type="number"
                                step="0.5"
                                placeholder="Max hours"
                                className="h-11 px-4 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-white placeholder-zinc-500 outline-none transition-all w-28"
                                value={maxDuration}
                                onChange={(e) => setMaxDuration(e.target.value)}
                            />
                            <input
                                type="number"
                                placeholder="Min credits"
                                className="h-11 px-4 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-white placeholder-zinc-500 outline-none transition-all w-28"
                                value={minCredits}
                                onChange={(e) => setMinCredits(e.target.value)}
                            />
                            <input
                                type="number"
                                placeholder="Max credits"
                                className="h-11 px-4 rounded-xl bg-black/40 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 text-sm text-white placeholder-zinc-500 outline-none transition-all w-28"
                                value={maxCredits}
                                onChange={(e) => setMaxCredits(e.target.value)}
                            />
                        </div>
                    </div>
                </motion.div>

                {(trending.length > 0 || newThisWeek.length > 0) && (
                    <div className="space-y-8">
                        {trending.length > 0 && (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-xl font-semibold text-white">Trending Now</h2>
                                    <span className="text-xs text-zinc-500">Based on unlocks and ratings</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {trending.map((lecture) => (
                                        <Link key={lecture._id} to={`/lectures/${lecture._id}/study`} className="group">
                                            <div className="bg-zinc-900/50 border border-white/5 rounded-2xl overflow-hidden group-hover:border-primary/40 transition-colors">
                                                <div className="aspect-video bg-black relative">
                                                    <video src={lecture.videoUrl} className="w-full h-full object-cover opacity-80 group-hover:opacity-60 transition-opacity" />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                                                    <div className="absolute bottom-3 left-4 right-4">
                                                        <p className="text-xs text-zinc-400 mb-1">{lecture.subject}</p>
                                                        <h3 className="text-white font-semibold truncate">{lecture.title}</h3>
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {newThisWeek.length > 0 && (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-xl font-semibold text-white">New This Week</h2>
                                    <span className="text-xs text-zinc-500">Freshly approved lectures</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {newThisWeek.map((lecture) => (
                                        <Link key={lecture._id} to={`/lectures/${lecture._id}/study`} className="group">
                                            <div className="bg-zinc-900/50 border border-white/5 rounded-2xl overflow-hidden group-hover:border-primary/40 transition-colors">
                                                <div className="aspect-video bg-black relative">
                                                    <video src={lecture.videoUrl} className="w-full h-full object-cover opacity-80 group-hover:opacity-60 transition-opacity" />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                                                    <div className="absolute bottom-3 left-4 right-4">
                                                        <p className="text-xs text-zinc-400 mb-1">{lecture.subject}</p>
                                                        <h3 className="text-white font-semibold truncate">{lecture.title}</h3>
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={i} className="space-y-4">
                                <Skeleton variant="rectangular" height={200} className="rounded-2xl" />
                                <Skeleton width="80%" />
                                <Skeleton width="60%" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                    >
                        {lectures.map((lecture) => {
                            const isUnlocked = user?.unlockedLectures?.includes(lecture._id) || lecture.uploader?._id === user?._id;

                            return (
                                <motion.div
                                    key={lecture._id}
                                    variants={itemVariants}
                                    whileHover={{ y: -5 }}
                                    className="group relative bg-zinc-900/40 backdrop-blur-sm border border-white/5 rounded-3xl overflow-hidden hover:border-primary/30 hover:shadow-[0_0_30px_rgba(var(--primary),0.1)] transition-all duration-300"
                                >
                                    <div className="aspect-video bg-black relative overflow-hidden">
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent z-10" />
                                        <motion.video
                                            src={lecture.videoUrl}
                                            className="w-full h-full object-cover opacity-80"
                                            whileHover={{ scale: 1.05 }}
                                            transition={{ duration: 0.7 }}
                                        />

                                        <div className="absolute top-4 right-4 z-20">
                                            {isUnlocked ? (
                                                <div className="bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 text-emerald-400 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg">
                                                    <Lock className="w-3 h-3" /> Unlocked
                                                </div>
                                            ) : (
                                                <div className="bg-black/60 backdrop-blur-md border border-white/10 text-white/70 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                                                    <Lock className="w-3 h-3" /> Locked
                                                </div>
                                            )}
                                        </div>

                                        <div className="absolute bottom-0 left-0 right-0 p-6 z-20 translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                                            <span className="inline-block px-2.5 py-1 rounded-lg bg-white/10 backdrop-blur-md border border-white/10 text-[10px] uppercase font-bold tracking-wider text-white/90 mb-3">
                                                {lecture.subject}
                                            </span>
                                            {lecture.level && (
                                                <span className="inline-block ml-2 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-[10px] uppercase font-bold tracking-wider text-primary mb-3">
                                                    {lecture.level}
                                                </span>
                                            )}
                                            <h3 className="font-bold text-white text-xl leading-tight mb-2 group-hover:text-primary transition-colors line-clamp-2">
                                                {lecture.title}
                                            </h3>
                                            {lecture.tags && lecture.tags.length > 0 && (
                                                <div className="flex flex-wrap gap-2 mb-3">
                                                    {lecture.tags.slice(0, 3).map((tag) => (
                                                        <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full border border-white/10 text-zinc-400">
                                                            {tag}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                            <div className="flex items-center gap-4 text-xs text-zinc-400 font-medium">
                                                <span className="flex items-center gap-1.5">
                                                    <Clock className="w-3.5 h-3.5" /> {lecture.durationHours}h
                                                </span>
                                                <div className="flex items-center gap-1">
                                                    <StarRating rating={lecture.averageRating || 0} size={12} />
                                                    <span className="text-xs text-zinc-500">({lecture.reviewsCount || 0})</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-5 border-t border-white/5 bg-white/[0.02]">
                                        {isUnlocked ? (
                                            <div className="flex gap-2">
                                                <Button
                                                    variant="primary"
                                                    className="w-full bg-gradient-to-r from-primary to-indigo-600 border-0"
                                                    onClick={() => window.location.href = `/lectures/${lecture._id}/study`}
                                                    leftIcon={<FileText className="w-4 h-4" />}
                                                >
                                                    Enter Study Mode
                                                </Button>
                                            </div>
                                        ) : (
                                            <Button
                                                variant="ghost"
                                                className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white justify-between px-4 group/btn"
                                                onClick={() => handleUnlock(lecture)}
                                            >
                                                <span className="flex items-center gap-2">
                                                    Unlock Access
                                                </span>
                                                <span className="flex items-center gap-1.5 text-primary font-bold">
                                                    {lecture.creditCost} Credits <Lock className="w-3.5 h-3.5" />
                                                </span>
                                            </Button>
                                        )}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </motion.div>
                )}

                {/* <ReviewModal
                    isOpen={reviewModalOpen}
                    lectureId={selectedLectureId || ''}
                    onClose={() => setReviewModalOpen(false)}
                    onReviewSubmitted={fetchLectures}
                /> */}
            </div>
        </div>
    );
};

export default LectureLibrary;
