import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { getUserProgress, getProgressSummary } from '../services/api';
import type { Lecture, Transaction, ProgressSummary } from '../types';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Upload, Video, TrendingUp, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import BarterRequests from '../components/BarterRequests';

const Dashboard: React.FC = () => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<'overview' | 'learning' | 'uploads' | 'history' | 'requests'>('overview');

    // Data States
    const [myUploads, setMyUploads] = useState<Lecture[]>([]);
    const [myLearning, setMyLearning] = useState<Lecture[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [continueWatching, setContinueWatching] = useState<any[]>([]);
    const [recommended, setRecommended] = useState<Lecture[]>([]);
    const [progressSummary, setProgressSummary] = useState<ProgressSummary | null>(null);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const [uploadsRes, learningRes, transactionsRes, progressRes, recommendationsRes, summaryRes] = await Promise.all([
                api.get('/lectures/my'),
                api.get('/lectures/unlocked'),
                api.get('/transactions'),
                getUserProgress(),
                api.get('/lectures/recommended'),
                getProgressSummary()
            ]);

            setMyUploads(uploadsRes.data);
            setMyLearning(learningRes.data);
            setTransactions(transactionsRes.data);
            setContinueWatching(progressRes);
            setRecommended(recommendationsRes.data);
            setProgressSummary(summaryRes);
        } catch (error) {
            console.error(error);
            toast.error('Failed to load dashboard data');
        }
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
    };

    return (
        <div className="min-h-screen bg-transparent pt-8 px-4 pb-20">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header Section */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6"
                >
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2">Dashboard</h1>
                        <p className="text-zinc-400">Manage your learning journey and credits.</p>
                    </div>

                    <div className="flex bg-zinc-900/50 p-1.5 rounded-xl border border-white/5 overflow-x-auto max-w-full">
                        {[
                            { id: 'overview', label: 'Overview' },
                            { id: 'requests', label: 'Requests' },
                            { id: 'learning', label: 'My Learning' },
                            { id: 'uploads', label: 'My Uploads' },
                            { id: 'history', label: 'Credit History' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.id
                                    ? 'bg-zinc-800 text-white shadow-lg'
                                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </motion.div>

                {/* Content Area */}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeTab}
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        exit={{ opacity: 0, y: -10 }}
                    >
                        {activeTab === 'overview' && (
                            <div className="space-y-8">
                                {/* Stats Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="p-6 rounded-2xl bg-zinc-900/50 border border-white/5 relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                            <TrendingUp className="w-24 h-24 text-primary" />
                                        </div>
                                        <h3 className="text-zinc-400 text-sm font-medium mb-1">Available Credits</h3>
                                        <div className="text-4xl font-bold text-white font-mono mb-2">{user?.credits}</div>
                                        <div className="flex gap-3 text-sm">
                                            <Link to="/upload-lecture" className="text-primary hover:underline">Earn more +</Link>
                                            <span className="text-zinc-600">|</span>
                                            <Link to="/buy-credits" className="text-amber-500 hover:text-amber-400 font-bold hover:underline">Buy Credits</Link>
                                        </div>
                                    </div>

                                    <div className="p-6 rounded-2xl bg-zinc-900/50 border border-white/5 relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                            <Video className="w-24 h-24 text-blue-500" />
                                        </div>
                                        <h3 className="text-zinc-400 text-sm font-medium mb-1">Total Unlocked</h3>
                                        <div className="text-4xl font-bold text-white font-mono mb-2">{myLearning.length}</div>
                                        <p className="text-zinc-500 text-sm">Lectures accessed</p>
                                    </div>

                                    <div className="p-6 rounded-2xl bg-zinc-900/50 border border-white/5 relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                            <Upload className="w-24 h-24 text-green-500" />
                                        </div>
                                        <h3 className="text-zinc-400 text-sm font-medium mb-1">My Uploads</h3>
                                        <div className="text-4xl font-bold text-white font-mono mb-2">{myUploads.length}</div>
                                        <p className="text-zinc-500 text-sm">Contributions</p>
                                    </div>
                                </div>

                                {progressSummary && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="p-6 rounded-2xl bg-zinc-900/40 border border-white/5">
                                            <h3 className="text-zinc-400 text-sm font-medium mb-1">Total Watch Time</h3>
                                            <div className="text-3xl font-bold text-white font-mono mb-1">{progressSummary.totalWatchedHours} hrs</div>
                                            <p className="text-xs text-zinc-500">Across all lectures</p>
                                        </div>
                                        <div className="p-6 rounded-2xl bg-zinc-900/40 border border-white/5">
                                            <h3 className="text-zinc-400 text-sm font-medium mb-1">Completion Rate</h3>
                                            <div className="text-3xl font-bold text-white font-mono mb-1">{Math.round(progressSummary.avgCompletion * 100)}%</div>
                                            <p className="text-xs text-zinc-500">{progressSummary.completedCount} completed · {progressSummary.inProgressCount} in progress</p>
                                        </div>
                                        <div className="p-6 rounded-2xl bg-zinc-900/40 border border-white/5">
                                            <h3 className="text-zinc-400 text-sm font-medium mb-1">Top Subjects</h3>
                                            <div className="space-y-2 mt-3">
                                                {progressSummary.topSubjects.length === 0 ? (
                                                    <p className="text-xs text-zinc-500">No activity yet</p>
                                                ) : (
                                                    progressSummary.topSubjects.map((s) => (
                                                        <div key={s.subject} className="flex items-center justify-between text-sm text-zinc-300">
                                                            <span>{s.subject}</span>
                                                            <span className="text-zinc-500">{s.hours} hrs</span>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}


                                {/* Recommended For You */}
                                {recommended.length > 0 && (
                                    <div>
                                        <h2 className="text-xl font-bold text-white mb-4">Recommended for You</h2>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            {recommended.map((lecture) => (
                                                <Link key={lecture._id} to={`/lectures/${lecture._id}/study`}>
                                                    <motion.div
                                                        whileHover={{ y: -5 }}
                                                        className="group relative bg-zinc-900 border border-white/5 rounded-2xl overflow-hidden hover:border-primary/50 transition-all"
                                                    >
                                                        <div className="aspect-video bg-black relative overflow-hidden">
                                                            <video src={lecture.videoUrl} className="w-full h-full object-cover opacity-80 group-hover:opacity-60 transition-opacity" />
                                                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                                                            <div className="absolute bottom-3 left-4 right-4">
                                                                <h3 className="font-bold text-white truncate group-hover:text-primary transition-colors">{lecture.title}</h3>
                                                                <div className="flex justify-between items-center text-xs text-zinc-400 mt-1">
                                                                    <span>{lecture.subject}</span>
                                                                    {(lecture.averageRating || 0) > 0 && <span>★ {lecture.averageRating?.toFixed(1)}</span>}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Continue Watching */}
                                <div>
                                    <h2 className="text-xl font-bold text-white mb-4">Continue Watching</h2>
                                    {continueWatching.length > 0 ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            {continueWatching.map((item) => (
                                                <Link key={item._id} to={`/lectures/${item.lecture._id}/study`}>
                                                    <motion.div
                                                        whileHover={{ y: -5 }}
                                                        className="group relative bg-zinc-900 border border-white/5 rounded-2xl overflow-hidden hover:border-primary/50 transition-all"
                                                    >
                                                        <div className="flex p-4 gap-4">
                                                            <div className="w-24 h-16 bg-black rounded-lg overflow-hidden shrink-0 relative">
                                                                <video src={item.lecture.videoUrl} className="w-full h-full object-cover opacity-60" />
                                                                <div className="absolute inset-0 flex items-center justify-center">
                                                                    <div className="w-6 h-6 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                                                        <Video className="w-3 h-3 text-white fill-current" />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <h3 className="text-sm font-bold text-white truncate group-hover:text-primary transition-colors">{item.lecture.title}</h3>
                                                                <p className="text-xs text-zinc-400 truncate">{item.lecture.subject}</p>
                                                                <div className="mt-2 h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
                                                                    <div
                                                                        className="h-full bg-primary rounded-full"
                                                                        style={{ width: `${Math.min((item.watchedSeconds / (item.lecture.durationHours * 3600)) * 100, 100)}%` }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                </Link>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-8 border border-dashed border-white/10 rounded-2xl text-center text-zinc-500">
                                            No active lectures. <Link to="/lectures" className="text-primary hover:underline">Start learning</Link> today!
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {activeTab === 'learning' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {myLearning.length === 0 ? (
                                    <div className="col-span-full p-12 text-center text-zinc-500 bg-zinc-900/50 rounded-3xl border border-white/5">
                                        You haven't unlocked any lectures yet.
                                    </div>
                                ) : (
                                    myLearning.map((lecture) => (
                                        <Link key={lecture._id} to={`/lectures/${lecture._id}/study`}>
                                            <div className="bg-zinc-900 border border-white/5 rounded-2xl overflow-hidden hover:border-primary/50 transition-all p-4">
                                                <div className="aspect-video bg-black rounded-xl mb-4 relative overflow-hidden">
                                                    <video src={lecture.videoUrl} className="w-full h-full object-cover opacity-80" />
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                                        <Video className="w-8 h-8 text-white opacity-80" />
                                                    </div>
                                                </div>
                                                <h3 className="font-bold text-white mb-1 truncate">{lecture.title}</h3>
                                                <p className="text-sm text-zinc-400">{lecture.subject}</p>
                                            </div>
                                        </Link>
                                    ))
                                )}
                            </div>
                        )}

                        {activeTab === 'uploads' && (
                            <div className="space-y-4">
                                {myUploads.length === 0 ? (
                                    <div className="p-12 text-center text-zinc-500 bg-zinc-900/50 rounded-3xl border border-white/5">
                                        You haven't uploaded any lectures yet.
                                        <br />
                                        <Link to="/upload-lecture" className="text-primary mt-2 inline-block">Upload your first lecture</Link>
                                    </div>
                                ) : (
                                    myUploads.map((lecture) => (
                                        <div key={lecture._id} className="flex items-center justify-between p-4 bg-zinc-900/50 border border-white/5 rounded-xl">
                                            <div className="flex items-center gap-4">
                                                <div className="w-16 h-10 bg-black rounded-lg overflow-hidden">
                                                    <video src={lecture.videoUrl} className="w-full h-full object-cover" />
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-white">{lecture.title}</h3>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${lecture.status === 'approved' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                                            lecture.status === 'rejected' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                                                                'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                                                            }`}>
                                                            {lecture.status.toUpperCase()}
                                                        </span>
                                                        <span className="text-xs text-zinc-500">{new Date(lecture.createdAt).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-sm font-bold text-white">{lecture.durationHours} hrs</div>
                                                <div className="text-xs text-zinc-500">Duration</div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        {activeTab === 'history' && (
                            <div className="space-y-4">
                                {transactions.length === 0 ? (
                                    <div className="p-12 text-center text-zinc-500">No transaction history found.</div>
                                ) : (
                                    transactions.map((tx) => (
                                        <div key={tx._id} className="flex items-center justify-between p-4 bg-zinc-900/30 border border-white/5 rounded-xl hover:bg-zinc-900/50 transition-colors">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'earn' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                                                    }`}>
                                                    {tx.type === 'earn' ? <ArrowUpRight className="w-5 h-5" /> : <TrendingUp className="w-5 h-5 rotate-180" />}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-white">{tx.description}</p>
                                                    <p className="text-xs text-zinc-500">{new Date(tx.createdAt).toLocaleString()}</p>
                                                </div>
                                            </div>
                                            <div className={`font-mono font-bold ${tx.type === 'earn' ? 'text-green-500' : 'text-red-500'
                                                }`}>
                                                {tx.type === 'earn' ? '+' : '-'}{tx.amount}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        {activeTab === 'requests' && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <BarterRequests />
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
};

export default Dashboard;
