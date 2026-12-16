import pool from '../config/db.js';
import { logAudit } from '../utils/auditLogger.js';

// The 12 individual month fields in academic order
export const MONTH_FIELDS = [
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
  'january',
  'february',
  'march',
  'april',
  'may',
];

// Display names and keys for the 12 individual months
export const SLOT_DEFINITIONS = [
  { key: 'june', name: 'June' },
  { key: 'july', name: 'July' },
  { key: 'august', name: 'August' },
  { key: 'september', name: 'September' },
  { key: 'october', name: 'October' },
  { key: 'november', name: 'November' },
  { key: 'december', name: 'December' },
  { key: 'january', name: 'January' },
  { key: 'february', name: 'February' },
  { key: 'march', name: 'March' },
  { key: 'april', name: 'April' },
  { key: 'may', name: 'May' },
];

// Backward-compatibility field mappings between 9 legacy slots and 12 months
export const LEGACY_SLOT_FIELDS = [
  'june_july',
  'august',
  'september',
  'october_november',
  'december',
  'january_activity',
  'february',
  'march_april',
  'may',
];

// Standard ordered list of classes
export const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];

/**
 * Standard default 9-installment template for school classes
 */
export const DEFAULT_FEE_RATES = {
  'Jr. KG': { june_july: 1800, august: 1000, september: 1000, october_november: 1800, december: 1000, january_activity: 1400, february: 1000, march_april: 1800, may: 1000 },
  'Sr. KG': { june_july: 1800, august: 1000, september: 1000, october_november: 1800, december: 1000, january_activity: 1400, february: 1000, march_april: 1800, may: 1000 },
  '1st': { june_july: 2000, august: 1200, september: 1200, october_november: 2000, december: 1200, january_activity: 1600, february: 1200, march_april: 2000, may: 1200 },
  '2nd': { june_july: 2000, august: 1200, september: 1200, october_november: 2000, december: 1200, january_activity: 1600, february: 1200, march_april: 2000, may: 1200 },
  '3rd': { june_july: 2200, august: 1300, september: 1300, october_november: 2200, december: 1300, january_activity: 1700, february: 1300, march_april: 2200, may: 1300 },
  '4th': { june_july: 2200, august: 1300, september: 1300, october_november: 2200, december: 1300, january_activity: 1700, february: 1300, march_april: 2200, may: 1300 },
  '5th': { june_july: 2400, august: 1400, september: 1400, october_november: 2400, december: 1400, january_activity: 1800, february: 1400, march_april: 2400, may: 1400 },
  '6th': { june_july: 2400, august: 1400, september: 1400, october_november: 2400, december: 1400, january_activity: 1800, february: 1400, march_april: 2400, may: 1400 },
  '7th': { june_july: 2500, august: 1500, september: 1500, october_november: 2500, december: 1500, january_activity: 1900, february: 1500, march_april: 2500, may: 1500 },
  '8th': { june_july: 2600, august: 1600, september: 1600, october_november: 2600, december: 1600, january_activity: 2000, february: 1600, march_april: 2600, may: 1600 },
  '9th': { june_july: 2800, august: 1800, september: 1800, october_november: 2800, december: 1800, january_activity: 2200, february: 1800, march_april: 2800, may: 1800 },
  '10th': { june_july: 3000, august: 2000, september: 2000, october_november: 3000, december: 2000, january_activity: 2400, february: 2000, march_april: 3000, may: 2000 },
};

/**
 * Utility: Round numbers accurately to 2 decimal places
 */
export const roundToTwo = (num) => {
  const parsed = parseFloat(num);
  return Number.isNaN(parsed) ? 0 : Math.round((parsed + Number.EPSILON) * 100) / 100;
};

/**
 * Utility: Calculate total_fee, net_payable, and balance_amount from 12 individual months
 */
export const calculateFeeTotals = ({
  installments = {},
  compensation = 0,
  paid_amount = 0,
}) => {
  const comp = Math.max(0, roundToTwo(compensation));
  const paid = Math.max(0, roundToTwo(paid_amount));

  const total_fee = MONTH_FIELDS.reduce((acc, field) => {
    return roundToTwo(acc + Math.max(0, roundToTwo(installments[field] || 0)));
  }, 0);

  const net_payable = roundToTwo(Math.max(0, total_fee - comp));
  const balance_amount = roundToTwo(net_payable - paid);

  return {
    total_fee,
    compensation: comp,
    net_payable,
    paid_amount: paid,
    balance_amount,
  };
};

/**
 * Utility: Converts a class fee structure (9 installments) into 12 individual months
 */
export const convertStructureTo12Months = (structure = {}) => {
  const jj = roundToTwo(structure.june_july || 0);
  const on = roundToTwo(structure.october_november || 0);
  const ma = roundToTwo(structure.march_april || 0);

  return {
    june: roundToTwo(jj / 2),
    july: roundToTwo(jj / 2),
    august: roundToTwo(structure.august || 0),
    september: roundToTwo(structure.september || 0),
    october: roundToTwo(on / 2),
    november: roundToTwo(on / 2),
    december: roundToTwo(structure.december || 0),
    january: roundToTwo(structure.january_activity ?? structure.january ?? 0),
    february: roundToTwo(structure.february || 0),
    march: roundToTwo(ma / 2),
    april: roundToTwo(ma / 2),
    may: roundToTwo(structure.may || 0),
  };
};

/**
 * Utility: Calculate total_base_fee for a class structure
 */
export const calculateTotalBaseFee = (installments = {}) => {
  return LEGACY_SLOT_FIELDS.reduce((acc, field) => {
    return roundToTwo(acc + Math.max(0, roundToTwo(installments[field] || 0)));
  }, 0);
};

/**
 * Utility: Format covered months into payment period
 */
export const formatPaymentPeriod = (monthsPaidArr) => {
  if (!Array.isArray(monthsPaidArr) || monthsPaidArr.length === 0) {
    return 'General Fee Payment';
  }

  const cleanMonth = (m) => String(m).replace(/\s*\(Partial\)/i, '').trim().replace(/\s*\/\s*/g, '/');

  if (monthsPaidArr.length === 1) {
    const single = String(monthsPaidArr[0]);
    if (single.toLowerCase().includes('(partial)')) {
      return `${cleanMonth(single)} (Partially Covered)`;
    }
    return cleanMonth(single);
  }

  const first = cleanMonth(monthsPaidArr[0]);
  const lastRaw = String(monthsPaidArr[monthsPaidArr.length - 1]);
  const isLastPartial = lastRaw.toLowerCase().includes('(partial)');
  const last = cleanMonth(lastRaw);

  if (first === last) {
    return isLastPartial ? `${first} (Partially Covered)` : first;
  }

  return isLastPartial
    ? `${first} to ${last} (Partially Covered)`
    : `${first} to ${last}`;
};

/**
 * Utility: Chronological waterfall allocation across the 12 individual months (June through May).
 * Settles payments against specific individual months.
 */
export const calculateWaterfallAllocation = ({
  installments = {},
  previous_paid = 0,
  amount_paid = 0,
  compensation = 0,
}) => {
  let cumulativePaidSoFar = roundToTwo(previous_paid + Math.max(0, compensation));
  let paymentLeftToAllocate = roundToTwo(amount_paid);

  const monthsCovered = [];
  const slotAllocations = [];

  for (const slot of SLOT_DEFINITIONS) {
    const slotCost = roundToTwo(installments[slot.key] || 0);

    // How much of this month was already paid or covered by compensation
    const alreadyPaidForSlot = Math.min(slotCost, Math.max(0, cumulativePaidSoFar));
    cumulativePaidSoFar = Math.max(0, roundToTwo(cumulativePaidSoFar - slotCost));

    const slotRemainingNeeded = roundToTwo(slotCost - alreadyPaidForSlot);

    if (slotRemainingNeeded <= 0) {
      slotAllocations.push({
        key: slot.key,
        name: slot.name,
        totalCost: slotCost,
        previouslyPaid: slotCost,
        allocatedInThisPayment: 0,
        currentPaid: slotCost,
        remainingForSlot: 0,
        status: 'PAID_PREVIOUSLY',
      });
      continue;
    }

    if (paymentLeftToAllocate <= 0) {
      slotAllocations.push({
        key: slot.key,
        name: slot.name,
        totalCost: slotCost,
        previouslyPaid: alreadyPaidForSlot,
        allocatedInThisPayment: 0,
        currentPaid: alreadyPaidForSlot,
        remainingForSlot: slotRemainingNeeded,
        status: alreadyPaidForSlot > 0 ? 'PARTIAL_PREVIOUS' : 'UNPAID',
      });
      continue;
    }

    // Allocate payment into this month
    const allocateToThisSlot = Math.min(paymentLeftToAllocate, slotRemainingNeeded);
    paymentLeftToAllocate = roundToTwo(paymentLeftToAllocate - allocateToThisSlot);
    const newPaidForSlot = roundToTwo(alreadyPaidForSlot + allocateToThisSlot);

    if (newPaidForSlot >= slotCost) {
      monthsCovered.push(slot.name);
      slotAllocations.push({
        key: slot.key,
        name: slot.name,
        totalCost: slotCost,
        previouslyPaid: alreadyPaidForSlot,
        allocatedInThisPayment: allocateToThisSlot,
        currentPaid: newPaidForSlot,
        remainingForSlot: 0,
        status: 'FULLY_PAID',
      });
    } else {
      monthsCovered.push(`${slot.name} (Partial)`);
      slotAllocations.push({
        key: slot.key,
        name: slot.name,
        totalCost: slotCost,
        previouslyPaid: alreadyPaidForSlot,
        allocatedInThisPayment: allocateToThisSlot,
        currentPaid: newPaidForSlot,
        remainingForSlot: roundToTwo(slotCost - newPaidForSlot),
        status: 'PARTIALLY_PAID',
      });
    }
  }

  // If there's surplus payment left after all 12 months are covered
  if (paymentLeftToAllocate > 0 && monthsCovered.length === 0) {
    monthsCovered.push('Advance Payment');
  }

  return {
    monthsCovered,
    slotAllocations,
    excessAdvance: paymentLeftToAllocate,
  };
};

