import React, { useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { Upload, FileVideo, Clock, Tag, Type, AlignLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import Button from '../components/common/ui/Button';

const UploadLecture: React.FC = () => {
    const navigate = useNavigate();
    const [title, setTitle] = useState('');
    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
    const [tags, setTags] = useState('');
    const [duration, setDuration] = useState(1);
    const [video, setVideo] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setVideo(e.target.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!video) {
            toast.error('Please select a video file');
            return;
        }

        const formData = new FormData();
        formData.append('title', title);
        formData.append('subject', subject);
        formData.append('description', description);
        formData.append('level', level);
        if (tags.trim()) {
            formData.append('tags', tags);
        }
        formData.append('durationHours', duration.toString());
        formData.append('video', video);

        setUploading(true);
        try {
            await api.post('/lectures/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            toast.success('Lecture uploaded successfully! Pending approval.');
            navigate('/dashboard');
        } catch (error) {
            console.error(error);
            toast.error('Failed to upload lecture');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="min-h-screen bg-transparent pt-24 px-4 pb-12">
            <div className="max-w-3xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-8 rounded-3xl bg-zinc-900/50 backdrop-blur-md border border-white/5 shadow-2xl"
                >
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center text-primary border border-primary/10">
                            <Upload className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white">Upload New Lecture</h1>
                            <p className="text-zinc-400">Share your knowledge and earn credits</p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                                        <Type className="w-4 h-4" /> Lecture Title
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all outline-none"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        required
                                        placeholder="e.g., Advanced React Patterns"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                                        <Tag className="w-4 h-4" /> Subject / Category
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all outline-none"
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        required
                                        placeholder="e.g., Web Development"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                                        <AlignLeft className="w-4 h-4" /> Description
                                    </label>
                                    <textarea
                                        className="w-full min-h-[110px] bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all outline-none"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        placeholder="What will learners achieve by the end?"
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                                            <Tag className="w-4 h-4" /> Tags
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all outline-none"
                                            value={tags}
                                            onChange={(e) => setTags(e.target.value)}
                                            placeholder="e.g., react, hooks, frontend"
                                        />
                                        <p className="text-xs text-zinc-500 mt-2">Comma separated tags.</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                                            <Tag className="w-4 h-4" /> Difficulty
                                        </label>
                                        <select
                                            value={level}
                                            onChange={(e) => setLevel(e.target.value as any)}
                                            className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all outline-none"
                                        >
                                            <option value="Beginner">Beginner</option>
                                            <option value="Intermediate">Intermediate</option>
                                            <option value="Advanced">Advanced</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                                        <Clock className="w-4 h-4" /> Duration (Hours)
                                    </label>
                                    <input
                                        type="number"
                                        min="0.5"
                                        step="0.5"
                                        className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all outline-none"
                                        value={duration}
                                        onChange={(e) => setDuration(Number(e.target.value))}
                                        required
                                    />
                                    <div className="mt-3 p-3 bg-primary/10 border border-primary/20 rounded-lg">
                                        <p className="text-sm text-primary font-semibold flex items-center gap-2">
                                            <span className="text-lg">💎</span>
                                            Potential Reward: {Math.round(duration * 10)} Credits
                                        </p>
                                        <p className="text-xs text-zinc-400 mt-1">
                                            Rate: 10 credits per 1 hour of content.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                                    <FileVideo className="w-4 h-4" /> Video File
                                </label>
                                <motion.div
                                    className="relative w-full h-[280px]"
                                    whileHover={{ scale: 1.01 }}
                                    whileTap={{ scale: 0.99 }}
                                >
                                    <label className={`
                                        flex flex-col items-center justify-center w-full h-full 
                                        border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-300
                                        ${video
                                            ? 'bg-primary/5 border-primary/30'
                                            : 'bg-black/20 border-white/10 hover:bg-white/5 hover:border-primary/30'
                                        }
                                    `}>
                                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                                            {video ? (
                                                <>
                                                    <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mb-4 text-primary">
                                                        <FileVideo className="w-8 h-8" />
                                                    </div>
                                                    <p className="text-sm font-medium text-white mb-1 line-clamp-1">{video.name}</p>
                                                    <p className="text-xs text-primary">Click to change file</p>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4 text-zinc-500 group-hover:text-primary transition-colors">
                                                        <Upload className="w-8 h-8" />
                                                    </div>
                                                    <p className="text-sm font-medium text-zinc-300 mb-2">Click to upload lecture video</p>
                                                    <p className="text-xs text-zinc-500">MP4, WebM (Max 500MB)</p>
                                                </>
                                            )}
                                        </div>
                                        <input
                                            type="file"
                                            className="hidden"
                                            accept="video/*"
                                            onChange={handleFileChange}
                                        />
                                    </label>
                                </motion.div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-white/5">
                            <Button
                                type="submit"
                                variant="primary"
                                size="lg"
                                className="w-full font-bold text-lg"
                                isLoading={uploading}
                                leftIcon={!uploading && <Upload className="w-5 h-5" />}
                            >
                                {uploading ? 'Uploading Lecture...' : 'Submit Implementation'}
                            </Button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </div>
    );
};

export default UploadLecture;
