import path from 'path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db';
import recommendationRoutes from './routes/recommendationRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import streakRoutes from './routes/streakRoutes';

// ─── Load environment variables ─────────────────────────────────────────────
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// ─── Connect to MongoDB (shared with main monolith) ─────────────────────────
connectDB();

// ─── Express app ─────────────────────────────────────────────────────────────
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/streaks', streakRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({
    service: 'analytics-service',
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// ─── Start server ────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || '5002', 10);

app.listen(PORT, () => {
  console.log(`[Analytics Service] Running on port ${PORT}`);
});

export default app;