/**
 * Helper to ensure student_fee_schedules, class_fee_structures, and fee_receipts exist
 */
let tablesEnsured = false;

// Adds the previous-year-dues columns to fee_receipts once per server start.
// Safe to run repeatedly; existing receipts keep working (all new columns default to 0 / NULL).
let receiptColumnsEnsured = false;
async function ensureReceiptArrearsColumns() {
  if (receiptColumnsEnsured) return;
  const wanted = [
    ['previous_year_balance', 'DECIMAL(10,2) NOT NULL DEFAULT 0.00'],
    ['previous_year_paid', 'DECIMAL(10,2) NOT NULL DEFAULT 0.00'],
    ['previous_year_remaining', 'DECIMAL(10,2) NOT NULL DEFAULT 0.00'],
    ['previous_year_label', 'VARCHAR(60) DEFAULT NULL'],
    ['arrears_allocations', 'LONGTEXT DEFAULT NULL'],
  ];
  const [cols] = await pool.query(
    `SELECT COLUMN_NAME AS col FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'fee_receipts'`
  );
  const have = new Set(cols.map((c) => c.col));
  for (const [name, def] of wanted) {
    if (have.has(name)) continue;
    try {
      await pool.query(`ALTER TABLE fee_receipts ADD COLUMN ${name} ${def}`);
    } catch (err) {
      if (err?.errno !== 1060) throw err; // 1060 = column already added by a parallel request
    }
  }
  receiptColumnsEnsured = true;
}

export async function ensureFeeTablesExist(targetYear = '2026-2027') {
  const createClassStructuresSql = `
    CREATE TABLE IF NOT EXISTS class_fee_structures (
      id INT AUTO_INCREMENT PRIMARY KEY,
      std ENUM(
        'Jr. KG', 'Sr. KG', 
        '1st', '2nd', '3rd', '4th', '5th', 
        '6th', '7th', '8th', '9th', '10th'
      ) NOT NULL,
      academic_year VARCHAR(10) NOT NULL DEFAULT '2026-2027',
      june_july DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      august DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      september DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      october_november DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      december DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      january_activity DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      february DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      march_april DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      may DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      total_base_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_std_academic_year (std, academic_year)
    ) ENGINE=InnoDB;
  `;

  const createStudentFeeSchedulesSql = `
    CREATE TABLE IF NOT EXISTS student_fee_schedules (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT NOT NULL,
      academic_year VARCHAR(20) DEFAULT '2026-2027',
      june DECIMAL(10, 2) DEFAULT 0.00,
      july DECIMAL(10, 2) DEFAULT 0.00,
      august DECIMAL(10, 2) DEFAULT 0.00,
      september DECIMAL(10, 2) DEFAULT 0.00,
      october DECIMAL(10, 2) DEFAULT 0.00,
      november DECIMAL(10, 2) DEFAULT 0.00,
      december DECIMAL(10, 2) DEFAULT 0.00,
      january DECIMAL(10, 2) DEFAULT 0.00,
      february DECIMAL(10, 2) DEFAULT 0.00,
      march DECIMAL(10, 2) DEFAULT 0.00,
      april DECIMAL(10, 2) DEFAULT 0.00,
      may DECIMAL(10, 2) DEFAULT 0.00,
      fine_flags JSON DEFAULT NULL,
      total_fee DECIMAL(10, 2) DEFAULT 0.00,
      compensation DECIMAL(10, 2) DEFAULT 0.00,
      net_payable DECIMAL(10, 2) DEFAULT 0.00,
      paid_amount DECIMAL(10, 2) DEFAULT 0.00,
      balance_amount DECIMAL(10, 2) DEFAULT 0.00,
      remarks VARCHAR(255) DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_student_year_schedule (student_id, academic_year),
      CONSTRAINT fk_sfs_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
    ) ENGINE=InnoDB;
  `;

  const createFeeReceiptsSql = `
    CREATE TABLE IF NOT EXISTS fee_receipts (
      receipt_id INT AUTO_INCREMENT PRIMARY KEY,
      receipt_no VARCHAR(50) NOT NULL UNIQUE,
      student_id INT NOT NULL,
      payment_date DATE NOT NULL,
      months_paid LONGTEXT NOT NULL CHECK (json_valid(months_paid)),
      amount_paid DECIMAL(10, 2) NOT NULL,
      previous_balance DECIMAL(10, 2) NOT NULL,
      remaining_balance DECIMAL(10, 2) NOT NULL,
      payment_mode ENUM('Cash', 'UPI / Online', 'Cheque', 'Bank Transfer') DEFAULT 'Cash',
      remarks VARCHAR(255) DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
      INDEX idx_receipt_student (student_id),
      status VARCHAR(20) DEFAULT 'ACTIVE',
      academic_year VARCHAR(20) DEFAULT '2026-2027',
      previous_year_balance DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      previous_year_paid DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      previous_year_remaining DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      previous_year_label VARCHAR(60) DEFAULT NULL,
      arrears_allocations LONGTEXT DEFAULT NULL,
      INDEX idx_receipt_date (payment_date)
    ) ENGINE=InnoDB;
  `;

  try {
    await pool.query(createClassStructuresSql);
    await pool.query(createStudentFeeSchedulesSql);
    await pool.query(createFeeReceiptsSql);

    // Seed default class structures for requested academic year on demand
    const [existing] = await pool.query(
      'SELECT COUNT(*) as cnt FROM class_fee_structures WHERE academic_year = ?',
      [targetYear]
    );

    if (existing[0]?.cnt === 0) {
      for (const std of STANDARDS) {
        const rates = DEFAULT_FEE_RATES[std] || {
          june_july: 1800, august: 1000, september: 1000, october_november: 1800,
          december: 1000, january_activity: 1400, february: 1000, march_april: 1800, may: 1000,
        };
        const total = calculateTotalBaseFee(rates);
        await pool.query(
          `INSERT INTO class_fee_structures
            (std, academic_year, june_july, august, september, october_november, december, january_activity, february, march_april, may, total_base_fee)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE total_base_fee = VALUES(total_base_fee)`,
          [
            std,
            targetYear,
            rates.june_july, rates.august, rates.september,
            rates.october_november, rates.december, rates.january_activity,
            rates.february, rates.march_april, rates.may,
            total,
          ]
        );
      }
    }

    await ensureReceiptArrearsColumns();

    tablesEnsured = true;
  } catch (err) {
    console.error('Failed to initialize fee tables:', err);
    throw err;
  }
}

/**
 * GET /api/fees/structures?academic_year=2026-2027
 */
