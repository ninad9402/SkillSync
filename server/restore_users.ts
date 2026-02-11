
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User';
import bcrypt from 'bcryptjs';

dotenv.config();

const restoreUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI as string);
        console.log('MongoDB Connected');

        // Clear existing test users to avoid duplicates
        await User.deleteMany({ email: { $in: ['alice@test.com', 'bob@test.com'] } });
        console.log('Cleared existing test users');

        const salt = await bcrypt.genSalt(10);
        const password = await bcrypt.hash('password123', salt);

        const users = [
            {
                name: 'Alice Developer',
                email: 'alice@test.com',
                password,
                skillsOffered: ['React', 'TypeScript', 'Node.js'],
                skillsWanted: ['Guitar', 'Spanish'],
                experienceLevel: 'Expert',
                credits: 100,
                profilePhoto: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alice'
            },
            {
                name: 'Bob Musician',
                email: 'bob@test.com',
                password,
                skillsOffered: ['Guitar', 'Piano', 'Composition'],
                skillsWanted: ['React', 'Web Development'],
                experienceLevel: 'Intermediate',
                credits: 50,
                profilePhoto: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bob'
            }
        ];

        await User.create(users);
        console.log('Test users Alice and Bob created successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding users:', error);
        process.exit(1);
    }
};

restoreUsers();
