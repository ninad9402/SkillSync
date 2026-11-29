import mongoose from 'mongoose';

/**
 * Connect to MongoDB.
 * Uses the same database as the main SkillSync server by default,
 * but can be pointed at a separate DB via MONGODB_URI.
 */
const connectDB = async (): Promise<void> => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/skill-barter';
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${(error as Error).message}`);
    // Don't kill process immediately to allow server health check or retry
  }
};

export default connectDB;
