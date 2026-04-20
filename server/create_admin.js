const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

require('dotenv').config();
const MONGO_URI = process.env.MONGO_URI;

const UserSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        password: { type: String, required: true },
        role: { type: String, default: 'user' },
        credits: { type: Number, default: 50 },
    },
    { timestamps: true }
);

UserSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        return next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

const User = mongoose.models.User || mongoose.model('User', UserSchema);

async function createAdmin() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to DB');

        const existingAdmin = await User.findOne({ email: 'admin@skillsync.com' });
        if (existingAdmin) {
            console.log('Admin user already exists!');
            process.exit(0);
        }

        const adminUser = new User({
            name: 'SkillSync Admin',
            email: 'admin@skillsync.com',
            password: 'adminpassword123',
            role: 'admin',
            credits: 9999,
            skillsOffered: ['Administration'],
            skillsWanted: [],
            experienceLevel: 'Expert',
        });

        await adminUser.save();
        console.log('Successfully created admin user!');
        console.log('Email: admin@skillsync.com');
        console.log('Password: adminpassword123');

        process.exit(0);
    } catch (error) {
        console.error('Error creating admin:', error);
        process.exit(1);
    }
}

createAdmin();
