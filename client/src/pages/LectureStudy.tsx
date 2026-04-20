import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { getProgress, updateProgress, getLectureNotes, createLectureNote, deleteLectureNote, updateLectureNote, incrementLectureView } from '../services/api';
import type { Lecture, LectureNote } from '../types';
import toast from 'react-hot-toast';
import { FileText, HelpCircle, ArrowLeft, Loader2, CheckCircle, Clock, List, MessageSquare, Star, Lock, StickyNote, Search, Highlighter, Trash2 } from 'lucide-react';
import StarRating from '../components/common/StarRating';
import ReviewModal from '../components/features/ReviewModal';
import Button from '../components/common/ui/Button';
import type { Review } from '../types';
import DiscussionBoard from '../components/features/DiscussionBoard';

const LectureStudy: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth(); // Import user to check permissions
    const [lecture, setLecture] = useState<Lecture | null>(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [activeTab, setActiveTab] = useState<'overview' | 'summary' | 'keypoints' | 'quiz' | 'flashcards' | 'notes' | 'reviews' | 'discussion'>('overview');
    const [previewEnded, setPreviewEnded] = useState(false);

    // Quiz State
    const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
    const [quizSubmitted, setQuizSubmitted] = useState(false);
    const [score, setScore] = useState(0);

    // Reviews State
    const [reviews, setReviews] = useState<Review[]>([]);
    const [reviewModalOpen, setReviewModalOpen] = useState(false);

    // Notes State
    const [notes, setNotes] = useState<LectureNote[]>([]);
    const [notesLoading, setNotesLoading] = useState(false);
    const [noteText, setNoteText] = useState('');
    const [noteHighlight, setNoteHighlight] = useState(false);
    const [noteSearch, setNoteSearch] = useState('');
    const [showHighlightsOnly, setShowHighlightsOnly] = useState(false);
    const [savingNote, setSavingNote] = useState(false);

    // Progress State
    const videoRef = React.useRef<HTMLVideoElement>(null);
    const lastSavedTime = React.useRef(0);
    const [progressLoaded, setProgressLoaded] = useState(false);
    const viewRecordedRef = React.useRef(false);

    const isUnlocked = user?.unlockedLectures.includes(id || '') || lecture?.uploader?._id === user?._id || user?.role === 'admin';
    const PREVIEW_LIMIT = 120; // 2 minutes

    useEffect(() => {
        setPreviewEnded(false);
        fetchLecture();
    }, [id]);

    const fetchLecture = async () => {
        try {
            // Use get-by-id to load metadata first
            const { data } = await api.get(`/lectures/${id}`);
            setLecture(data);

            // Fetch reviews
            try {
                const reviewRes = await api.get(`/lectures/${id}/reviews`);
                setReviews(reviewRes.data);
            } catch (err) {
                console.error("Failed to load reviews", err);
            }

        } catch (error: any) {
            console.error(error);
            toast.error("Failed to load lecture.");
            navigate('/lectures');
        } finally {
            setLoading(false);
        }
    };

    const fetchNotes = async (searchOverride?: string, highlightsOverride?: boolean) => {
        if (!id) return;
        try {
            setNotesLoading(true);
            const data = await getLectureNotes(id, {
                q: searchOverride ?? noteSearch,
                highlights: typeof highlightsOverride === 'boolean' ? highlightsOverride : showHighlightsOnly
            });
            setNotes(data);
        } catch (error) {
            console.error("Failed to load notes", error);
        } finally {
            setNotesLoading(false);
        }
    };

    const refreshReviews = async () => {
        if (!id) return;
        const reviewRes = await api.get(`/lectures/${id}/reviews`);
        setReviews(reviewRes.data);
    };

    useEffect(() => {
        const loadProgress = async () => {
            if (!id) return;
            try {
                const data = await getProgress(id);
                if (data && videoRef.current) {
                    videoRef.current.currentTime = data.watchedSeconds;
                    lastSavedTime.current = data.watchedSeconds;
                    setProgressLoaded(true);
                }
            } catch (error) {
                console.error("Failed to load progress", error);
            }
        };

        if (lecture && !progressLoaded) {
            loadProgress();
            fetchNotes();
        }
    }, [id, lecture, progressLoaded]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchNotes(noteSearch, showHighlightsOnly);
        }, 300);
        return () => clearTimeout(timeout);
    }, [noteSearch, showHighlightsOnly]);

    const handleTimeUpdate = async () => {
        if (!videoRef.current || !id) return;

        const currentTime = videoRef.current.currentTime;

        // Preview Logic
        if (!isUnlocked && currentTime >= PREVIEW_LIMIT) {
            videoRef.current.pause();
            videoRef.current.currentTime = PREVIEW_LIMIT; // Clamp to limit
            setPreviewEnded(true);
            return;
        }

        // Update every 10 seconds
        if (Math.abs(currentTime - lastSavedTime.current) > 10) {
            try {
                await updateProgress(id, currentTime, false);
                lastSavedTime.current = currentTime;
            } catch (error) {
                console.error("Failed to save progress", error);
            }
        }
    };

    const handleEnded = async () => {
        if (!videoRef.current || !id) return;
        try {
            await updateProgress(id, videoRef.current.currentTime, true);
            toast.success("Lecture Completed!");
        } catch (error) {
            console.error("Failed to mark complete", error);
        }
    };

    const handleVideoPlay = async () => {
        if (!id || viewRecordedRef.current) return;
        try {
            await incrementLectureView(id);
            viewRecordedRef.current = true;
        } catch (error) {
            console.error("Failed to record view", error);
        }
    };

    const handleGenerate = async () => {
        if (!lecture || !isUnlocked) return; // Only allow generation if unlocked
        setGenerating(true);
        try {
            // If we used the post above, it might have already generated.
            // But if we failed or need to re-fetch.
            const { data } = await api.post(`/lectures/${id}/ai-generate`);
            setLecture(data);
            toast.success("AI Content Generated!");
        } catch (error) {
            toast.error("Generation failed");
        } finally {
            setGenerating(false);
        }
    };

    const handleAddNote = async () => {
        if (!id || !noteText.trim() || !videoRef.current) return;
        setSavingNote(true);
        try {
            const timestampSeconds = Math.floor(videoRef.current.currentTime);
            const newNote = await createLectureNote(id, {
                text: noteText.trim(),
                timestampSeconds,
                isHighlight: noteHighlight
            });
            setNotes((prev) => [...prev, newNote].sort((a, b) => a.timestampSeconds - b.timestampSeconds));
            setNoteText('');
            setNoteHighlight(false);
        } catch (error) {
            console.error("Failed to add note", error);
            toast.error("Could not save note");
        } finally {
            setSavingNote(false);
        }
    };

    const handleDeleteNote = async (noteId: string) => {
        if (!id) return;
        try {
            await deleteLectureNote(id, noteId);
            setNotes((prev) => prev.filter(n => n._id !== noteId));
        } catch (error) {
            toast.error("Failed to delete note");
        }
    };

    const handleToggleHighlight = async (note: LectureNote) => {
        if (!id) return;
        try {
            const updated = await updateLectureNote(id, note._id, { isHighlight: !note.isHighlight });
            setNotes((prev) => prev.map(n => (n._id === note._id ? updated : n)));
        } catch (error) {
            toast.error("Failed to update note");
        }
    };

    const formatTime = (seconds: number) => {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        if (hrs > 0) return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const seekTo = (seconds: number) => {
        if (!videoRef.current) return;
        videoRef.current.currentTime = seconds;
        videoRef.current.play().catch(() => undefined);
    };

    const handleQuizSubmit = () => {
        if (!lecture || !lecture.aiInfo) return;

        let correctCount = 0;
        lecture.aiInfo.quiz.forEach((q, idx) => {
            if (quizAnswers[idx] === q.correctAnswer) {
                correctCount++;
            }
        });
        setScore(correctCount);
        setQuizSubmitted(true);
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="animate-spin text-primary" /></div>;
    if (!lecture) return <div className="p-10 text-center">Lecture not found</div>;

    const hasAI = !!lecture.aiInfo;
    const hasFlashcards = !!lecture.aiInfo?.flashcards && lecture.aiInfo.flashcards.length > 0;

    return (
        <div className="min-h-screen bg-[#09090b] text-white selection:bg-primary/20 flex flex-col font-sans">
            {/* Header */}
            <header className="h-16 border-b border-white/5 bg-black/40 backdrop-blur-xl fixed top-0 left-0 right-0 z-50 flex items-center px-6 gap-4">
                <button
                    onClick={() => navigate('/lectures')}
                    className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <h1 className="text-lg font-medium tracking-wide bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
                    {lecture.title}
                </h1>
                <div className="ml-auto flex items-center gap-3">
                    <span className="text-xs px-3 py-1 bg-white/5 border border-white/10 rounded-full text-zinc-400">
                        Study Mode
                    </span>
                </div>
            </header>

            <div className="flex-grow flex flex-col lg:flex-row pt-16 h-screen overflow-hidden">
                {/* Left: Video Player */}
                <div className="lg:w-[70%] bg-black relative flex items-center justify-center group">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent pointer-events-none z-10" />
                    <video
                        ref={videoRef}
                        controls={isUnlocked} // Hide native controls if locked (optional, or custom controls)
                        className={`w-full h-full object-contain max-h-[calc(100vh-4rem)] z-0 shadow-2xl ${!isUnlocked && 'filter blur-sm mt-10 opacity-50'}`} // Blur if locked? Or just blur when limit hit? User said "Blurred locked UI" which implies the whole time? Or only after preview? "First 2-3 mins free". It should probably be clear *during* preview, then blur.
                        // Let's blur only when > limit? But state update might be slow.
                        // Better: Show overlay.
                        onTimeUpdate={handleTimeUpdate}
                        onEnded={handleEnded}
                        onPlay={handleVideoPlay}
                    >
                        {/* Stream URL */}
                        <source src={`${import.meta.env.VITE_API_URL || 'http://localhost:5001/api'}/lectures/${lecture._id}/stream`} type="video/mp4" />
                        <source src={lecture.videoUrl} type="video/mp4" />
                        Your browser does not support the video tag.
                    </video>

                    {!isUnlocked && (
                        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
                            {/* Persistent 'Preview Mode' badge */}
                            <div className="absolute top-6 left-6 bg-amber-500/20 backdrop-blur-md border border-amber-500/50 text-amber-500 px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider">
                                Free Preview
                            </div>
                        </div>
                    )}

                    {!isUnlocked && previewEnded && (
                        <div className="absolute inset-0 bg-black/80 backdrop-blur-md z-30 flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-300">
                            <Lock className="w-16 h-16 text-primary mb-6" /> {/* Lock icon needs import */}
                            <h2 className="text-3xl font-bold text-white mb-2">Preview Ended</h2>
                            <p className="text-zinc-400 max-w-md mb-8">
                                Unlock the full lecture to continue watching, access AI notes, and take the quiz.
                            </p>
                            <Button
                                variant="primary"
                                className="px-8 py-4 text-lg"
                                onClick={() => navigate('/lectures')} // Or trigger unlock modal? For now redirect to library or simple unlock logic
                            >
                                Unlock Now
                            </Button>
                        </div>
                    )}
                </div>

                {/* Right: Study Tools */}
                <div className="lg:w-[30%] border-l border-white/5 bg-zinc-900/50 backdrop-blur-3xl flex flex-col relative">
                    {/* Tabs */}
                    <div className="flex border-b border-white/5 p-1 bg-black/20">
                        {['overview', 'summary', 'keypoints', 'quiz', 'flashcards', 'notes', 'reviews', 'discussion'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab as any)}
                                className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider transition-all relative ${activeTab === tab ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                                    }`}
                            >
                                {tab}
                                {activeTab === tab && (
                                    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary shadow-[0_0_10px_rgba(var(--primary),0.5)]" />
                                )}
                            </button>
                        ))}
                    </div>

                    <div className="flex-grow overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                        {activeTab === 'overview' && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div>
                                    <h2 className="text-3xl font-bold bg-gradient-to-br from-white via-zinc-200 to-zinc-500 bg-clip-text text-transparent mb-2">
                                        {lecture.subject}
                                    </h2>
                                    <p className="text-zinc-400 flex items-center gap-2">
                                        <Clock className="w-4 h-4" /> {lecture.durationHours} hours
                                    </p>
                                    {lecture.tags && lecture.tags.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mt-3">
                                            {lecture.tags.map((tag) => (
                                                <span key={tag} className="text-[10px] px-2 py-1 rounded-full border border-white/10 text-zinc-400">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {lecture.description && (
                                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-zinc-300 leading-relaxed">
                                        {lecture.description}
                                    </div>
                                )}

                                <div className="p-6 rounded-2xl bg-gradient-to-br from-zinc-800/50 to-zinc-900/50 border border-white/5 backdrop-blur-sm shadow-xl">
                                    <h3 className="font-semibold mb-3 flex items-center gap-2 text-primary">
                                        <FileText className="w-4 h-4" /> AI Assistant
                                    </h3>
                                    <p className="text-sm text-zinc-400 mb-6 leading-relaxed">
                                        Enhance your learning with AI-generated notes. Get a quick summary, extract key takeaways, and test your knowledge with a generated quiz.
                                    </p>
                                    {!hasAI ? (
                                        <button
                                            onClick={handleGenerate}
                                            disabled={generating}
                                            className="w-full py-3 rounded-xl bg-primary text-black font-bold text-sm tracking-wide shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                                        >
                                            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <HelpCircle className="w-4 h-4" />}
                                            Generate AI Notes
                                        </button>
                                    ) : (
                                        <div className="w-full py-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm font-medium flex items-center justify-center gap-2">
                                            <CheckCircle className="w-4 h-4" /> AI Content Ready
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {activeTab === 'summary' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                                {!hasAI ? (
                                    <div className="flex flex-col items-center justify-center h-64 text-zinc-500 space-y-4">
                                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                                            <FileText className="w-6 h-6 opacity-20" />
                                        </div>
                                        <p>Generate notes in Overview to see summary.</p>
                                    </div>
                                ) : (
                                    <div className="prose prose-invert max-w-none">
                                        <h3 className="text-xl font-semibold mb-4 text-white">Lecture Summary</h3>
                                        <p className="text-zinc-300 leading-relaxed text-sm bg-white/5 p-6 rounded-2xl border border-white/5">
                                            {lecture.aiInfo?.summary}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'keypoints' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                                {!hasAI ? (
                                    <div className="flex flex-col items-center justify-center h-64 text-zinc-500 space-y-4">
                                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                                            <List className="w-6 h-6 opacity-20" />
                                        </div>
                                        <p>Generate notes to see key points.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <h3 className="text-xl font-semibold mb-4 text-white">Key Takeaways</h3>
                                        <div className="space-y-3">
                                            {lecture.aiInfo?.keyPoints.map((point, i) => (
                                                <div key={i} className="flex gap-4 items-start bg-zinc-900/80 border border-white/5 p-4 rounded-xl hover:border-white/10 transition-colors group">
                                                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0 mt-0.5 group-hover:bg-primary/20 group-hover:scale-110 transition-all">
                                                        {i + 1}
                                                    </div>
                                                    <span className="text-sm text-zinc-300 leading-relaxed">{point}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'quiz' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                                {!hasAI ? (
                                    <div className="flex flex-col items-center justify-center h-64 text-zinc-500 space-y-4">
                                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                                            <HelpCircle className="w-6 h-6 opacity-20" />
                                        </div>
                                        <p>Generate notes to access the quiz.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-8">
                                        <div className="flex justify-between items-center mb-2 pb-4 border-b border-white/5">
                                            <h3 className="text-xl font-semibold text-white">Practice Quiz</h3>
                                            {quizSubmitted && (
                                                <span className={`text-sm font-bold px-4 py-1.5 rounded-full ${score === lecture.aiInfo!.quiz.length ? 'bg-green-500/20 text-green-400' : 'bg-primary/20 text-primary'
                                                    }`}>
                                                    Score: {score} / {lecture.aiInfo!.quiz.length}
                                                </span>
                                            )}
                                        </div>

                                        {lecture.aiInfo?.quiz.map((q, qIdx) => (
                                            <div key={qIdx} className="space-y-4">
                                                <p className="font-medium text-zinc-200 text-sm leading-relaxed">
                                                    <span className="text-zinc-500 mr-2">{qIdx + 1}.</span>
                                                    {q.question}
                                                </p>
                                                <div className="grid gap-2 pl-6">
                                                    {q.options.map((opt, oIdx) => {
                                                        const isSelected = quizAnswers[qIdx] === oIdx;
                                                        const isCorrect = q.correctAnswer === oIdx;
                                                        const showResult = quizSubmitted;

                                                        let btnClass = "w-full text-left px-4 py-3 rounded-lg text-sm transition-all border duration-200 ";
                                                        if (showResult) {
                                                            if (isCorrect) btnClass += "bg-green-500/10 border-green-500/50 text-green-200";
                                                            else if (isSelected) btnClass += "bg-red-500/10 border-red-500/50 text-red-200";
                                                            else btnClass += "border-transparent text-zinc-500 opacity-40 grayscale";
                                                        } else {
                                                            if (isSelected) btnClass += "bg-primary/20 border-primary text-primary font-medium hover:bg-primary/25";
                                                            else btnClass += "bg-white/5 border-transparent text-zinc-400 hover:bg-white/10 hover:text-zinc-200";
                                                        }

                                                        return (
                                                            <button
                                                                key={oIdx}
                                                                onClick={() => !quizSubmitted && setQuizAnswers(prev => ({ ...prev, [qIdx]: oIdx }))}
                                                                className={btnClass}
                                                                disabled={quizSubmitted}
                                                            >
                                                                {opt}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))}

                                        <div className="pt-6">
                                            {!quizSubmitted ? (
                                                <button
                                                    onClick={handleQuizSubmit}
                                                    className="w-full btn-primary py-3 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-shadow disabled:opacity-50 disabled:cursor-not-allowed"
                                                    disabled={Object.keys(quizAnswers).length < lecture.aiInfo!.quiz.length}
                                                >
                                                    Submit Answers
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        setQuizSubmitted(false);
                                                        setQuizAnswers({});
                                                        setScore(0);
                                                    }}
                                                    className="w-full py-3 rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white transition-colors"
                                                >
                                                    Retake Quiz
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                        {activeTab === 'flashcards' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                                {!hasAI || !hasFlashcards ? (
                                    <div className="flex flex-col items-center justify-center h-64 text-zinc-500 space-y-4">
                                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                                            <FileText className="w-6 h-6 opacity-20" />
                                        </div>
                                        <p>Generate notes to access flashcards.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-5">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-xl font-semibold text-white">Flashcards</h3>
                                            <span className="text-xs text-zinc-500">{lecture.aiInfo!.flashcards!.length} cards</span>
                                        </div>
                                        <div className="space-y-4">
                                            {lecture.aiInfo!.flashcards!.map((card, idx) => (
                                                <div key={idx} className="bg-zinc-900/80 border border-white/5 rounded-xl p-4">
                                                    <div className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Front</div>
                                                    <div className="text-sm text-white font-semibold mb-4">{card.front}</div>
                                                    <div className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Back</div>
                                                    <div className="text-sm text-zinc-300 leading-relaxed">{card.back}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                        {activeTab === 'notes' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-6">
                                <div className="bg-zinc-900/60 border border-white/5 rounded-2xl p-4 space-y-3">
                                    <div className="flex items-center gap-2">
                                        <StickyNote className="w-4 h-4 text-primary" />
                                        <h3 className="text-sm font-semibold text-white">Timestamped Notes</h3>
                                    </div>
                                    <textarea
                                        value={noteText}
                                        onChange={(e) => setNoteText(e.target.value)}
                                        placeholder="Write a note. We’ll save it with the current timestamp."
                                        className="w-full min-h-[80px] bg-black/20 border border-white/10 rounded-xl p-3 text-sm text-zinc-200 placeholder:text-zinc-600 outline-none focus:border-primary/40"
                                    />
                                    <div className="flex items-center justify-between gap-3 flex-wrap">
                                        <label className="inline-flex items-center gap-2 text-xs text-zinc-400">
                                            <input
                                                type="checkbox"
                                                checked={noteHighlight}
                                                onChange={(e) => setNoteHighlight(e.target.checked)}
                                                className="accent-primary"
                                            />
                                            Mark as highlight
                                        </label>
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={() => videoRef.current?.pause()}
                                                className="text-xs text-zinc-500 hover:text-zinc-300"
                                            >
                                                Pause video
                                            </button>
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                className="px-4"
                                                isLoading={savingNote}
                                                leftIcon={!savingNote && <StickyNote className="w-3.5 h-3.5" />}
                                                onClick={handleAddNote}
                                                disabled={!noteText.trim()}
                                            >
                                                Save Note
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-3">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                        <input
                                            value={noteSearch}
                                            onChange={(e) => setNoteSearch(e.target.value)}
                                            placeholder="Search your notes..."
                                            className="w-full h-10 pl-10 pr-4 rounded-xl bg-black/40 border border-white/10 text-sm text-zinc-200 placeholder:text-zinc-600 outline-none focus:border-primary/40"
                                        />
                                    </div>
                                    <button
                                        onClick={() => setShowHighlightsOnly((prev) => !prev)}
                                        className={`h-10 px-4 rounded-xl border text-xs font-semibold uppercase tracking-wide transition-all flex items-center gap-2 ${showHighlightsOnly
                                            ? 'bg-primary/20 border-primary/40 text-primary'
                                            : 'bg-white/5 border-white/10 text-zinc-400 hover:text-zinc-200'
                                            }`}
                                    >
                                        <Highlighter className="w-4 h-4" />
                                        Highlights
                                    </button>
                                </div>

                                {notesLoading ? (
                                    <div className="text-center text-zinc-500 py-6">Loading notes...</div>
                                ) : notes.length === 0 ? (
                                    <div className="text-center text-zinc-500 py-10">
                                        No notes yet. Save your first highlight above.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {notes.map((note) => (
                                            <div
                                                key={note._id}
                                                className="group bg-zinc-900/70 border border-white/5 rounded-xl p-4 hover:border-primary/30 transition-colors"
                                            >
                                                <div className="flex items-center justify-between gap-3 mb-2">
                                                    <button
                                                        onClick={() => seekTo(note.timestampSeconds)}
                                                        className="text-xs font-semibold text-primary hover:underline"
                                                    >
                                                        {formatTime(note.timestampSeconds)}
                                                    </button>
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => handleToggleHighlight(note)}
                                                            className={`text-xs px-2 py-1 rounded-lg border ${note.isHighlight ? 'bg-primary/20 border-primary/40 text-primary' : 'border-white/10 text-zinc-500 hover:text-zinc-200'
                                                                }`}
                                                        >
                                                            {note.isHighlight ? 'Highlighted' : 'Highlight'}
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteNote(note._id)}
                                                            className="text-zinc-500 hover:text-red-400"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                                <p className="text-sm text-zinc-200 leading-relaxed">{note.text}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                        {activeTab === 'reviews' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-6">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xl font-semibold text-white">Reviews</h3>
                                    <button
                                        onClick={() => setReviewModalOpen(true)}
                                        className="btn-primary px-4 py-2 text-xs rounded-lg flex items-center gap-2"
                                    >
                                        <Star className="w-3 h-3 fill-current" /> Rate Lecture
                                    </button>
                                </div>

                                {reviews.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-64 text-zinc-500 space-y-4">
                                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                                            <MessageSquare className="w-6 h-6 opacity-20" />
                                        </div>
                                        <p>No reviews yet. Be the first!</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {reviews.map((review) => (
                                            <div key={review._id} className="bg-zinc-900/80 border border-white/5 p-4 rounded-xl">
                                                <div className="flex items-start justify-between mb-2">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold border border-white/10">
                                                            {review.reviewer?.name?.charAt(0) || '?'}
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-bold text-white">{review.reviewer?.name || 'Unknown User'}</p>
                                                            <p className="text-xs text-zinc-500">{new Date(review.createdAt).toLocaleDateString()}</p>
                                                        </div>
                                                    </div>
                                                    <StarRating rating={review.rating} size={12} />
                                                </div>
                                                <p className="text-sm text-zinc-300 leading-relaxed mt-2 pl-11">{review.comment}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                        {activeTab === 'discussion' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                                <DiscussionBoard lectureId={id} />
                            </div>
                        )}
                    </div>
                </div>

                <ReviewModal
                    isOpen={reviewModalOpen}
                    onClose={() => setReviewModalOpen(false)}
                    type="lecture"
                    targetId={id || ''}
                    onReviewSubmitted={refreshReviews}
                />
            </div>
        </div>
    );
};

export default LectureStudy;
