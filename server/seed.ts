
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User';
import Lecture from './src/models/Lecture';
import bcrypt from 'bcryptjs';

dotenv.config();

const seed = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/skill-barter');
        console.log('Connected to DB');

        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('password123', salt);

        let user = await User.findOne({ email: 'test@example.com' });
        if (!user) {
            user = await User.create({
                name: 'Test User',
                email: 'test@example.com',
                password: hashedPassword,
                credits: 100,
                role: 'user',
                skillsOffered: ['Coding'],
                skillsWanted: ['Design'],
                experienceLevel: 'Intermediate'
            });
            console.log('User created');
        } else {
            console.log('User already exists, updating credits');
            user.credits = 100;
            await user.save();
        }

        // Create Test Lecture
        let lecture = await Lecture.findOne({ title: 'Intro to AI Testing' });
        if (!lecture) {
            lecture = await Lecture.create({
                title: 'Intro to AI Testing',
                subject: 'Computer Science',
                videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4', // Public dummy video
                durationHours: 1,
                creditCost: 10,
                creditReward: 5, // Added missing required field
                uploader: user._id,
                status: 'approved',
                averageRating: 5,
                reviewsCount: 1
            });
            console.log('Lecture created');
        } else {
            console.log('Lecture exists');
        }

        console.log('Seeding done');
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

seed();
