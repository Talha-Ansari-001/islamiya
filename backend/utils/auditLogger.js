import pool from '../config/db.js';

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
        beforeData ? JSON.stringify(beforeData) : null,
        afterData ? JSON.stringify(afterData) : null,
        ip
      ]
    );
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}