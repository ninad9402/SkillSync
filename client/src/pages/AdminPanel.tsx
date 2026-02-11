import React, { useEffect, useState } from 'react';
import api from '../services/api';
import type { Lecture } from '../types';
import toast from 'react-hot-toast';
import { Check, X, Shield } from 'lucide-react';

const AdminPanel: React.FC = () => {
    const [lectures, setLectures] = useState<Lecture[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPendingLectures();
    }, []);

    const fetchPendingLectures = async () => {
        try {
            const { data } = await api.get('/lectures/pending');
            setLectures(data);
        } catch (error) {
            console.error(error);
            toast.error('Failed to load pending lectures');
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (id: string) => {
        try {
            await api.put(`/lectures/${id}/approve`);
            toast.success('Lecture approved!');
            setLectures(lectures.filter(l => l._id !== id));
        } catch (error) {
            toast.error('Failed to approve lecture');
        }
    };

    if (loading) return <div className="p-20 text-center text-muted-foreground">Loading...</div>;

    return (
        <div className="min-h-screen bg-background pt-24 px-4">
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-3 mb-8">
                    <Shield className="w-8 h-8 text-primary" />
                    <h1 className="text-3xl font-bold text-foreground">Admin / Pending Lectures</h1>
                </div>

                {lectures.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-20 text-center border border-white/5 rounded-3xl bg-zinc-900/30">
                        <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-4 text-zinc-500">
                            <Shield className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">All Caught Up!</h3>
                        <p className="text-zinc-400">No pending lectures waiting for approval.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {lectures.map((lecture) => (
                            <div key={lecture._id} className="group bg-zinc-900/50 border border-white/10 rounded-2xl overflow-hidden hover:border-primary/30 transition-all duration-300">
                                <div className="relative aspect-video bg-black">
                                    <video className="w-full h-full object-cover" controls>
                                        <source src={`http://localhost:5001/${lecture.videoUrl}`} type="video/mp4" />
                                        Your browser does not support the video tag.
                                    </video>
                                    <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md px-2 py-1 rounded-md text-xs font-medium text-white border border-white/10">
                                        {lecture.durationHours} hrs
                                    </div>
                                </div>

                                <div className="p-5">
                                    <div className="flex items-start justify-between mb-3">
                                        <div>
                                            <span className="text-xs font-semibold text-primary uppercase tracking-wider mb-1 block">
                                                {lecture.subject}
                                            </span>
                                            <h3 className="text-lg font-bold text-white leading-tight line-clamp-2">
                                                {lecture.title}
                                            </h3>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 mb-6 p-3 bg-white/5 rounded-xl border border-white/5">
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white font-bold text-xs">
                                            {lecture.uploader.name.charAt(0)}
                                        </div>
                                        <div className="text-sm">
                                            <p className="text-white font-medium">{lecture.uploader.name}</p>
                                            <p className="text-zinc-500 text-xs">Uploader</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <button
                                            onClick={() => handleApprove(lecture._id)}
                                            className="w-full flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/20 py-2.5 rounded-xl font-medium transition-all"
                                        >
                                            <Check className="w-4 h-4" />
                                            Approve (+{Math.round(lecture.durationHours * 10)} Credits)
                                        </button>
                                        <button className="w-full flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 py-2.5 rounded-xl font-medium transition-all opacity-60 hover:opacity-100">
                                            <X className="w-4 h-4" /> Reject
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminPanel;
