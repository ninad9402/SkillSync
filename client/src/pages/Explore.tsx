import React, { useEffect, useState } from 'react';
import api from '../services/api';
import type { User } from '../types';
import { Search, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import BarterRequestModal from '../components/features/BarterRequestModal';

const Explore: React.FC = () => {
    // In a real app, we would have a dedicated endpoint for listing all users
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Modal State
    const [selectedUserForBarter, setSelectedUserForBarter] = useState<User | null>(null);
    const { user: currentUser } = useAuth();

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users');
            setUsers(res.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const filteredUsers = users.filter(u =>
        u._id !== currentUser?._id &&
        (u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            u.skillsOffered.some(s => s.toLowerCase().includes(searchTerm.toLowerCase())))
    );

    return (
        <div className="min-h-screen pt-4 pb-12 px-4 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                <h1 className="text-3xl font-bold">Explore Skills</h1>
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Search by name or skill..."
                        className="input-field pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {loading ? (
                <div className="text-center p-8">Loading...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredUsers.map((u) => (
                        <div key={u._id} className="card hover:border-primary/50 transition-colors">
                            <div className="flex items-center gap-4 mb-4">
                                <Link to={`/profile/${u._id}`} className="flex items-center gap-4 hover:opacity-80 transition-opacity">
                                    <div className="w-12 h-12 rounded-full bg-slate-700 flex items-center justify-center text-xl font-bold">
                                        {u.profilePhoto ? <img src={u.profilePhoto} className="w-12 h-12 rounded-full" /> : u.name.charAt(0)}
                                    </div>
                                    <div>
                                        <h3 className="font-bold">{u.name}</h3>
                                        <p className="text-sm text-gray-400">{u.experienceLevel}</p>
                                    </div>
                                </Link>
                            </div>

                            <div className="mb-4">
                                <p className="text-sm text-gray-400 mb-1">Offers:</p>
                                <div className="flex flex-wrap gap-2">
                                    {u.skillsOffered.map(skill => (
                                        <span key={skill} className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded text-xs border border-blue-500/30">
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="mb-6">
                                <p className="text-sm text-gray-400 mb-1">Wants:</p>
                                <div className="flex flex-wrap gap-2">
                                    {u.skillsWanted.map(skill => (
                                        <span key={skill} className="px-2 py-1 bg-purple-500/20 text-purple-300 rounded text-xs border border-purple-500/30">
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <button
                                onClick={() => setSelectedUserForBarter(u)}
                                className="w-full btn-secondary flex items-center justify-center gap-2"
                            >
                                <Send className="w-4 h-4" /> Request Barter
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Barter Modal */}
            {selectedUserForBarter && (
                <BarterRequestModal
                    isOpen={!!selectedUserForBarter}
                    onClose={() => setSelectedUserForBarter(null)}
                    targetUser={selectedUserForBarter}
                />
            )}
        </div>
    );
};

export default Explore;
