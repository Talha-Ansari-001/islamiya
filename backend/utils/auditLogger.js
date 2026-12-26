import pool from '../config/db.js';

// Values under these keys are never stored or sent to the browser.
const SENSITIVE = /aadhaar|password|token|secret|_iv$|^iv$/i;

export function redact(value) {
  if (typeof value === 'string' && /^\s*[[{]/.test(value)) {
    try { return redact(JSON.parse(value)); } catch { return value; }
  }
  if (Array.isArray(value)) return value.map(redact);
  if (value === null || typeof value !== 'object' || value instanceof Date) return value;
  if (Buffer.isBuffer(value)) return '[hidden]';
  return Object.fromEntries(
    Object.entries(value).map(([key, v]) => [key, SENSITIVE.test(key) && v ? '[hidden]' : redact(v)])
  );
}

export async function logAudit({ userId, username, actionType, targetEntity, targetId, beforeData, afterData, req }) {
  try {
    // req.ip honours the trust-proxy setting and cannot be forged by a client header
    const ip = (req?.ip || req?.socket?.remoteAddress || '127.0.0.1').slice(0, 45);
    await pool.execute(
      `INSERT INTO audit_logs (user_id, username, action_type, target_entity, target_id, before_data, after_data, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId || null,
        username || 'System',
        actionType,
        targetEntity || null,
        targetId || null,
        beforeData ? JSON.stringify(redact(beforeData)) : null,
        afterData ? JSON.stringify(redact(afterData)) : null,
        ip
      ]
    );
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}