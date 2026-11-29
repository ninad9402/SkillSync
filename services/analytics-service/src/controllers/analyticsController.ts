import { Request, Response } from 'express';
import {
  getPlatformStats,
  getUserAnalytics,
  getTrendingData,
} from '../services/analyticsEngine';

/**
 * GET /api/analytics/platform
 * Platform-wide statistics. Public endpoint.
 */
export const getPlatformAnalytics = async (_req: Request, res: Response): Promise<void> => {
  try {
    const stats = await getPlatformStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('[Analytics] Platform stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch platform analytics',
      error: (error as Error).message,
    });
  }
};

/**
 * GET /api/analytics/user/:userId
 * Per-user analytics dashboard data. Authenticated users can view their own;
 * admins can view any user's data.
 */
export const getUserAnalyticsHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.userId as string;
    const requesterId = String(req.user?._id);

    if (!userId) {
      res.status(400).json({ success: false, message: 'userId param is required' });
      return;
    }

    // Users can only view their own analytics unless they are admin
    if (requesterId !== userId && req.user?.role !== 'admin') {
      res.status(403).json({
        success: false,
        message: 'Not authorized to view this user\'s analytics',
      });
      return;
    }

    const analytics = await getUserAnalytics(userId);
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error('[Analytics] User analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user analytics',
      error: (error as Error).message,
    });
  }
};

/**
 * GET /api/analytics/trending
 * Trending data: top lectures, most active barterers, rising skills.
 * Public endpoint.
 */
export const getTrending = async (_req: Request, res: Response): Promise<void> => {
  try {
    const trending = await getTrendingData();
    res.json({ success: true, data: trending });
  } catch (error) {
    console.error('[Analytics] Trending data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch trending data',
      error: (error as Error).message,
    });
  }
};
