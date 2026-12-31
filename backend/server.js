import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import studentRoutes from './routes/studentRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import marksRoutes from './routes/marksRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import feeRoutes from './routes/feeRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js'; // <-- Added Certificate Routes
import authRoutes from './routes/authRoutes.js';
import { initLateFeeCron } from './services/cronService.js';

const app = express();
// Render terminates TLS in front of the API; locally there is no proxy, so
// trusting XFF would let any client forge req.ip (used by audit logs and rate limits).
// Render has more than one proxy in front of the app, so 1 hop gives an internal
// 10.x address. Check the IP in the audit log; TRUST_PROXY_HOPS overrides the count.
const proxyHops = Number(process.env.TRUST_PROXY_HOPS) || 3;
app.set('trust proxy', process.env.NODE_ENV === 'production' ? proxyHops : false);
const PORT = process.env.PORT || 5000;

// Resolve __dirname in ES module context
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Middleware ──────────────────────────────────────────────────────────────
// Security headers (I-06): helmet with restrictive CSP
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", process.env.CORS_ORIGIN || 'http://localhost:5173'],
    },
  },
  crossOriginEmbedderPolicy: false, // needed for inline styles/assets
}));

// Cookie parsing for HttpOnly JWT (C-02)
app.use(cookieParser());

// CORS restricted to frontend domain with credentials (I-05, C-02)
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

const originAllowlist = corsOrigin
  .split(',')
  .map((o) => o.trim())
  .filter((o) => o.length > 0);

app.use(express.json({ limit: '10mb' }));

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

// Global error handler (I-04): never leak raw error details to client
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
  });
});

app.listen(PORT, () => {
  console.log(`🚀 H.M.Y. Matru English School API running on http://localhost:${PORT}`);
  console.log(`📂 Student photos served at /uploads/student_photos/`);
  console.log("=================================");
  console.log("CORS_ORIGIN from .env:", process.env.CORS_ORIGIN);
  console.log("Final CORS Origin:", corsOrigin);
  console.log("Origin Allowlist:", originAllowlist);
  console.log("=================================");
  initLateFeeCron();
});