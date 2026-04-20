import { Request, Response } from 'express';
import User from '../models/User';
import fs from 'fs';
import cloudinary from '../config/cloudinaryConfig';

// @desc    Get all users
// @route   GET /api/users
// @access  Public
export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
    try {
        const users = await User.find({}).select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Public
export const getUserById = async (req: Request, res: Response): Promise<void> => {
    try {
        const user = await User.findById(req.params.id).select('-password -email');

        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Upload profile photo
// @route   POST /api/users/profile-photo
// @access  Private
export const uploadProfilePhoto = async (req: Request, res: Response): Promise<void> => {
    try {
        if (!req.file) {
            res.status(400).json({ message: 'Please upload an image file' });
            return;
        }

        const user = await User.findById(req.user._id);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const result = await cloudinary.uploader.upload(req.file.path, {
            folder: "skillsync/profiles"
        });

        user.profilePhoto = result.secure_url;
        await user.save();

        fs.unlink(req.file.path, (err) => {
            if (err) console.error("Error deleting local profile file:", err);
        });

        res.json({
            message: 'Profile photo updated successfully',
            profilePhoto: user.profilePhoto,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error uploading profile photo' });
    }
};
