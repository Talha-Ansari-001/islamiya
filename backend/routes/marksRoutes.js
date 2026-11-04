import { Router } from 'express';
import pool from '../config/db.js';
import { getGrade } from '../utils/grading.js';

import { authenticateToken, requireRole } from './authRoutes.js';

const router = Router();

router.use(authenticateToken);
router.use(requireRole('admin', 'staff'));

// ---------------------------------------------------------------------------
// GET /api/examinations (and alias /api/exams) — List examinations
// ---------------------------------------------------------------------------
const getExaminationsHandler = async (req, res, next) => {
  try {
    const academic_year = req.query.academic_year || '2026-2027';
    const { std } = req.query;
    let sql = 'SELECT * FROM examinations WHERE academic_year = ?';
    const params = [academic_year];

    if (std && std !== 'All') {
      sql += ' AND std = ?';
      params.push(std);
    }
    sql += ' ORDER BY start_date DESC, exam_name ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

router.get('/examinations', getExaminationsHandler);
router.get('/exams', getExaminationsHandler);

// ---------------------------------------------------------------------------
// POST /api/examinations — Create examination
// ---------------------------------------------------------------------------
router.post('/examinations', async (req, res, next) => {
  try {
    const { exam_name, academic_year = '2026-2027', std, start_date, end_date } = req.body;

    if (!exam_name || !exam_name.trim() || !std || !std.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Exam name and standard are required',
      });
    }

    const formattedStartDate = start_date && start_date.trim() ? start_date.trim() : null;
    const formattedEndDate = end_date && end_date.trim() ? end_date.trim() : null;

    const [result] = await pool.execute(
      `INSERT INTO examinations (exam_name, academic_year, std, start_date, end_date)
       VALUES (?, ?, ?, ?, ?)`,
      [exam_name.trim(), academic_year.trim(), std.trim(), formattedStartDate, formattedEndDate]
    );

    const createdExam = {
      exam_id: result.insertId,
      exam_name: exam_name.trim(),
      academic_year: academic_year.trim(),
      std: std.trim(),
      start_date: formattedStartDate,
      end_date: formattedEndDate,
    };

    res.status(201).json({
      message: 'Examination created successfully',
      exam_id: result.insertId,
      examination: createdExam,
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
      return res.status(400).json({
        error: 'Duplicate Exam',
        message: 'Exam already exists for this Standard and Session',
      });
    }
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /api/subjects - Create a new subject
// ---------------------------------------------------------------------------
router.post('/subjects', async (req, res, next) => {
  try {
    const { subject_name, std, subject_code } = req.body;
    const max_marks = req.body.max_marks ?? 100;
    const passing_marks = req.body.passing_marks ?? 35;

    if (!subject_name || !subject_name.trim() || !std || !std.trim()) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Subject name and standard are required',
      });
    }

    const cleanName = subject_name.trim();
    const cleanStd = std.trim();

    // Check if subject with same name already exists for this standard
    const [existing] = await pool.query(
      'SELECT subject_id FROM subjects WHERE LOWER(TRIM(subject_name)) = LOWER(TRIM(?)) AND std = ?',
      [cleanName, cleanStd]
    );
    if (existing.length > 0) {
      return res.status(400).json({
        error: 'Duplicate Subject',
        message: `Subject "${cleanName}" already exists for standard ${cleanStd}`,
      });
    }

    let finalCode = subject_code && subject_code.trim();
    if (!finalCode) {
      const prefix = cleanName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'SUB';
      const stdCode = cleanStd.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'GEN';
      finalCode = `${prefix}-${stdCode}`.slice(0, 20);
    }

    const [result] = await pool.execute(
      `INSERT INTO subjects (subject_name, std, subject_code, max_marks, passing_marks)
       VALUES (?, ?, ?, ?, ?)`,
      [cleanName, cleanStd, finalCode, Number(max_marks) || 100, Number(passing_marks) || 35]
    );

    res.status(201).json({
      message: 'Subject created successfully',
      subject: {
        subject_id: result.insertId,
        subject_name: cleanName,
        std: cleanStd,
        subject_code: finalCode,
        max_marks: Number(max_marks) || 100,
        passing_marks: Number(passing_marks) || 35,
      },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
      return res.status(400).json({
        error: 'Duplicate Subject',
        message: `Subject "${req.body.subject_name}" already exists for standard ${req.body.std}`,
      });
    }
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/subjects  — List subjects
// ---------------------------------------------------------------------------
router.get('/subjects', async (req, res, next) => {
  try {
    const { std } = req.query;
    let sql = 'SELECT * FROM subjects WHERE 1=1';
    const params = [];

    if (std) { sql += ' AND std = ?'; params.push(std); }
    sql += ' ORDER BY subject_name';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/marks  — Marks grid for a class + exam
// ---------------------------------------------------------------------------
router.get('/marks', async (req, res, next) => {
  try {
    const { exam_id, std, division, academic_year = '2026-2027' } = req.query;

    if (!exam_id) {
      return res.status(400).json({ error: 'exam_id is required' });
    }

    // Get subjects for the standard
    const [subjects] = await pool.query(
      `SELECT sub.subject_id, sub.subject_name, sub.max_marks, sub.passing_marks
       FROM subjects sub
       JOIN examinations e ON e.std = sub.std
       WHERE e.exam_id = ?
       ORDER BY sub.subject_id`,
      [exam_id]
    );

    // Get students in the class
    let studentSql = `
      SELECT
        ae.enrollment_id, ae.roll_no,
        s.gr_no,
        CONCAT(s.first_name, ' ', COALESCE(s.middle_name, ''), ' ', s.last_name) AS student_name
      FROM academic_enrollments ae
      JOIN students s ON s.student_id = ae.student_id
      WHERE ae.academic_year = ? AND ae.status IN ('Active', 'Promoted')
    `;
    const studentParams = [academic_year];

    if (std) { studentSql += ' AND ae.std = ?'; studentParams.push(std); }
    if (division) { studentSql += ' AND ae.division = ?'; studentParams.push(division); }
    studentSql += ' ORDER BY ae.roll_no';

    const [students] = await pool.query(studentSql, studentParams);

    // Get existing marks
    const enrollmentIds = students.map(s => s.enrollment_id);
    let marksMap = {};

    if (enrollmentIds.length > 0) {
      const [marks] = await pool.query(
        `SELECT enrollment_id, subject_id, marks_obtained, is_absent
         FROM exam_marks
         WHERE exam_id = ? AND enrollment_id IN (?)`,
        [exam_id, enrollmentIds]
      );
      for (const m of marks) {
        const key = `${m.enrollment_id}_${m.subject_id}`;
        marksMap[key] = { marks_obtained: Number(m.marks_obtained), is_absent: m.is_absent };
      }
    }

    // Build response grid
    const grid = students.map(student => ({
      enrollment_id: student.enrollment_id,
      roll_no: student.roll_no,
      gr_no: student.gr_no,
      student_name: student.student_name,
      subjects: subjects.map(sub => {
        const key = `${student.enrollment_id}_${sub.subject_id}`;
        const existing = marksMap[key];
        return {
          subject_id: sub.subject_id,
          subject_name: sub.subject_name,
          max_marks: sub.max_marks,
          passing_marks: sub.passing_marks,
          marks_obtained: existing ? existing.marks_obtained : 0,
          is_absent: existing ? existing.is_absent : 0,
        };
      }),
    }));

    res.json({ subjects, students: grid });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /api/marks/batch  — Save/update marks & recalculate summaries
// ---------------------------------------------------------------------------
router.post('/marks/batch', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { exam_id, marks } = req.body;

    if (!exam_id || !Array.isArray(marks) || marks.length === 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'exam_id and marks array are required' });
    }

    const subjectIds = [...new Set(marks.map((m) => m.subject_id).filter(Boolean))];
    const subjectMaxMarks = new Map();
    if (subjectIds.length > 0) {
      const [subs] = await pool.query(
        'SELECT subject_id, max_marks FROM subjects WHERE subject_id IN (?)',
        [subjectIds]
      );
      for (const s of subs) {
        subjectMaxMarks.set(s.subject_id, s.max_marks != null ? Number(s.max_marks) : 100);
      }
    }

    // Upsert each mark
    for (const m of marks) {
      const maxM = subjectMaxMarks.get(m.subject_id) ?? 100;
      const rawVal = parseFloat(m.marks_obtained) || 0;
      if (rawVal > maxM) {
        console.warn('Mark exceeded max_marks: student_id=' + (m.student_id ?? m.enrollment_id) + ', subject_id=' + m.subject_id + ', value=' + m.marks_obtained);
      }
      const marksVal = Math.max(0, Math.min(maxM, rawVal));
      await conn.execute(
        `INSERT INTO exam_marks (enrollment_id, exam_id, subject_id, marks_obtained, is_absent)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           marks_obtained = VALUES(marks_obtained),
           is_absent = VALUES(is_absent),
           updated_at = CURRENT_TIMESTAMP`,
        [m.enrollment_id, exam_id, m.subject_id, marksVal, m.is_absent ? 1 : 0]
      );
    }

    // Recalculate summaries for affected enrollments
    const affectedEnrollments = [...new Set(marks.map(m => m.enrollment_id))];

    for (const enrollmentId of affectedEnrollments) {
      // Get all marks for this enrollment + exam
      const [studentMarks] = await conn.query(
        `SELECT em.marks_obtained, em.is_absent, sub.max_marks, sub.passing_marks
         FROM exam_marks em
         JOIN subjects sub ON sub.subject_id = em.subject_id
         WHERE em.enrollment_id = ? AND em.exam_id = ?`,
        [enrollmentId, exam_id]
      );

      const totalObtained = studentMarks.reduce(
        (sum, m) => sum + (m.is_absent ? 0 : Number(m.marks_obtained)),
        0
      );
      const totalMax = studentMarks.reduce((sum, m) => sum + m.max_marks, 0);
      const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
      const grade = getGrade(percentage);

      // Determine result status
      const hasFail = studentMarks.some(
        (m) => !m.is_absent && Number(m.marks_obtained) < m.passing_marks
      );
      const resultStatus = hasFail ? 'FAIL' : 'PASS';

      await conn.execute(
        `INSERT INTO report_card_summaries
           (enrollment_id, exam_id, total_obtained, total_max, percentage, grade, result_status)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           total_obtained = VALUES(total_obtained),
           total_max = VALUES(total_max),
           percentage = VALUES(percentage),
           grade = VALUES(grade),
           result_status = VALUES(result_status),
           updated_at = CURRENT_TIMESTAMP`,
        [enrollmentId, exam_id, totalObtained, totalMax, percentage.toFixed(2), grade, resultStatus]
      );
    }

    // Keep student_marks synchronized for backwards compatibility and UI grid
    if (affectedEnrollments.length > 0) {
      const [enrollmentRows] = await conn.query(
        'SELECT enrollment_id, student_id FROM academic_enrollments WHERE enrollment_id IN (?)',
        [affectedEnrollments]
      );
      const enrollmentToStudent = new Map(enrollmentRows.map((r) => [r.enrollment_id, r.student_id]));
      for (const m of marks) {
        const studentId = enrollmentToStudent.get(m.enrollment_id);
        if (studentId) {
          const maxM = subjectMaxMarks.get(m.subject_id) ?? 100;
          const marksVal = Math.max(0, Math.min(maxM, parseFloat(m.marks_obtained) || 0));
          await conn.execute(
            `INSERT INTO student_marks (student_id, exam_id, subject_id, marks_obtained)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               marks_obtained = VALUES(marks_obtained),
               updated_at = CURRENT_TIMESTAMP`,
            [studentId, exam_id, m.subject_id, marksVal]
          );
        }
      }
    }

    await conn.commit();
    res.json({ message: 'Marks saved successfully', updated: marks.length });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ---------------------------------------------------------------------------
// GET /api/marks-grid — Interactive marks grid endpoint
// Accepts query params: std (e.g. "1st"), div (e.g. "Division A" or "A"), exam_id
// Returns { subjects, students, marks }
// ---------------------------------------------------------------------------
router.get('/marks-grid', async (req, res, next) => {
  try {
    const { std, div, exam_id, academic_year = '2026-2027' } = req.query;

    if (!std) {
      return res.status(400).json({ error: 'Standard (std) is required' });
    }

    // 1. Fetch subjects for the specified standard
    const [subjects] = await pool.query(
      `SELECT subject_id, subject_code, subject_name, std, max_marks, passing_marks
       FROM subjects
       WHERE std = ?
       ORDER BY subject_id ASC`,
      [std]
    );

    // 2. Fetch students for the specified standard and division
    let studentSql = `
      SELECT
        s.student_id,
        s.gr_no,
        CONCAT(s.first_name, ' ', COALESCE(s.middle_name, ''), ' ', s.last_name) AS student_name,
        s.first_name,
        s.last_name,
        ae.enrollment_id,
        ae.roll_no,
        ae.std,
        ae.division
      FROM students s
      JOIN academic_enrollments ae ON s.student_id = ae.student_id
      WHERE ae.std = ? AND ae.academic_year = ? AND ae.status IN ('Active', 'Promoted')
    `;
    const studentParams = [std, academic_year];

    if (div && div !== 'All') {
      const cleanDiv = div.replace(/^Division\s+/i, '').trim();
      studentSql += ' AND (ae.division = ? OR ae.division = ?)';
      studentParams.push(cleanDiv, div);
    }
    studentSql += ' ORDER BY ae.roll_no ASC, s.student_id ASC';

    const [students] = await pool.query(studentSql, studentParams);

    // 3. Fetch existing marks (unifying exam_marks and student_marks)
    let marks = [];
    if (exam_id) {
      const [marksRows] = await pool.query(
        `SELECT 
           COALESCE(em.mark_id, sm.mark_id) AS mark_id,
           COALESCE(ae.student_id, sm.student_id) AS student_id,
           COALESCE(em.exam_id, sm.exam_id) AS exam_id,
           COALESCE(em.subject_id, sm.subject_id) AS subject_id,
           COALESCE(em.marks_obtained, sm.marks_obtained) AS marks_obtained
         FROM exam_marks em
         JOIN academic_enrollments ae ON em.enrollment_id = ae.enrollment_id
         LEFT JOIN student_marks sm ON sm.student_id = ae.student_id AND sm.exam_id = em.exam_id AND sm.subject_id = em.subject_id
         WHERE em.exam_id = ?
         UNION
         SELECT sm.mark_id, sm.student_id, sm.exam_id, sm.subject_id, sm.marks_obtained
         FROM student_marks sm
         WHERE sm.exam_id = ? AND NOT EXISTS (
           SELECT 1 FROM exam_marks em2 
           JOIN academic_enrollments ae2 ON em2.enrollment_id = ae2.enrollment_id 
           WHERE ae2.student_id = sm.student_id AND em2.exam_id = sm.exam_id AND em2.subject_id = sm.subject_id
         )`,
        [exam_id, exam_id]
      );
      marks = marksRows.map((m) => ({
        mark_id: m.mark_id,
        student_id: m.student_id,
        exam_id: m.exam_id,
        subject_id: m.subject_id,
        marks_obtained: Number(m.marks_obtained),
      }));
    }

    res.json({
      subjects,
      students,
      marks,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /api/save-marks — Batch save marks with UPSERT
// Accepts: { exam_id, marksData: [{ student_id, subject_id, marks_obtained }] }
// ---------------------------------------------------------------------------
router.post('/save-marks', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { exam_id, marksData, academic_year = '2026-2027' } = req.body;

    if (!exam_id) {
      return res.status(400).json({ error: 'exam_id is required' });
    }
    if (!Array.isArray(marksData) || marksData.length === 0) {
      return res.status(400).json({ error: 'marksData array is required and cannot be empty' });
    }

    await conn.beginTransaction();

    const subjectIds = [...new Set(marksData.map((m) => m.subject_id).filter(Boolean))];
    const subjectMaxMarks = new Map();
    if (subjectIds.length > 0) {
      const [subs] = await pool.query(
        'SELECT subject_id, max_marks FROM subjects WHERE subject_id IN (?)',
        [subjectIds]
      );
      for (const s of subs) {
        subjectMaxMarks.set(s.subject_id, s.max_marks != null ? Number(s.max_marks) : 100);
      }
    }

    // 1. UPSERT into student_marks for each student/subject pair
    for (const item of marksData) {
      const maxM = subjectMaxMarks.get(item.subject_id) ?? 100;
      const rawVal = parseFloat(item.marks_obtained) || 0;
      if (rawVal > maxM) {
        console.warn('Mark exceeded max_marks: student_id=' + item.student_id + ', subject_id=' + item.subject_id + ', value=' + item.marks_obtained);
      }
      const marksVal = Math.max(0, Math.min(maxM, rawVal));
      await conn.execute(
        `INSERT INTO student_marks (student_id, exam_id, subject_id, marks_obtained)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           marks_obtained = VALUES(marks_obtained),
           updated_at = CURRENT_TIMESTAMP`,
        [item.student_id, exam_id, item.subject_id, marksVal]
      );
    }

    // 2. Also keep exam_marks & report_card_summaries in sync for report cards/export
    const studentIds = [...new Set(marksData.map((m) => m.student_id))];
    if (studentIds.length > 0) {
      // Lookup enrollment_ids for these students
      const [enrollments] = await conn.query(
        `SELECT enrollment_id, student_id
         FROM academic_enrollments
         WHERE student_id IN (?) AND academic_year = ? AND status IN ('Active', 'Promoted')`,
        [studentIds, academic_year]
      );
      const studentToEnrollment = new Map();
      for (const e of enrollments) {
        studentToEnrollment.set(e.student_id, e.enrollment_id);
      }

      // Upsert into exam_marks
      for (const item of marksData) {
        const enrollmentId = studentToEnrollment.get(item.student_id);
        if (enrollmentId) {
          const maxM = subjectMaxMarks.get(item.subject_id) ?? 100;
          const marksVal = Math.max(0, Math.min(maxM, parseFloat(item.marks_obtained) || 0));
          await conn.execute(
            `INSERT INTO exam_marks (enrollment_id, exam_id, subject_id, marks_obtained, is_absent)
             VALUES (?, ?, ?, ?, 0)
             ON DUPLICATE KEY UPDATE
               marks_obtained = VALUES(marks_obtained),
               is_absent = 0,
               updated_at = CURRENT_TIMESTAMP`,
            [enrollmentId, exam_id, item.subject_id, marksVal]
          );
        }
      }

      // Recalculate report_card_summaries for each affected enrollment
      const affectedEnrollmentIds = [...new Set([...studentToEnrollment.values()])];
      for (const enrollmentId of affectedEnrollmentIds) {
        const [studentMarks] = await conn.query(
          `SELECT em.marks_obtained, em.is_absent, sub.max_marks, sub.passing_marks
           FROM exam_marks em
           JOIN subjects sub ON sub.subject_id = em.subject_id
           WHERE em.enrollment_id = ? AND em.exam_id = ?`,
          [enrollmentId, exam_id]
        );

        if (studentMarks.length > 0) {
          const totalObtained = studentMarks.reduce(
            (sum, m) => sum + (m.is_absent ? 0 : Number(m.marks_obtained)),
            0
          );
          const totalMax = studentMarks.reduce((sum, m) => sum + m.max_marks, 0);
          const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
          const grade = getGrade(percentage);
          const hasFail = studentMarks.some(
            (m) => !m.is_absent && Number(m.marks_obtained) < m.passing_marks
          );
          const resultStatus = hasFail ? 'FAIL' : 'PASS';

          await conn.execute(
            `INSERT INTO report_card_summaries
               (enrollment_id, exam_id, total_obtained, total_max, percentage, grade, result_status)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               total_obtained = VALUES(total_obtained),
               total_max = VALUES(total_max),
               percentage = VALUES(percentage),
               grade = VALUES(grade),
               result_status = VALUES(result_status),
               updated_at = CURRENT_TIMESTAMP`,
            [enrollmentId, exam_id, totalObtained, totalMax, percentage.toFixed(2), grade, resultStatus]
          );
        }
      }
    }

    await conn.commit();
    res.json({
      success: true,
      message: 'Marks successfully saved and updated',
      updatedCount: marksData.length,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

export default router;

