import { Request, Response } from 'express';
import Discussion from '../models/Discussion';

// Get posts (supports pagination & filtering by lecture)
export const getPosts = async (req: Request, res: Response) => {
    try {
        const { lectureId, parentId, page = 1, limit = 10 } = req.query;

        const query: any = {};

        // Filter by lecture (or global if not provided, though typically we might want separate endpoints or explicit "global" flag)
        // For now: if lectureId is provided, filter by it. If explicit 'global' param, filter { lecture: null }.
        if (lectureId) {
            query.lecture = lectureId;
        } else if (req.query.global === 'true') {
            query.lecture = null;
        }

        // Filter by parent (for replies vs top-level)
        if (parentId) {
            query.parent = parentId;
        } else {
            query.parent = null; // Default to top-level posts
        }

        const posts = await Discussion.find(query)
            .populate('user', 'name profilePhoto role') // Populate author info
            .populate({ path: 'parent', select: 'user' }) // Populate parent author for "replying to" context
            .sort({ createdAt: -1 })
            .skip((Number(page) - 1) * Number(limit))
            .limit(Number(limit))
            .populate('replyCount'); // Virtual

        const total = await Discussion.countDocuments(query);

        res.json({
            posts,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total
            }
        });
    } catch (error) {
        console.error('Get Posts Error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Create a post
export const createPost = async (req: Request, res: Response) => {
    try {
        const { content, lectureId, parentId } = req.body;

        if (!content) {
            res.status(400).json({ message: 'Content is required' });
            return;
        }

        const newPost = await Discussion.create({
            user: req.user._id,
            content,
            lecture: lectureId || null,
            parent: parentId || null
        });

        const populatedPost = await Discussion.findById(newPost._id).populate('user', 'name profilePhoto role');

        res.status(201).json(populatedPost);
    } catch (error) {
        console.error('Create Post Error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Like/Unlike a post
export const toggleLike = async (req: Request, res: Response) => {
    try {
        const post = await Discussion.findById(req.params.id);
        if (!post) {
            res.status(404).json({ message: 'Post not found' });
            return;
        }

        const userId = req.user._id;
        const index = post.likes.indexOf(userId);

        if (index === -1) {
            post.likes.push(userId);
        } else {
            post.likes.splice(index, 1);
        }

        await post.save();
        res.json(post.likes);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

// Delete a post
export const deletePost = async (req: Request, res: Response) => {
    try {
        const post = await Discussion.findById(req.params.id);
        if (!post) {
            res.status(404).json({ message: 'Post not found' });
            return;
        }

        // Only author or admin can delete
        if (post.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            res.status(403).json({ message: 'Unauthorized' });
            return;
        }

        await post.deleteOne();
        res.json({ message: 'Post deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};
