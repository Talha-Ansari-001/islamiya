import pool from './config/db.js';

async function run() {
  try {
    const conn = await pool.getConnection();
    await conn.execute('ALTER TABLE students ADD COLUMN father_aadhaar_encrypted VARBINARY(255)');
    await conn.execute('ALTER TABLE students ADD COLUMN mother_aadhaar_encrypted VARBINARY(255)');
    console.log('Columns added');
    conn.release();
    process.exit(0);
  } catch (err) {
    if (err.code === 'ER_DUP_FIELDNAME') {
      console.log('Columns already exist');
    } else {
      console.error(err);
    }
    process.exit(1);
  }
}

run();
