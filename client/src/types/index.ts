export interface User {
    _id: string;
    name: string;
    email: string;
    profilePhoto?: string;
    authProvider?: 'local' | 'google' | 'microsoft' | 'linkedin';
    skillsOffered: string[];
    skillsWanted: string[];
    experienceLevel: 'Beginner' | 'Intermediate' | 'Expert';
    availability?: string;
    averageRating?: number;
    credits: number;
    role: 'user' | 'admin';
    unlockedLectures: string[];
}

export interface Lecture {
    _id: string;
    title: string;
    subject: string;
    description?: string;
    level?: 'Beginner' | 'Intermediate' | 'Advanced';
    tags?: string[];
    videoUrl: string;
    durationHours: number;
    creditCost: number;
    uploader: User; // Populated
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
    averageRating?: number;
    reviewsCount?: number;
    viewsCount?: number;
    unlockCount?: number;
    aiInfo?: {
        summary: string;
        keyPoints: string[];
        quiz: {
            question: string;
            options: string[];
            correctAnswer: number; // Index
        }[];
        flashcards?: {
            front: string;
            back: string;
        }[];
        generatedAt: string;
    };
}

export interface BarterRequest {
    _id: string;
    sender: User | string;
    receiver: User | string;
    skillOffered: string;
    skillRequested: string;
    status: 'pending' | 'accepted' | 'rejected' | 'completed';
    message?: string;
    createdAt: string;
}

export interface Review {
    _id: string;
    reviewer: User;
    lecture: string;
    rating: number;
    comment: string;
    createdAt: string;
}

export interface LoginResponse {
    _id: string;
    name: string;
    email: string;
    token: string;
    role: 'user' | 'admin';
}

export interface Transaction {
    _id: string;
    userId: string;
    amount: number;
    type: 'earn' | 'spend';
    description: string;
    lectureId?: string;
    createdAt: string;
}

export interface LectureNote {
    _id: string;
    lecture: string;
    user: string;
    timestampSeconds: number;
    text: string;
    isHighlight: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ProgressSummary {
    totalWatchedSeconds: number;
    totalWatchedHours: number;
    completedCount: number;
    inProgressCount: number;
    avgCompletion: number;
    topSubjects: { subject: string; hours: number }[];
    lastWatched: string | null;
}
