import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// ---------------------------------------------------------------------------
// Grade helper
// ---------------------------------------------------------------------------
function getGrade(pct) {
  if (pct >= 90) return 'A1';
  if (pct >= 80) return 'A2';
  if (pct >= 70) return 'B1';
  if (pct >= 60) return 'B2';
  if (pct >= 50) return 'C1';
  if (pct >= 40) return 'C2';
  if (pct >= 35) return 'D';
  return 'F';
}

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
      WHERE ae.academic_year = ? AND ae.status = 'Active'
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
      return res.status(400).json({ error: 'exam_id and marks array are required' });
    }

    // Upsert each mark
    for (const m of marks) {
      await conn.execute(
        `INSERT INTO exam_marks (enrollment_id, exam_id, subject_id, marks_obtained, is_absent)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           marks_obtained = VALUES(marks_obtained),
           is_absent = VALUES(is_absent),
           updated_at = CURRENT_TIMESTAMP`,
        [m.enrollment_id, exam_id, m.subject_id, m.marks_obtained || 0, m.is_absent ? 1 : 0]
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

    await conn.commit();
    res.json({ message: 'Marks saved successfully', updated: marks.length });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

export default router;
