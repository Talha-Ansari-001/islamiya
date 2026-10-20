import pool from '../config/db.js';

// The 9 standard installment field names
export const INSTALLMENT_FIELDS = [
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
 * Standard default installment template for school classes
 */
export const DEFAULT_FEE_RATES = {
  'Jr. KG': { june_july: 1800, august: 1000, september: 1000, october_november: 1800, december: 1000, january_activity: 1400, february: 1000, march_april: 1800, may: 1000 },
  'Sr. KG': { june_july: 1800, august: 1000, september: 1000, october_november: 1800, december: 1000, january_activity: 1400, february: 1000, march_april: 1800, may: 1000 },
  '1st':    { june_july: 2000, august: 1200, september: 1200, october_november: 2000, december: 1200, january_activity: 1600, february: 1200, march_april: 2000, may: 1200 },
  '2nd':    { june_july: 2000, august: 1200, september: 1200, october_november: 2000, december: 1200, january_activity: 1600, february: 1200, march_april: 2000, may: 1200 },
  '3rd':    { june_july: 2200, august: 1300, september: 1300, october_november: 2200, december: 1300, january_activity: 1700, february: 1300, march_april: 2200, may: 1300 },
  '4th':    { june_july: 2200, august: 1300, september: 1300, october_november: 2200, december: 1300, january_activity: 1700, february: 1300, march_april: 2200, may: 1300 },
  '5th':    { june_july: 2400, august: 1400, september: 1400, october_november: 2400, december: 1400, january_activity: 1800, february: 1400, march_april: 2400, may: 1400 },
  '6th':    { june_july: 2400, august: 1400, september: 1400, october_november: 2400, december: 1400, january_activity: 1800, february: 1400, march_april: 2400, may: 1400 },
  '7th':    { june_july: 2500, august: 1500, september: 1500, october_november: 2500, december: 1500, january_activity: 1900, february: 1500, march_april: 2500, may: 1500 },
  '8th':    { june_july: 2600, august: 1600, september: 1600, october_november: 2600, december: 1600, january_activity: 2000, february: 1600, march_april: 2600, may: 1600 },
  '9th':    { june_july: 2800, august: 1800, september: 1800, october_november: 2800, december: 1800, january_activity: 2200, february: 1800, march_april: 2800, may: 1800 },
  '10th':   { june_july: 3000, august: 2000, september: 2000, october_november: 3000, december: 2000, january_activity: 2400, february: 2000, march_april: 3000, may: 2000 },
};

/**
 * Utility: Round numbers accurately to 2 decimal places
 */
export const roundToTwo = (num) => {
  const parsed = parseFloat(num);
  return Number.isNaN(parsed) ? 0 : Math.round((parsed + Number.EPSILON) * 100) / 100;
};

/**
 * Utility: Calculate total_fee, net_payable, and balance_amount
 */
export const calculateFeeTotals = ({
  installments = {},
  compensation = 0,
  paid_amount = 0,
}) => {
  const comp = Math.max(0, roundToTwo(compensation));
  const paid = Math.max(0, roundToTwo(paid_amount));

  const total_fee = INSTALLMENT_FIELDS.reduce((acc, field) => {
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
 * Utility: Calculate total_base_fee for a class structure
 */
export const calculateTotalBaseFee = (installments = {}) => {
  return INSTALLMENT_FIELDS.reduce((acc, field) => {
    return roundToTwo(acc + Math.max(0, roundToTwo(installments[field] || 0)));
  }, 0);
};

export const SLOT_DEFINITIONS = [
  { key: 'june_july', name: 'June / July' },
  { key: 'august', name: 'August' },
  { key: 'september', name: 'September' },
  { key: 'october_november', name: 'October / November' },
  { key: 'december', name: 'December' },
  { key: 'january_activity', name: 'January + Activity' },
  { key: 'february', name: 'February' },
  { key: 'march_april', name: 'March / April' },
  { key: 'may', name: 'May' },
];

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
 * Utility: Chronological waterfall allocation across 9 academic fee slots
 * Issue 3 Fix: Takes compensation into account so that (previous_paid + compensation)
 * clears installments correctly without overcharging or leaving false balances.
 */
export const calculateWaterfallAllocation = ({
  installments = {},
  previous_paid = 0,
  amount_paid = 0,
  compensation = 0,
}) => {
  // Concession acts as pre-credited payment coverage towards installments
  let cumulativePaidSoFar = roundToTwo(previous_paid + Math.max(0, compensation));
  let paymentLeftToAllocate = roundToTwo(amount_paid);

  const monthsCovered = [];
  const slotAllocations = [];

  for (const slot of SLOT_DEFINITIONS) {
    const slotCost = roundToTwo(installments[slot.key] || 0);

    // How much of this slot was already paid or covered by compensation prior to this payment?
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

    // Allocate payment into this slot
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

  // If there's surplus payment left after all 9 months are 100% covered:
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
 * Helper to ensure fee tables exist in MySQL database and seed default structures
 */
let tablesEnsured = false;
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

  const createStudentLedgersSql = `
    CREATE TABLE IF NOT EXISTS student_fee_ledgers (
      ledger_id INT AUTO_INCREMENT PRIMARY KEY,
      student_id INT NOT NULL,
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
      total_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      compensation DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      net_payable DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      paid_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      balance_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      remarks TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
      UNIQUE KEY uq_student_year_ledger (student_id, academic_year),
      INDEX idx_fee_student_year (student_id, academic_year)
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
      INDEX idx_receipt_date (payment_date)
    ) ENGINE=InnoDB;
  `;

  try {
    await pool.query(createClassStructuresSql);
    await pool.query(createStudentLedgersSql);
    await pool.query(createFeeReceiptsSql);

    // Issue 4 Fix: Seed default class structures for requested academic year on demand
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
        june_july,
        august,
        september,
        october_november,
        december,
        january_activity,
        february,
        march_april,
        may,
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
      INSTALLMENT_FIELDS.forEach((f) => {
        obj[f] = roundToTwo(r[f]);
      });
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
    const updatedValues = {};

    for (const field of INSTALLMENT_FIELDS) {
      if (req.body[field] !== undefined) {
        const val = parseFloat(req.body[field]);
        if (Number.isNaN(val) || val < 0) {
          return res.status(400).json({
            error: `Invalid value for installment field '${field}'. Must be a non-negative number.`,
          });
        }
        updatedValues[field] = roundToTwo(val);
      } else {
        updatedValues[field] = roundToTwo(current[field]);
      }
    }

    const total_base_fee = calculateTotalBaseFee(updatedValues);

    const updateSql = `
      UPDATE class_fee_structures
      SET
        june_july = ?,
        august = ?,
        september = ?,
        october_november = ?,
        december = ?,
        january_activity = ?,
        february = ?,
        march_april = ?,
        may = ?,
        total_base_fee = ?
      WHERE id = ?
    `;

    const updateParams = [
      updatedValues.june_july,
      updatedValues.august,
      updatedValues.september,
      updatedValues.october_november,
      updatedValues.december,
      updatedValues.january_activity,
      updatedValues.february,
      updatedValues.march_april,
      updatedValues.may,
      total_base_fee,
      structureId,
    ];

    await pool.execute(updateSql, updateParams);

    const responseData = {
      id: structureId,
      std: current.std,
      academic_year: current.academic_year,
      ...updatedValues,
      total_base_fee,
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

    // 1. Fetch matching default class fee structure (Issue 4 Fix: Fallback to DEFAULT_FEE_RATES)
    const [structureRows] = await conn.query(
      'SELECT * FROM class_fee_structures WHERE std = ? AND academic_year = ?',
      [targetStd, year]
    );

    const defaultStructure = structureRows[0] || DEFAULT_FEE_RATES[targetStd] || {
      june_july: 0, august: 0, september: 0, october_november: 0,
      december: 0, january_activity: 0, february: 0, march_april: 0, may: 0,
      total_base_fee: 0,
    };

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
      WHERE ae.academic_year = ? AND ae.std = ? AND ae.status = 'Active'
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

    // 3. Fetch existing ledger records for these students
    const [existingLedgers] = await conn.query(
      `SELECT * FROM student_fee_ledgers WHERE academic_year = ? AND student_id IN (?)`,
      [year, studentIds]
    );

    const ledgerMap = new Map();
    for (const ledger of existingLedgers) {
      ledgerMap.set(ledger.student_id, ledger);
    }

    // 4. Automatically initialize missing ledger entries using class_fee_structures defaults
    const missingStudents = students.filter((s) => !ledgerMap.has(s.student_id));

    if (missingStudents.length > 0) {
      await conn.beginTransaction();

      const defInstallments = {};
      INSTALLMENT_FIELDS.forEach((f) => {
        defInstallments[f] = roundToTwo(defaultStructure[f] || 0);
      });

      const { total_fee, net_payable, balance_amount } = calculateFeeTotals({
        installments: defInstallments,
        compensation: 0,
        paid_amount: 0,
      });

      for (const st of missingStudents) {
        await conn.execute(
          `INSERT INTO student_fee_ledgers
            (student_id, academic_year, june_july, august, september, october_november, december, january_activity, february, march_april, may, total_fee, compensation, net_payable, paid_amount, balance_amount, remarks)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.00, ?, 0.00, ?, NULL)
           ON DUPLICATE KEY UPDATE student_id = student_id`,
          [
            st.student_id,
            year,
            defInstallments.june_july,
            defInstallments.august,
            defInstallments.september,
            defInstallments.october_november,
            defInstallments.december,
            defInstallments.january_activity,
            defInstallments.february,
            defInstallments.march_april,
            defInstallments.may,
            total_fee,
            net_payable,
            balance_amount,
          ]
        );

        ledgerMap.set(st.student_id, {
          student_id: st.student_id,
          academic_year: year,
          ...defInstallments,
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

    // 5. Construct response list
    const responseList = students.map((st) => {
      const ledger = ledgerMap.get(st.student_id) || {};
      const divFormatted = st.division?.startsWith('Division')
        ? st.division
        : `Division ${st.division || 'A'}`;

      const row = {
        student_id: st.student_id,
        gr_no: st.gr_no,
        name: st.name,
        std: st.std,
        div_name: divFormatted,
      };

      INSTALLMENT_FIELDS.forEach((f) => {
        row[f] = roundToTwo(ledger[f] || 0);
      });

      row.total_fee = roundToTwo(ledger.total_fee || 0);
      row.compensation = roundToTwo(ledger.compensation || 0);
      row.net_payable = roundToTwo(ledger.net_payable || 0);
      row.paid_amount = roundToTwo(ledger.paid_amount || 0);
      row.balance_amount = roundToTwo(ledger.balance_amount || 0);
      row.remarks = ledger.remarks || null;

      return row;
    });

    res.json(responseList);
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) {}
    }
    next(err);
  } finally {
    conn.release();
  }
};

/**
 * PUT /api/fees/student/:student_id
 * Issue 1 Fix: Stop overwriting paid_amount. Reads existing row under FOR UPDATE lock.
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

    // Read existing ledger using SELECT ... FOR UPDATE inside transaction
    const [existingLedgers] = await conn.query(
      'SELECT * FROM student_fee_ledgers WHERE student_id = ? AND academic_year = ? FOR UPDATE',
      [studentId, year]
    );

    const currentLedger = existingLedgers[0] || {};

    // Validate & parse installment inputs
    const installments = {};
    for (const field of INSTALLMENT_FIELDS) {
      if (req.body[field] !== undefined && req.body[field] !== null && req.body[field] !== '') {
        const parsed = parseFloat(req.body[field]);
        if (Number.isNaN(parsed) || parsed < 0) {
          await conn.rollback();
          return res.status(400).json({
            error: `Invalid value for installment field '${field}'. Must be a non-negative number.`,
          });
        }
        installments[field] = roundToTwo(parsed);
      } else if (currentLedger[field] !== undefined) {
        installments[field] = roundToTwo(currentLedger[field]);
      } else {
        installments[field] = 0;
      }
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
      parsedCompensation = roundToTwo(currentLedger.compensation || 0);
    }

    // Issue 1 Fix: paid_amount is strictly owned by /collect. Read from database lock.
    const parsedPaidAmount = roundToTwo(currentLedger.paid_amount || 0);

    // Server-side calculation of total_fee, net_payable, and balance_amount
    const totals = calculateFeeTotals({
      installments,
      compensation: parsedCompensation,
      paid_amount: parsedPaidAmount,
    });

    const finalRemarks = remarks !== undefined ? (remarks ? String(remarks).trim() : null) : (currentLedger.remarks || null);

    const upsertSql = `
      INSERT INTO student_fee_ledgers (
        student_id,
        academic_year,
        june_july,
        august,
        september,
        october_november,
        december,
        january_activity,
        february,
        march_april,
        may,
        total_fee,
        compensation,
        net_payable,
        paid_amount,
        balance_amount,
        remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        june_july = VALUES(june_july),
        august = VALUES(august),
        september = VALUES(september),
        october_november = VALUES(october_november),
        december = VALUES(december),
        january_activity = VALUES(january_activity),
        february = VALUES(february),
        march_april = VALUES(march_april),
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
      installments.june_july,
      installments.august,
      installments.september,
      installments.october_november,
      installments.december,
      installments.january_activity,
      installments.february,
      installments.march_april,
      installments.may,
      totals.total_fee,
      totals.compensation,
      totals.net_payable,
      totals.paid_amount,
      totals.balance_amount,
      finalRemarks,
    ];

    await conn.execute(upsertSql, upsertParams);
    await conn.commit();

    const savedLedger = {
      student_id: studentId,
      academic_year: year,
      ...installments,
      total_fee: totals.total_fee,
      compensation: totals.compensation,
      net_payable: totals.net_payable,
      paid_amount: totals.paid_amount,
      balance_amount: totals.balance_amount,
      remarks: finalRemarks,
    };

    res.json({
      message: 'Student fee ledger saved successfully',
      ledger: savedLedger,
    });
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) {}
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
        ae.roll_no,
        ae.std,
        ae.division
      FROM students s
      JOIN academic_enrollments ae ON s.student_id = ae.student_id
      WHERE ae.academic_year = ? AND ae.std = ? AND ae.status = 'Active'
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
      };
    });

    res.json(formatted);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/fees/student-ledger/:student_id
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
         ON s.student_id = ae.student_id AND ae.academic_year = ? AND ae.status = 'Active'
       WHERE s.student_id = ?
       LIMIT 1`,
      [academic_year, studentId]
    );

    if (students.length === 0) {
      return res.status(404).json({ error: `Student with ID ${studentId} not found` });
    }

    const student = students[0];
    const studentStd = student.std || '1st';

    // 2. Check if a ledger record already exists
    const [ledgers] = await conn.query(
      `SELECT * FROM student_fee_ledgers WHERE student_id = ? AND academic_year = ? LIMIT 1`,
      [studentId, academic_year]
    );

    let ledgerRecord;

    if (ledgers.length > 0) {
      ledgerRecord = ledgers[0];
    } else {
      // 3. Auto-initialize using class_fee_structures (Issue 4 Fix: Fallback to DEFAULT_FEE_RATES)
      await conn.beginTransaction();

      const [structures] = await conn.query(
        `SELECT * FROM class_fee_structures WHERE std = ? AND academic_year = ? LIMIT 1`,
        [studentStd, academic_year]
      );

      const defaultStructure = structures[0] || DEFAULT_FEE_RATES[studentStd] || {
        june_july: 0, august: 0, september: 0, october_november: 0,
        december: 0, january_activity: 0, february: 0, march_april: 0, may: 0,
      };

      const defInstallments = {};
      INSTALLMENT_FIELDS.forEach((f) => {
        defInstallments[f] = roundToTwo(defaultStructure[f] || 0);
      });

      const { total_fee, net_payable, balance_amount } = calculateFeeTotals({
        installments: defInstallments,
        compensation: 0,
        paid_amount: 0,
      });

      await conn.execute(
        `INSERT INTO student_fee_ledgers
          (student_id, academic_year, june_july, august, september, october_november, december, january_activity, february, march_april, may, total_fee, compensation, net_payable, paid_amount, balance_amount, remarks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.00, ?, 0.00, ?, NULL)
         ON DUPLICATE KEY UPDATE student_id = student_id`,
        [
          studentId,
          academic_year,
          defInstallments.june_july,
          defInstallments.august,
          defInstallments.september,
          defInstallments.october_november,
          defInstallments.december,
          defInstallments.january_activity,
          defInstallments.february,
          defInstallments.march_april,
          defInstallments.may,
          total_fee,
          net_payable,
          balance_amount,
        ]
      );

      await conn.commit();

      const [newLedgerRows] = await conn.query(
        `SELECT * FROM student_fee_ledgers WHERE student_id = ? AND academic_year = ? LIMIT 1`,
        [studentId, academic_year]
      );

      ledgerRecord = newLedgerRows[0] || {
        student_id: studentId,
        academic_year,
        ...defInstallments,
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

    const installmentBreakdown = {};
    INSTALLMENT_FIELDS.forEach((f) => {
      installmentBreakdown[f] = roundToTwo(ledgerRecord[f] || 0);
    });

    const responseData = {
      ledger_id: ledgerRecord.ledger_id || null,
      student_id: student.student_id,
      gr_no: student.gr_no,
      full_name: student.full_name,
      std: student.std || null,
      div_name: divName,
      roll_no: student.roll_no || null,
      academic_year,
      installments: installmentBreakdown,
      ...installmentBreakdown,
      total_fee: roundToTwo(ledgerRecord.total_fee || 0),
      compensation: roundToTwo(ledgerRecord.compensation || 0),
      net_payable: roundToTwo(ledgerRecord.net_payable || 0),
      paid_amount: roundToTwo(ledgerRecord.paid_amount || 0),
      balance_amount: roundToTwo(ledgerRecord.balance_amount || 0),
      remarks: ledgerRecord.remarks || null,
    };

    res.json(responseData);
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) {}
    }
    next(err);
  } finally {
    conn.release();
  }
};

/**
 * POST /api/fees/collect
 * Issue 2 Fix: Strictly auto-generates receipt_no on server side under a row lock.
 * Issue 3 Fix: Passes compensation into calculateWaterfallAllocation.
 */
export const collectFeePayment = async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const {
      student_id,
      payment_date,
      months_paid,
      amount_paid,
      payment_mode = 'Cash',
      remarks = null,
      academic_year = '2026-2027',
    } = req.body;

    const studentId = parseInt(student_id, 10);
    if (!studentId || Number.isNaN(studentId) || studentId <= 0) {
      return res.status(400).json({ error: 'Valid student_id is required' });
    }

    const parsedAmountPaid = roundToTwo(amount_paid);
    if (Number.isNaN(parsedAmountPaid) || parsedAmountPaid <= 0) {
      return res.status(400).json({ error: 'amount_paid must be a number greater than 0' });
    }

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
         ON s.student_id = ae.student_id AND ae.academic_year = ? AND ae.status = 'Active'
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

    let [ledgerRows] = await conn.query(
      `SELECT * FROM student_fee_ledgers
       WHERE student_id = ? AND academic_year = ?
       FOR UPDATE`,
      [studentId, year]
    );

    if (ledgerRows.length === 0) {
      const [structures] = await conn.query(
        `SELECT * FROM class_fee_structures WHERE std = ? AND academic_year = ? LIMIT 1`,
        [studentStd, year]
      );

      const defaultStructure = structures[0] || DEFAULT_FEE_RATES[studentStd] || {
        june_july: 0, august: 0, september: 0, october_november: 0,
        december: 0, january_activity: 0, february: 0, march_april: 0, may: 0,
      };

      const defInstallments = {};
      INSTALLMENT_FIELDS.forEach((f) => {
        defInstallments[f] = roundToTwo(defaultStructure[f] || 0);
      });

      const totals = calculateFeeTotals({
        installments: defInstallments,
        compensation: 0,
        paid_amount: 0,
      });

      await conn.execute(
        `INSERT INTO student_fee_ledgers
          (student_id, academic_year, june_july, august, september, october_november, december, january_activity, february, march_april, may, total_fee, compensation, net_payable, paid_amount, balance_amount, remarks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.00, ?, 0.00, ?, NULL)`,
        [
          studentId,
          year,
          defInstallments.june_july,
          defInstallments.august,
          defInstallments.september,
          defInstallments.october_november,
          defInstallments.december,
          defInstallments.january_activity,
          defInstallments.february,
          defInstallments.march_april,
          defInstallments.may,
          totals.total_fee,
          totals.net_payable,
          totals.balance_amount,
        ]
      );

      [ledgerRows] = await conn.query(
        `SELECT * FROM student_fee_ledgers
         WHERE student_id = ? AND academic_year = ?
         FOR UPDATE`,
        [studentId, year]
      );
    }

    const currentLedger = ledgerRows[0];
    const previous_paid = roundToTwo(currentLedger.paid_amount || 0);
    const compensation = roundToTwo(currentLedger.compensation || 0);
    const net_payable = roundToTwo(currentLedger.net_payable || 0);
    const previous_balance = roundToTwo(
      currentLedger.balance_amount !== undefined && currentLedger.balance_amount !== null
        ? currentLedger.balance_amount
        : (net_payable - previous_paid)
    );

    const new_paid_amount = roundToTwo(previous_paid + parsedAmountPaid);
    const new_balance_amount = roundToTwo(net_payable - new_paid_amount);

    const installmentRates = {};
    INSTALLMENT_FIELDS.forEach((f) => {
      installmentRates[f] = roundToTwo(currentLedger[f] || 0);
    });

    // Issue 3 Fix: Pass compensation to waterfall allocation
    const waterfall = calculateWaterfallAllocation({
      installments: installmentRates,
      previous_paid,
      amount_paid: parsedAmountPaid,
      compensation,
    });

    const computedMonthsPaid = waterfall.monthsCovered.length > 0
      ? waterfall.monthsCovered
      : (Array.isArray(months_paid) && months_paid.length > 0 ? months_paid : ['General Fee Payment']);

    const paymentPeriod = formatPaymentPeriod(computedMonthsPaid);

    // Issue 2 Fix: Generate receipt_no on server exclusively inside the transaction lock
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

    const receipt_no = `IES-RCP-${yearPrefix}-${String(nextSeq).padStart(4, '0')}`;

    const [receiptResult] = await conn.execute(
      `INSERT INTO fee_receipts
        (receipt_no, student_id, payment_date, months_paid, amount_paid, previous_balance, remaining_balance, payment_mode, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        receipt_no,
        studentId,
        normalizedDate,
        JSON.stringify(computedMonthsPaid),
        parsedAmountPaid,
        previous_balance,
        new_balance_amount,
        normalizedMode,
        remarks ? String(remarks).trim().slice(0, 255) : null,
      ]
    );

    await conn.execute(
      `UPDATE student_fee_ledgers
       SET paid_amount = ?, balance_amount = ?, updated_at = CURRENT_TIMESTAMP
       WHERE student_id = ? AND academic_year = ?`,
      [new_paid_amount, new_balance_amount, studentId, year]
    );

    await conn.commit();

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
      amount_paid: parsedAmountPaid,
      previous_balance,
      remaining_balance: new_balance_amount,
      total_fee: roundToTwo(currentLedger.total_fee),
      net_payable: roundToTwo(currentLedger.net_payable),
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
      try { await conn.rollback(); } catch (_) {}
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
        s.gr_no,
        TRIM(CONCAT(s.first_name, ' ', COALESCE(CONCAT(s.middle_name, ' '), ''), s.last_name)) AS full_name,
        ae.std,
        ae.division,
        ae.roll_no,
        ae.academic_year,
        sfl.total_fee,
        sfl.net_payable,
        sfl.paid_amount AS total_paid
      FROM fee_receipts fr
      JOIN students s ON fr.student_id = s.student_id
      LEFT JOIN academic_enrollments ae
        ON s.student_id = ae.student_id AND ae.status = 'Active'
      LEFT JOIN student_fee_ledgers sfl
        ON s.student_id = sfl.student_id AND sfl.academic_year = ae.academic_year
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

    const next_receipt_no = `IES-RCP-${yearPrefix}-${String(nextSeq).padStart(4, '0')}`;
    res.json({ next_receipt_no });
  } catch (err) {
    next(err);
  }
};