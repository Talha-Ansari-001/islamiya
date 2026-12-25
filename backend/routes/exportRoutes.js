import { Router } from 'express';
import ExcelJS from 'exceljs';
import pool from '../config/db.js';
import { getGrade } from '../utils/grading.js';

import { authenticateToken, requireRole } from './authRoutes.js';

const router = Router();

router.use('/exports', authenticateToken, requireRole('admin', 'staff'));

// Header style shared across exports
const headerStyle = {
  font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 },
  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF044D3A' } },
  alignment: { horizontal: 'center', vertical: 'middle' },
  border: {
    top: { style: 'thin' },
    bottom: { style: 'thin' },
    left: { style: 'thin' },
    right: { style: 'thin' },
  },
};

const cellBorder = {
  top: { style: 'thin' },
  bottom: { style: 'thin' },
  left: { style: 'thin' },
  right: { style: 'thin' },
};

// ---------------------------------------------------------------------------
// GET /api/exports/id-cards  — Download formatted .xlsx of student ID data
// ---------------------------------------------------------------------------
router.get('/exports/id-cards', async (req, res, next) => {
  try {
    const { academic_year = '2026-2027', std, division } = req.query;

    let sql = `
      SELECT
        s.gr_no,
        CONCAT(s.first_name, ' ', COALESCE(s.middle_name, ''), ' ', s.last_name) AS student_name,
        ae.std, ae.division, ae.roll_no,
        DATE_FORMAT(s.dob, '%d-%m-%Y') AS dob,
        s.blood_group, s.mother_name AS mother_name, s.height_cm, s.weight_kg, s.contact_no,
        CONCAT(s.address_line, ', ', s.city) AS address,
        s.photo_filename
      FROM students s
      JOIN academic_enrollments ae ON s.student_id = ae.student_id
      WHERE ae.academic_year = ? AND ae.status IN ('Active', 'Promoted')
    `;
    const params = [academic_year];

    if (std) { sql += ' AND ae.std = ?'; params.push(std); }
    if (division) { sql += ' AND ae.division = ?'; params.push(division); }
    sql += ' ORDER BY ae.std, ae.division, ae.roll_no';

    const [rows] = await pool.query(sql, params);

    // Build workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'H.M.Y. Matru English School';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('ID Cards');

    sheet.columns = [
      { header: 'GR NO', key: 'gr_no', width: 12 },
      { header: 'STUDENT NAME', key: 'student_name', width: 30 },
      { header: 'STD', key: 'std', width: 10 },
      { header: 'DIVISION', key: 'division', width: 10 },
      { header: 'ROLL NO', key: 'roll_no', width: 10 },
      { header: 'DOB', key: 'dob', width: 14 },
      { header: 'BLOOD GROUP', key: 'blood_group', width: 14 },
      { header: 'MOTHER NAME', key: 'mother_name', width: 22 },
      { header: 'HEIGHT (cm)', key: 'height_cm', width: 14 },
      { header: 'WEIGHT (kg)', key: 'weight_kg', width: 10 },
      { header: 'CONTACT NO', key: 'contact_no', width: 16 },
      { header: 'ADDRESS', key: 'address', width: 40 },
      { header: 'PHOTO FILENAME', key: 'photo_filename', width: 20 },
    ];

    // Style header row
    const headerRow = sheet.getRow(1);
    headerRow.height = 28;
    headerRow.eachCell((cell) => {
      cell.font = headerStyle.font;
      cell.fill = headerStyle.fill;
      cell.alignment = headerStyle.alignment;
      cell.border = cellBorder;
    });

    // Add data rows
    rows.forEach((row) => {
      const dataRow = sheet.addRow(row);
      dataRow.eachCell((cell) => {
        cell.border = cellBorder;
        cell.alignment = { vertical: 'middle' };
      });
    });

    // Stream response
    const filename = `ID_Cards_${std || 'All'}_${division || 'All'}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /api/exports/results  — Download formatted .xlsx of exam results
// ---------------------------------------------------------------------------
router.get('/exports/results', async (req, res, next) => {
  try {
    const { academic_year = '2026-2027', std, division, exam_id } = req.query;

    if (!exam_id) {
      return res.status(400).json({ error: 'exam_id is required' });
    }

    // 1) Get subjects for this exam's std
    const [subjects] = await pool.query(
      `SELECT sub.subject_id, sub.subject_name, sub.max_marks
       FROM subjects sub
       JOIN examinations e ON e.std = sub.std
       WHERE e.exam_id = ?
       ORDER BY sub.subject_id`,
      [exam_id]
    );

    // 2) Get students + marks
    let sql = `
      SELECT
        s.gr_no,
        CONCAT(s.first_name, ' ', COALESCE(s.middle_name, ''), ' ', s.last_name) AS student_name,
        ae.roll_no, ae.enrollment_id,
        em.subject_id, em.marks_obtained, em.is_absent
      FROM students s
      JOIN academic_enrollments ae ON s.student_id = ae.student_id
      LEFT JOIN exam_marks em ON em.enrollment_id = ae.enrollment_id AND em.exam_id = ?
      WHERE ae.academic_year = ? AND ae.status IN ('Active', 'Promoted')
    `;
    const params = [exam_id, academic_year];

    if (std) { sql += ' AND ae.std = ?'; params.push(std); }
    if (division) { sql += ' AND ae.division = ?'; params.push(division); }
    sql += ' ORDER BY ae.roll_no, em.subject_id';

    const [markRows] = await pool.query(sql, params);

    // Group marks by student
    const studentMap = new Map();
    for (const row of markRows) {
      if (!studentMap.has(row.enrollment_id)) {
        studentMap.set(row.enrollment_id, {
          gr_no: row.gr_no,
          student_name: row.student_name,
          roll_no: row.roll_no,
          marks: {},
        });
      }
      if (row.subject_id) {
        studentMap.get(row.enrollment_id).marks[row.subject_id] = row.is_absent
          ? 'AB'
          : Number(row.marks_obtained);
      }
    }

    // Build workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'H.M.Y. Matru English School';
    const sheet = workbook.addWorksheet('Results');

    // Build columns
    const columns = [
      { header: 'GR NO', key: 'gr_no', width: 12 },
      { header: 'STUDENT NAME', key: 'student_name', width: 30 },
      { header: 'ROLL NO', key: 'roll_no', width: 10 },
    ];
    for (const sub of subjects) {
      columns.push({
        header: sub.subject_name.toUpperCase(),
        key: `sub_${sub.subject_id}`,
        width: 14,
      });
    }
    columns.push(
      { header: 'TOTAL', key: 'total', width: 10 },
      { header: 'MAX MARKS', key: 'max_marks', width: 12 },
      { header: 'PERCENTAGE', key: 'percentage', width: 12 },
      { header: 'GRADE', key: 'grade', width: 8 },
    );
    sheet.columns = columns;

    // Style header
    const headerRow = sheet.getRow(1);
    headerRow.height = 28;
    headerRow.eachCell((cell) => {
      cell.font = headerStyle.font;
      cell.fill = headerStyle.fill;
      cell.alignment = headerStyle.alignment;
      cell.border = cellBorder;
    });

    // Compute totals and add rows
    const totalMax = subjects.reduce((sum, s) => sum + s.max_marks, 0);

    for (const student of studentMap.values()) {
      const rowData = {
        gr_no: student.gr_no,
        student_name: student.student_name,
        roll_no: student.roll_no,
      };
      let totalObtained = 0;
      for (const sub of subjects) {
        const val = student.marks[sub.subject_id];
        rowData[`sub_${sub.subject_id}`] = val !== undefined ? val : '-';
        if (typeof val === 'number') totalObtained += val;
      }
      const pct = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : '0.00';
      rowData.total = totalObtained;
      rowData.max_marks = totalMax;
      rowData.percentage = `${pct}%`;
      rowData.grade = getGrade(parseFloat(pct));

      const dataRow = sheet.addRow(rowData);
      dataRow.eachCell((cell) => {
        cell.border = cellBorder;
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      });
    }

    const filename = `Results_${std || 'All'}_${division || 'All'}_Exam${exam_id}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

export default router;
