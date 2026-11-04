import cron from 'node-cron';
import pool from '../config/db.js';

// Academic months ordered from start to end of school year (June through May)
export const ACADEMIC_MONTHS = [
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

/**
 * Returns past academic months that are eligible for late fee as of referenceDate.
 * Academic session begins in June (month index 5 in JS Date 0-11).
 * If today's day of month >= 15, the current calendar month is considered past the 15th deadline.
 * If day of month < 15, only strictly prior months are eligible.
 */
export function getEligiblePastMonths(referenceDate = new Date()) {
  const currentDay = referenceDate.getDate();
  const currentCalendarMonth = referenceDate.getMonth(); // 0 = Jan, 5 = June, 11 = Dec

  // Map calendar month (0-11) to academic month index (0 = june, ..., 11 = may)
  // June (5) -> 0, July (6) -> 1, ..., Dec (11) -> 6, Jan (0) -> 7, ..., May (4) -> 11
  const academicMonthIndex = (currentCalendarMonth + 7) % 12;

  // If day >= 15, the current academic month's due date has passed
  // If day < 15, only months strictly prior to current academic month
  const lastDueIndex = currentDay >= 15 ? academicMonthIndex : academicMonthIndex - 1;

  if (lastDueIndex < 0) {
    return [];
  }

  return ACADEMIC_MONTHS.slice(0, Math.min(lastDueIndex + 1, ACADEMIC_MONTHS.length));
}

/**
 * Core Late Fee Processing Logic
 * - Checks if day of month >= 15 (can be bypassed with force=true for testing/manual trigger)
 * - Iterates through past unpaid months for active students in student_fee_schedules
 * - If a month is unpaid/partially paid AND fine_flags[month] is false:
 *     * Adds 50 directly to that month's fee column in student_fee_schedules
 *     * Updates balance_amount = balance_amount + 50 and total_fee = total_fee + 50
 *     * Sets fine_flags[month] = true in the JSON column
 */

// Academic year runs June to May
export const getCurrentAcademicYear = (d = new Date()) => {
  const start = d.getMonth() >= 5 ? d.getFullYear() : d.getFullYear() - 1;
  return `${start}-${start + 1}`;
};

export async function processLateFees({ force = false, referenceDate = new Date(), academicYear: customYear } = {}) {
  const academicYear = customYear || getCurrentAcademicYear(referenceDate);
  const dayOfMonth = referenceDate.getDate();
  if (!force && dayOfMonth < 15) {
    console.log(`[LateFeeCron] Today is day ${dayOfMonth} (< 15). Late fee check skipped.`);
    return { appliedCount: 0, skipped: true, reason: 'day_before_15' };
  }

  const eligibleMonths = getEligiblePastMonths(referenceDate);
  if (eligibleMonths.length === 0) {
    console.log('[LateFeeCron] No eligible past academic months found.');
    return { appliedCount: 0, skipped: true, reason: 'no_eligible_months' };
  }

  console.log(`[LateFeeCron] Running late fee check for past months: ${eligibleMonths.join(', ')}`);

  const conn = await pool.getConnection();
  let totalFinesApplied = 0;

  try {
    await conn.beginTransaction();

    // Query active enrolled students with their fee schedules for current academic year
    const [schedules] = await conn.query(
      `SELECT
         sfs.id,
         sfs.student_id,
         sfs.academic_year,
         sfs.june, sfs.july, sfs.august, sfs.september,
         sfs.october, sfs.november, sfs.december, sfs.january,
         sfs.february, sfs.march, sfs.april, sfs.may,
         sfs.fine_flags,
         sfs.total_fee,
         sfs.compensation,
         sfs.net_payable,
         sfs.paid_amount,
         sfs.balance_amount
       FROM student_fee_schedules sfs
       JOIN academic_enrollments ae
         ON sfs.student_id = ae.student_id
         AND sfs.academic_year = ae.academic_year
         AND ae.status = 'Active'
       WHERE sfs.academic_year = ?
       FOR UPDATE`,
      [academicYear]
    );

    for (const schedule of schedules) {
      let fineFlags = {};
      if (schedule.fine_flags) {
        try {
          fineFlags = typeof schedule.fine_flags === 'string'
            ? JSON.parse(schedule.fine_flags)
            : { ...schedule.fine_flags };
        } catch (_) {
          fineFlags = {};
        }
      }

      // Calculate waterfall allocation to determine which individual months are paid vs unpaid
      // Total effective credit so far towards installments = paid_amount + compensation
      let availableCredit = Math.max(0, (parseFloat(schedule.paid_amount) || 0) + (parseFloat(schedule.compensation) || 0));

      let scheduleModified = false;
      let additionalFines = 0;
      const updatedMonthValues = {};

      for (const month of ACADEMIC_MONTHS) {
        const monthCost = Math.max(0, parseFloat(schedule[month]) || 0);

        // Portion of this month already covered by credit
        const covered = Math.min(monthCost, availableCredit);
        availableCredit = Math.max(0, Math.round((availableCredit - monthCost) * 100) / 100);

        const isUnpaidOrPartial = monthCost > 0 && covered < monthCost;
        const isEligiblePast = eligibleMonths.includes(month);
        const alreadyFined = Boolean(fineFlags[month]);

        // If month is past, unpaid/partially paid, and has not yet been fined:
        if (isEligiblePast && isUnpaidOrPartial && !alreadyFined) {
          const newMonthCost = Math.round((monthCost + 50) * 100) / 100;
          updatedMonthValues[month] = newMonthCost;
          fineFlags[month] = true;
          additionalFines += 50;
          scheduleModified = true;
          totalFinesApplied++;
          console.log(`[LateFeeCron] Applied ₹50 late fee to student #${schedule.student_id} for ${month}.`);
        }
      }

      if (scheduleModified) {
        const newTotalFee = Math.round(((parseFloat(schedule.total_fee) || 0) + additionalFines) * 100) / 100;
        const newNetPayable = Math.round(((parseFloat(schedule.net_payable) || 0) + additionalFines) * 100) / 100;
        const newBalanceAmount = Math.round(((parseFloat(schedule.balance_amount) || 0) + additionalFines) * 100) / 100;

        // Build dynamic UPDATE query for modified month columns
        const setClauses = [
          'total_fee = ?',
          'net_payable = ?',
          'balance_amount = ?',
          'fine_flags = ?',
          'updated_at = CURRENT_TIMESTAMP',
        ];
        const updateParams = [
          newTotalFee,
          newNetPayable,
          newBalanceAmount,
          JSON.stringify(fineFlags),
        ];

        for (const [mKey, mVal] of Object.entries(updatedMonthValues)) {
          setClauses.push(`${mKey} = ?`);
          updateParams.push(mVal);
        }

        updateParams.push(schedule.id);

        const updateSql = `UPDATE student_fee_schedules SET ${setClauses.join(', ')} WHERE id = ?`;
        await conn.execute(updateSql, updateParams);
      }
    }

    await conn.commit();
    console.log(`[LateFeeCron] Completed late fee processing. Total fines applied: ${totalFinesApplied}`);
    return { appliedCount: totalFinesApplied, skipped: false };
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch (_) {}
    }
    console.error('[LateFeeCron] Error during late fee processing:', err);
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Initializes the automated late fee cron job running daily at 00:05 AM.
 */
export function initLateFeeCron() {
  // Cron expression: 5 0 * * * = at 00:05 every day
  const cronJob = cron.schedule('5 0 * * *', async () => {
    console.log('[LateFeeCron] Triggered daily late fee evaluation at 00:05 AM.');
    try {
      await processLateFees();
    } catch (err) {
      console.error('[LateFeeCron] Scheduled execution failed:', err);
    }
  }, { timezone: 'Asia/Kolkata' });

  console.log('⏰ Late Fee Cron Service initialized (Schedule: 00:05 AM daily)');
  return cronJob;
}