export const getClassFeeStructures = async (req, res, next) => {
  try {
    const academic_year = (req.query.academic_year || '2026-2027').trim();
    await ensureFeeTablesExist(academic_year);

    const sql = `
      SELECT
        id,
        std,
        june,
        july,
        august,
        september,
        october,
        november,
        december,
        january,
        february,
        march,
        april,
        may,
        june_july,
        october_november,
        january_activity,
        march_april,
        total_base_fee,
        academic_year
      FROM class_fee_structures
      WHERE academic_year = ?
      ORDER BY FIELD(std, 'Jr. KG', 'Sr. KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'), id ASC
    `;

    const [rows] = await pool.query(sql, [academic_year]);

    const formattedRows = rows.map((r) => {
      const obj = {
        id: r.id,
        std: r.std,
        academic_year: r.academic_year,
      };

      // 12 individual months
      MONTH_FIELDS.forEach((m) => {
        obj[m] = roundToTwo(r[m] || 0);
      });

      // Legacy fields
      obj.june_july = roundToTwo(r.june_july || (obj.june + obj.july));
      obj.august = obj.august;
      obj.september = obj.september;
      obj.october_november = roundToTwo(r.october_november || (obj.october + obj.november));
      obj.december = obj.december;
      obj.january_activity = roundToTwo(r.january_activity || obj.january);
      obj.february = obj.february;
      obj.march_april = roundToTwo(r.march_april || (obj.march + obj.april));
      obj.may = obj.may;

      obj.total_base_fee = roundToTwo(r.total_base_fee);
      return obj;
    });

    res.json(formattedRows);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/fees/structures/:id
 */
export const updateClassFeeStructure = async (req, res, next) => {
  try {
    await ensureFeeTablesExist();
    const structureId = parseInt(req.params.id, 10);

    if (!structureId || Number.isNaN(structureId) || structureId <= 0) {
      return res.status(400).json({ error: 'Invalid structure ID provided' });
    }

    const [existingRows] = await pool.query(
      'SELECT * FROM class_fee_structures WHERE id = ?',
      [structureId]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ error: `Fee structure with ID ${structureId} not found` });
    }

    const current = existingRows[0];
    const updatedMonths = {};

    // Check if individual 12 months provided in body
    const hasIndividualMonths = MONTH_FIELDS.some((m) => req.body[m] !== undefined);

    if (hasIndividualMonths) {
      for (const m of MONTH_FIELDS) {
        if (req.body[m] !== undefined) {
          const val = parseFloat(req.body[m]);
          if (Number.isNaN(val) || val < 0) {
            return res.status(400).json({
              error: `Invalid value for month '${m}'. Must be a non-negative number.`,
            });
          }
          updatedMonths[m] = roundToTwo(val);
        } else {
          updatedMonths[m] = roundToTwo(current[m] || 0);
        }
      }
    } else {
      // Legacy 9-slot inputs fallback
      const legacyVals = {};
      for (const field of LEGACY_SLOT_FIELDS) {
        legacyVals[field] = req.body[field] !== undefined ? roundToTwo(parseFloat(req.body[field]) || 0) : roundToTwo(current[field] || 0);
      }
      const converted = convertStructureTo12Months(legacyVals);
      Object.assign(updatedMonths, converted);
    }

    const total_base_fee = MONTH_FIELDS.reduce((acc, m) => acc + (updatedMonths[m] || 0), 0);

    const updateSql = `
      UPDATE class_fee_structures
      SET
        june = ?,
        july = ?,
        august = ?,
        september = ?,
        october = ?,
        november = ?,
        december = ?,
        january = ?,
        february = ?,
        march = ?,
        april = ?,
        may = ?,
        june_july = ?,
        october_november = ?,
        january_activity = ?,
        march_april = ?,
        total_base_fee = ?
      WHERE id = ?
    `;

    const updateParams = [
      updatedMonths.june,
      updatedMonths.july,
      updatedMonths.august,
      updatedMonths.september,
      updatedMonths.october,
      updatedMonths.november,
      updatedMonths.december,
      updatedMonths.january,
      updatedMonths.february,
      updatedMonths.march,
      updatedMonths.april,
      updatedMonths.may,
      roundToTwo(updatedMonths.june + updatedMonths.july),
      roundToTwo(updatedMonths.october + updatedMonths.november),
      updatedMonths.january,
      roundToTwo(updatedMonths.march + updatedMonths.april),
      roundToTwo(total_base_fee),
      structureId,
    ];

    await pool.execute(updateSql, updateParams);

    const responseData = {
      id: structureId,
      std: current.std,
      academic_year: current.academic_year,
      ...updatedMonths,
      june_july: roundToTwo(updatedMonths.june + updatedMonths.july),
      october_november: roundToTwo(updatedMonths.october + updatedMonths.november),
      january_activity: updatedMonths.january,
      march_april: roundToTwo(updatedMonths.march + updatedMonths.april),
      total_base_fee: roundToTwo(total_base_fee),
    };

    res.json({
      message: 'Class fee structure updated successfully',
      structure: responseData,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/fees/students?std=1st&div_name=Division A&academic_year=2026-2027
 * 
 * Returns student fee schedules using the 12 individual months schema
 */
export const getStudentFeeLedgers = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const {
      std,
      div_name,
      division,
      academic_year = '2026-2027',
    } = req.query;

    if (!std || !std.trim()) {
      return res.status(400).json({ error: 'Standard (std) parameter is required' });
    }

    const targetStd = std.trim();
    const year = academic_year.trim();
    await ensureFeeTablesExist(year);

    const rawDiv = (div_name || division || '').trim();
    const cleanDiv = rawDiv.replace(/^Division\s+/i, '').trim();

    // 1. Fetch matching default class fee structure
    const [structureRows] = await conn.query(
      'SELECT * FROM class_fee_structures WHERE std = ? AND academic_year = ?',
      [targetStd, year]
    );

    const defaultStructure = structureRows[0] || DEFAULT_FEE_RATES[targetStd] || {
      june_july: 0, august: 0, september: 0, october_november: 0,
      december: 0, january_activity: 0, february: 0, march_april: 0, may: 0,
      total_base_fee: 0,
    };

    // Convert standard 9-slot structure into 12 individual months
    const default12Months = convertStructureTo12Months(defaultStructure);

    // 2. Fetch all active students in the selected class and division
    let studentSql = `
      SELECT
        s.student_id,
        s.gr_no,
        TRIM(CONCAT(s.first_name, ' ', COALESCE(CONCAT(s.middle_name, ' '), ''), s.last_name)) AS name,
        ae.std,
        ae.division,
        ae.roll_no
      FROM students s
      JOIN academic_enrollments ae ON s.student_id = ae.student_id
      WHERE ae.academic_year = ? AND ae.std = ? AND ae.status IN ('Active', 'Promoted')
    `;
    const studentParams = [year, targetStd];

    if (cleanDiv && cleanDiv !== 'All') {
      studentSql += ' AND (ae.division = ? OR ae.division = ?)';
      studentParams.push(cleanDiv, `Division ${cleanDiv}`);
    }

    studentSql += ' ORDER BY ae.roll_no ASC, s.student_id ASC';

    const [students] = await conn.query(studentSql, studentParams);

    if (students.length === 0) {
      return res.json([]);
    }

    const studentIds = students.map((s) => s.student_id);

    // 3. Fetch existing records from student_fee_schedules for these students
    const [existingSchedules] = await conn.query(
      `SELECT * FROM student_fee_schedules WHERE academic_year = ? AND student_id IN (?)`,
      [year, studentIds]
    );

    const scheduleMap = new Map();
    for (const sch of existingSchedules) {
      scheduleMap.set(sch.student_id, sch);
    }

    // 4. Automatically initialize missing schedule entries using the 12-month default
    const missingStudents = students.filter((s) => !scheduleMap.has(s.student_id));

    if (missingStudents.length > 0) {
      await conn.beginTransaction();

      const { total_fee, net_payable, balance_amount } = calculateFeeTotals({
        installments: default12Months,
        compensation: 0,
        paid_amount: 0,
      });

      for (const st of missingStudents) {
        await conn.execute(
          `INSERT INTO student_fee_schedules
            (student_id, academic_year, june, july, august, september, october, november, december, january, february, march, april, may, fine_flags, total_fee, compensation, net_payable, paid_amount, balance_amount, remarks)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 0.00, ?, 0.00, ?, NULL)
           ON DUPLICATE KEY UPDATE student_id = student_id`,
          [
            st.student_id,
            year,
            default12Months.june,
            default12Months.july,
            default12Months.august,
            default12Months.september,
            default12Months.october,
            default12Months.november,
            default12Months.december,
            default12Months.january,
            default12Months.february,
            default12Months.march,
            default12Months.april,
            default12Months.may,
            total_fee,
            net_payable,
            balance_amount,
          ]
        );

        scheduleMap.set(st.student_id, {
          student_id: st.student_id,
          academic_year: year,
          ...default12Months,
          fine_flags: null,
          total_fee,
          compensation: 0,
          net_payable,
          paid_amount: 0,
          balance_amount,
          remarks: null,
        });
      }

      await conn.commit();
    }

    // 5. Construct response list with 12 months & backward-compatible combined fields
    const responseList = students.map((st) => {
      const sch = scheduleMap.get(st.student_id) || {};
      const divFormatted = st.division?.startsWith('Division')
        ? st.division
        : `Division ${st.division || 'A'}`;

      let parsedFineFlags = null;
      if (sch.fine_flags) {
        try {
          parsedFineFlags = typeof sch.fine_flags === 'string' ? JSON.parse(sch.fine_flags) : sch.fine_flags;
        } catch (_) {
          parsedFineFlags = null;
        }
      }

      const row = {
        student_id: st.student_id,
        gr_no: st.gr_no,
        name: st.name,
        std: st.std,
        div_name: divFormatted,
      };

      // 12 individual months
      MONTH_FIELDS.forEach((m) => {
        row[m] = roundToTwo(sch[m] || 0);
      });

      // Backward compatibility for legacy UI components expecting 9-slot fields
      row.june_july = roundToTwo((sch.june || 0) + (sch.july || 0));
      row.august = roundToTwo(sch.august || 0);
      row.september = roundToTwo(sch.september || 0);
      row.october_november = roundToTwo((sch.october || 0) + (sch.november || 0));
      row.december = roundToTwo(sch.december || 0);
      row.january_activity = roundToTwo(sch.january || 0);
      row.february = roundToTwo(sch.february || 0);
      row.march_april = roundToTwo((sch.march || 0) + (sch.april || 0));
      row.may = roundToTwo(sch.may || 0);

      row.fine_flags = parsedFineFlags;
      row.total_fee = roundToTwo(sch.total_fee || 0);
      row.compensation = roundToTwo(sch.compensation || 0);
      row.net_payable = roundToTwo(sch.net_payable || 0);
      row.paid_amount = roundToTwo(sch.paid_amount || 0);
      row.balance_amount = roundToTwo(sch.balance_amount || 0);
      row.remarks = sch.remarks || null;

      return row;
    });

    res.json(responseList);
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { }
    }
    next(err);
  } finally {
    conn.release();
  }
};

/**
 * PUT /api/fees/student/:student_id
 * Updates individual 12 month columns, compensation, recalculates totals dynamically.
 */
export const upsertStudentFeeLedger = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const academic_year = (req.body.academic_year || '2026-2027').trim();
    await ensureFeeTablesExist(academic_year);
    await conn.beginTransaction();

    const studentId = parseInt(req.params.student_id, 10);

    if (!studentId || Number.isNaN(studentId) || studentId <= 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'Invalid student ID provided' });
    }

    const {
      compensation,
      remarks,
    } = req.body;

    const year = academic_year;

    // Verify student exists
    const [studentExists] = await conn.query(
      'SELECT student_id, gr_no FROM students WHERE student_id = ?',
      [studentId]
    );

    if (studentExists.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: `Student with ID ${studentId} does not exist` });
    }

    // Read existing schedule under lock
    const [existingSchedules] = await conn.query(
      'SELECT * FROM student_fee_schedules WHERE student_id = ? AND academic_year = ? FOR UPDATE',
      [studentId, year]
    );

    const currentSchedule = existingSchedules[0] || {};

    // Parse month inputs (handles both 12 individual months and 9 legacy fields seamlessly)
    const installments = {};
    for (const m of MONTH_FIELDS) {
      if (req.body[m] !== undefined && req.body[m] !== null && req.body[m] !== '') {
        const parsed = parseFloat(req.body[m]);
        if (Number.isNaN(parsed) || parsed < 0) {
          await conn.rollback();
          return res.status(400).json({
            error: `Invalid value for month '${m}'. Must be a non-negative number.`,
          });
        }
        installments[m] = roundToTwo(parsed);
      } else if (currentSchedule[m] !== undefined && currentSchedule[m] !== null) {
        installments[m] = roundToTwo(currentSchedule[m]);
      } else {
        installments[m] = 0;
      }
    }

    // If caller provided legacy combined slots (e.g., june_july) and didn't provide individual june/july:
    if (req.body.june_july !== undefined && req.body.june === undefined && req.body.july === undefined) {
      const val = roundToTwo(parseFloat(req.body.june_july) || 0);
      installments.june = roundToTwo(val / 2);
      installments.july = roundToTwo(val / 2);
    }
    if (req.body.october_november !== undefined && req.body.october === undefined && req.body.november === undefined) {
      const val = roundToTwo(parseFloat(req.body.october_november) || 0);
      installments.october = roundToTwo(val / 2);
      installments.november = roundToTwo(val / 2);
    }
    if (req.body.march_april !== undefined && req.body.march === undefined && req.body.april === undefined) {
      const val = roundToTwo(parseFloat(req.body.march_april) || 0);
      installments.march = roundToTwo(val / 2);
      installments.april = roundToTwo(val / 2);
    }
    if (req.body.january_activity !== undefined && req.body.january === undefined) {
      installments.january = roundToTwo(parseFloat(req.body.january_activity) || 0);
    }

    // Preserve existing compensation when request omits it
    let parsedCompensation;
    if (compensation !== undefined && compensation !== null && compensation !== '') {
      const parsed = parseFloat(compensation);
      if (Number.isNaN(parsed) || parsed < 0) {
        await conn.rollback();
        return res.status(400).json({ error: 'Compensation must be a non-negative number' });
      }
      parsedCompensation = roundToTwo(parsed);
    } else {
      parsedCompensation = roundToTwo(currentSchedule.compensation || 0);
    }

    // paid_amount is strictly owned by payment collection
    const parsedPaidAmount = roundToTwo(currentSchedule.paid_amount || 0);

    // Dynamic recalculation of total_fee, net_payable, and balance_amount based on all 12 months
    const totals = calculateFeeTotals({
      installments,
      compensation: parsedCompensation,
      paid_amount: parsedPaidAmount,
    });

    const finalRemarks = remarks !== undefined ? (remarks ? String(remarks).trim() : null) : (currentSchedule.remarks || null);
    const fineFlags = currentSchedule.fine_flags || null;

    const upsertSql = `
      INSERT INTO student_fee_schedules (
        student_id,
        academic_year,
        june,
        july,
        august,
        september,
        october,
        november,
        december,
        january,
        february,
        march,
        april,
        may,
        fine_flags,
        total_fee,
        compensation,
        net_payable,
        paid_amount,
        balance_amount,
        remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        june = VALUES(june),
        july = VALUES(july),
        august = VALUES(august),
        september = VALUES(september),
        october = VALUES(october),
        november = VALUES(november),
        december = VALUES(december),
        january = VALUES(january),
        february = VALUES(february),
        march = VALUES(march),
        april = VALUES(april),
        may = VALUES(may),
        total_fee = VALUES(total_fee),
        compensation = VALUES(compensation),
        net_payable = VALUES(net_payable),
        paid_amount = VALUES(paid_amount),
        balance_amount = VALUES(balance_amount),
        remarks = VALUES(remarks),
        updated_at = CURRENT_TIMESTAMP
    `;

    const upsertParams = [
      studentId,
      year,
      installments.june,
      installments.july,
      installments.august,
      installments.september,
      installments.october,
      installments.november,
      installments.december,
      installments.january,
      installments.february,
      installments.march,
      installments.april,
      installments.may,
      fineFlags ? JSON.stringify(fineFlags) : null,
      totals.total_fee,
      totals.compensation,
      totals.net_payable,
      totals.paid_amount,
      totals.balance_amount,
      finalRemarks,
    ];

    await conn.execute(upsertSql, upsertParams);
    await conn.commit();

    const savedSchedule = {
      student_id: studentId,
      academic_year: year,
      ...installments,
      // Compatibility fields for legacy UI
      june_july: roundToTwo(installments.june + installments.july),
      october_november: roundToTwo(installments.october + installments.november),
      january_activity: installments.january,
      march_april: roundToTwo(installments.march + installments.april),
      total_fee: totals.total_fee,
      compensation: totals.compensation,
      net_payable: totals.net_payable,
      paid_amount: totals.paid_amount,
      balance_amount: totals.balance_amount,
      remarks: finalRemarks,
    };

    res.json({
      message: 'Student fee schedule saved successfully',
      ledger: savedSchedule,
      schedule: savedSchedule,
    });
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { }
    }
    next(err);
  } finally {
    if (conn) {
      conn.release();
    }
  }
};

