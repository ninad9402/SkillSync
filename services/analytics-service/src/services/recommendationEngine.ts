import User, { IUser } from '../models/User';
import Lecture, { ILecture } from '../models/Lecture';
import BarterRequest from '../models/BarterRequest';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface UserMatch {
  user: {
    _id: string;
    name: string;
    profilePhoto?: string;
    skillsOffered: string[];
    skillsWanted: string[];
    experienceLevel: string;
    averageRating: number;
    availability: string;
  };
  matchScore: number;
  matchingSkillsTheyOffer: string[];
  matchingSkillsTheyWant: string[];
}

export interface LectureRecommendation {
  lecture: ILecture;
  reason: 'personalized' | 'trending';
  relevanceScore: number;
}

// ─── Experience level map (for compatibility scoring) ───────────────────────

const LEVEL_ORDER: Record<string, number> = {
  Beginner: 0,
  Intermediate: 1,
  Expert: 2,
};

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Parse hours from an availability string like "10 hrs/week" or "5 hours".
 * Returns a normalised 0-1 score (capped at 40 hrs/week).
 */
function parseAvailabilityScore(availability: string | undefined): number {
  if (!availability) return 0.5; // neutral if not specified
  const match = availability.match(/(\d+)/);
  if (!match) return 0.5;
  const hours = parseInt(match[1], 10);
  return Math.min(hours / 40, 1.0); // normalize to 0-1, cap at 40
}

/**
 * Calculate skill overlap between two sets (case-insensitive).
 */
function skillOverlap(setA: string[] = [], setB: string[] = []): string[] {
  const safeA = Array.isArray(setA) ? setA : [];
  const safeB = Array.isArray(setB) ? setB : [];
  const normB = new Set(safeB.map((s) => (s ? s.toLowerCase().trim() : '')).filter(Boolean));
  return safeA.filter((s) => s && normB.has(s.toLowerCase().trim()));
}

// ─── Recommendation Engine ──────────────────────────────────────────────────

/**
 * Recommend users to barter with.
 *
 * Score formula (0-100):
 *   matchScore = (skillOverlapScore * 0.5)
 *              + (levelCompatibility * 0.2)
 *              + (ratingScore * 0.15)
 *              + (availabilityScore * 0.15)
 *
 * - skillOverlapScore: fraction of mutual skill matches (bidirectional)
 * - levelCompatibility: same = 1.0, one apart = 0.6, two apart = 0.3
 * - ratingScore: averageRating / 5
 * - availabilityScore: parsed hours / 40 (capped at 1)
 */
