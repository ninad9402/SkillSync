import Lecture from '../models/Lecture';
import User from '../models/User';
import Transaction from '../models/Transaction';

/**
 * Handles the business logic for approving a lecture
 * and awarding credits to the uploader.
 */
export const approveLectureTransaction = async (lectureId: string) => {
    const lecture = await Lecture.findById(lectureId);

    if (!lecture) throw new Error('Lecture not found');
    if (lecture.status === 'approved') throw new Error('Lecture already approved');

    lecture.status = 'approved';
    await lecture.save();

    // Award credits to uploader
    const creditReward = lecture.creditReward || (lecture.durationHours * 10);
    const uploader = await User.findById(lecture.uploader);
    
    if (uploader) {
        uploader.credits = (uploader.credits || 0) + creditReward;
        await uploader.save();

        // Record Transaction
        await Transaction.create({
            userId: uploader._id,
            amount: creditReward,
            type: 'earn',
            description: `Earned for uploading "${lecture.title}"`,
            lectureId: lecture._id
        });
    }

    return lecture;
};

/**
 * Handles the business logic for rejecting a lecture.
 */
export const rejectLectureTransaction = async (lectureId: string) => {
    const lecture = await Lecture.findById(lectureId);

    if (!lecture) throw new Error('Lecture not found');
    if (lecture.status === 'rejected') throw new Error('Lecture already rejected');

    lecture.status = 'rejected';
    await lecture.save();

    return lecture;
};

/**
 * Recommends lectures to a user based on their unlocked history.
 */
export const generateRecommendationsForUser = async (user: any) => {
    // 1. Get subjects/tags from unlocked lectures
    const unlockedLectures = await Lecture.find({ _id: { $in: user.unlockedLectures } });
    const interestedSubjects = [...new Set(unlockedLectures.map(l => l.subject))];
    const interestedTags = [...new Set(unlockedLectures.flatMap(l => l.tags || []))];

    let query: any = {
        status: 'approved',
        _id: { $nin: user.unlockedLectures },
        uploader: { $ne: user._id }
    };

    if (interestedSubjects.length > 0 || interestedTags.length > 0) {
        query.$or = [
            ...(interestedSubjects.length > 0 ? [{ subject: { $in: interestedSubjects } }] : []),
            ...(interestedTags.length > 0 ? [{ tags: { $in: interestedTags } }] : [])
        ];
    }

    const recommended = await Lecture.find(query)
        .sort({ averageRating: -1, reviewsCount: -1 }) // Best content first
        .limit(5)
        .populate('uploader', 'name profilePhoto');

    // Cold start fallback
    if (recommended.length === 0) {
        const popular = await Lecture.find({
            status: 'approved',
            _id: { $nin: user.unlockedLectures },
            uploader: { $ne: user._id }
        })
            .sort({ reviewsCount: -1, averageRating: -1 })
            .limit(5)
            .populate('uploader', 'name profilePhoto');
        return popular;
    }

    return recommended;
};