/**
 * GET /api/fees/students-by-class?std=1st&div_name=Division A
 */
export const getStudentsByClass = async (req, res, next) => {
  try {
    const academic_year = (req.query.academic_year || '2026-2027').trim();
    await ensureFeeTablesExist(academic_year);

    const {
      std,
      div_name,
      division,
    } = req.query;

    if (!std || !std.trim()) {
      return res.status(400).json({ error: 'Standard (std) query parameter is required' });
    }

    const targetStd = std.trim();
    const year = academic_year;

    const rawDiv = (div_name || division || '').trim();
    const cleanDiv = rawDiv.replace(/^Division\s+/i, '').trim();

    let sql = `
      SELECT
        s.student_id,
        s.gr_no,
        TRIM(CONCAT(s.first_name, ' ', COALESCE(CONCAT(s.middle_name, ' '), ''), s.last_name)) AS full_name,
        s.dob,
        s.birth_place,
        COALESCE(NULLIF(s.caste, ''), 'General') AS caste,
        ae.roll_no,
        ae.std,
        ae.division
      FROM students s
      JOIN academic_enrollments ae ON s.student_id = ae.student_id
      WHERE ae.academic_year = ? AND ae.std = ? AND ae.status IN ('Active', 'Promoted')
    `;
    const params = [year, targetStd];

    if (cleanDiv && cleanDiv !== 'All') {
      sql += ' AND (ae.division = ? OR ae.division = ?)';
      params.push(cleanDiv, `Division ${cleanDiv}`);
    }

    sql += ' ORDER BY ae.roll_no ASC, s.student_id ASC';

    const [rows] = await pool.query(sql, params);

    const formatted = rows.map((r) => {
      const formattedDiv = r.division?.startsWith('Division')
        ? r.division
        : `Division ${r.division || 'A'}`;

      return {
        student_id: r.student_id,
        gr_no: r.gr_no,
        full_name: r.full_name,
        roll_no: r.roll_no,
        std: r.std,
        div_name: formattedDiv,
        dob: r.dob,
        birth_place: r.birth_place,
        caste: r.caste, // Already defaulted to 'General' by SQL
      };
    });

    res.json(formatted);
  } catch (err) {
    next(err);
  }
};
/**
 * GET /api/fees/student-ledger/:student_id
 * Returns the student's 12-month schedule record from student_fee_schedules
 */
