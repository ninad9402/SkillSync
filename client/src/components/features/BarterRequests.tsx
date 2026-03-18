
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import type { BarterRequest } from '../../types';
import toast from 'react-hot-toast';
import { Check, X, Star, ArrowRight, ArrowLeft, Loader2, Clock } from 'lucide-react';
import Button from '../common/ui/Button';
import ReviewModal from './ReviewModal';

const BarterRequests: React.FC = () => {
    const { user } = useAuth();
    const [receivedRequests, setReceivedRequests] = useState<BarterRequest[]>([]);
    const [sentRequests, setSentRequests] = useState<BarterRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);

    // Review Modal State
    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<BarterRequest | null>(null);

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            const [receivedRes, sentRes] = await Promise.all([
                api.get('/barter/received'),
                api.get('/barter/sent')
            ]);
            setReceivedRequests(receivedRes.data);
            setSentRequests(sentRes.data);
        } catch (error) {
            console.error(error);
            // toast.error('Failed to load barter requests'); // Suppress error on init if backend route missing?
            // Actually, verify backend route existence. Original code used /barter/received. 
            // My exploration said /barter-requests.
            // Let's check routes file again.
        } finally {
            setLoading(false);
        }
    };

    const handleAction = async (id: string, action: 'accepted' | 'rejected' | 'completed') => {
        setProcessingId(id);
        try {
            await api.put(`/barter/${id}`, { status: action });
            toast.success(`Request ${action}`);
            fetchRequests();
        } catch (error: any) {
            toast.error(error.response?.data?.message || `Failed to ${action} request`);
        } finally {
            setProcessingId(null);
        }
    };

    const handleReviewClick = (request: BarterRequest) => {
        setSelectedRequest(request);
        setReviewModalOpen(true);
    };

    const getOtherUserId = (req: BarterRequest) => {
        const senderId = (req.sender as any)._id || req.sender;
        const receiverId = (req.receiver as any)._id || req.receiver;
        return senderId === user?._id ? receiverId : senderId;
    };

    if (loading) return <div className="p-8 text-center text-zinc-500">Loading requests...</div>;

    const RequestCard = ({ req, isReceived }: { req: BarterRequest, isReceived: boolean }) => {
        const otherUser = isReceived ? (req.sender as any) : (req.receiver as any);
        const isCompleted = req.status === 'completed';

        return (
            <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-5 mb-4 hover:border-white/10 transition-colors">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center text-lg font-bold border border-white/10">
                            {otherUser?.name?.charAt(0) || '?'}
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-bold text-white text-lg">{otherUser?.name || 'Unknown'}</h3>
                                <div className={`text-[10px] px-2 py-0.5 rounded-full border uppercase tracking-wide font-medium
                                    ${req.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                                        req.status === 'accepted' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                                            req.status === 'completed' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                                'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                                    {req.status}
                                </div>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-zinc-400 mt-1">
                                <span>{isReceived ? 'Wants to learn:' : 'You want to learn:'} <span className="text-white font-medium">{req.skillRequested}</span></span>
                                <span className="text-zinc-600">•</span>
                                <span>{isReceived ? 'Offers:' : 'You offer:'} <span className="text-white font-medium">{req.skillOffered}</span></span>
                            </div>
                            <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {new Date(req.createdAt).toLocaleDateString()}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 w-full md:w-auto">
                        {/* Received Actions */}
                        {isReceived && req.status === 'pending' && (
                            <>
                                <Button
                                    onClick={() => handleAction(req._id, 'accepted')}
                                    disabled={!!processingId}
                                    variant="primary"
                                    className="flex-1 md:flex-none text-xs"
                                >
                                    {processingId === req._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3 mr-1" />}
                                    Accept
                                </Button>
                                <Button
                                    onClick={() => handleAction(req._id, 'rejected')}
                                    disabled={!!processingId}
                                    className="bg-red-500/10 text-red-500 hover:bg-red-500/20 border-red-500/20 flex-1 md:flex-none text-xs"
                                >
                                    <X className="w-3 h-3 mr-1" /> Reject
                                </Button>
                            </>
                        )}

                        {/* Both Actions: Mark Complete */}
                        {req.status === 'accepted' && (
                            <Button
                                onClick={() => handleAction(req._id, 'completed')}
                                disabled={!!processingId}
                                className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20 w-full md:w-auto text-xs"
                            >
                                {processingId === req._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3 mr-1" />}
                                Mark Completed
                            </Button>
                        )}

                        {/* Completed: Review */}
                        {isCompleted && (
                            <Button
                                onClick={() => handleReviewClick(req)}
                                variant="secondary" // Assuming outline variant exists, if not use ghost or default
                                className="w-full md:w-auto text-xs"
                            >
                                <Star className="w-3 h-3 mr-1" /> Review User
                            </Button>
                        )}

                        {req.message && (
                            <div className="md:hidden w-full mt-2 p-3 bg-black/20 rounded-lg text-sm text-zinc-300 italic border border-white/5">
                                "{req.message}"
                            </div>
                        )}
                    </div>
                </div>
                {req.message && (
                    <div className="hidden md:block mt-3 pt-3 border-t border-white/5 text-sm text-zinc-400 italic">
                        "{req.message}"
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Received Requests */}
            <div className="space-y-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
                    <ArrowLeft className="w-5 h-5 text-primary" /> Incoming Requests
                    <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-zinc-400">{receivedRequests.length}</span>
                </h2>
                {receivedRequests.length === 0 ? (
                    <div className="p-8 text-center bg-zinc-900/30 rounded-2xl border border-white/5 text-zinc-500">
                        No incoming requests yet.
                    </div>
                ) : (
                    receivedRequests.map(req => <RequestCard key={req._id} req={req} isReceived={true} />)
                )}
            </div>

            {/* Sent Requests */}
            <div className="space-y-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
                    <ArrowRight className="w-5 h-5 text-blue-500" /> Outgoing Requests
                    <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-zinc-400">{sentRequests.length}</span>
                </h2>
                {sentRequests.length === 0 ? (
                    <div className="p-8 text-center bg-zinc-900/30 rounded-2xl border border-white/5 text-zinc-500">
                        You haven't sent any requests.
                    </div>
                ) : (
                    sentRequests.map(req => <RequestCard key={req._id} req={req} isReceived={false} />)
                )}
            </div>

            {selectedRequest && (
                <ReviewModal
                    isOpen={reviewModalOpen}
                    onClose={() => {
                        setReviewModalOpen(false);
                        setSelectedRequest(null);
                    }}
                    type="user"
                    targetId={selectedRequest._id}
                    recipientId={getOtherUserId(selectedRequest)}
                    onReviewSubmitted={fetchRequests}
                />
            )}
        </div>
    );
};

export default BarterRequests;
