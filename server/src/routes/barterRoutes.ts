import express from 'express';
import {
    sendBarterRequest,
    getReceivedRequests,
    getSentRequests,
    updateRequestStatus,
} from '../controllers/barterController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.post('/', protect, sendBarterRequest);
router.get('/received', protect, getReceivedRequests);
router.get('/sent', protect, getSentRequests);
router.put('/:id', protect, updateRequestStatus);

export default router;
