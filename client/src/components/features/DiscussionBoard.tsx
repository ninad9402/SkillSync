import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { MessageSquare, ThumbsUp, Send, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface User {
    _id: string;
    name: string;
    profilePhoto: string;
    role: string;
}

interface Post {
    _id: string;
    user: User;
    content: string;
    likes: string[];
    replyCount: number;
    createdAt: string;
    parent?: string;
}

interface DiscussionBoardProps {
    lectureId?: string; // If present, scope to lecture. Else global.
}

const DiscussionBoard: React.FC<DiscussionBoardProps> = ({ lectureId }) => {
    const { user } = useAuth();
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [content, setContent] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchPosts();
    }, [lectureId]);

    const fetchPosts = async () => {
        try {
            setLoading(true);
            const params = lectureId ? { lectureId } : { global: true };
            const { data } = await api.get('/discussions', { params });
            setPosts(data.posts);
        } catch (error) {
            console.error("Failed to fetch discussions", error);
            toast.error("Failed to load discussions");
        } finally {
            setLoading(false);
        }
    };

    const handlePost = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim()) return;

        try {
            setSubmitting(true);
            const { data } = await api.post('/discussions', {
                content,
                lectureId
            });
            setPosts([data, ...posts]);
            setContent('');
            toast.success("Posted!");
        } catch (error) {
            toast.error("Failed to post");
        } finally {
            setSubmitting(false);
        }
    };

    const handleLike = async (postId: string) => {
        try {
            // Optimistic update
            setPosts(posts.map(p => {
                if (p._id === postId) {
                    const isLiked = p.likes.includes(user?._id || '');
                    return {
                        ...p,
                        likes: isLiked
                            ? p.likes.filter(id => id !== user?._id)
                            : [...p.likes, user?._id || '']
                    };
                }
                return p;
            }));

            await api.put(`/discussions/${postId}/like`);
        } catch (error) {
            fetchPosts(); // Revert on error
        }
    };

    const handleDelete = async (postId: string) => {
        if (!confirm("Are you sure?")) return;
        try {
            await api.delete(`/discussions/${postId}`);
            setPosts(posts.filter(p => p._id !== postId));
            toast.success("Deleted");
        } catch (error) {
            toast.error("Failed to delete");
        }
    }

    if (loading) return <div className="p-8 text-center text-zinc-500">Loading discussions...</div>;

    return (
        <div className="max-w-3xl mx-auto py-6">
            {/* Create Post */}
            <form onSubmit={handlePost} className="mb-8 bg-zinc-900/50 p-4 rounded-xl border border-white/5 focus-within:border-primary/50 transition-colors">
                <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Ask a question or share your thoughts..."
                    className="w-full bg-transparent text-white resize-none outline-none min-h-[80px] placeholder:text-zinc-600"
                />
                <div className="flex justify-end mt-2">
                    <button
                        type="submit"
                        disabled={submitting || !content.trim()}
                        className="bg-primary hover:bg-primary/90 text-black px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        {submitting ? 'Posting...' : <><Send className="w-4 h-4" /> Post</>}
                    </button>
                </div>
            </form>

            {/* Posts List */}
            <div className="space-y-6">
                {posts.length === 0 ? (
                    <div className="text-center text-zinc-500 py-10">
                        <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-20" />
                        <p>No discussions yet. Be the first to start the conversation!</p>
                    </div>
                ) : (
                    posts.map(post => (
                        <div key={post._id} className="group animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="flex gap-4">
                                <img
                                    src={post.user.profilePhoto || `https://ui-avatars.com/api/?name=${post.user.name}&background=random`}
                                    alt={post.user.name}
                                    className="w-10 h-10 rounded-full object-cover border border-white/10"
                                />
                                <div className="flex-1">
                                    <div className="flex items-center justify-between mb-1">
                                        <div>
                                            <span className="font-semibold text-zinc-200 mr-2">{post.user.name}</span>
                                            <span className="text-xs text-zinc-500">{new Date(post.createdAt).toLocaleDateString()}</span>
                                        </div>
                                        {user?._id === post.user._id && (
                                            <button
                                                onClick={() => handleDelete(post._id)}
                                                className="text-zinc-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>

                                    <p className="text-zinc-300 mb-3 whitespace-pre-wrap leading-relaxed">{post.content}</p>

                                    <div className="flex items-center gap-4">
                                        <button
                                            onClick={() => handleLike(post._id)}
                                            className={`flex items-center gap-1.5 text-sm transition-colors ${post.likes.includes(user?._id || '')
                                                ? 'text-primary'
                                                : 'text-zinc-500 hover:text-zinc-300'
                                                }`}
                                        >
                                            <ThumbsUp className={`w-4 h-4 ${post.likes.includes(user?._id || '') ? 'fill-current' : ''}`} />
                                            <span>{post.likes.length || 'Like'}</span>
                                        </button>

                                        <button className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300 transition-colors">
                                            <MessageSquare className="w-4 h-4" />
                                            <span>Reply</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div className="h-px bg-white/5 mt-6 ml-14" />
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default DiscussionBoard;
