import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import pool from '../config/db.js';

import { authenticateToken, requireRole } from './authRoutes.js';

const router = Router();

router.use('/students/upload-photo', authenticateToken, requireRole('admin', 'staff'));

// ── Protected student photo download (C-03) ──
// Serves student photos only to authenticated, authorized roles.
// Replaces the previously wide-open express.static('/uploads') mapping.
router.get('/students/:id/photo', authenticateToken, requireRole('admin', 'staff', 'accountant'), async (req, res) => {
  try {
    const studentId = parseInt(req.params.id, 10);
    if (!studentId || Number.isNaN(studentId) || studentId <= 0) {
      return res.status(400).json({ error: 'Valid student ID is required' });
    }

    // Look up the photo filename from the database (never trust client-supplied filename)
    const [rows] = await pool.query('SELECT photo_filename FROM students WHERE student_id = ?', [studentId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const photoFilename = rows[0].photo_filename;
    if (!photoFilename) {
      return res.status(404).json({ error: 'No photo on record for this student' });
    }

    // Resolve path safely — basename strips any traversal sequences
    const safeFilename = path.basename(photoFilename);
    const filePath = path.join(UPLOAD_DIR, safeFilename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Photo file not found on server' });
    }

    res.sendFile(filePath);
  } catch (err) {
    console.error('Photo download error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------------------------------------------------------
// Resolve __dirname in ES module context
// ---------------------------------------------------------------------------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Upload directory: backend/public/uploads/student_photos/
const UPLOAD_DIR = path.resolve(__dirname, '../public/uploads/student_photos');

// Ensure the directory exists at startup
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ---------------------------------------------------------------------------
// Strict allowlist MIME extension map
// ---------------------------------------------------------------------------
const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

// ---------------------------------------------------------------------------
// Multer storage — rename file to GR No immediately on disk
// ---------------------------------------------------------------------------
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),

  filename: (req, file, cb) => {
    const ext = MIME_EXT[file.mimetype];
    if (!ext) {
      const err = new Error('Unsupported image type.');
      err.code = 'INVALID_FILE_TYPE';
      return cb(err);
    }

    // GR No is sent as query param: POST /api/students/upload-photo?gr_no=HMY-2026-009
    const rawGr = (req.query.gr_no || req.body?.gr_no || 'UNKNOWN').trim();

    // Sanitise: keep alphanumeric, hyphens, underscores only
    const safeGr = rawGr.replace(/[^a-zA-Z0-9\-_]/g, '_');
    cb(null, `${safeGr}${ext}`);
  },
});

// ---------------------------------------------------------------------------
// Multer filter — allowed MIME types + 2 MB cap
// ---------------------------------------------------------------------------
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const fileFilter = (_req, file, cb) => {
  if (MIME_EXT[file.mimetype]) {
    cb(null, true);
  } else {
    cb(
      Object.assign(new Error('Unsupported image type.'), {
        code: 'INVALID_FILE_TYPE',
      }),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE_BYTES },
});

// ---------------------------------------------------------------------------
// POST /api/students/upload-photo
//   Query:  ?gr_no=HMY-2026-009
//   Body:   multipart/form-data  { photo: <File> }
//   Returns { filename, url, message }
// ---------------------------------------------------------------------------
router.post('/students/upload-photo', (req, res, next) => {
  // Use single-field upload, then handle multer errors manually for clean JSON responses
  upload.single('photo')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File too large. Maximum allowed size is 2 MB.' });
      }
      if (err.code === 'INVALID_FILE_TYPE') {
        return res.status(415).json({ error: err.message });
      }
      return next(err);
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No photo file received. Include a "photo" field.' });
    }

    // Relative public URL that gets stored in DB and served by Express static
    const publicUrl = `/uploads/student_photos/${req.file.filename}`;

    return res.status(201).json({
      message : 'Photo uploaded successfully.',
      filename: req.file.filename,
      url     : publicUrl,
    });
  });
});

// ---------------------------------------------------------------------------
// DELETE /api/students/upload-photo?filename=HMY-2026-009.jpg
//   Removes a previously uploaded photo from disk (e.g., on form reset)
// ---------------------------------------------------------------------------
router.delete('/students/upload-photo', (req, res) => {
  const { filename } = req.query;
  if (!filename) {
    return res.status(400).json({ error: 'filename query param is required.' });
  }

  // Security: strip any path traversal attempts
  const safeFilename = path.basename(filename);
  const filePath = path.join(UPLOAD_DIR, safeFilename);

  if (!fs.existsSync(filePath)) {
    // Already gone — idempotent success
    return res.json({ message: 'File not found or already deleted.' });
  }

  fs.unlink(filePath, (err) => {
    if (err) return res.status(500).json({ error: 'Failed to delete file.' });
    res.json({ message: 'Photo removed successfully.' });
  });
});

export default router;
