import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Repeat, MessageSquare } from 'lucide-react';
import Button from '../common/ui/Button';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

interface BarterRequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    targetUser: {
        _id: string;
        name: string;
        skillsOffered: string[];
        skillsWanted: string[];
    };
}

const BarterRequestModal: React.FC<BarterRequestModalProps> = ({ isOpen, onClose, targetUser }) => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);

    // Form State
    const [skillRequested, setSkillRequested] = useState('');
    const [skillOffered, setSkillOffered] = useState('');
    const [message, setMessage] = useState('');

    // Pre-fill skills if possible (optional enhancement)
    // useEffect(() => {
    //     if (isOpen && targetUser.skillsOffered.length > 0) setSkillRequested(targetUser.skillsOffered[0]);
    //     if (isOpen && user?.skillsOffered && user.skillsOffered.length > 0) setSkillOffered(user.skillsOffered[0]);
    // }, [isOpen, targetUser, user]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!skillRequested || !skillOffered) {
            toast.error('Please select both skills to swap.');
            return;
        }

        setLoading(true);

        try {
            await api.post('/barter', {
                receiverId: targetUser._id,
                skillOffered,
                skillRequested,
                message
            });

            toast.success('Barter request sent successfully!');
            onClose();
            // Reset form
            setMessage('');
            setSkillRequested('');
            setSkillOffered('');
        } catch (error: any) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Failed to send request');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-zinc-900/50">
                            <div>
                                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                    <Repeat className="w-5 h-5 text-primary" /> Propose Skill Swap
                                </h2>
                                <p className="text-sm text-zinc-400">with <span className="text-white font-medium">{targetUser.name}</span></p>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-2 rounded-full hover:bg-white/5 text-zinc-400 hover:text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Body */}
                        <form onSubmit={handleSubmit} className="p-6 space-y-6">

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Skill Requested (Their Skill) */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-zinc-300">You want to learn:</label>
                                    <select
                                        value={skillRequested}
                                        onChange={(e) => setSkillRequested(e.target.value)}
                                        className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors"
                                        required
                                    >
                                        <option value="" disabled>Select a skill...</option>
                                        {targetUser.skillsOffered.map((skill, idx) => (
                                            <option key={idx} value={skill} className="bg-zinc-900">{skill}</option>
                                        ))}
                                    </select>
                                    {targetUser.skillsOffered.length === 0 && (
                                        <p className="text-xs text-red-400">They haven't listed any skills yet.</p>
                                    )}
                                </div>

                                {/* Skill Offered (My Skill) */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-zinc-300">You offer:</label>
                                    <select
                                        value={skillOffered}
                                        onChange={(e) => setSkillOffered(e.target.value)}
                                        className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors"
                                        required
                                    >
                                        <option value="" disabled>Select a skill...</option>
                                        {user?.skillsOffered.map((skill: string, idx: number) => (
                                            <option key={idx} value={skill} className="bg-zinc-900">{skill}</option>
                                        ))}
                                    </select>
                                    {(!user?.skillsOffered || user.skillsOffered.length === 0) && (
                                        <p className="text-xs text-red-400">You haven't listed any skills yet.</p>
                                    )}
                                </div>
                            </div>

                            {/* Message */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                                    <MessageSquare className="w-4 h-4 text-zinc-500" /> Personal Message
                                </label>
                                <textarea
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder={`Hi ${targetUser.name}, I'm interested in learning from you! I can teach you...`}
                                    className="w-full h-32 bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-colors resize-none"
                                    required
                                />
                            </div>

                            {/* Footer */}
                            <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={onClose}
                                    disabled={loading}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    variant="primary"
                                    isLoading={loading}
                                    leftIcon={<Send className="w-4 h-4" />}
                                    disabled={!skillRequested || !skillOffered || !message.trim()}
                                >
                                    Send Request
                                </Button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default BarterRequestModal;
