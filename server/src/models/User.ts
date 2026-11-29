import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
    name: string;
    email: string;
    password?: string;
    bio?: string;
    profilePhoto?: string;
    skillsOffered: string[];
    skillsWanted: string[];
    experienceLevel: 'Beginner' | 'Intermediate' | 'Expert';
    availability: string; // e.g., "10 hrs/week"
    averageRating: number;
    credits: number;
    role: 'user' | 'admin';
    authProvider: 'local' | 'google' | 'microsoft' | 'linkedin';
    providerId?: string;
    unlockedLectures: string[]; // Array of Lecture IDs
    matchPassword: (enteredPassword: string) => Promise<boolean>;
}

const UserSchema: Schema = new Schema(
    {
        name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        password: { type: String, required: false },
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
        credits: { type: Number, default: 50 }, // Give 50 starting credits
        role: {
            type: String,
            enum: ['user', 'admin'],
            default: 'user',
        },
        authProvider: {
            type: String,
            enum: ['local', 'google', 'microsoft', 'linkedin'],
            default: 'local',
        },
        providerId: { type: String },
        unlockedLectures: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lecture' }],
    },
    { timestamps: true }
);

// Encrypt password before saving
UserSchema.pre('save', async function () {
    const user = this as unknown as IUser;
    if (!user.isModified('password') || !user.password) {
        return;
    }
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
});

// Match user entered password to hashed password in database
UserSchema.methods.matchPassword = async function (enteredPassword: string) {
    if (!this.password) return false;
    return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model<IUser>('User', UserSchema);
export default User;
