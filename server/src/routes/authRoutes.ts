import express from 'express';
import {
    registerUser,
    authUser,
    getUserProfile,
} from '../controllers/authController';
import { protect } from '../middleware/authMiddleware';
import oauthRoutes from './oauthRoutes';

const router = express.Router();

router.use('/oauth', oauthRoutes);
router.post('/register', registerUser);
router.post('/login', authUser);
router.get('/profile', protect, getUserProfile);

export default router;