export const getStudentFeeLedger = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const academic_year = (req.query.academic_year || '2026-2027').trim();
    await ensureFeeTablesExist(academic_year);

    const studentId = parseInt(req.params.student_id, 10);
    if (!studentId || Number.isNaN(studentId) || studentId <= 0) {
      return res.status(400).json({ error: 'Valid student_id parameter is required' });
    }

    // 1. Fetch student info
    const [students] = await conn.query(
      `SELECT
         s.student_id,
         s.gr_no,
         TRIM(CONCAT(s.first_name, ' ', COALESCE(CONCAT(s.middle_name, ' '), ''), s.last_name)) AS full_name,
         ae.std,
         ae.division,
         ae.roll_no
       FROM students s
       LEFT JOIN academic_enrollments ae
  ON s.student_id = ae.student_id AND ae.academic_year = ? AND ae.status IN ('Active', 'Promoted')
       WHERE s.student_id = ?
       LIMIT 1`,
      [academic_year, studentId]
    );

    if (students.length === 0) {
      return res.status(404).json({ error: `Student with ID ${studentId} not found` });
    }

    const student = students[0];
    const studentStd = student.std || '1st';

    // Calculate unpaid balance from previous academic years
    const [prevYearsRows] = await conn.query(
      `SELECT academic_year, COALESCE(balance_amount, 0) AS balance_amount
       FROM student_fee_schedules
       WHERE student_id = ? AND academic_year < ? AND balance_amount > 0
       ORDER BY academic_year ASC`,
      [studentId, academic_year]
    );
    const previous_years_breakdown = prevYearsRows.map((r) => ({
      academic_year: r.academic_year,
      balance: roundToTwo(r.balance_amount),
    }));
    const previous_years_pending = roundToTwo(
      previous_years_breakdown.reduce((sum, r) => sum + r.balance, 0)
    );

    // 2. Check if a schedule record exists in student_fee_schedules
    const [schedules] = await conn.query(
      `SELECT * FROM student_fee_schedules WHERE student_id = ? AND academic_year = ? LIMIT 1`,
      [studentId, academic_year]
    );

    let scheduleRecord;

    if (schedules.length > 0) {
      scheduleRecord = schedules[0];
    } else {
      // 3. Auto-initialize using class_fee_structures
      await conn.beginTransaction();

      const [structures] = await conn.query(
        `SELECT * FROM class_fee_structures WHERE std = ? AND academic_year = ? LIMIT 1`,
        [studentStd, academic_year]
      );

      const defaultStructure = structures[0] || DEFAULT_FEE_RATES[studentStd] || {
        june_july: 0, august: 0, september: 0, october_november: 0,
        december: 0, january_activity: 0, february: 0, march_april: 0, may: 0,
      };

      const default12Months = convertStructureTo12Months(defaultStructure);

      const { total_fee, net_payable, balance_amount } = calculateFeeTotals({
        installments: default12Months,
        compensation: 0,
        paid_amount: 0,
      });

      await conn.execute(
        `INSERT INTO student_fee_schedules
          (student_id, academic_year, june, july, august, september, october, november, december, january, february, march, april, may, fine_flags, total_fee, compensation, net_payable, paid_amount, balance_amount, remarks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 0.00, ?, 0.00, ?, NULL)
         ON DUPLICATE KEY UPDATE student_id = student_id`,
        [
          studentId,
          academic_year,
          default12Months.june,
          default12Months.july,
          default12Months.august,
          default12Months.september,
          default12Months.october,
          default12Months.november,
          default12Months.december,
          default12Months.january,
          default12Months.february,
          default12Months.march,
          default12Months.april,
          default12Months.may,
          total_fee,
          net_payable,
          balance_amount,
        ]
      );

      await conn.commit();

      const [newScheduleRows] = await conn.query(
        `SELECT * FROM student_fee_schedules WHERE student_id = ? AND academic_year = ? LIMIT 1`,
        [studentId, academic_year]
      );

      scheduleRecord = newScheduleRows[0] || {
        student_id: studentId,
        academic_year,
        ...default12Months,
        fine_flags: null,
        total_fee,
        compensation: 0,
        net_payable,
        paid_amount: 0,
        balance_amount,
        remarks: null,
      };
    }

    const divName = student.division
      ? (student.division.startsWith('Division') ? student.division : `Division ${student.division}`)
      : 'Division A';

    const monthBreakdown = {};
    MONTH_FIELDS.forEach((m) => {
      monthBreakdown[m] = roundToTwo(scheduleRecord[m] || 0);
    });

    let parsedFineFlags = null;
    if (scheduleRecord.fine_flags) {
      try {
        parsedFineFlags = typeof scheduleRecord.fine_flags === 'string'
          ? JSON.parse(scheduleRecord.fine_flags)
          : scheduleRecord.fine_flags;
      } catch (_) {
        parsedFineFlags = null;
      }
    }

    const responseData = {
      ledger_id: scheduleRecord.id || null,
      id: scheduleRecord.id || null,
      student_id: student.student_id,
      gr_no: student.gr_no,
      full_name: student.full_name,
      std: student.std || null,
      div_name: divName,
      roll_no: student.roll_no || null,
      academic_year,
      // 12-month breakdowns
      months: monthBreakdown,
      ...monthBreakdown,
      // Legacy compatibility properties
      installments: {
        ...monthBreakdown,
        june_july: roundToTwo((scheduleRecord.june || 0) + (scheduleRecord.july || 0)),
        october_november: roundToTwo((scheduleRecord.october || 0) + (scheduleRecord.november || 0)),
        january_activity: roundToTwo(scheduleRecord.january || 0),
        march_april: roundToTwo((scheduleRecord.march || 0) + (scheduleRecord.april || 0)),
      },
      june_july: roundToTwo((scheduleRecord.june || 0) + (scheduleRecord.july || 0)),
      october_november: roundToTwo((scheduleRecord.october || 0) + (scheduleRecord.november || 0)),
      january_activity: roundToTwo(scheduleRecord.january || 0),
      march_april: roundToTwo((scheduleRecord.march || 0) + (scheduleRecord.april || 0)),
      fine_flags: parsedFineFlags,
      total_fee: roundToTwo(scheduleRecord.total_fee || 0),
      compensation: roundToTwo(scheduleRecord.compensation || 0),
      net_payable: roundToTwo(scheduleRecord.net_payable || 0),
      paid_amount: roundToTwo(scheduleRecord.paid_amount || 0),
      balance_amount: roundToTwo(scheduleRecord.balance_amount || 0),
      remarks: scheduleRecord.remarks || null,
      // Unpaid balances carried from earlier academic years
      previous_years_pending,
      previous_years_breakdown,
    };

    res.json(responseData);
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { }
    }
    next(err);
  } finally {
    conn.release();
  }
};

/**
 * POST /api/fees/collect
 * Settle payments against specific individual months in student_fee_schedules.
 * Recalculates total_fee, paid_amount, and balance_amount dynamically based on all 12 months.
 */
