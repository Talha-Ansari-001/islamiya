import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import studentRoutes     from './routes/studentRoutes.js';
import exportRoutes      from './routes/exportRoutes.js';
import marksRoutes       from './routes/marksRoutes.js';
import uploadRoutes      from './routes/uploadRoutes.js';
import feeRoutes         from './routes/feeRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js'; // <-- Added Certificate Routes
import authRoutes        from './routes/authRoutes.js';
import { initLateFeeCron } from './services/cronService.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Resolve __dirname in ES module context
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve uploaded student photos as static files
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'public/uploads'), {
    maxAge: '7d',
    immutable: true,
    etag: true,
  })
);

// ── API Routes ──────────────────────────────────────────────────────────────
app.use('/api', uploadRoutes);
app.use('/api', studentRoutes);
app.use('/api', exportRoutes);
app.use('/api', marksRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/certificates', certificateRoutes); // <-- Registered /api/certificates
app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  const isProd = process.env.NODE_ENV === 'production';
  res.status(500).json({
    error: 'Internal server error',
    message: isProd ? 'An unexpected error occurred' : err.message,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 H.M.Y. Matru English School API running on http://localhost:${PORT}`);
  console.log(`📂 Student photos served at /uploads/student_photos/`);
  initLateFeeCron();
});