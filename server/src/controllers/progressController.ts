import { Request, Response } from 'express';
import LectureProgress from '../models/LectureProgress';
import Lecture from '../models/Lecture';
import mongoose from 'mongoose';

// @desc    Update lecture progress
// @route   POST /api/progress
// @access  Private
export const updateProgress = async (req: Request, res: Response): Promise<void> => {
    try {
        const { lectureId, watchedSeconds, isCompleted } = req.body;
        const userId = (req as any).user._id;

        if (!mongoose.Types.ObjectId.isValid(lectureId)) {
            res.status(400).json({ message: 'Invalid lecture ID' });
            return;
        }

        let progress = await LectureProgress.findOne({ user: userId, lecture: lectureId });

        if (progress) {
            progress.watchedSeconds = watchedSeconds;
            if (isCompleted) {
                progress.isCompleted = true;
            }
            progress.lastWatched = new Date();
            await progress.save();
        } else {
            progress = await LectureProgress.create({
                user: userId,
                lecture: lectureId,
                watchedSeconds,
                isCompleted: isCompleted || false,
                lastWatched: new Date()
            });
        }

        res.status(200).json(progress);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get progress for specific lecture
// @route   GET /api/progress/:lectureId
// @access  Private
export const getProgress = async (req: Request, res: Response): Promise<void> => {
    try {
        const { lectureId } = req.params;
        const userId = (req as any).user._id;

        const progress = await LectureProgress.findOne({ user: userId, lecture: lectureId });

        if (progress) {
            res.json(progress);
        } else {
            // Return empty progress if none exists
            res.json({ watchedSeconds: 0, isCompleted: false });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all progress for a user (for dashboard)
// @route   GET /api/progress
// @access  Private
export const getUserProgress = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req as any).user._id;
        const { limit } = req.query;

        const progress = await LectureProgress.find({ user: userId })
            .sort({ lastWatched: -1 })
            .populate('lecture', 'title durationHours videoUrl uploader subject creditCost averageRating') // Populate necessary lecture fields for dashboard card
            .limit(limit ? Number(limit) : 10); // Limit to recent 10 by default

        res.json(progress);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get learning analytics summary
// @route   GET /api/progress/summary
// @access  Private
export const getProgressSummary = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req as any).user._id;

        const progress = await LectureProgress.find({ user: userId })
            .populate('lecture', 'durationHours subject title');

        const totalWatchedSeconds = progress.reduce((acc, p) => acc + (p.watchedSeconds || 0), 0);
        const completedCount = progress.filter(p => p.isCompleted).length;
        const inProgressCount = progress.filter(p => !p.isCompleted && (p.watchedSeconds || 0) > 0).length;

        let avgCompletion = 0;
        const subjectTotals: Record<string, number> = {};
        let lastWatched: Date | null = null;

        progress.forEach(p => {
            const lecture: any = p.lecture;
            const durationSeconds = lecture?.durationHours ? lecture.durationHours * 3600 : 0;
            if (durationSeconds > 0) {
                avgCompletion += Math.min((p.watchedSeconds || 0) / durationSeconds, 1);
            }

            const subject = lecture?.subject || 'Other';
            subjectTotals[subject] = (subjectTotals[subject] || 0) + (p.watchedSeconds || 0);

            if (!lastWatched || p.lastWatched > lastWatched) {
                lastWatched = p.lastWatched;
            }
        });

        avgCompletion = progress.length > 0 ? avgCompletion / progress.length : 0;

        const topSubjects = Object.entries(subjectTotals)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([subject, seconds]) => ({
                subject,
                hours: Number((seconds / 3600).toFixed(1))
            }));

        res.json({
            totalWatchedSeconds,
            totalWatchedHours: Number((totalWatchedSeconds / 3600).toFixed(1)),
            completedCount,
            inProgressCount,
            avgCompletion,
            topSubjects,
            lastWatched
        });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};
