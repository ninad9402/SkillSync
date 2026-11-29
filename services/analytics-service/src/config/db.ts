import mongoose from 'mongoose';

/**
 * Connect to MongoDB — reads from the same database as the main monolith.
 * This service uses read-only references to shared collections and owns
 * only the LearningStreak collection.
 */
const connectDB = async (): Promise<void> => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/skill-barter';
    const conn = await mongoose.connect(uri);
    console.log(`[Analytics Service] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[Analytics Service] MongoDB connection error: ${(error as Error).message}`);
  }
};

export default connectDB;