export const collectFeePayment = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const {
      student_id,
      payment_date,
      months_paid,
      amount_paid,
      previous_year_paid = 0,
      payment_mode = 'Cash',
      remarks = null,
      academic_year = '2026-2027',
    } = req.body;

    const studentId = parseInt(student_id, 10);
    if (!studentId || Number.isNaN(studentId) || studentId <= 0) {
      return res.status(400).json({ error: 'Valid student_id is required' });
    }

    // amount_paid        = money for the CURRENT academic year
    // previous_year_paid = money for unpaid balances of EARLIER years
    // The receipt's amount_paid is the total of both.
    const parsedAmountPaid = roundToTwo(amount_paid);
    const parsedPrevPaid = roundToTwo(previous_year_paid);
    if (parsedAmountPaid < 0 || parsedPrevPaid < 0 || parsedAmountPaid + parsedPrevPaid <= 0) {
      return res.status(400).json({
        error: 'Enter an amount greater than 0 for the current year or for previous-year dues',
      });
    }
    const totalReceived = roundToTwo(parsedAmountPaid + parsedPrevPaid);

    const year = (academic_year || '2026-2027').trim();
    await ensureFeeTablesExist(year);

    let normalizedDate = new Date().toISOString().slice(0, 10);
    if (payment_date && typeof payment_date === 'string') {
      const match = payment_date.trim().match(/^\d{4}-\d{2}-\d{2}/);
      if (match) {
        normalizedDate = match[0];
      } else {
        const d = new Date(payment_date);
        if (!Number.isNaN(d.getTime())) {
          normalizedDate = d.toISOString().slice(0, 10);
        }
      }
    }

    const yearPrefix = normalizedDate.slice(0, 4) || year.split('-')[0] || '2026';

    let normalizedMode = 'Cash';
    if (typeof payment_mode === 'string') {
      const modeLower = payment_mode.toLowerCase().trim();
      if (modeLower.includes('upi') || modeLower.includes('online')) {
        normalizedMode = 'UPI / Online';
      } else if (modeLower.includes('cheque') || modeLower.includes('check')) {
        normalizedMode = 'Cheque';
      } else if (modeLower.includes('bank') || modeLower.includes('transfer') || modeLower.includes('neft') || modeLower.includes('rtgs')) {
        normalizedMode = 'Bank Transfer';
      } else if (modeLower.includes('cash')) {
        normalizedMode = 'Cash';
      }
    }

    await conn.beginTransaction();

    const [students] = await conn.query(
      `SELECT
         s.student_id,
         s.gr_no,
         TRIM(CONCAT(s.first_name, ' ', COALESCE(CONCAT(s.middle_name, ' '), ''), s.last_name)) AS full_name,
         ae.std,
         ae.division,
         ae.roll_no
       FROM students s
       LEFT JOIN academic_enrollments ae
         ON s.student_id = ae.student_id AND ae.academic_year = ? AND ae.status IN ('Active', 'Promoted')
       WHERE s.student_id = ?
       LIMIT 1`,
      [year, studentId]
    );

    if (students.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: `Student with ID ${studentId} not found` });
    }

    const student = students[0];
    const studentStd = student.std || '1st';

    let [scheduleRows] = await conn.query(
      `SELECT * FROM student_fee_schedules
       WHERE student_id = ? AND academic_year = ?
       FOR UPDATE`,
      [studentId, year]
    );

    if (scheduleRows.length === 0) {
      const [structures] = await conn.query(
        `SELECT * FROM class_fee_structures WHERE std = ? AND academic_year = ? LIMIT 1`,
        [studentStd, year]
      );

      const defaultStructure = structures[0] || DEFAULT_FEE_RATES[studentStd] || {
        june_july: 0, august: 0, september: 0, october_november: 0,
        december: 0, january_activity: 0, february: 0, march_april: 0, may: 0,
      };

      const default12Months = convertStructureTo12Months(defaultStructure);

      const totals = calculateFeeTotals({
        installments: default12Months,
        compensation: 0,
        paid_amount: 0,
      });

      await conn.execute(
        `INSERT INTO student_fee_schedules
          (student_id, academic_year, june, july, august, september, october, november, december, january, february, march, april, may, fine_flags, total_fee, compensation, net_payable, paid_amount, balance_amount, remarks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 0.00, ?, 0.00, ?, NULL)`,
        [
          studentId,
          year,
          default12Months.june,
          default12Months.july,
          default12Months.august,
          default12Months.september,
          default12Months.october,
          default12Months.november,
          default12Months.december,
          default12Months.january,
          default12Months.february,
          default12Months.march,
          default12Months.april,
          default12Months.may,
          totals.total_fee,
          totals.net_payable,
          totals.balance_amount,
        ]
      );

      [scheduleRows] = await conn.query(
        `SELECT * FROM student_fee_schedules
         WHERE student_id = ? AND academic_year = ?
         FOR UPDATE`,
        [studentId, year]
      );
    }

    // ── Previous-year dues: lock unpaid rows from earlier years, oldest first ──
    const [arrearsRows] = await conn.query(
      `SELECT id, academic_year, paid_amount, balance_amount
       FROM student_fee_schedules
       WHERE student_id = ? AND academic_year < ? AND balance_amount > 0
       ORDER BY academic_year ASC
       FOR UPDATE`,
      [studentId, year]
    );
    const previousYearBalance = roundToTwo(
      arrearsRows.reduce((sum, r) => sum + roundToTwo(r.balance_amount), 0)
    );

    if (parsedPrevPaid > previousYearBalance) {
      await conn.rollback();
      return res.status(400).json({
        error: `Previous-year dues are only ₹${previousYearBalance}. Reduce the amount paid toward previous years.`,
      });
    }

    const arrearsAllocations = [];
    let prevLeft = parsedPrevPaid;
    for (const row of arrearsRows) {
      if (prevLeft <= 0) break;
      const rowBalance = roundToTwo(row.balance_amount);
      const alloc = Math.min(prevLeft, rowBalance);
      if (alloc <= 0) continue;
      arrearsAllocations.push({ academic_year: row.academic_year, paid: alloc });
      prevLeft = roundToTwo(prevLeft - alloc);
      await conn.execute(
        `UPDATE student_fee_schedules
         SET paid_amount = ?, balance_amount = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [roundToTwo(roundToTwo(row.paid_amount || 0) + alloc), roundToTwo(rowBalance - alloc), row.id]
      );
    }

    const previousYearRemaining = roundToTwo(previousYearBalance - parsedPrevPaid);
    const arrearsYears = arrearsRows.map((r) => r.academic_year);
    const previousYearLabel =
      arrearsYears.length === 0
        ? null
        : arrearsYears.length === 1
          ? arrearsYears[0]
          : `${arrearsYears[0]} to ${arrearsYears[arrearsYears.length - 1]}`;

    const currentSchedule = scheduleRows[0];
    const previous_paid = roundToTwo(currentSchedule.paid_amount || 0);
    const compensation = roundToTwo(currentSchedule.compensation || 0);

    // Calculate total fee dynamically from the 12 month columns
    const dynamicTotalFee = MONTH_FIELDS.reduce((sum, m) => {
      return roundToTwo(sum + Math.max(0, roundToTwo(currentSchedule[m] || 0)));
    }, 0);

    const net_payable = roundToTwo(Math.max(0, dynamicTotalFee - compensation));
    const previous_balance = roundToTwo(
      currentSchedule.balance_amount !== undefined && currentSchedule.balance_amount !== null
        ? currentSchedule.balance_amount
        : (net_payable - previous_paid)
    );

    const new_paid_amount = roundToTwo(previous_paid + parsedAmountPaid);
    const new_balance_amount = roundToTwo(net_payable - new_paid_amount);

    const monthRates = {};
    MONTH_FIELDS.forEach((m) => {
      monthRates[m] = roundToTwo(currentSchedule[m] || 0);
    });

    // Settle payment against the 12 individual months chronologically
    const waterfall = calculateWaterfallAllocation({
      installments: monthRates,
      previous_paid,
      amount_paid: parsedAmountPaid,
      compensation,
    });

    // Only previous-year dues paid → no current-year months on this receipt
    const computedMonthsPaid = parsedAmountPaid <= 0
      ? []
      : waterfall.monthsCovered.length > 0
        ? waterfall.monthsCovered
        : (Array.isArray(months_paid) && months_paid.length > 0 ? months_paid : ['General Fee Payment']);

    const paymentPeriod = parsedAmountPaid <= 0
      ? 'Previous Year Dues'
      : formatPaymentPeriod(computedMonthsPaid);

    // Generate receipt_no under row lock with retry on duplicate key (ER_DUP_ENTRY / 1062)
    let receiptResult = null;
    let receipt_no = null;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const [lastReceipts] = await conn.query(
        `SELECT receipt_no FROM fee_receipts
         WHERE receipt_no LIKE ? OR receipt_no LIKE ?
         ORDER BY receipt_id DESC
         LIMIT 1
         FOR UPDATE`,
        [`%${yearPrefix}-%`, `${yearPrefix}-%`]
      );

      let nextSeq = 1;
      if (lastReceipts.length > 0) {
        const lastNo = lastReceipts[0].receipt_no;
        const parts = lastNo.split('-');
        const num = parseInt(parts[parts.length - 1], 10);
        if (!Number.isNaN(num) && num > 0) {
          nextSeq = num + 1;
        }
      }

      receipt_no = `HMY-RCP-${yearPrefix}-${String(nextSeq).padStart(4, '0')}`;

      try {
        const [insertRes] = await conn.execute(
          `INSERT INTO fee_receipts
            (receipt_no, student_id, payment_date, months_paid, amount_paid, previous_balance, remaining_balance, payment_mode, remarks,
             academic_year, previous_year_balance, previous_year_paid, previous_year_remaining, previous_year_label, arrears_allocations)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            receipt_no,
            studentId,
            normalizedDate,
            JSON.stringify(computedMonthsPaid),
            totalReceived,
            previous_balance,
            new_balance_amount,
            normalizedMode,
            remarks ? String(remarks).trim().slice(0, 255) : null,
            year,
            previousYearBalance,
            parsedPrevPaid,
            previousYearRemaining,
            previousYearLabel,
            arrearsAllocations.length > 0 ? JSON.stringify(arrearsAllocations) : null,
          ]
        );
        receiptResult = insertRes;
        break;
      } catch (insertErr) {
        const isDup = insertErr.errno === 1062 || insertErr.code === 'ER_DUP_ENTRY';
        if (isDup && attempt < maxAttempts) {
          console.warn(`Receipt number collision on ${receipt_no} (attempt ${attempt}/${maxAttempts}). Retrying with next sequence...`);
          continue;
        }
        throw insertErr;
      }
    }

    // Update student_fee_schedules with new settled amounts
    await conn.execute(
      `UPDATE student_fee_schedules
       SET total_fee = ?, net_payable = ?, paid_amount = ?, balance_amount = ?, updated_at = CURRENT_TIMESTAMP
       WHERE student_id = ? AND academic_year = ?`,
      [dynamicTotalFee, net_payable, new_paid_amount, new_balance_amount, studentId, year]
    );

    await conn.commit();

    await logAudit({
      userId: req.user?.user_id,
      username: req.user?.username,
      actionType: 'COLLECT_FEE',
      targetEntity: 'fee_receipts',
      targetId: receiptResult.insertId,
      afterData: {
        receipt_id: receiptResult.insertId,
        receipt_no,
        student_id: student.student_id,
        gr_no: student.gr_no,
        amount_paid: totalReceived,
        payment_mode: normalizedMode,
        academic_year: year,
        remaining_balance: new_balance_amount,
      },
      req,
    });

    const divName = student.division
      ? (student.division.startsWith('Division') ? student.division : `Division ${student.division}`)
      : 'Division A';

    const receiptPayload = {
      receipt_id: receiptResult.insertId,
      receipt_no,
      student_id: student.student_id,
      gr_no: student.gr_no,
      full_name: student.full_name,
      std: student.std || null,
      division: student.division || null,
      div_name: divName,
      roll_no: student.roll_no || null,
      academic_year: year,
      payment_date: normalizedDate,
      months_paid: computedMonthsPaid,
      payment_period: paymentPeriod,
      amount_paid: totalReceived, // current-year + previous-year money
      current_year_paid: parsedAmountPaid,
      previous_year_balance: previousYearBalance,
      previous_year_paid: parsedPrevPaid,
      previous_year_remaining: previousYearRemaining,
      previous_year_label: previousYearLabel,
      previous_balance,
      remaining_balance: new_balance_amount,
      total_fee: dynamicTotalFee,
      net_payable,
      total_paid: new_paid_amount,
      payment_mode: normalizedMode,
      remarks: remarks ? String(remarks).trim() : null,
      slot_allocations: waterfall.slotAllocations,
      created_at: new Date().toISOString(),
    };

    res.status(201).json({
      success: true,
      message: 'Fee payment collected and receipt generated successfully',
      receipt: receiptPayload,
    });
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) { }
    }
    next(err);
  } finally {
    conn.release();
  }
};

