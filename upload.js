const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const AppError = require('../utils/AppError');

const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../../../uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED = new Set(['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.md', '.zip', '.png', '.jpg', '.jpeg']);

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    // random names: no collisions, and the original name is never used on disk
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    ALLOWED.has(ext) ? cb(null, true) : cb(new AppError(`File type ${ext || '(none)'} is not allowed`, 400));
  },
});

module.exports = { upload, uploadDir };
