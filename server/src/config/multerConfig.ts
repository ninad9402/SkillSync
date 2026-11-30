import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { Request } from 'express';

// Determine safe storage directory (serverless/Vercel or local)
const getUploadDir = (subfolder: string): string => {
    // If in serverless (Vercel / Lambda) or read-only filesystem, use os.tmpdir()
    if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
        const tmpDir = path.join(os.tmpdir(), 'uploads', subfolder);
        if (!fs.existsSync(tmpDir)) {
            fs.mkdirSync(tmpDir, { recursive: true });
        }
        return tmpDir;
    }

    const localDir = path.resolve(__dirname, `../../uploads/${subfolder}`);
    try {
        if (!fs.existsSync(localDir)) {
            fs.mkdirSync(localDir, { recursive: true });
        }
        return localDir;
    } catch {
        const fallback = path.join(os.tmpdir(), 'uploads', subfolder);
        if (!fs.existsSync(fallback)) {
            fs.mkdirSync(fallback, { recursive: true });
        }
        return fallback;
    }
};

// --- Video Upload Config ---
const videoStorage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, getUploadDir('lectures'));
    },
    filename(req, file, cb) {
        cb(
            null,
            `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`
        );
    },
});

function checkVideoFileType(file: Express.Multer.File, cb: FileFilterCallback) {
    const filetypes = /mp4|mov|avi|mkv|webm|quicktime/;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    const extname = filetypes.test(ext);
    const isVideoMime = file.mimetype.startsWith('video/') || filetypes.test(file.mimetype);

    if (extname || isVideoMime) {
        return cb(null, true);
    } else {
        cb(new Error('Videos only! Supported formats: mp4, webm, mov, avi, mkv'));
    }
}

const uploadVideo = multer({
    storage: videoStorage,
    limits: { fileSize: 500 * 1024 * 1024 }, // 500MB max
    fileFilter: function (req: Request, file: Express.Multer.File, cb: FileFilterCallback) {
        checkVideoFileType(file, cb);
    },
});

// --- Image Upload Config ---
const imageStorage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, getUploadDir('profiles'));
    },
    filename(req, file, cb) {
        cb(
            null,
            `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`
        );
    },
});

function checkImageFileType(file: Express.Multer.File, cb: FileFilterCallback) {
    const filetypes = /jpeg|jpg|png|webp|gif/;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    const extname = filetypes.test(ext);
    const isImageMime = file.mimetype.startsWith('image/');

    if (extname || isImageMime) {
        return cb(null, true);
    } else {
        cb(new Error('Images only! Supported formats: jpg, png, webp, gif'));
    }
}

const uploadImage = multer({
    storage: imageStorage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
    fileFilter: function (req: Request, file: Express.Multer.File, cb: FileFilterCallback) {
        checkImageFileType(file, cb);
    },
});

export { uploadVideo, uploadImage };
