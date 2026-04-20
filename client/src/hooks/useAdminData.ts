import { useState, useEffect } from 'react';
import api from '../services/api';
import type { Lecture, User } from '../types';
import toast from 'react-hot-toast';

export const useAdminData = () => {
    const [lectures, setLectures] = useState<Lecture[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchPendingLectures = async () => {
            try {
                const { data } = await api.get('/lectures/pending');
                setLectures(data);
            } catch (error) {
                console.error(error);
                toast.error('Failed to load pending lectures');
            }
        };

        const fetchUsers = async () => {
            try {
                const { data } = await api.get('/users');
                setUsers(data);
            } catch (error) {
                console.error(error);
                toast.error('Failed to load users');
            }
        };

        const init = async () => {
            setLoading(true);
            await Promise.all([fetchPendingLectures(), fetchUsers()]);
            setLoading(false);
        };

        init();
    }, []);

    const handleApprove = async (id: string) => {
        try {
            await api.put(`/lectures/${id}/approve`);
            toast.success('Lecture approved!');
            setLectures(prev => prev.filter(l => l._id !== id));
        } catch (error) {
            toast.error('Failed to approve lecture');
        }
    };

    const handleReject = async (id: string) => {
        try {
            await api.put(`/lectures/${id}/reject`);
            toast.success('Lecture rejected!');
            setLectures(prev => prev.filter(l => l._id !== id));
        } catch (error) {
            toast.error('Failed to reject lecture');
        }
    };

    return {
        lectures,
        users,
        loading,
        handleApprove,
        handleReject
    };
};