export async function recommendUsers(requesterId: string): Promise<UserMatch[]> {
  const requester = await User.findById(requesterId).lean();
  if (!requester) throw new Error('Requester user not found');

  // Fetch all other users (exclude requester)
  const candidates = await User.find({ _id: { $ne: requesterId } })
    .select('name profilePhoto skillsOffered skillsWanted experienceLevel averageRating availability')
    .lean();

  const requesterLevel = LEVEL_ORDER[requester.experienceLevel] ?? 1;

  const scored: UserMatch[] = candidates.map((candidate) => {
    // --- Skill overlap (bidirectional) ---
    const theyOfferWeWant = skillOverlap(candidate.skillsOffered, requester.skillsWanted);
    const weOfferTheyWant = skillOverlap(requester.skillsOffered, candidate.skillsWanted);

    const requesterWanted = Array.isArray(requester.skillsWanted) ? requester.skillsWanted : [];
    const candidateWanted = Array.isArray(candidate.skillsWanted) ? candidate.skillsWanted : [];
    const maxPossibleMatches =
      Math.max(requesterWanted.length, 1) +
      Math.max(candidateWanted.length, 1);

    const skillOverlapScore =
      (theyOfferWeWant.length + weOfferTheyWant.length) / maxPossibleMatches;

    // --- Level compatibility ---
    const candidateLevel = LEVEL_ORDER[candidate.experienceLevel] ?? 1;
    const levelDiff = Math.abs(requesterLevel - candidateLevel);
    const levelCompatibility = levelDiff === 0 ? 1.0 : levelDiff === 1 ? 0.6 : 0.3;

    // --- Rating score ---
    const ratingScore = (candidate.averageRating || 0) / 5;

    // --- Availability score ---
    const availabilityScore = parseAvailabilityScore(candidate.availability);

    // --- Composite score (0-100) ---
    const matchScore = Math.round(
      (skillOverlapScore * 0.5 +
        levelCompatibility * 0.2 +
        ratingScore * 0.15 +
        availabilityScore * 0.15) *
        100
    );

    return {
      user: {
        _id: String(candidate._id),
        name: candidate.name,
        profilePhoto: candidate.profilePhoto,
        skillsOffered: candidate.skillsOffered,
        skillsWanted: candidate.skillsWanted,
        experienceLevel: candidate.experienceLevel,
        averageRating: candidate.averageRating,
        availability: candidate.availability,
      },
      matchScore,
      matchingSkillsTheyOffer: theyOfferWeWant,
      matchingSkillsTheyWant: weOfferTheyWant,
    };
  });

  // Sort descending by matchScore, return top 10
  scored.sort((a, b) => b.matchScore - a.matchScore);
  return scored.slice(0, 10);
}

/**
 * Recommend lectures for a user.
 * Mixes personalised results (based on skillsWanted, excluding already-unlocked)
 * with trending lectures (highest views/unlocks in last 7 days).
 */
export async function recommendLectures(userId: string): Promise<LectureRecommendation[]> {
  const user = await User.findById(userId).lean();
  if (!user) throw new Error('User not found');

  const unlockedIds = (user.unlockedLectures || []).map((id) => String(id));

  // ── Personalised: lectures whose tags/subject match user's skillsWanted ──
  const userWanted = Array.isArray(user.skillsWanted) ? user.skillsWanted : [];
  const wantedLower = userWanted.map((s) => (s ? s.toLowerCase().trim() : '')).filter(Boolean);

  const personalised = await Lecture.find({
    status: 'approved',
    _id: { $nin: unlockedIds },
    $or: [
      { tags: { $in: userWanted } },
      { subject: { $in: userWanted } },
    ],
  })
    .sort({ averageRating: -1 })
    .limit(7)
    .lean();

  // ── Trending: top by views + unlocks in the last 7 days ──
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const trending = await Lecture.find({
    status: 'approved',
    createdAt: { $gte: oneWeekAgo },
  })
    .sort({ viewsCount: -1, unlockCount: -1 })
    .limit(5)
    .lean();

  // ── Merge & deduplicate ──
  const seen = new Set<string>();
  const results: LectureRecommendation[] = [];

  for (const lec of personalised) {
    const id = String(lec._id);
    if (seen.has(id)) continue;
    seen.add(id);

    // Relevance = how many of user's wanted skills match tags/subject
    const lecTags = (lec.tags || []).map((t) => t.toLowerCase().trim());
    const matchCount = wantedLower.filter(
      (w) => lecTags.includes(w) || lec.subject.toLowerCase().trim() === w
    ).length;

    results.push({
      lecture: lec as unknown as ILecture,
      reason: 'personalized',
      relevanceScore: Math.min(matchCount / Math.max(wantedLower.length, 1), 1) * 100,
    });
  }

  for (const lec of trending) {
    const id = String(lec._id);
    if (seen.has(id)) continue;
    seen.add(id);
    results.push({
      lecture: lec as unknown as ILecture,
      reason: 'trending',
      relevanceScore: Math.min((lec.viewsCount + lec.unlockCount) / 100, 1) * 100,
    });
  }

  // Sort by relevance descending, cap at 10
  results.sort((a, b) => b.relevanceScore - a.relevanceScore);
  return results.slice(0, 10);
}
