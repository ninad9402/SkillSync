import { useState, useEffect } from 'react';
import api, { getUserProgress, getProgressSummary } from '../services/api';
import type { Lecture, Transaction, ProgressSummary } from '../types';
import toast from 'react-hot-toast';

export const useDashboardData = () => {
    const [myUploads, setMyUploads] = useState<Lecture[]>([]);
    const [myLearning, setMyLearning] = useState<Lecture[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [continueWatching, setContinueWatching] = useState<any[]>([]);
    const [recommended, setRecommended] = useState<Lecture[]>([]);
    const [progressSummary, setProgressSummary] = useState<ProgressSummary | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            setLoading(true);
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
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    return {
        myUploads,
        myLearning,
        transactions,
        continueWatching,
        recommended,
        progressSummary,
        loading
    };
};
