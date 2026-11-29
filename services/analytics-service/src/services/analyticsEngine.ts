import User from '../models/User';
import Lecture from '../models/Lecture';
import BarterRequest from '../models/BarterRequest';
import mongoose from 'mongoose';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface PlatformStats {
  totalUsers: number;
  totalLectures: number;
  totalBarterExchanges: number;
  mostPopularSkillsOffered: { skill: string; count: number }[];
  mostPopularSkillsWanted: { skill: string; count: number }[];
  averageCreditsPerUser: number;
}

export interface UserAnalytics {
  userId: string;
  totalBartersCompleted: number;
  lecturesUploaded: number;
  lecturesUnlocked: number;
  creditsEarned: number;
  creditsSpent: number;
  skillProficiency: { skill: string; barterCount: number; lecturesWatched: number }[];
  activityHeatmap: { date: string; count: number }[];
}

export interface TrendingData {
  topLectures: {
    _id: string;
    title: string;
    subject: string;
    viewsCount: number;
    unlockCount: number;
    averageRating: number;
  }[];
  mostActiveBarterers: {
    _id: string;
    name: string;
    completedBarters: number;
  }[];
  risingSkills: { skill: string; count: number; growth: number }[];
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Aggregate an array of string arrays into a frequency map, returning
 * the top N entries sorted by count descending.
 */
function topSkills(
  usersSkills: string[][],
  limit: number
): { skill: string; count: number }[] {
  const freq: Record<string, number> = {};
  for (const skills of usersSkills) {
    for (const s of skills) {
      const key = s.toLowerCase().trim();
      freq[key] = (freq[key] || 0) + 1;
    }
  }
  return Object.entries(freq)
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// ─── Platform Analytics ─────────────────────────────────────────────────────

export async function getPlatformStats(): Promise<PlatformStats> {
  const [totalUsers, totalLectures, totalBarterExchanges, users, creditAgg] =
    await Promise.all([
      User.countDocuments(),
      Lecture.countDocuments({ status: 'approved' }),
      BarterRequest.countDocuments({ status: 'completed' }),
      User.find().select('skillsOffered skillsWanted').lean(),
      User.aggregate([{ $group: { _id: null, avg: { $avg: '$credits' } } }]),
    ]);

  const offeredArrays = users.map((u) => u.skillsOffered || []);
  const wantedArrays = users.map((u) => u.skillsWanted || []);

  return {
    totalUsers,
    totalLectures,
    totalBarterExchanges,
    mostPopularSkillsOffered: topSkills(offeredArrays, 10),
    mostPopularSkillsWanted: topSkills(wantedArrays, 10),
    averageCreditsPerUser: creditAgg[0]?.avg ?? 0,
  };
}

// ─── User Analytics ─────────────────────────────────────────────────────────

/**
 * Transaction model reference — reuse the main DB collection via raw access.
 * We avoid importing a full model here since Transaction is read-only and we
 * only need aggregate queries.
 */
const TransactionCollection = () =>
  mongoose.connection.collection('transactions');

export async function getUserAnalytics(userId: string): Promise<UserAnalytics> {
  const userObjId = new mongoose.Types.ObjectId(userId);

  const [
    user,
    bartersCompleted,
    lecturesUploaded,
    bartersBySkill,
    transactionAgg,
    activityRaw,
  ] = await Promise.all([
    User.findById(userId).select('unlockedLectures skillsOffered').lean(),

    // Count completed barters where user is sender or receiver
    BarterRequest.countDocuments({
      status: 'completed',
      $or: [{ sender: userObjId }, { receiver: userObjId }],
    }),

    // Count lectures uploaded by user
    Lecture.countDocuments({ uploader: userObjId }),

    // Barters grouped by skill (for proficiency)
    BarterRequest.aggregate([
      {
        $match: {
          status: 'completed',
          $or: [{ sender: userObjId }, { receiver: userObjId }],
        },
      },
      {
        $group: {
          _id: {
            $cond: [{ $eq: ['$sender', userObjId] }, '$skillOffered', '$skillRequested'],
          },
          count: { $sum: 1 },
        },
      },
    ]),

    // Credits earned vs spent from transactions
    TransactionCollection()
      .aggregate([
        { $match: { userId: userObjId } },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
          },
        },
      ])
      .toArray(),

    // Activity heatmap: count of activities per day over last 6 months
    // (uses barters + lecture uploads as activity signals)
    BarterRequest.aggregate([
      {
        $match: {
          $or: [{ sender: userObjId }, { receiver: userObjId }],
          createdAt: {
            $gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  // Parse transaction aggregation
  const creditsEarned =
    transactionAgg.find((t: any) => t._id === 'earn')?.total ?? 0;
  const creditsSpent =
    transactionAgg.find((t: any) => t._id === 'spend')?.total ?? 0;

  // Build skill proficiency
  const skillProficiency = (bartersBySkill as { _id: string; count: number }[]).map(
    (entry) => ({
      skill: entry._id,
      barterCount: entry.count,
      lecturesWatched: 0, // Could be enriched with LectureProgress data
    })
  );

  // Build heatmap
  const activityHeatmap = (activityRaw as { _id: string; count: number }[]).map(
    (entry) => ({
      date: entry._id,
      count: entry.count,
    })
  );

  return {
    userId,
    totalBartersCompleted: bartersCompleted,
    lecturesUploaded,
    lecturesUnlocked: user?.unlockedLectures?.length ?? 0,
    creditsEarned,
    creditsSpent,
    skillProficiency,
    activityHeatmap,
  };
}

// ─── Trending ───────────────────────────────────────────────────────────────

export async function getTrendingData(): Promise<TrendingData> {
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [topLectures, activeBarterers, recentSkills, olderSkills] =
    await Promise.all([
      // Top lectures this week by views + unlocks
      Lecture.find({
        status: 'approved',
      })
        .sort({ viewsCount: -1, unlockCount: -1 })
        .limit(10)
        .select('title subject viewsCount unlockCount averageRating')
        .lean(),

      // Most active barterers (completed barters, all time, top 10)
      BarterRequest.aggregate([
        { $match: { status: 'completed' } },
        {
          $group: {
            _id: '$sender',
            completedBarters: { $sum: 1 },
          },
        },
        { $sort: { completedBarters: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'userInfo',
          },
        },
        { $unwind: '$userInfo' },
        {
          $project: {
            _id: 1,
            name: '$userInfo.name',
            completedBarters: 1,
          },
        },
      ]),

      // Rising skills: skills from barters in the last week
      BarterRequest.aggregate([
        { $match: { createdAt: { $gte: oneWeekAgo } } },
        {
          $group: {
            _id: '$skillRequested',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Compare with the week before for growth %
      BarterRequest.aggregate([
        {
          $match: {
            createdAt: { $gte: twoWeeksAgo, $lt: oneWeekAgo },
          },
        },
        {
          $group: {
            _id: '$skillRequested',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

  // Build rising skills with growth rate
  const olderMap = new Map(
    (olderSkills as { _id: string; count: number }[]).map((s) => [s._id, s.count])
  );

  const risingSkills = (recentSkills as { _id: string; count: number }[]).map(
    (s) => {
      const prev = olderMap.get(s._id) || 0;
      const growth = prev === 0 ? 100 : Math.round(((s.count - prev) / prev) * 100);
      return { skill: s._id, count: s.count, growth };
    }
  );

  return {
    topLectures: topLectures.map((l) => ({
      _id: String(l._id),
      title: l.title,
      subject: l.subject,
      viewsCount: l.viewsCount,
      unlockCount: l.unlockCount,
      averageRating: l.averageRating,
    })),
    mostActiveBarterers: activeBarterers.map((b: any) => ({
      _id: String(b._id),
      name: b.name,
      completedBarters: b.completedBarters,
    })),
    risingSkills,
  };
}
