import mongoose, { Document, Schema } from 'mongoose';

/**
 * Read-only reference to the User model from the main monolith.
 * This service does NOT write to users — it only queries for
 * recommendations, analytics, and streak lookups.
 */

export interface IUser extends Document {
  name: string;
  email: string;
  bio?: string;
  profilePhoto?: string;
  skillsOffered: string[];
  skillsWanted: string[];
  experienceLevel: 'Beginner' | 'Intermediate' | 'Expert';
  availability: string;
  averageRating: number;
  credits: number;
  role: 'user' | 'admin';
  unlockedLectures: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    bio: { type: String },
    profilePhoto: { type: String },
    skillsOffered: [{ type: String }],
    skillsWanted: [{ type: String }],
    experienceLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Expert'],
      default: 'Beginner',
    },
    availability: { type: String },
    averageRating: { type: Number, default: 0 },
    credits: { type: Number, default: 50 },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    unlockedLectures: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lecture' }],
  },
  { timestamps: true }
);

// Re-use existing collection — do not create a new one
const User = mongoose.model<IUser>('User', UserSchema);
export default User;
