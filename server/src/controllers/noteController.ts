import { Request, Response } from 'express';
import LectureNote from '../models/LectureNote';
import mongoose from 'mongoose';

// @desc    Get notes for a lecture (current user)
// @route   GET /api/lectures/:id/notes
// @access  Private
export const getLectureNotes = async (req: Request, res: Response) => {
    try {
        const lectureId = req.params.id as string;
        const userId = req.user._id;
        const { q, highlights } = req.query;

        if (!mongoose.Types.ObjectId.isValid(lectureId)) {
            res.status(400).json({ message: 'Invalid lecture ID' });
            return;
        }

        const query: any = { lecture: lectureId, user: userId };
        if (highlights === 'true') {
            query.isHighlight = true;
        }
        if (q) {
            query.text = { $regex: q, $options: 'i' };
        }

        const notes = await LectureNote.find(query).sort({ timestampSeconds: 1, createdAt: -1 });
        res.json(notes);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching notes' });
    }
};

// @desc    Create a note for a lecture
// @route   POST /api/lectures/:id/notes
// @access  Private
export const createLectureNote = async (req: Request, res: Response) => {
    try {
        const lectureId = req.params.id;
        const userId = req.user._id;
        const { text, timestampSeconds, isHighlight } = req.body;

        if (!text || typeof timestampSeconds !== 'number') {
            res.status(400).json({ message: 'Text and timestampSeconds are required' });
            return;
        }

        const note = await LectureNote.create({
            lecture: lectureId,
            user: userId,
            text,
            timestampSeconds,
            isHighlight: !!isHighlight
        });

        res.status(201).json(note);
    } catch (error) {
        res.status(500).json({ message: 'Server error creating note' });
    }
};

// @desc    Update a note
// @route   PUT /api/lectures/:id/notes/:noteId
// @access  Private
export const updateLectureNote = async (req: Request, res: Response) => {
    try {
        const { id: lectureId, noteId } = req.params;
        const userId = req.user._id;
        const { text, timestampSeconds, isHighlight } = req.body;

        const note = await LectureNote.findOne({ _id: noteId, lecture: lectureId, user: userId });
        if (!note) {
            res.status(404).json({ message: 'Note not found' });
            return;
        }

        if (typeof text === 'string') note.text = text;
        if (typeof timestampSeconds === 'number') note.timestampSeconds = timestampSeconds;
        if (typeof isHighlight === 'boolean') note.isHighlight = isHighlight;

        await note.save();
        res.json(note);
    } catch (error) {
        res.status(500).json({ message: 'Server error updating note' });
    }
};

// @desc    Delete a note
// @route   DELETE /api/lectures/:id/notes/:noteId
// @access  Private
export const deleteLectureNote = async (req: Request, res: Response) => {
    try {
        const { id: lectureId, noteId } = req.params;
        const userId = req.user._id;

        const note = await LectureNote.findOne({ _id: noteId, lecture: lectureId, user: userId });
        if (!note) {
            res.status(404).json({ message: 'Note not found' });
            return;
        }

        await note.deleteOne();
        res.json({ message: 'Note deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error deleting note' });
    }
};
