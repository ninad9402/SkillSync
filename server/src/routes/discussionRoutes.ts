import express from 'express';
import { protect } from '../middleware/authMiddleware';
import { createPost, deletePost, getPosts, toggleLike } from '../controllers/discussionController';

const router = express.Router();

router.get('/', protect, getPosts);
router.post('/', protect, createPost);
router.put('/:id/like', protect, toggleLike);
router.delete('/:id', protect, deletePost);

export default router;
