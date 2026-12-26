import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import pool from '../config/db.js';
import { logAudit, redact } from '../utils/auditLogger.js';

const router = express.Router();
function validateJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || typeof secret !== 'string' || secret.trim().length < 32) {
    console.error('FATAL: JWT_SECRET environment variable is missing or shorter than 32 characters.');
    process.exit(1);
  }
  return secret.trim();
}

const JWT_SECRET = validateJwtSecret();

// ── Rate limiting: 5 failed login attempts per minute per IP (C-01) ──
const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Too many login attempts. Please try again after 1 minute.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware to verify JWT & Role (supports HttpOnly cookie from C-02)
export function authenticateToken(req, res, next) {
  let token = null;
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies && req.cookies.hmy_token) {
    token = req.cookies.hmy_token;
  }
  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    req.user = user;
    next();
  });
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied: Insufficient permissions.' });
    }
    next();
  };
}

// 1. Login Endpoint (8-hour session) — sets HttpOnly cookie (C-02), rate-limited (C-01)
router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username.trim()]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const user = rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      await logAudit({ userId: user.user_id, username: user.username, actionType: 'LOGIN_FAILED', req });
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // Generate token valid for 8 hours
    const token = jwt.sign(
      { user_id: user.user_id, username: user.username, role: user.role, full_name: user.full_name },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    await logAudit({ userId: user.user_id, username: user.username, actionType: 'LOGIN_SUCCESS', req });

    // Set JWT in HttpOnly, Secure, SameSite=Strict cookie instead of raw JSON (C-02)
    res.cookie('hmy_token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 8 * 60 * 60 * 1000,
      path: '/',
    });

    res.json({
      success: true,
      user: { user_id: user.user_id, username: user.username, role: user.role, full_name: user.full_name }
    });
  } catch (err) {
    next(err);
  }
});

// 2. Get All Users (Admin Only)
router.get('/users', authenticateToken, requireRole('admin'), async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT user_id, username, role, full_name, created_at FROM users ORDER BY user_id DESC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// 3. Create User (Admin Only)
router.post('/users', authenticateToken, requireRole('admin'), async (req, res, next) => {
  try {
    const { username, password, role, full_name } = req.body;
    if (!username || !password || !role || !full_name) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const [result] = await pool.execute(
      'INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, ?, ?)',
      [username.trim(), password_hash, role, full_name.trim()]
    );

    await logAudit({
      userId: req.user.user_id,
      username: req.user.username,
      actionType: 'CREATE_USER',
      targetEntity: 'user',
      targetId: result.insertId,
      afterData: { username, role, full_name },
      req
    });

    res.status(201).json({ success: true, user_id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Username already exists.' });
    }
    next(err);
  }
});

// 4. Get Audit Logs (Admin Only)
// Without ?page it returns the latest 200 rows as an array (the old behaviour).
// With ?page it filters and paginates across the whole table.
const text = (value) => (typeof value === 'string' ? value.trim().slice(0, 100) : '');
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);
const clean = (row) => ({ ...row, before_data: redact(row.before_data), after_data: redact(row.after_data) });

router.get('/audit-logs', authenticateToken, requireRole('admin'), async (req, res, next) => {
  try {
    if (req.query.page === undefined) {
      const [rows] = await pool.query('SELECT * FROM audit_logs ORDER BY log_id DESC LIMIT 200');
      return res.json(rows.map(clean));
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const where = [];
    const values = [];
    const add = (sql, ...params) => { where.push(sql); values.push(...params); };

    const action = text(req.query.action);
    const user = text(req.query.user);
    const from = text(req.query.from);
    const to = text(req.query.to);
    const search = text(req.query.search).toLowerCase();

    if (action) add('action_type = ?', action);
    if (user) add('username = ?', user);
    if (isDate(from)) add('created_at >= ?', from);
    if (isDate(to)) add('created_at < DATE_ADD(?, INTERVAL 1 DAY)', to);
    if (search) {
      const like = (term) => `%${term.replace(/[\\%_]/g, '\\$&')}%`;
      const columns = ['username', 'target_entity', 'target_id', 'ip_address', 'before_data', 'after_data'];
      add(
        `(${columns.map((c) => `LOWER(CAST(${c} AS CHAR)) LIKE ?`).join(' OR ')} OR LOWER(action_type) LIKE ?)`,
        ...columns.map(() => like(search)),
        like(search.replace(/ /g, '_'))
      );
    }

    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM audit_logs ${clause}`, values);
    const [rows] = await pool.query(
      `SELECT * FROM audit_logs ${clause} ORDER BY log_id DESC LIMIT ? OFFSET ?`,
      [...values, limit, (page - 1) * limit]
    );
    const [actions] = await pool.query('SELECT DISTINCT action_type FROM audit_logs ORDER BY action_type');
    const [users] = await pool.query('SELECT DISTINCT username FROM audit_logs ORDER BY username');

    res.json({
      rows: rows.map(clean),
      total,
      actions: actions.map((r) => r.action_type),
      users: users.map((r) => r.username),
    });
  } catch (err) {
    next(err);
  }
});

// Logout endpoint — clears HttpOnly session cookie (C-02)
router.post('/logout', authenticateToken, async (req, res, next) => {
  try {
    await logAudit({ userId: req.user?.user_id, username: req.user?.username, actionType: 'LOGOUT', req });
    res.clearCookie('hmy_token', { path: '/', httpOnly: true, secure: true, sameSite: 'none' });
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/users/:id/reset-password (Admin Only)
router.put('/users/:id/reset-password', authenticateToken, requireRole('admin'), async (req, res, next) => {
  try {
    const { new_password } = req.body;
    if (!new_password || new_password.trim().length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(new_password.trim(), salt);

    const [result] = await pool.execute(
      'UPDATE users SET password_hash = ? WHERE user_id = ?',
      [password_hash, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    await logAudit({
      userId: req.user.user_id,
      username: req.user.username,
      actionType: 'RESET_USER_PASSWORD',
      targetEntity: 'user',
      targetId: req.params.id,
      req,
    });

    res.json({ success: true, message: 'Password reset successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;