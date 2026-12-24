import express from 'express';
import pool from '../config/db.js';
import { logAudit } from '../utils/auditLogger.js';

import { authenticateToken, requireRole } from './authRoutes.js';

const router = express.Router();

router.use(authenticateToken);
router.use(requireRole('admin', 'staff', 'accountant'));

// Get next certificate reference number
router.get('/next-ref', async (req, res, next) => {
    try {
        const year = req.query.academic_year || '2026-2027';
        const yearPrefix = year.split('-')[0] || '2026';

        const [rows] = await pool.query(
            `SELECT ref_no FROM certificate_records WHERE ref_no LIKE ? ORDER BY certificate_id DESC LIMIT 1`,
            [`%HMYMES/BONA-${yearPrefix}-%`]
        );

        let nextSeq = 1;
        if (rows.length > 0) {
            const lastRef = rows[0].ref_no;
            const parts = lastRef.split('-');
            const num = parseInt(parts[parts.length - 1], 10);
            if (!Number.isNaN(num)) nextSeq = num + 1;
        }

        res.json({ ref_no: `HMYMES/BONA-${yearPrefix}-${String(nextSeq).padStart(3, '0')}` });
    } catch (err) {
        next(err);
    }
});

// Issue & store certificate record with uniqueness protection
router.post('/issue', async (req, res, next) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const { student_id, academic_year, place, issue_date, ref_no } = req.body;
        const resolvedDate = toCalendarDate(issue_date) || toCalendarDate(new Date());
        const resolvedPlace = place || 'BHIWANDI';

        const [result] = await conn.execute(
            `INSERT INTO certificate_records (ref_no, student_id, academic_year, issue_date, place)
             VALUES (?, ?, ?, ?, ?)`,
            [ref_no, student_id, academic_year, resolvedDate, resolvedPlace]
        );

        await conn.commit();

        await logAudit({
            userId: req.user?.user_id,
            username: req.user?.username,
            actionType: 'ISSUE_CERTIFICATE',
            targetEntity: 'certificate_records',
            targetId: result.insertId,
            afterData: {
                certificate_id: result.insertId,
                ref_no,
                student_id,
                academic_year,
                issue_date: resolvedDate,
                place: resolvedPlace,
            },
            req,
        });

        res.status(201).json({ success: true, certificate_id: result.insertId, ref_no });
    } catch (err) {
        if (conn) await conn.rollback();
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Certificate reference number already exists. Please refresh and try again.' });
        }
        next(err);
    } finally {
        conn.release();
    }
});

// Get history of issued certificates (without invented defaults)
router.get('/history', async (req, res, next) => {
    try {
        const [rows] = await pool.query(`
            SELECT 
                c.*, 
                s.gr_no, 
                s.dob,
                s.birth_place,
                s.caste,
                s.mother_name,
                TRIM(CONCAT(s.first_name, ' ', COALESCE(CONCAT(s.middle_name, ' '), ''), s.last_name)) AS full_name,
                ae.std, ae.division
            FROM certificate_records c
            JOIN students s ON c.student_id = s.student_id
            LEFT JOIN academic_enrollments ae ON s.student_id = ae.student_id AND ae.academic_year = c.academic_year
            ORDER BY c.certificate_id DESC
        `);
        res.json(rows);
    } catch (err) {
        next(err);
    }
});

export default router;