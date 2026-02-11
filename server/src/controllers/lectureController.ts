import { Request, Response } from 'express';
import Lecture, { ILecture } from '../models/Lecture';
import Review from '../models/Review';
import User from '../models/User';
import Transaction from '../models/Transaction';
import fs from 'fs';
import path from 'path';

// @desc    Upload a new lecture
// @route   POST /api/lectures/upload
// @access  Private
export const uploadLecture = async (req: Request, res: Response) => {
    try {
        const { title, description, subject, durationHours, level, tags } = req.body;

        if (!req.file) {
            res.status(400).json({ message: 'Please upload a video file' });
            return;
        }

        const duration = Number(durationHours);
        const creditCost = duration * 5; // Rule: 5 credits per hour for watching
        const creditReward = duration * 10; // Rule: 10 credits per hour for uploading (awarded on approval)

        // Parse tags if sent as string (e.g. from FormData)
        let parsedTags: string[] = [];
        if (typeof tags === 'string') {
            try {
                parsedTags = JSON.parse(tags);
            } catch (e) {
                parsedTags = tags.split(',').map(t => t.trim());
            }
        } else if (Array.isArray(tags)) {
            parsedTags = tags;
        }

        const lecture = await Lecture.create({
            title,
            description,
            subject,
            level: level || 'Beginner',
            tags: parsedTags,
            videoUrl: req.file.path, // Store local path
            durationHours: duration,
            creditCost,
            creditReward,
            uploader: req.user._id,
        });

        res.status(201).json(lecture);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error uploading lecture' });
    }
};

// @desc    Get current user's uploaded lectures
// @route   GET /api/lectures/my
// @access  Private
export const getMyLectures = async (req: Request, res: Response) => {
    try {
        const lectures = await Lecture.find({ uploader: req.user._id }).sort({ createdAt: -1 });
        res.json(lectures);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching my lectures' });
    }
};

// @desc    Get unlocked lectures for current user
// @route   GET /api/lectures/unlocked
// @access  Private
export const getUnlockedLectures = async (req: Request, res: Response) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        const lectures = await Lecture.find({ _id: { $in: user.unlockedLectures } }).populate('uploader', 'name profilePhoto');
        res.json(lectures);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching unlocked lectures' });
    }
};

// @desc    Get all approved lectures with Smart Search
// @route   GET /api/lectures
// @access  Private
export const getApprovedLectures = async (req: Request, res: Response) => {
    try {
        const { search, subject, level, sort, minRating, tags, minDuration, maxDuration, minCredits, maxCredits, limit } = req.query;

        const query: any = { status: 'approved' };

        // 1. Smart Search (Fuzzy / Text)
        if (search) {
            // Try text search first if indexed, else fallback to regex Or generic regex for partials
            // Using regex for partial matches on title/subject/tags/description
            const searchRegex = { $regex: search, $options: 'i' };
            query.$or = [
                { title: searchRegex },
                { subject: searchRegex },
                { description: searchRegex },
                { tags: searchRegex }
            ];
        }

        // 2. Filters
        if (subject) {
            query.subject = { $regex: subject, $options: 'i' };
        }
        if (level) {
            query.level = level;
        }
        if (minRating) {
            query.averageRating = { $gte: Number(minRating) };
        }
        if (minDuration || maxDuration) {
            query.durationHours = {};
            if (minDuration) query.durationHours.$gte = Number(minDuration);
            if (maxDuration) query.durationHours.$lte = Number(maxDuration);
        }
        if (minCredits || maxCredits) {
            query.creditCost = {};
            if (minCredits) query.creditCost.$gte = Number(minCredits);
            if (maxCredits) query.creditCost.$lte = Number(maxCredits);
        }
        if (tags) {
            const tagList = typeof tags === 'string'
                ? tags.split(',').map(t => t.trim()).filter(Boolean)
                : [];
            if (tagList.length > 0) {
                query.tags = { $in: tagList };
            }
        }

        // 3. Sorting
        let sortOption: any = { createdAt: -1 }; // Default: Newest
        if (sort === 'oldest') sortOption = { createdAt: 1 };
        if (sort === 'popular') sortOption = { reviewsCount: -1 };
        if (sort === 'rating') sortOption = { averageRating: -1 };
        if (sort === 'duration_desc') sortOption = { durationHours: -1 };
        if (sort === 'duration_asc') sortOption = { durationHours: 1 };
        if (sort === 'credits_desc') sortOption = { creditCost: -1 };
        if (sort === 'credits_asc') sortOption = { creditCost: 1 };
        if (sort === 'trending') sortOption = { unlockCount: -1, reviewsCount: -1, averageRating: -1 };

        // 4. New this week filter
        if (sort === 'new_week') {
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            query.createdAt = { $gte: weekAgo };
            sortOption = { createdAt: -1 };
        }

        const lectures = await Lecture.find(query)
            .populate('uploader', 'name profilePhoto')
            .sort(sortOption)
            .limit(limit ? Number(limit) : 0);

        res.json(lectures);
    } catch (error) {
        console.error('Search Error:', error);
        res.status(500).json({ message: 'Server error fetching lectures' });
    }
};

