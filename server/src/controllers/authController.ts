import { Request, Response } from 'express';
import User from '../models/User';
import generateToken from '../utils/generateToken';

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req: Request, res: Response): Promise<void> => {
    const { name, email, password, skillsOffered, skillsWanted, experienceLevel, availability } = req.body;

    const userExists = await User.findOne({ email });

    if (userExists) {
        res.status(400).json({ message: 'User already exists' });
        return;
    }

    const user = await User.create({
        name,
        email,
        password,
        skillsOffered: skillsOffered || [],
        skillsWanted: skillsWanted || [],
        experienceLevel: experienceLevel || 'Beginner',
        availability,
    });

    if (user) {
        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            experienceLevel: user.experienceLevel,
            availability: user.availability,
            credits: user.credits,
            role: user.role,
            unlockedLectures: user.unlockedLectures,
            token: generateToken(user._id.toString()),
        });
    } else {
        res.status(400).json({ message: 'Invalid user data' });
    }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const authUser = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            experienceLevel: user.experienceLevel,
            availability: user.availability,
            credits: user.credits,
            role: user.role,
            unlockedLectures: user.unlockedLectures,
            token: generateToken(user._id.toString()),
        });
    } else {
        res.status(401).json({ message: 'Invalid email or password' });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req: Request, res: Response): Promise<void> => {
    const user = await User.findById(req.user._id);

    if (user) {
        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            profilePhoto: user.profilePhoto,
            authProvider: user.authProvider,
            skillsOffered: user.skillsOffered,
            skillsWanted: user.skillsWanted,
            experienceLevel: user.experienceLevel,
            credits: user.credits,
            role: user.role,
            unlockedLectures: user.unlockedLectures,
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};
