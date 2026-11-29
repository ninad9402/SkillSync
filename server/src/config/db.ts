import mongoose from 'mongoose';

let isConnected = false;

const connectDB = async () => {
    if (isConnected || mongoose.connection.readyState === 1) {
        return;
    }

    try {
        const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/skill-barter';
        const conn = await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 8000,
        });
        isConnected = true;
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`MongoDB Connection Error: ${(error as Error).message}`);
        if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
            process.exit(1);
        }
        throw error;
    }
};

export default connectDB;
