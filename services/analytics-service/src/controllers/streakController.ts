import { Request, Response } from 'express';
import { getStreak, logActivity, getLeaderboard } from '../services/streakService';

/**
 * GET /api/streaks
 * Get the authenticated user's current learning streak info.
 */
export const getCurrentStreak = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const streak = await getStreak(String(userId));
    res.json({ success: true, data: streak });
  } catch (error) {
    console.error('[Streaks] Get streak error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch streak data',
      error: (error as Error).message,
    });
  }
};

/**
 * POST /api/streaks/log
 * Log a learning activity for today.
 * Body: { activity: string }
 * Called when user watches a lecture, completes a barter, etc.
 */
export const logStreakActivity = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { activity } = req.body;
    if (!activity || typeof activity !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Activity description is required (string)',
      });
      return;
    }

    const streak = await logActivity(String(userId), activity.trim());
    res.json({
      success: true,
      message: 'Activity logged successfully',
      data: streak,
    });
  } catch (error) {
    console.error('[Streaks] Log activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to log activity',
      error: (error as Error).message,
    });
  }
};

/**
 * GET /api/streaks/leaderboard
 * Top 20 users by current learning streak.
 * Public endpoint.
 */
export const getStreakLeaderboard = async (_req: Request, res: Response): Promise<void> => {
  try {
    const leaderboard = await getLeaderboard();
    res.json({
      success: true,
      count: leaderboard.length,
      data: leaderboard,
    });
  } catch (error) {
    console.error('[Streaks] Leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leaderboard',
      error: (error as Error).message,
    });
  }
};
