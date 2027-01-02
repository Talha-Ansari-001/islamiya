import { Router } from 'express';
import crypto from 'crypto';
import pool from '../config/db.js';
import { authenticateToken, requireRole } from './authRoutes.js';
import { logAudit } from '../utils/auditLogger.js';

const router = Router();

// ---------------------------------------------------------------------------
// Encryption & Masking helpers for Aadhaar (AES-256-CBC) 
// ---------------------------------------------------------------------------
const ALGO = 'aes-256-cbc';

function validateEncryptionKey() {
  const key = process.env.ENCRYPTION_KEY;
  if (!key || typeof key !== 'string' || key.trim().length < 32) {
    console.error('FATAL: ENCRYPTION_KEY environment variable is missing or shorter than 32 characters.');
    process.exit(1);
  }
  if (key.trim().length > 32) {
    console.warn('WARN: ENCRYPTION_KEY is longer than 32 characters; only the first 32 characters are used.');
  }
  return Buffer.from(key.trim().slice(0, 32));
}

const SECRET_KEY = validateEncryptionKey();
const getSecretKey = () => SECRET_KEY;

function encryptAadhaar(plainText) {
  if (!plainText || !plainText.trim()) return null;
  const key = getSecretKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText.trim(), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, encrypted]);
}
function toNullableNumber(val) {
  if (val === undefined || val === null || val === '') return null;
  const cleaned = typeof val === 'string' ? val.trim() : val;
  if (cleaned === '') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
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

// Previous-school UDISE and UID numbers: blank, or exactly 11 digits.
const hasBadSchoolId = (body) =>
  [true, 1, '1'].includes(body.is_transferred) &&
  [body.last_school_udise_no, body.last_school_uid_no].some((v) => !/^(\d{11})?$/.test(String(v ?? '').trim()));
const SCHOOL_ID_ERROR = 'Last School UDISE No and UID No must be exactly 11 digits';

// Transferred-student columns, in SQL order. Unticked clears the previous-school details.
const TRANSFER_FIELDS = ['last_school_attended', 'last_school_std', 'last_school_result', 'last_school_udise_no', 'last_school_uid_no'];
const TRANSFER_COLUMNS = ['is_transferred', ...TRANSFER_FIELDS];
const transferValues = (body) => {
  const transferred = [true, 1, '1'].includes(body.is_transferred);
  return [
    transferred ? 1 : 0,
    ...TRANSFER_FIELDS.map((f) => (transferred ? String(body[f] ?? '').trim() || null : null)),
  ];
};

// ---------------------------------------------------------------------------
// GET /api/students  — List with filters (std, division, academic_year, search)
// ---------------------------------------------------------------------------
router.get('/students', authenticateToken, requireRole('admin', 'staff'), async (req, res, next) => {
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
        s.gender, s.dob, s.birth_place, s.caste, s.blood_group,
        s.contact_no, s.emergency_contact_no, s.guardian_email,
        s.address_line, s.city, s.state, s.pincode,
        s.photo_filename, s.aadhaar_encrypted,
        s.father_aadhaar_encrypted, s.mother_aadhaar_encrypted, s.mother_name,
        s.height_cm, s.weight_kg,
        s.is_transferred, s.last_school_attended, s.last_school_std, s.last_school_result,
        s.last_school_udise_no, s.last_school_uid_no,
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
      // SQL strings need single quotes: with ANSI_QUOTES on, "x" means a column name.
      sql += " AND (s.first_name LIKE ? OR s.last_name LIKE ? OR s.gr_no LIKE ? OR CONCAT(s.first_name, ' ', s.last_name) LIKE ?)";
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY ae.std, ae.division, ae.roll_no ASC';

    const [rows] = await pool.query(sql, params);

    // Transform rows to include masked aadhaar & identity compliance tag
    const mapped = rows.map((r) => {
      const decrypted = decryptAadhaar(r.aadhaar_encrypted);
      const masked = maskAadhaar(decrypted);
      const father_decrypted = decryptAadhaar(r.father_aadhaar_encrypted);
      const mother_decrypted = decryptAadhaar(r.mother_aadhaar_encrypted);

      // Inside your GET /api/students route mapping:
      const resData = {
        ...r,
        aadhaar_encrypted: undefined,
        father_aadhaar_encrypted: undefined,
        mother_aadhaar_encrypted: undefined,
        aadhaar_masked: masked || 'Encrypted (AES-256)',
        father_aadhaar_masked: maskAadhaar(father_decrypted),
        mother_aadhaar_masked: maskAadhaar(mother_decrypted),
        mother_name: r.mother_name || null,
        height_cm: r.height_cm || null,
        weight_kg: r.weight_kg || null,
        has_aadhaar: Boolean(r.aadhaar_encrypted),
        identity_status: r.aadhaar_encrypted ? 'Encrypted (AES-256)' : 'Unset',
      };

      return resData;
    });

    res.json(mapped);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/students/:id/aadhaar  — Reveal decrypted Aadhaar (Admin only)
// Writes an audit log entry on each access.
// ---------------------------------------------------------------------------
router.get('/students/:id/aadhaar', authenticateToken, requireRole('admin'), async (req, res, next) => {
  try {
    const studentId = parseInt(req.params.id, 10);
    if (!studentId || Number.isNaN(studentId)) {
      return res.status(400).json({ error: 'Valid student ID is required' });
    }

    const [rows] = await pool.query(
      `SELECT student_id, first_name, last_name, aadhaar_encrypted, father_aadhaar_encrypted, mother_aadhaar_encrypted
       FROM students WHERE student_id = ?`,
      [studentId]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'Student not found' });

    const student = rows[0];
    await logAudit({
      userId: req.user.user_id,
      username: req.user.username,
      actionType: 'VIEW_AADHAAR',
      targetEntity: 'students',
      targetId: studentId,
      afterData: { student_id: studentId, student_name: `${student.first_name} ${student.last_name}` },
      req,
    });

    res.json({
      student_id: studentId,
      aadhaar: decryptAadhaar(student.aadhaar_encrypted) || '',
      father_aadhaar: decryptAadhaar(student.father_aadhaar_encrypted) || '',
      mother_aadhaar: decryptAadhaar(student.mother_aadhaar_encrypted) || '',
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/students/recent  — Recently enrolled students (limit 5)
// ---------------------------------------------------------------------------
router.get('/students/recent', authenticateToken, requireRole('admin', 'staff'), async (req, res, next) => {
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
// Aggregate counters only (no names) — every role needs these for the dashboard.
router.get('/students/stats', authenticateToken, requireRole('admin', 'staff'), async (req, res, next) => {
  try {
    const academic_year = req.query.academic_year || '2026-2027';

    const [[{ totalStudents }]] = await pool.query(
      `SELECT COUNT(*) AS totalStudents
       FROM academic_enrollments
       WHERE academic_year = ? AND status IN ('Active', 'Promoted')`,
      [academic_year]
    );

    const [[{ totalClasses }]] = await pool.query(
      `SELECT COUNT(DISTINCT CONCAT(std, '-', division)) AS totalClasses
       FROM academic_enrollments
       WHERE academic_year = ? AND status IN ('Active', 'Promoted')`,
      [academic_year]
    );

    const [[{ totalEncrypted }]] = await pool.query(
      `SELECT COUNT(DISTINCT s.student_id) AS totalEncrypted
   FROM students s
   JOIN academic_enrollments ae ON s.student_id = ae.student_id
   WHERE ae.academic_year = ? AND ae.status IN ('Active', 'Promoted') AND s.aadhaar_encrypted IS NOT NULL`,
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
router.post('/students', authenticateToken, requireRole('admin', 'staff'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const {
      gr_no, first_name, middle_name, last_name, gender, dob, birth_place, caste,
      blood_group, address_line, city, state, pincode,
      contact_no, emergency_contact_no, guardian_email,
      aadhaar, father_aadhaar, mother_aadhaar, mother_name, photo_filename,
      height_cm, weight_kg,
      // Enrollment fields
      academic_year = '2026-2027', std, division, roll_no,
    } = req.body;

    if (!gr_no || !first_name || !last_name || !dob || !contact_no || !address_line || !std || !division || !roll_no) {
      await conn.rollback();
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (hasBadSchoolId(req.body)) {
      await conn.rollback();
      return res.status(400).json({ error: SCHOOL_ID_ERROR });
    }

    // Encrypt aadhaar with AES-256-CBC
    const aadhaarEncrypted = aadhaar && !aadhaar.includes('•') ? encryptAadhaar(aadhaar) : null;
    const fatherAadhaarEncrypted = father_aadhaar && !father_aadhaar.includes('•') ? encryptAadhaar(father_aadhaar) : null;
    const motherAadhaarEncrypted = mother_aadhaar && !mother_aadhaar.includes('•') ? encryptAadhaar(mother_aadhaar) : null;

    const [studentResult] = await conn.execute(
      `INSERT INTO students
    (gr_no, first_name, middle_name, last_name, gender, dob, birth_place, caste,
     blood_group, address_line, city, state, pincode,
     contact_no, emergency_contact_no, guardian_email,
     aadhaar_encrypted, father_aadhaar_encrypted, mother_aadhaar_encrypted, mother_name, photo_filename,
     height_cm, weight_kg, ${TRANSFER_COLUMNS.join(', ')})
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        gr_no.trim(),
        first_name.trim(),
        middle_name ? middle_name.trim() : null,
        last_name.trim(),
        gender,
        dob,
        birth_place ? birth_place.trim() : null,
        caste ? caste.trim() : null,
        blood_group || null,
        address_line.trim(),
        city ? city.trim() : 'Bhiwandi',
        state ? state.trim() : 'Maharashtra',
        pincode ? pincode.trim() : null,
        contact_no.trim(),
        emergency_contact_no ? emergency_contact_no.trim() : null,
        guardian_email ? guardian_email.trim() : null,
        aadhaarEncrypted || null,
        fatherAadhaarEncrypted || null,
        motherAadhaarEncrypted || null,
        mother_name ? mother_name.trim() : null,
        photo_filename ? photo_filename.trim() : null,
        toNullableNumber(height_cm),
        toNullableNumber(weight_kg),
        ...transferValues(req.body),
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

    const fullName = [first_name, middle_name, last_name]
      .map((p) => (typeof p === 'string' ? p.trim() : ''))
      .filter(Boolean)
      .join(' ');

    await logAudit({
      userId: req.user.user_id,
      username: req.user.username,
      actionType: 'CREATE_STUDENT',
      targetEntity: 'student',
      targetId: studentId,
      afterData: { gr_no: gr_no.trim(), full_name: fullName, std, division, roll_no },
      req,
    });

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
router.put('/students/:id', authenticateToken, requireRole('admin', 'staff'), async (req, res, next) => {
  function toNullableString(val) {
    if (val === undefined || val === null) return null;
    const trimmed = String(val).trim();
    return trimmed === '' ? null : trimmed;
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const studentId = req.params.id;

    const [beforeRows] = await conn.query('SELECT * FROM students WHERE student_id = ?', [studentId]);
    if (beforeRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Student not found' });
    }
    const beforeData = beforeRows[0];

    if (hasBadSchoolId(req.body)) {
      await conn.rollback();
      return res.status(400).json({ error: SCHOOL_ID_ERROR });
    }

    const {
      first_name, middle_name, last_name, gender, dob, birth_place, caste,
      blood_group, address_line, city, state, pincode,
      contact_no, emergency_contact_no, guardian_email,
      aadhaar, father_aadhaar, mother_aadhaar, mother_name, photo_filename,
      height_cm, weight_kg,
      // Enrollment fields
      academic_year = '2026-2027', std, division, roll_no, status,
    } = req.body;

    const fieldsToUpdate = [];
    const paramsToUpdate = [];

    // Ensure omitted, blank, or masked values (e.g. '•••• •••• 1234') never overwrite existing encrypted Aadhaar
    const isNewValidAadhaar = (val) => {
      if (!val || typeof val !== 'string') return false;
      const digits = val.replace(/\s+/g, '');
      return digits.length === 12 && /^\d{12}$/.test(digits) && !val.includes('•') && !val.includes('*');
    };

    if (isNewValidAadhaar(aadhaar)) {
      fieldsToUpdate.push('aadhaar_encrypted = ?');
      paramsToUpdate.push(encryptAadhaar(aadhaar));
    }
    if (isNewValidAadhaar(father_aadhaar)) {
      fieldsToUpdate.push('father_aadhaar_encrypted = ?');
      paramsToUpdate.push(encryptAadhaar(father_aadhaar));
    }
    if (isNewValidAadhaar(mother_aadhaar)) {
      fieldsToUpdate.push('mother_aadhaar_encrypted = ?');
      paramsToUpdate.push(encryptAadhaar(mother_aadhaar));
    }

    let updateSql = `UPDATE students SET
      first_name = ?, middle_name = ?, last_name = ?, gender = ?, dob = ?, birth_place = ?, caste = ?,
      blood_group = ?, address_line = ?, city = ?, state = ?, pincode = ?,
      contact_no = ?, emergency_contact_no = ?, guardian_email = ?,
      mother_name = ?, photo_filename = ?, height_cm = ?, weight_kg = ?`;

    let baseParams = [
      toNullableString(first_name),
      toNullableString(middle_name),
      toNullableString(last_name),
      toNullableString(gender),
      dob || null,
      toNullableString(birth_place),
      toNullableString(caste),
      blood_group || null,
      toNullableString(address_line),
      toNullableString(city) || 'Bhiwandi',
      toNullableString(state) || 'Maharashtra',
      toNullableString(pincode),
      toNullableString(contact_no),
      toNullableString(emergency_contact_no),
      toNullableString(guardian_email),
      toNullableString(mother_name),
      toNullableString(photo_filename),
      toNullableNumber(height_cm),
      toNullableNumber(weight_kg),
    ];

    // Only when sent, so an older form cannot wipe saved details.
    if (req.body.is_transferred !== undefined) {
      fieldsToUpdate.push(...TRANSFER_COLUMNS.map((col) => `${col} = ?`));
      paramsToUpdate.push(...transferValues(req.body));
    }

    if (fieldsToUpdate.length > 0) {
      updateSql += ', ' + fieldsToUpdate.join(', ');
      baseParams = baseParams.concat(paramsToUpdate);
    }

    updateSql += ' WHERE student_id = ?';
    baseParams.push(studentId);

    const badIdx = baseParams.findIndex((v) => v === undefined);
    if (badIdx !== -1) {
      await conn.rollback();
      return res.status(400).json({ error: `Undefined bind parameter at index ${badIdx}` });
    }

    await conn.execute(updateSql, baseParams);

    if (std && division && roll_no) {
      if (status) {
        await conn.execute(
          `INSERT INTO academic_enrollments
            (student_id, academic_year, std, division, roll_no, status)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
            std = VALUES(std),
            division = VALUES(division),
            roll_no = VALUES(roll_no),
            status = VALUES(status)`,
          [studentId, academic_year, std, division, parseInt(roll_no, 10), status]
        );
      } else {
        await conn.execute(
          `INSERT INTO academic_enrollments
            (student_id, academic_year, std, division, roll_no, status)
           VALUES (?, ?, ?, ?, ?, 'Active')
           ON DUPLICATE KEY UPDATE
            std = VALUES(std),
            division = VALUES(division),
            roll_no = VALUES(roll_no)`,
          [studentId, academic_year, std, division, parseInt(roll_no, 10)]
        );
      }
    }

    const [afterRows] = await conn.query('SELECT * FROM students WHERE student_id = ?', [studentId]);
    const afterData = afterRows[0];

    await conn.commit();

    await logAudit({
      userId: req.user.user_id,
      username: req.user.username,
      actionType: 'UPDATE_STUDENT',
      targetEntity: 'student',
      targetId: studentId,
      beforeData,
      afterData,
      req,
    });

    res.json({ message: 'Student updated successfully' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ---------------------------------------------------------------------------
// PATCH /api/students/:id/archive  — Archive student enrollment (mark as Left)
// ---------------------------------------------------------------------------
router.patch('/students/:id/archive', authenticateToken, requireRole('admin', 'staff'), async (req, res, next) => {
  try {
    const studentId = parseInt(req.params.id, 10);
    if (!studentId || Number.isNaN(studentId) || studentId <= 0) {
      return res.status(400).json({ error: 'Valid student ID is required' });
    }

    const academicYear = req.body?.academic_year || req.query?.academic_year;
    const [students] = await pool.query(
      'SELECT student_id, gr_no, first_name, middle_name, last_name FROM students WHERE student_id = ?',
      [studentId]
    );
    if (students.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const [enrollments] = academicYear
      ? await pool.query('SELECT enrollment_id, academic_year, status FROM academic_enrollments WHERE student_id = ? AND academic_year = ?', [studentId, academicYear])
      : await pool.query('SELECT enrollment_id, academic_year, status FROM academic_enrollments WHERE student_id = ?', [studentId]);

    if (enrollments.length === 0) {
      return res.status(404).json({ error: 'No enrollment record found to archive' });
    }

    if (academicYear) {
      await pool.execute(
        "UPDATE academic_enrollments SET status = 'Left' WHERE student_id = ? AND academic_year = ?",
        [studentId, academicYear]
      );
    } else {
      await pool.execute(
        "UPDATE academic_enrollments SET status = 'Left' WHERE student_id = ?",
        [studentId]
      );
    }

    await logAudit({
      userId: req.user.user_id,
      username: req.user.username,
      actionType: 'ARCHIVE_STUDENT',
      targetEntity: 'student',
      targetId: studentId,
      beforeData: {
        gr_no: students[0].gr_no,
        statuses: enrollments.map((e) => ({ academic_year: e.academic_year, status: e.status })),
      },
      afterData: {
        gr_no: students[0].gr_no,
        status: 'Left',
        academic_year: academicYear || 'ALL',
      },
      req,
    });

    res.json({ success: true, message: 'Student enrollment archived (marked as Left).' });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/students/:id  — Delete student (ADMIN ONLY)
// ---------------------------------------------------------------------------
router.delete('/students/:id', authenticateToken, requireRole('admin'), async (req, res, next) => {
  try {
    const studentId = parseInt(req.params.id, 10);
    if (!studentId || Number.isNaN(studentId) || studentId <= 0) {
      return res.status(400).json({ error: 'Valid student ID is required' });
    }

    // Check for existing financial receipts to preserve audit integrity
    const [receipts] = await pool.query(
      'SELECT receipt_id, receipt_no FROM fee_receipts WHERE student_id = ? LIMIT 1',
      [studentId]
    );

    if (receipts.length > 0) {
      return res.status(409).json({
        error: 'Deletion Blocked',
        message: `Cannot delete student because financial payment receipts (e.g. ${receipts[0].receipt_no}) exist. Archive the student enrollment instead.`,
      });
    }

    // Check for existing issued certificates to preserve official records
    const [certs] = await pool.query(
      'SELECT certificate_id, ref_no FROM certificate_records WHERE student_id = ? LIMIT 1',
      [studentId]
    );

    if (certs.length > 0) {
      return res.status(409).json({
        error: 'Deletion Blocked',
        message: `Cannot delete student because issued certificates (e.g. ${certs[0].ref_no}) exist. Archive the student enrollment instead.`,
      });
    }

    const [beforeRows] = await pool.query('SELECT * FROM students WHERE student_id = ?', [studentId]);

    const [result] = await pool.query('DELETE FROM students WHERE student_id = ?', [studentId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    await logAudit({
      userId: req.user.user_id,
      username: req.user.username,
      actionType: 'DELETE_STUDENT',
      targetEntity: 'student',
      targetId: studentId,
      beforeData: beforeRows[0] || null,
      req,
    });

    res.json({ message: 'Student record deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;