import React, { useState, useEffect, useRef } from 'react';
import { Bell, CheckCheck, Sparkles, MessageSquare, BookOpen, Coins, ArrowRightLeft } from 'lucide-react';
import axios from 'axios';

interface NotificationItem {
    _id: string;
    type: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
}

const NOTIFICATION_API_BASE = import.meta.env.VITE_NOTIFICATION_API_URL || 'http://localhost:5001/api';

export const NotificationBell: React.FC = () => {
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState<number>(0);
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const getAuthHeaders = () => {
        const token = localStorage.getItem('token');
        return token ? { Authorization: `Bearer ${token}` } : {};
    };

    const fetchUnreadCount = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;
            const res = await axios.get(`${NOTIFICATION_API_BASE}/notifications/unread-count`, {
                headers: getAuthHeaders()
            });
            setUnreadCount(res.data.unreadCount || 0);
        } catch {
            // Silently fail if service unavailable
        }
    };

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`${NOTIFICATION_API_BASE}/notifications?limit=10`, {
                headers: getAuthHeaders()
            });
            setNotifications(res.data.notifications || []);
            setUnreadCount(res.data.unreadCount ?? (res.data.notifications?.filter((n: NotificationItem) => !n.isRead).length || 0));
        } catch (error) {
            console.error('Failed to fetch notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        try {
            await axios.put(`${NOTIFICATION_API_BASE}/notifications/${id}/read`, {}, {
                headers: getAuthHeaders()
            });
            setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Failed to mark read:', error);
        }
    };

    const markAllAsRead = async () => {
        try {
            await axios.put(`${NOTIFICATION_API_BASE}/notifications/read-all`, {}, {
                headers: getAuthHeaders()
            });
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Failed to mark all read:', error);
        }
    };

    // Poll unread count periodically
    useEffect(() => {
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 15000);
        return () => clearInterval(interval);
    }, []);

    // When dropdown opens, load notifications
    useEffect(() => {
        if (isOpen) {
            fetchNotifications();
        }
    }, [isOpen]);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const getIconForType = (type: string) => {
        switch (type) {
            case 'barter_request':
            case 'barter_accepted':
            case 'barter_rejected':
            case 'barter_completed':
                return <ArrowRightLeft className="w-4 h-4 text-amber-400" />;
            case 'lecture_approved':
            case 'lecture_rejected':
                return <BookOpen className="w-4 h-4 text-blue-400" />;
            case 'credit_earned':
            case 'credit_spent':
                return <Coins className="w-4 h-4 text-yellow-400" />;
            case 'new_discussion_reply':
                return <MessageSquare className="w-4 h-4 text-purple-400" />;
            default:
                return <Sparkles className="w-4 h-4 text-emerald-400" />;
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Bell Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 rounded-full text-zinc-300 hover:text-white hover:bg-zinc-800/60 transition-all border border-white/5 active:scale-95"
                title="Notifications (Microservice Port 5001)"
            >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-r from-amber-500 to-rose-600 text-[10px] font-bold text-white shadow-lg shadow-rose-500/50 animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown Card */}
            {isOpen && (
                <div className="absolute right-0 mt-3 w-80 md:w-96 rounded-2xl bg-zinc-950/95 backdrop-blur-xl border border-white/10 shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-zinc-900/50">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-white">Notifications</h3>
                            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                Port 5001
                            </span>
                        </div>
                        {unreadCount > 0 && (
                            <button
                                onClick={markAllAsRead}
                                className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
                            >
                                <CheckCheck className="w-3.5 h-3.5" />
                                Mark all read
                            </button>
                        )}
                    </div>

                    {/* Content List */}
                    <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                        {loading && notifications.length === 0 ? (
                            <div className="p-8 text-center text-xs text-zinc-500">
                                Loading notifications from microservice...
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="p-8 text-center text-zinc-500 text-xs">
                                <Bell className="w-8 h-8 mx-auto mb-2 text-zinc-600 opacity-50" />
                                No notifications yet!
                            </div>
                        ) : (
                            notifications.map((notif) => (
                                <div
                                    key={notif._id}
                                    onClick={(e) => !notif.isRead && markAsRead(notif._id, e)}
                                    className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer hover:bg-white/5 ${
                                        !notif.isRead ? 'bg-amber-500/5' : ''
                                    }`}
                                >
                                    <div className="p-2 rounded-xl bg-zinc-900 border border-white/5 shrink-0 mt-0.5">
                                        {getIconForType(notif.type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className={`text-xs font-semibold truncate ${!notif.isRead ? 'text-white' : 'text-zinc-400'}`}>
                                                {notif.title}
                                            </p>
                                            {!notif.isRead && (
                                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                                            )}
                                        </div>
                                        <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                                            {notif.message}
                                        </p>
                                        <span className="text-[10px] text-zinc-500 mt-1 block">
                                            {new Date(notif.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-4 py-2 border-t border-white/5 bg-zinc-900/30 text-center">
                        <span className="text-[10px] text-zinc-500 font-mono">
                            Powered by Notification Microservice
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
};
