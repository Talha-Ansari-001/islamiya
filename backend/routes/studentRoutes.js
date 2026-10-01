import { Router } from 'express';
import crypto from 'crypto';
import pool from '../config/db.js';

const router = Router();

// ---------------------------------------------------------------------------
// Encryption & Masking helpers for Aadhaar (AES-256-CBC)
// ---------------------------------------------------------------------------
const ALGO = 'aes-256-cbc';
const getSecretKey = () =>
  Buffer.from((process.env.ENCRYPTION_KEY || 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6').padEnd(32, '0').slice(0, 32));

function encryptAadhaar(plainText) {
  if (!plainText || !plainText.trim()) return null;
  const key = getSecretKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText.trim(), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, encrypted]);
}

function decryptAadhaar(encryptedBuffer) {
  if (!encryptedBuffer) return null;
  try {
    const key = getSecretKey();
    const iv = encryptedBuffer.slice(0, 16);
    const ciphertext = encryptedBuffer.slice(16);
    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch (e) {
    return null;
  }
}

function maskAadhaar(decryptedStr) {
  if (!decryptedStr) return null;
  const cleaned = decryptedStr.replace(/\s+/g, '');
  if (cleaned.length >= 4) {
    return `•••• •••• ${cleaned.slice(-4)}`;
  }
  return '•••• •••• ••••';
}

// ---------------------------------------------------------------------------
// GET /api/students  — List with filters (std, division, academic_year, search)
// ---------------------------------------------------------------------------
router.get('/students', async (req, res, next) => {
  try {
    const {
      std,
      division,
      academic_year = '2026-2027',
      search,
    } = req.query;

    let sql = `
      SELECT
        s.student_id, s.gr_no,
        CONCAT(s.first_name, ' ', COALESCE(s.middle_name, ''), ' ', s.last_name) AS student_name,
        s.first_name, s.middle_name, s.last_name,
        s.gender, s.dob, s.blood_group,
        s.contact_no, s.emergency_contact_no, s.guardian_email,
        s.address_line, s.city, s.state, s.pincode,
        s.photo_filename, s.aadhaar_encrypted,
        s.created_at,
        ae.enrollment_id, ae.std, ae.division, ae.roll_no,
        ae.status, ae.academic_year
      FROM students s
      JOIN academic_enrollments ae ON s.student_id = ae.student_id
      WHERE ae.academic_year = ?
    `;
    const params = [academic_year];

    if (std && std !== 'All') {
      sql += ' AND ae.std = ?';
      params.push(std);
    }
    if (division && division !== 'All') {
      sql += ' AND ae.division = ?';
      params.push(division);
    }
    if (search && search.trim()) {
      sql += ' AND (s.first_name LIKE ? OR s.last_name LIKE ? OR s.gr_no LIKE ? OR CONCAT(s.first_name, " ", s.last_name) LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY ae.std, ae.division, ae.roll_no ASC';

    const [rows] = await pool.query(sql, params);

    // Transform rows to include masked aadhaar & identity compliance tag
    const mapped = rows.map((r) => {
      const decrypted = decryptAadhaar(r.aadhaar_encrypted);
      const masked = maskAadhaar(decrypted);
      return {
        ...r,
        aadhaar_encrypted: undefined, // Never expose raw binary ciphertext
        aadhaar_masked: masked || 'Encrypted (AES-256)',
        has_aadhaar: Boolean(r.aadhaar_encrypted),
        identity_status: r.aadhaar_encrypted ? 'Encrypted (AES-256)' : 'Unset',
      };
    });

    res.json(mapped);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/students/recent  — Recently enrolled students (limit 5)
// ---------------------------------------------------------------------------
router.get('/students/recent', async (req, res, next) => {
  try {
    const academic_year = req.query.academic_year || '2026-2027';

    const [rows] = await pool.query(
      `SELECT
        s.student_id, s.gr_no,
        CONCAT(s.first_name, ' ', COALESCE(s.middle_name, ''), ' ', s.last_name) AS student_name,
        s.gender, s.dob, s.contact_no, s.photo_filename, s.aadhaar_encrypted, s.created_at,
        ae.std, ae.division, ae.roll_no, ae.status
       FROM students s
       JOIN academic_enrollments ae ON s.student_id = ae.student_id
       WHERE ae.academic_year = ?
       ORDER BY s.student_id DESC
       LIMIT 5`,
      [academic_year]
    );

    const mapped = rows.map((r) => ({
      ...r,
      aadhaar_encrypted: undefined,
      aadhaar_masked: maskAadhaar(decryptAadhaar(r.aadhaar_encrypted)) || 'Encrypted (AES-256)',
      identity_status: r.aadhaar_encrypted ? 'Verified & Encrypted' : 'Pending',
    }));

    res.json(mapped);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/students/stats  — Dashboard counters & security metrics
// ---------------------------------------------------------------------------
router.get('/students/stats', async (req, res, next) => {
  try {
    const academic_year = req.query.academic_year || '2026-2027';

    const [[{ totalStudents }]] = await pool.query(
      `SELECT COUNT(*) AS totalStudents
       FROM academic_enrollments
       WHERE academic_year = ? AND status = 'Active'`,
      [academic_year]
    );

    const [[{ totalClasses }]] = await pool.query(
      `SELECT COUNT(DISTINCT CONCAT(std, '-', division)) AS totalClasses
       FROM academic_enrollments
       WHERE academic_year = ? AND status = 'Active'`,
      [academic_year]
    );

    const [[{ totalEncrypted }]] = await pool.query(
      `SELECT COUNT(DISTINCT s.student_id) AS totalEncrypted
       FROM students s
       JOIN academic_enrollments ae ON s.student_id = ae.student_id
       WHERE ae.academic_year = ? AND s.aadhaar_encrypted IS NOT NULL`,
      [academic_year]
    );

    res.json({
      totalStudents: totalStudents || 0,
      totalClasses: totalClasses || 0,
      totalEncrypted: totalEncrypted || 0,
      complianceRate: totalStudents ? Math.round((totalEncrypted / totalStudents) * 100) : 100,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /api/students  — Create student + enrollment in a transaction
// ---------------------------------------------------------------------------
router.post('/students', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const {
      gr_no, first_name, middle_name, last_name, gender, dob,
      blood_group, address_line, city, state, pincode,
      contact_no, emergency_contact_no, guardian_email,
      aadhaar, photo_filename,
      // Enrollment fields
      academic_year = '2026-2027', std, division, roll_no,
    } = req.body;

    if (!gr_no || !first_name || !last_name || !dob || !contact_no || !address_line || !std || !division || !roll_no) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Encrypt aadhaar with AES-256-CBC
    const aadhaarEncrypted = encryptAadhaar(aadhaar);

    const [studentResult] = await conn.execute(
      `INSERT INTO students
        (gr_no, first_name, middle_name, last_name, gender, dob,
         blood_group, address_line, city, state, pincode,
         contact_no, emergency_contact_no, guardian_email,
         aadhaar_encrypted, photo_filename)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        gr_no.trim(),
        first_name.trim(),
        middle_name ? middle_name.trim() : null,
        last_name.trim(),
        gender,
        dob,
        blood_group || null,
        address_line.trim(),
        city ? city.trim() : 'Bhiwandi',
        state ? state.trim() : 'Maharashtra',
        pincode ? pincode.trim() : null,
        contact_no.trim(),
        emergency_contact_no ? emergency_contact_no.trim() : null,
        guardian_email ? guardian_email.trim() : null,
        aadhaarEncrypted,
        photo_filename ? photo_filename.trim() : null,
      ]
    );

    const studentId = studentResult.insertId;

    await conn.execute(
      `INSERT INTO academic_enrollments
        (student_id, academic_year, std, division, roll_no, status)
       VALUES (?, ?, ?, ?, ?, 'Active')`,
      [studentId, academic_year, std, division, parseInt(roll_no, 10)]
    );

    await conn.commit();

    res.status(201).json({
      message: 'Student profile created and identity encrypted successfully',
      student_id: studentId,
      gr_no,
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Duplicate entry: GR No or Roll No already assigned for this class and year.' });
    }
    next(err);
  } finally {
    conn.release();
  }
});

// ---------------------------------------------------------------------------
// PUT /api/students/:id  — Update student and enrollment
// ---------------------------------------------------------------------------
router.put('/students/:id', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const studentId = req.params.id;

    const {
      first_name, middle_name, last_name, gender, dob,
      blood_group, address_line, city, state, pincode,
      contact_no, emergency_contact_no, guardian_email,
      aadhaar, photo_filename,
      // Enrollment fields
      academic_year = '2026-2027', std, division, roll_no, status,
    } = req.body;

    // Build update for student
    let aadhaarEncrypted = undefined;
    if (aadhaar !== undefined && aadhaar !== '') {
      aadhaarEncrypted = encryptAadhaar(aadhaar);
    }

    if (aadhaarEncrypted !== undefined) {
      await conn.execute(
        `UPDATE students SET
          first_name = ?, middle_name = ?, last_name = ?, gender = ?, dob = ?,
          blood_group = ?, address_line = ?, city = ?, state = ?, pincode = ?,
          contact_no = ?, emergency_contact_no = ?, guardian_email = ?,
          aadhaar_encrypted = ?, photo_filename = ?
         WHERE student_id = ?`,
        [
          first_name, middle_name || null, last_name, gender, dob,
          blood_group || null, address_line, city || 'Bhiwandi', state || 'Maharashtra', pincode || null,
          contact_no, emergency_contact_no || null, guardian_email || null,
          aadhaarEncrypted, photo_filename || null,
          studentId,
        ]
      );
    } else {
      await conn.execute(
        `UPDATE students SET
          first_name = ?, middle_name = ?, last_name = ?, gender = ?, dob = ?,
          blood_group = ?, address_line = ?, city = ?, state = ?, pincode = ?,
          contact_no = ?, emergency_contact_no = ?, guardian_email = ?,
          photo_filename = ?
         WHERE student_id = ?`,
        [
          first_name, middle_name || null, last_name, gender, dob,
          blood_group || null, address_line, city || 'Bhiwandi', state || 'Maharashtra', pincode || null,
          contact_no, emergency_contact_no || null, guardian_email || null,
          photo_filename || null,
          studentId,
        ]
      );
    }

    if (std && division && roll_no) {
      await conn.execute(
        `UPDATE academic_enrollments SET
          std = ?, division = ?, roll_no = ?, status = ?
         WHERE student_id = ? AND academic_year = ?`,
        [std, division, parseInt(roll_no, 10), status || 'Active', studentId, academic_year]
      );
    }

    await conn.commit();
    res.json({ message: 'Student updated successfully' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/students/:id  — Delete student and cascaded enrollments
// ---------------------------------------------------------------------------
router.delete('/students/:id', async (req, res, next) => {
  try {
    const studentId = req.params.id;
    await pool.query('DELETE FROM students WHERE student_id = ?', [studentId]);
    res.json({ message: 'Student record deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