// @desc    Get recommended lectures based on user's unlocked history
// @route   GET /api/lectures/recommended
// @access  Private
export const getRecommendedLectures = async (req: Request, res: Response) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // 1. Get subjects/tags from unlocked lectures
        // Logic: Find lectures user unlocked, extract their subjects.
        // Then find other lectures in those subjects that user hasn't unlocked yet.
        const unlockedLectures = await Lecture.find({ _id: { $in: user.unlockedLectures } });
        const interestedSubjects = [...new Set(unlockedLectures.map(l => l.subject))];
        const interestedTags = [...new Set(unlockedLectures.flatMap(l => l.tags || []))];

        let query: any = {
            status: 'approved',
            _id: { $nin: user.unlockedLectures }, // Exclude already unlocked
            uploader: { $ne: user._id } // Exclude own uploads
        };

        if (interestedSubjects.length > 0 || interestedTags.length > 0) {
            query.$or = [
                ...(interestedSubjects.length > 0 ? [{ subject: { $in: interestedSubjects } }] : []),
                ...(interestedTags.length > 0 ? [{ tags: { $in: interestedTags } }] : [])
            ];
        }
        // If no history, it will return random approved lectures (cold start)

        const recommended = await Lecture.find(query)
            .sort({ averageRating: -1, reviewsCount: -1 }) // Best content first
            .limit(5)
            .populate('uploader', 'name profilePhoto');

        // Cold start fallback: If no recommendations found specific to interest (or user new), return popular
        if (recommended.length === 0) {
            const popular = await Lecture.find({
                status: 'approved',
                _id: { $nin: user.unlockedLectures },
                uploader: { $ne: user._id }
            })
                .sort({ reviewsCount: -1, averageRating: -1 })
                .limit(5)
                .populate('uploader', 'name profilePhoto');

            res.json(popular);
            return;
        }

        res.json(recommended);
    } catch (error) {
        console.error('Recommendation Error:', error);
        res.status(500).json({ message: 'Server error fetching recommendations' });
    }
};

// @desc    Get pending lectures (Admin only)
// @route   GET /api/lectures/pending
// @access  Private/Admin
export const getPendingLectures = async (req: Request, res: Response) => {
    try {
        const lectures = await Lecture.find({ status: 'pending' })
            .populate('uploader', 'name email');

        res.json(lectures);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching pending lectures' });
    }
};

// @desc    Approve a lecture
// @route   PUT /api/lectures/:id/approve
// @access  Private/Admin
export const approveLecture = async (req: Request, res: Response) => {
    try {
        const lecture = await Lecture.findById(req.params.id);

        if (!lecture) {
            res.status(404).json({ message: 'Lecture not found' });
            return;
        }

        if (lecture.status === 'approved') {
            res.status(400).json({ message: 'Lecture already approved' });
            return;
        }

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

        res.json({ message: 'Lecture approved and credits awarded', lecture });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error approving lecture' });
    }
};

// @desc    Unlock a lecture (Spend credits)
// @route   POST /api/lectures/:id/unlock
// @access  Private
export const unlockLecture = async (req: Request, res: Response) => {
    try {
        const user = await User.findById(req.user._id);
        const lecture = await Lecture.findById(req.params.id);

        if (!user || !lecture) {
            res.status(404).json({ message: 'User or Lecture not found' });
            return;
        }

        // Check if already unlocked
        const isUnlocked = user.unlockedLectures.some(
            (id) => id.toString() === lecture._id.toString()
        );

        if (isUnlocked) {
            res.status(400).json({ message: 'Lecture already unlocked' });
            return;
        }

        if (user.credits < lecture.creditCost) {
            res.status(400).json({ message: 'Not enough credits. You need ' + lecture.creditCost });
            return;
        }

        // Deduct credits and add to unlocked array
        user.credits -= lecture.creditCost;
        user.unlockedLectures.push(lecture._id as any);
        await user.save();

        lecture.unlockCount = (lecture.unlockCount || 0) + 1;
        await lecture.save();

        // Record Transaction
        await Transaction.create({
            userId: user._id,
            amount: lecture.creditCost,
            type: 'spend',
            description: `Unlock "${lecture.title}"`,
            lectureId: lecture._id
        });

        res.json({ message: 'Lecture unlocked', credits: user.credits });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error unlocking lecture' });
    }
};

// @desc    Get single lecture
// @route   GET /api/lectures/:id
// @access  Private
export const getLectureById = async (req: Request, res: Response) => {
    try {
        const lecture = await Lecture.findById(req.params.id).populate('uploader', 'name profilePhoto');
        if (!lecture) {
            res.status(404).json({ message: 'Lecture not found' });
            return;
        }
        res.json(lecture);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching lecture' });
    }
};

