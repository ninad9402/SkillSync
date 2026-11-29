import { Request, Response } from 'express';
import { recommendUsers, recommendLectures } from '../services/recommendationEngine';

/**
 * GET /api/recommendations/users
 * Get recommended users to barter with, based on skill overlap,
 * experience level compatibility, rating, and availability.
 */
export const getRecommendedUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const matches = await recommendUsers(String(userId));

    res.json({
      success: true,
      count: matches.length,
      data: matches,
    });
  } catch (error) {
    console.error('[Recommendations] User recommendation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate user recommendations',
      error: (error as Error).message,
    });
  }
};

/**
 * GET /api/recommendations/lectures
 * Get recommended lectures based on user's skillsWanted,
 * previously unlocked lectures, and trending content.
 */
export const getRecommendedLectures = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const recommendations = await recommendLectures(String(userId));

    res.json({
      success: true,
      count: recommendations.length,
      data: recommendations,
    });
  } catch (error) {
    console.error('[Recommendations] Lecture recommendation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate lecture recommendations',
      error: (error as Error).message,
    });
  }
};