/**
 * GET /api/fees/receipt/:receipt_id
 */
export const getFeeReceiptById = async (req, res, next) => {
  try {
    await ensureFeeTablesExist();
    const receiptParam = req.params.receipt_id;
    const isNumeric = /^\d+$/.test(receiptParam);

    const sql = `
      SELECT
        fr.receipt_id,
        fr.receipt_no,
        fr.student_id,
        fr.payment_date,
        fr.months_paid,
        fr.amount_paid,
        fr.previous_balance,
        fr.remaining_balance,
        fr.payment_mode,
        fr.remarks,
        fr.created_at,
        fr.previous_year_balance,
        fr.previous_year_paid,
        fr.previous_year_remaining,
        fr.previous_year_label,
        s.gr_no,
        TRIM(CONCAT(s.first_name, ' ', COALESCE(CONCAT(s.middle_name, ' '), ''), s.last_name)) AS full_name,
        ae.std,
        ae.division,
        ae.roll_no,
        ae.academic_year,
        sfs.total_fee,
        sfs.net_payable,
        sfs.paid_amount AS total_paid
      FROM fee_receipts fr
      JOIN students s ON fr.student_id = s.student_id
      LEFT JOIN academic_enrollments ae
        ON s.student_id = ae.student_id AND ae.academic_year = fr.academic_year AND ae.status IN ('Active', 'Promoted')
      LEFT JOIN student_fee_schedules sfs
        ON s.student_id = sfs.student_id AND sfs.academic_year = ae.academic_year
      WHERE ${isNumeric ? 'fr.receipt_id = ? OR fr.receipt_no = ?' : 'fr.receipt_no = ?'}
      LIMIT 1
    `;

    const params = isNumeric ? [parseInt(receiptParam, 10), receiptParam] : [receiptParam];
    const [rows] = await pool.query(sql, params);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Receipt not found' });
    }

    const r = rows[0];
    let monthsPaidArr = [];
    try {
      monthsPaidArr = typeof r.months_paid === 'string' ? JSON.parse(r.months_paid) : r.months_paid;
    } catch (_) {
      monthsPaidArr = [r.months_paid];
    }

    const divName = r.division
      ? (r.division.startsWith('Division') ? r.division : `Division ${r.division}`)
      : 'Division A';

    const payload = {
      receipt_id: r.receipt_id,
      receipt_no: r.receipt_no,
      student_id: r.student_id,
      gr_no: r.gr_no,
      full_name: r.full_name,
      std: r.std || null,
      division: r.division || null,
      div_name: divName,
      roll_no: r.roll_no || null,
      academic_year: r.academic_year || '2026-2027',
      payment_date: r.payment_date,
      months_paid: monthsPaidArr,
      payment_period: formatPaymentPeriod(monthsPaidArr),
      amount_paid: roundToTwo(r.amount_paid),
      previous_balance: roundToTwo(r.previous_balance),
      remaining_balance: roundToTwo(r.remaining_balance),
      total_fee: roundToTwo(r.total_fee || 0),
      net_payable: roundToTwo(r.net_payable || 0),
      total_paid: roundToTwo(r.total_paid || 0),
      payment_mode: r.payment_mode,
      remarks: r.remarks || null,
      created_at: r.created_at,
      previous_year_balance: roundToTwo(r.previous_year_balance || 0),
      previous_year_paid: roundToTwo(r.previous_year_paid || 0),
      previous_year_remaining: roundToTwo(r.previous_year_remaining || 0),
      previous_year_label: r.previous_year_label || null,
    };

    res.json(payload);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/fees/receipts/student/:student_id
 */
export const getFeeReceiptsByStudent = async (req, res, next) => {
  try {
    await ensureFeeTablesExist();
    const studentId = parseInt(req.params.student_id, 10);
    if (!studentId || Number.isNaN(studentId) || studentId <= 0) {
      return res.status(400).json({ error: 'Valid student_id is required' });
    }

    const [rows] = await pool.query(
      `SELECT * FROM fee_receipts WHERE student_id = ? ORDER BY receipt_id DESC`,
      [studentId]
    );

    const formatted = rows.map((r) => {
      let months = [];
      try {
        months = typeof r.months_paid === 'string' ? JSON.parse(r.months_paid) : r.months_paid;
      } catch (_) {
        months = [r.months_paid];
      }
      return {
        receipt_id: r.receipt_id,
        receipt_no: r.receipt_no,
        student_id: r.student_id,
        payment_date: r.payment_date,
        months_paid: months,
        payment_period: formatPaymentPeriod(months),
        amount_paid: roundToTwo(r.amount_paid),
        previous_balance: roundToTwo(r.previous_balance),
        remaining_balance: roundToTwo(r.remaining_balance),
        payment_mode: r.payment_mode,
        remarks: r.remarks,
        created_at: r.created_at,
        previous_year_balance: roundToTwo(r.previous_year_balance || 0),
        previous_year_paid: roundToTwo(r.previous_year_paid || 0),
        previous_year_remaining: roundToTwo(r.previous_year_remaining || 0),
        previous_year_label: r.previous_year_label || null,
      };
    });

    res.json(formatted);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/fees/next-receipt-no
 */
export const getNextReceiptNumber = async (req, res, next) => {
  try {
    const academic_year = (req.query.academic_year || '2026-2027').trim();
    await ensureFeeTablesExist(academic_year);
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const yearPrefix = date.slice(0, 4) || academic_year.split('-')[0] || '2026';

    const [lastReceipts] = await pool.query(
      `SELECT receipt_no FROM fee_receipts
       WHERE receipt_no LIKE ? OR receipt_no LIKE ?
       ORDER BY receipt_id DESC
       LIMIT 1`,
      [`%${yearPrefix}-%`, `${yearPrefix}-%`]
    );

    let nextSeq = 1;
    if (lastReceipts.length > 0) {
      const lastNo = lastReceipts[0].receipt_no;
      const parts = lastNo.split('-');
      const num = parseInt(parts[parts.length - 1], 10);
      if (!Number.isNaN(num) && num > 0) {
        nextSeq = num + 1;
      }
    }

    const next_receipt_no = `HMY-RCP-${yearPrefix}-${String(nextSeq).padStart(4, '0')}`;
    res.json({ next_receipt_no });
  } catch (err) {
    next(err);
  }
};


/**
 * GET /api/fees/receipts/history
 */
export const getReceiptHistory = async (req, res, next) => {
  try {
    const academic_year = (req.query.academic_year || '2026-2027').trim();
    await ensureFeeTablesExist(academic_year);

    const {
      preset,
      start_date,
      end_date,
      payment_mode,
      std,
      div_name,
      search,
      limit: limitParam = '100',
      offset: offsetParam = '0',
    } = req.query;

    // Enforce pagination bounds (I-02)
    const limit = Math.min(Math.max(parseInt(limitParam, 10) || 100, 1), 1000);
    const offset = Math.max(parseInt(offsetParam, 10) || 0, 0);

    let query = `
      SELECT 
        r.receipt_id,
        r.receipt_no,
        DATE_FORMAT(r.created_at, '%Y-%m-%d %H:%i') AS payment_date,
        r.student_id,
        r.amount_paid,
        r.previous_balance,
        r.remaining_balance,
        r.payment_mode,
        r.months_paid,
        r.remarks,
        r.previous_year_balance,
        r.previous_year_paid,
        r.previous_year_remaining,
        r.previous_year_label,
        COALESCE(r.status, 'ACTIVE') AS status,
        r.created_at,
        TRIM(CONCAT(s.first_name, ' ', COALESCE(CONCAT(s.middle_name, ' '), ''), s.last_name)) AS full_name,
        s.gr_no,
        ae.roll_no,
        ae.std,
        ae.division AS div_name
      FROM fee_receipts r
      JOIN students s ON r.student_id = s.student_id
      LEFT JOIN academic_enrollments ae ON s.student_id = ae.student_id AND ae.academic_year = ?
      WHERE 1=1
    `;

    const params = [academic_year];

    if (academic_year && academic_year !== 'All') {
      query += ` AND (r.academic_year = ? OR r.academic_year IS NULL)`;
      params.push(academic_year);
    }

    // Filter by Date Preset
    if (preset === 'today') {
      query += ` AND DATE(r.created_at) = CURDATE()`;
    } else if (preset === 'yesterday') {
      query += ` AND DATE(r.created_at) = CURDATE() - INTERVAL 1 DAY`;
    } else if (preset === 'this_week') {
      query += ` AND YEARWEEK(r.created_at, 1) = YEARWEEK(CURDATE(), 1)`;
    } else if (preset === 'this_month') {
      query += ` AND MONTH(r.created_at) = MONTH(CURDATE()) AND YEAR(r.created_at) = YEAR(CURDATE())`;
    } else if (preset === 'custom' && start_date && end_date) {
      query += ` AND DATE(r.created_at) BETWEEN ? AND ?`;
      params.push(start_date, end_date);
    } else {
      // 'all_time' or default: No strict date restriction, loads the academic year transactions
    }

    // Payment Mode Filter
    if (payment_mode && payment_mode !== 'All Modes') {
      query += ` AND r.payment_mode = ?`;
      params.push(payment_mode);
    }

    // Standard Filter
    if (std && std !== 'All Standards') {
      query += ` AND ae.std = ?`;
      params.push(std);
    }

    // Division Filter
    if (div_name && div_name !== 'All Divisions') {
      const cleanDiv = div_name.replace(/^Division\s+/i, '').trim();
      query += ` AND (ae.division = ? OR ae.division = ?)`;
      params.push(cleanDiv, `Division ${cleanDiv}`);
    }

    // Search Query
    if (search) {
      query += ` AND (r.receipt_no LIKE ? OR CONCAT(s.first_name, ' ', s.last_name) LIKE ? OR s.gr_no LIKE ?)`;
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    query += ` ORDER BY r.created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const [rows] = await pool.query(query, params);

    const formattedRows = rows.map((row) => ({
      ...row,
      div_name: row.div_name ? (row.div_name.startsWith('Division') ? row.div_name : `Division ${row.div_name}`) : 'Division A',
      months_paid: typeof row.months_paid === 'string' ? JSON.parse(row.months_paid) : row.months_paid || [],
    }));

    res.json(formattedRows);
  } catch (err) {
    console.error('Error in getReceiptHistory:', err);
    next(err);
  }
};

/**
 * POST /api/fees/receipts/:id/void
 */
export const voidReceiptEntry = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const receiptId = parseInt(req.params.id, 10);
    const { void_reason } = req.body;

    if (!receiptId || Number.isNaN(receiptId)) {
      return res.status(400).json({ error: 'Invalid receipt ID' });
    }

    if (!void_reason || !void_reason.trim()) {
      return res.status(400).json({ error: 'A mandatory void reason is required' });
    }

    await connection.beginTransaction();

    const [receipts] = await connection.query(
      `SELECT * FROM fee_receipts WHERE receipt_id = ? FOR UPDATE`,
      [receiptId]
    );

    if (receipts.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Receipt not found' });
    }

    const receipt = receipts[0];
    if (receipt.status === 'VOIDED') {
      await connection.rollback();
      return res.status(400).json({ error: 'Receipt has already been voided' });
    }

    // Lock student schedule rows for concurrent safety
    await connection.query(
      `SELECT id FROM student_fee_schedules WHERE student_id = ? FOR UPDATE`,
      [receipt.student_id]
    );

    // Mark receipt as VOIDED
    await connection.query(
      `UPDATE fee_receipts SET status = 'VOIDED', remarks = CONCAT(IFNULL(remarks, ''), ' [VOID REASON: ', ?, ']') WHERE receipt_id = ?`,
      [void_reason.trim(), receiptId]
    );

    // Restore balances: the current-year part goes back to that year's row only,
    // and each previous-year allocation goes back to the year it was taken from.
    const totalAmount = roundToTwo(receipt.amount_paid);
    const prevPart = roundToTwo(receipt.previous_year_paid || 0);
    const currentPart = roundToTwo(Math.max(0, totalAmount - prevPart));
    const receiptYear = receipt.academic_year || '2026-2027';

    if (currentPart > 0) {
      await connection.query(
        `UPDATE student_fee_schedules
         SET paid_amount = GREATEST(0, paid_amount - ?),
             balance_amount = balance_amount + ?
         WHERE student_id = ? AND academic_year = ?`,
        [currentPart, currentPart, receipt.student_id, receiptYear]
      );
    }

    let arrearsAllocations = [];
    try {
      arrearsAllocations = receipt.arrears_allocations ? JSON.parse(receipt.arrears_allocations) : [];
    } catch (_) {
      arrearsAllocations = [];
    }
    for (const alloc of arrearsAllocations) {
      const amt = roundToTwo(alloc.paid);
      if (amt > 0 && alloc.academic_year) {
        await connection.query(
          `UPDATE student_fee_schedules
           SET paid_amount = GREATEST(0, paid_amount - ?),
               balance_amount = balance_amount + ?
           WHERE student_id = ? AND academic_year = ?`,
          [amt, amt, receipt.student_id, alloc.academic_year]
        );
      }
    }

    await logAudit({
      userId: req.user?.user_id,
      username: req.user?.username,
      actionType: 'VOID_RECEIPT',
      targetEntity: 'fee_receipts',
      targetId: receiptId,
      beforeData: { status: receipt.status, amount_paid: receipt.amount_paid, receipt_no: receipt.receipt_no },
      afterData: { status: 'VOIDED', void_reason: void_reason.trim() },
      req,
    });

    await connection.commit();
    res.json({ success: true, message: 'Receipt successfully voided and student ledger restored.' });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
};