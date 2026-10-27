-- =============================================================================
--  Add academic year 2025-2026 from the existing 2026-2027 data
--  Database : islamiya_school_db   (MariaDB 10.4)
--
--  Rules
--   * Every student's class in 2025-2026 = their 2026-2027 class minus one
--       Sr. KG -> Jr. KG, 1st -> Sr. KG, 2nd -> 1st ... 10th -> 9th
--   * Students who are in Jr. KG in 2026-2027 are NOT added (they did not exist last year)
--   * Division and roll number are kept the same
--   * Class fee rates and student fee schedules are copied as they are
--   * Safe to run twice: rows that already exist are skipped (INSERT IGNORE)
--
--  TAKE A BACKUP FIRST, then run this whole file.
-- =============================================================================

USE islamiya_school_db;

SET @cur  = '2026-2027';
SET @prev = '2025-2026';

START TRANSACTION;

-- -----------------------------------------------------------------------------
-- 1) Class fee structures: same rates for every class in the previous year
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO class_fee_structures
  (std, academic_year,
   june, july, june_july, august, september,
   october, november, october_november, december,
   january, january_activity, february,
   march, april, march_april, may, total_base_fee)
SELECT
   std, @prev,
   june, july, june_july, august, september,
   october, november, october_november, december,
   january, january_activity, february,
   march, april, march_april, may, total_base_fee
FROM class_fee_structures
WHERE academic_year = @cur;

-- -----------------------------------------------------------------------------
-- 2) Enrollments: class minus one, Jr. KG students skipped
--    status 'Promoted' = they moved up to the next class in 2026-2027.
--    (Change it to 'Active' if you want to open 2025-2026 in the screens and
--     see these students in the lists.)
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO academic_enrollments
  (student_id, academic_year, std, division, roll_no, status)
SELECT
  e.student_id,
  @prev,
  CASE e.std
    WHEN 'Sr. KG' THEN 'Jr. KG'
    WHEN '1st'    THEN 'Sr. KG'
    WHEN '2nd'    THEN '1st'
    WHEN '3rd'    THEN '2nd'
    WHEN '4th'    THEN '3rd'
    WHEN '5th'    THEN '4th'
    WHEN '6th'    THEN '5th'
    WHEN '7th'    THEN '6th'
    WHEN '8th'    THEN '7th'
    WHEN '9th'    THEN '8th'
    WHEN '10th'   THEN '9th'
  END,
  e.division,
  e.roll_no,
  'Promoted'
FROM academic_enrollments e
WHERE e.academic_year = @cur
  AND e.std <> 'Jr. KG';

-- -----------------------------------------------------------------------------
-- 3a) Fee schedules: copy the existing 2026-2027 schedule of each of those students
--     (same monthly amounts, paid amount and balance)
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO student_fee_schedules
  (student_id, academic_year,
   june, july, august, september, october, november, december,
   january, february, march, april, may,
   fine_flags, total_fee, compensation, net_payable, paid_amount, balance_amount, remarks)
SELECT
  s.student_id, @prev,
  s.june, s.july, s.august, s.september, s.october, s.november, s.december,
  s.january, s.february, s.march, s.april, s.may,
  s.fine_flags, s.total_fee, s.compensation, s.net_payable, s.paid_amount, s.balance_amount, s.remarks
FROM student_fee_schedules s
JOIN academic_enrollments cur
  ON cur.student_id = s.student_id AND cur.academic_year = @cur AND cur.std <> 'Jr. KG'
WHERE s.academic_year = @cur;

-- -----------------------------------------------------------------------------
-- 3b) Students who have no 2026-2027 schedule yet: create the same default
--     schedule the app would create for them (class fee rates, nothing paid)
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO student_fee_schedules
  (student_id, academic_year,
   june, july, august, september, october, november, december,
   january, february, march, april, may,
   total_fee, compensation, net_payable, paid_amount, balance_amount)
SELECT
  cur.student_id, @prev,
  ROUND(c.june_july / 2, 2),        ROUND(c.june_july / 2, 2),
  c.august, c.september,
  ROUND(c.october_november / 2, 2), ROUND(c.october_november / 2, 2),
  c.december, c.january_activity, c.february,
  ROUND(c.march_april / 2, 2),      ROUND(c.march_april / 2, 2),
  c.may,
  (c.june_july + c.august + c.september + c.october_november + c.december
     + c.january_activity + c.february + c.march_april + c.may),
  0.00,
  (c.june_july + c.august + c.september + c.october_november + c.december
     + c.january_activity + c.february + c.march_april + c.may),
  0.00,
  (c.june_july + c.august + c.september + c.october_november + c.december
     + c.january_activity + c.february + c.march_april + c.may)
FROM academic_enrollments cur
JOIN class_fee_structures c
  ON c.std = cur.std AND c.academic_year = @cur
WHERE cur.academic_year = @cur
  AND cur.std <> 'Jr. KG'
  AND NOT EXISTS (
        SELECT 1 FROM student_fee_schedules x
        WHERE x.student_id = cur.student_id AND x.academic_year = @prev
      );

COMMIT;

-- -----------------------------------------------------------------------------
-- CHECK THE RESULT (run these after the script)
-- -----------------------------------------------------------------------------

-- Students per class: 2025-2026 should be one class lower than 2026-2027
SELECT academic_year, std, COUNT(*) AS students
FROM academic_enrollments
WHERE academic_year IN ('2025-2026', '2026-2027')
GROUP BY academic_year, std
ORDER BY academic_year, FIELD(std,'Jr. KG','Sr. KG','1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th');

-- Rows added per table
SELECT 'enrollments 2025-2026' AS what, COUNT(*) AS rows_added FROM academic_enrollments WHERE academic_year = '2025-2026'
UNION ALL
SELECT 'fee schedules 2025-2026', COUNT(*) FROM student_fee_schedules WHERE academic_year = '2025-2026'
UNION ALL
SELECT 'class fee structures 2025-2026', COUNT(*) FROM class_fee_structures WHERE academic_year = '2025-2026';

-- Pending balance carried from 2025-2026 per student (this is what Collect Fee shows)
SELECT s.student_id, st.gr_no,
       CONCAT_WS(' ', st.first_name, st.last_name) AS student,
       s.net_payable, s.paid_amount, s.balance_amount
FROM student_fee_schedules s
JOIN students st ON st.student_id = s.student_id
WHERE s.academic_year = '2025-2026' AND s.balance_amount > 0
ORDER BY s.student_id
LIMIT 20;


-- =============================================================================
--  UNDO (only if you need to remove the 2025-2026 data again)
--  Remove the two dashes in front of each line, then run them.
-- =============================================================================
-- DELETE FROM student_fee_schedules  WHERE academic_year = '2025-2026';
-- DELETE FROM academic_enrollments   WHERE academic_year = '2025-2026';
-- DELETE FROM class_fee_structures   WHERE academic_year = '2025-2026';
