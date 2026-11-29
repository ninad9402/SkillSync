import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import express from 'express';
import cors from 'cors';
import connectDB from './config/db';
import authRoutes from './routes/authRoutes';
import barterRoutes from './routes/barterRoutes';
import reviewRoutes from './routes/reviewRoutes';
import userRoutes from './routes/userRoutes';
import lectureRoutes from './routes/lectureRoutes';
import paymentRoutes from './routes/paymentRoutes';
import progressRoutes from './routes/progressRoutes';
import transactionRoutes from './routes/transactionRoutes';
import discussionRoutes from './routes/discussionRoutes';

// Connect to Database
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Ensure database connection before handling requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err: any) {
        console.error('Database connection middleware failed:', err.message);
        res.status(500).json({ message: 'Database connection failed: ' + err.message });
    }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/barter', barterRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/users', userRoutes);
app.use('/api/lectures', lectureRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/discussions', discussionRoutes);

app.get('/', (req, res) => {
    res.send('Skill Barter API is running');
});

// For Vercel, we need to export the app
export default app;

// Only listen if not running on Vercel (or if run directly)
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}
