import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from './config/db.js';

async function resetAdmin() {
  try {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('password123', salt);
    
    await pool.execute(
      `UPDATE users SET password_hash = ? WHERE username = 'admin'`,
      [hash]
    );
    
    console.log('✅ Admin password successfully reset to "password123" using bcryptjs!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to reset password:', err);
    process.exit(1);
  }
}

resetAdmin();