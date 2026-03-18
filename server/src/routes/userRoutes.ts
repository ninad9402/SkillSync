import express from 'express';
import { getAllUsers, getUserById, uploadProfilePhoto } from '../controllers/userController';
import { protect } from '../middleware/authMiddleware';
import { uploadImage } from '../config/multerConfig';

const router = express.Router();

router.get('/', protect, getAllUsers);
router.post('/profile-photo', protect, uploadImage.single('photo'), uploadProfilePhoto);
router.get('/:id', getUserById);

export default router;
