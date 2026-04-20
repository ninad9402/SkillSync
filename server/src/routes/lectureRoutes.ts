import express from 'express';
import { protect, admin } from '../middleware/authMiddleware';
import { uploadVideo } from '../config/multerConfig';
import {
    uploadLecture,
    getMyLectures,
    getUnlockedLectures,
    getApprovedLectures,
    getPendingLectures,
    approveLecture,
    rejectLecture,
    unlockLecture,
    streamLecture,
    createReview,
    getLectureReviews,
    generateAIContent,
    getRecommendedLectures,
    getLectureById,
    incrementLectureView
} from '../controllers/lectureController';
import {
    getLectureNotes,
    createLectureNote,
    updateLectureNote,
    deleteLectureNote
} from '../controllers/noteController';

const router = express.Router();

router.post('/upload', protect, uploadVideo.single('video'), uploadLecture);
router.get('/my', protect, getMyLectures);
router.get('/unlocked', protect, getUnlockedLectures);
router.get('/recommended', protect, getRecommendedLectures); // Add route here
router.get('/', protect, getApprovedLectures);
router.get('/pending', protect, admin, getPendingLectures);
router.put('/:id/approve', protect, admin, approveLecture);
router.put('/:id/reject', protect, admin, rejectLecture);
router.post('/:id/unlock', protect, unlockLecture);
router.get('/:id/stream', protect, streamLecture);
router.get('/:id', protect, getLectureById);
router.post('/:id/view', protect, incrementLectureView);
router.post('/:id/review', protect, createReview);
router.get('/:id/reviews', protect, getLectureReviews);

router.post('/:id/ai-generate', protect, generateAIContent);

// Lecture notes (per user)
router.get('/:id/notes', protect, getLectureNotes);
router.post('/:id/notes', protect, createLectureNote);
router.put('/:id/notes/:noteId', protect, updateLectureNote);
router.delete('/:id/notes/:noteId', protect, deleteLectureNote);

export default router;
