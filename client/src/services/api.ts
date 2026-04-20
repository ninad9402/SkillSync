import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
});

// Add auth token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

export default api;

export const updateProgress = async (lectureId: string, watchedSeconds: number, isCompleted: boolean = false) => {
    const { data } = await api.post('/progress', { lectureId, watchedSeconds, isCompleted });
    return data;
};

export const getProgress = async (lectureId: string) => {
    const { data } = await api.get(`/progress/${lectureId}`);
    return data;
};

export const getUserProgress = async () => {
    const { data } = await api.get('/progress');
    return data;
};

export const getProgressSummary = async () => {
    const { data } = await api.get('/progress/summary');
    return data;
};

export const getLectureNotes = async (lectureId: string, params?: { q?: string; highlights?: boolean }) => {
    const { data } = await api.get(`/lectures/${lectureId}/notes`, {
        params: {
            q: params?.q || undefined,
            highlights: params?.highlights ? 'true' : undefined
        }
    });
    return data;
};

export const createLectureNote = async (lectureId: string, payload: { text: string; timestampSeconds: number; isHighlight?: boolean }) => {
    const { data } = await api.post(`/lectures/${lectureId}/notes`, payload);
    return data;
};

export const updateLectureNote = async (lectureId: string, noteId: string, payload: { text?: string; timestampSeconds?: number; isHighlight?: boolean }) => {
    const { data } = await api.put(`/lectures/${lectureId}/notes/${noteId}`, payload);
    return data;
};

export const deleteLectureNote = async (lectureId: string, noteId: string) => {
    const { data } = await api.delete(`/lectures/${lectureId}/notes/${noteId}`);
    return data;
};

export const incrementLectureView = async (lectureId: string) => {
    const { data } = await api.post(`/lectures/${lectureId}/view`);
    return data;
};
