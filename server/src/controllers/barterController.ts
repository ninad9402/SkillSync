import { Request, Response } from 'express';
import BarterRequest from '../models/BarterRequest';
import User from '../models/User';
import {
    notifyBarterRequest,
    notifyBarterAccepted,
    notifyBarterRejected,
    notifyBarterCompleted
} from '../services/notificationClient';

// @desc    Send a barter request
// @route   POST /api/barter
// @access  Private
export const sendBarterRequest = async (req: Request, res: Response): Promise<void> => {
    const { receiverId, skillOffered, skillRequested, message } = req.body;

    if (req.user._id.toString() === receiverId) {
        res.status(400).json({ message: 'You cannot send a request to yourself' });
        return;
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
        res.status(404).json({ message: 'User not found' });
        return;
    }

    const request = await BarterRequest.create({
        sender: req.user._id,
        receiver: receiverId,
        skillOffered,
        skillRequested,
        message,
    });

    // Notify receiver via Notification Microservice (asynchronous)
    notifyBarterRequest(
        req.user._id.toString(),
        receiverId,
        request._id.toString(),
        skillOffered,
        skillRequested
    );

    res.status(201).json(request);
};

export const getReceivedRequests = async (req: Request, res: Response): Promise<void> => {
    const requests = await BarterRequest.find({ receiver: req.user._id })
        .populate('sender', 'name email profilePhoto')
        .sort({ createdAt: -1 });
    res.json(requests);
};

export const getSentRequests = async (req: Request, res: Response): Promise<void> => {
    const requests = await BarterRequest.find({ sender: req.user._id })
        .populate('receiver', 'name email profilePhoto')
        .sort({ createdAt: -1 });
    res.json(requests);
};

export const updateRequestStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { status } = req.body; // accepted, rejected, completed

        const request = await BarterRequest.findById(req.params.id);

        if (!request) {
            res.status(404).json({ message: 'Request not found' });
            return;
        }

        // Only receiver can accept/reject
        if (request.receiver.toString() !== req.user._id.toString() && request.sender.toString() !== req.user._id.toString()) {
            res.status(401).json({ message: 'Not authorized' });
            return;
        }

        // Example logic: Only receiver can accept/reject. Sender/Receiver can mark completed?
        // Let's assume receiver needs to accept/reject.
        if (status === 'accepted' || status === 'rejected') {
            if (request.receiver.toString() !== req.user._id.toString()) {
                res.status(401).json({ message: 'Not authorized to update status' });
                return;
            }
        }

        request.status = status;
        await request.save();

        // Trigger notification based on updated status
        if (status === 'accepted') {
            notifyBarterAccepted(req.user._id.toString(), request.sender.toString(), request._id.toString());
        } else if (status === 'rejected') {
            notifyBarterRejected(req.user._id.toString(), request.sender.toString(), request._id.toString());
        } else if (status === 'completed') {
            const otherParty = request.sender.toString() === req.user._id.toString() 
                ? request.receiver.toString() 
                : request.sender.toString();
            notifyBarterCompleted(req.user._id.toString(), otherParty, request._id.toString());
        }

        res.json(request);
    } catch (error) {
        console.error('Update Request Error:', error);
        res.status(500).json({ message: 'Server error while updating request' });
    }
};
