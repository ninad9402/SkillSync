import LearningStreak, { ILearningStreak } from '../models/LearningStreak';

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Get the start of today in UTC (midnight).
 */
function startOfToday(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Get the start of yesterday in UTC.
 */
function startOfYesterday(): Date {
  const today = startOfToday();
  return new Date(today.getTime() - 24 * 60 * 60 * 1000);
}

/**
 * Check if two dates fall on the same UTC calendar day.
 */
function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

// ─── Service ────────────────────────────────────────────────────────────────

/**
 * Get the current streak info for a user.
 * If the streak is stale (last activity before yesterday) the
 * currentStreak is reset to 0 before returning.
 */
export async function getStreak(userId: string): Promise<ILearningStreak> {
  let streak = await LearningStreak.findOne({ userId });

  if (!streak) {
    // Create a fresh document
    streak = await LearningStreak.create({
      userId,
      currentStreak: 0,
      longestStreak: 0,
      totalActiveDays: 0,
      activityLog: [],
    });
    return streak;
  }

  // If last activity was before yesterday, the streak is broken
  if (streak.lastActivityDate) {
    const yesterday = startOfYesterday();
    if (streak.lastActivityDate < yesterday && streak.currentStreak > 0) {
      streak.currentStreak = 0;
      await streak.save();
    }
  }

  return streak;
}

/**
 * Log an activity for today, updating the streak accordingly.
 *
 * Rules:
 * - If user already logged today, append the activity but don't bump the streak.
 * - If last activity was yesterday, increment the streak.
 * - If last activity was before yesterday (or none), start a new streak at 1.
 * - Activity log is capped at the latest 30 entries.
 */
export async function logActivity(
  userId: string,
  activity: string
): Promise<ILearningStreak> {
  const today = startOfToday();
  let streak = await LearningStreak.findOne({ userId });

  if (!streak) {
    streak = new LearningStreak({
      userId,
      currentStreak: 1,
      longestStreak: 1,
      lastActivityDate: today,
      totalActiveDays: 1,
      activityLog: [{ date: today, activities: [activity] }],
    });
    await streak.save();
    return streak;
  }

  const lastDate = streak.lastActivityDate;
  const alreadyLoggedToday = lastDate && isSameDay(lastDate, today);

  if (alreadyLoggedToday) {
    // Append activity to today's log entry
    const todayEntry = streak.activityLog.find((e) => isSameDay(e.date, today));
    if (todayEntry) {
      todayEntry.activities.push(activity);
    } else {
      streak.activityLog.push({ date: today, activities: [activity] });
    }
  } else {
    // New day — determine if streak continues or resets
    const yesterday = startOfYesterday();
    const wasYesterday = lastDate && isSameDay(lastDate, yesterday);

    if (wasYesterday) {
      streak.currentStreak += 1;
    } else {
      // Streak broken (or first ever activity)
      streak.currentStreak = 1;
    }

    streak.lastActivityDate = today;
    streak.totalActiveDays += 1;
    streak.activityLog.push({ date: today, activities: [activity] });

    // Update longest streak
    if (streak.currentStreak > streak.longestStreak) {
      streak.longestStreak = streak.currentStreak;
    }
  }

  // Cap activity log to last 30 entries
  if (streak.activityLog.length > 30) {
    streak.activityLog = streak.activityLog.slice(-30);
  }

  await streak.save();
  return streak;
}

/**
 * Leaderboard: top 20 users by current streak.
 * Returns streak documents populated with user name and profile photo.
 */
export async function getLeaderboard(): Promise<
  { user: { _id: string; name: string; profilePhoto?: string }; currentStreak: number; longestStreak: number }[]
> {
  const leaders = await LearningStreak.find({ currentStreak: { $gt: 0 } })
    .sort({ currentStreak: -1, longestStreak: -1 })
    .limit(20)
    .populate('userId', 'name profilePhoto')
    .lean();

  return leaders.map((entry) => {
    const user = entry.userId as any;
    return {
      user: {
        _id: String(user._id),
        name: user.name,
        profilePhoto: user.profilePhoto,
      },
      currentStreak: entry.currentStreak,
      longestStreak: entry.longestStreak,
    };
  });
}
