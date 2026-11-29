import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { Request } from 'express';

// --- Video Upload Config ---
const videoStorage = multer.diskStorage({
    destination(req, file, cb) {
        const dir = path.resolve(__dirname, '../../uploads/lectures');
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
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
        const dir = path.resolve(__dirname, '../../uploads/profiles');
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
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