// @desc    Increment view count (called when user starts playing)
// @route   POST /api/lectures/:id/view
// @access  Private
export const incrementLectureView = async (req: Request, res: Response) => {
    try {
        const lecture = await Lecture.findById(req.params.id);
        if (!lecture) {
            res.status(404).json({ message: 'Lecture not found' });
            return;
        }
        lecture.viewsCount = (lecture.viewsCount || 0) + 1;
        await lecture.save();
        res.json({ viewsCount: lecture.viewsCount });
    } catch (error) {
        res.status(500).json({ message: 'Server error updating views' });
    }
};

// @desc    Stream video file
// @route   GET /api/lectures/:id/stream
// @access  Private (Ownership Check)
export const streamLecture = async (req: Request, res: Response) => {
    try {
        const lecture = await Lecture.findById(req.params.id);
        // Note: We allow streaming for preview. Frontend handles the 2-minute limit for locked users.
        if (!lecture) {
            res.status(404).json({ message: 'Resource not found' });
            return;
        }

        // Stream video
        const filePath = path.resolve(lecture.videoUrl);

        if (!fs.existsSync(filePath)) {
            res.status(404).json({ message: 'Video file not found on server' });
            return;
        }

        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
            const chunksize = (end - start) + 1;
            const file = fs.createReadStream(filePath, { start, end });
            const head = {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize,
                'Content-Type': 'video/mp4',
            };
            res.writeHead(206, head);
            file.pipe(res);
        } else {
            const head = {
                'Content-Length': fileSize,
                'Content-Type': 'video/mp4',
            };
            res.writeHead(200, head);
            fs.createReadStream(filePath).pipe(res);
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Stream error' });
    }
};

// @desc    Create a review for a lecture
// @route   POST /api/lectures/:id/review
// @access  Private
export const createReview = async (req: Request, res: Response) => {
    try {
        const { rating, comment } = req.body;
        const lectureId = req.params.id;
        const userId = req.user._id;

        const lecture = await Lecture.findById(lectureId);

        if (!lecture) {
            res.status(404).json({ message: 'Lecture not found' });
            return;
        }

        // Check if already reviewed
        const alreadyReviewed = await Review.findOne({ reviewer: userId, lecture: lectureId });

        if (alreadyReviewed) {
            res.status(400).json({ message: 'You have already reviewed this lecture' });
            return;
        }

        // Create review
        await Review.create({
            reviewer: userId,
            lecture: lectureId,
            rating: Number(rating),
            comment,
        });

        // Recalculate average rating
        const stats = await Review.aggregate([
            { $match: { lecture: lecture._id } },
            {
                $group: {
                    _id: '$lecture',
                    avgRating: { $avg: '$rating' },
                    numReviews: { $sum: 1 },
                },
            },
        ]);

        if (stats.length > 0) {
            lecture.averageRating = stats[0].avgRating;
            lecture.reviewsCount = stats[0].numReviews;
        } else {
            lecture.averageRating = Number(rating);
            lecture.reviewsCount = 1;
        }

        await lecture.save();

        res.status(201).json({ message: 'Review added' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error adding review' });
    }
};

// @desc    Get reviews for a lecture
// @route   GET /api/lectures/:id/reviews
// @access  Public
export const getLectureReviews = async (req: Request, res: Response) => {
    try {
        const reviews = await Review.find({ lecture: req.params.id })
            .populate('reviewer', 'name profilePhoto') // Corrected populating field 'reviewer'
            .sort({ createdAt: -1 });

        res.json(reviews);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching reviews' });
    }
};
// @desc    Generate AI content for a lecture
// @route   POST /api/lectures/:id/ai-generate
// @access  Private (Unlocked/Owner/Admin)
export const generateAIContent = async (req: Request, res: Response) => {
    try {
        const lecture = await Lecture.findById(req.params.id);
        const user = await User.findById(req.user._id);

        if (!lecture || !user) {
            res.status(404).json({ message: 'Resource not found' });
            return;
        }

        // Check permission
        const isUploader = lecture.uploader.toString() === user._id.toString();
        const isUnlocked = user.unlockedLectures.some(id => id.toString() === lecture._id.toString());
        const isAdmin = user.role === 'admin';

        if (!isUploader && !isUnlocked && !isAdmin) {
            res.status(403).json({ message: 'You must unlock this lecture to generate AI notes.' });
            return;
        }

        // Check if content already exists to avoid re-generating (optional, but good for cost saving later)
        if (lecture.aiInfo && lecture.aiInfo.summary) {
            res.json(lecture);
            return;
        }

        // Generate content
        const { generateLectureContent } = await import('../services/aiService');
        const aiData = await generateLectureContent(lecture.title, lecture.subject);

        lecture.aiInfo = aiData;
        await lecture.save();

        res.json(lecture);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error generating AI content' });
    }
};
