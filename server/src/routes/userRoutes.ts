import express from 'express';
import { getAllUsers, getUserById } from '../controllers/userController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.get('/', protect, getAllUsers);
router.get('/:id', getUserById);

export default router;
