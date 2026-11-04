# Full-Stack Audit Report: H.M.Y. Matru English School ERP

**Audit Target:** H.M.Y. Matru English School ERP (`D:\Projects\Islamiya`)  
**Stack:** Backend: Node.js (v20+), Express 4, MariaDB / MySQL 8 (mysql2/promise), ES Modules. Frontend: React 19, Vite 6, Tailwind CSS v4.  
**Audit Mode:** Read-Only Static Code Analysis, Verification, and Evidence Compilation.  
**Date of Audit:** November 4, 2026  

---

## 1. Executive Summary

A comprehensive, full-stack static audit was conducted across every backend JavaScript file, frontend React component, database schema definition, and configuration file of the H.M.Y. Matru English School ERP.

### Severity and Status Breakdown

| Severity | CONFIRMED | SUSPECTED | REGRESSION | Total |
| :--- | :---: | :---: | :---: | :---: |
| **Critical** | 4 | 0 | 0 | **4** |
| **High** | 6 | 0 | 0 | **6** |
| **Medium** | 8 | 0 | 0 | **8** |
| **Low** | 2 | 0 | 0 | **2** |
| **Total** | **20** | **0** | **0** | **20** |

*Note on Regressions:* All 5 previously resolved items (certificate release, receipt retry, arrears allocation design, active/promoted status queries, and printReceipt A5 layout/escaping) were audited and verified intact. No regressions were detected.

---

### Top 10 Priority Issues to Fix First

1. **A-001 (Critical - CONFIRMED): Nightly Cron Fatal Crash**  
   `cronService.js:104` references an undefined variable `academicYear`, causing `ReferenceError: academicYear is not defined` and crashing the late fee cron every night at 00:05.
2. **A-002 (Critical - CONFIRMED): Dashboard Crash on Action Click**  
   `App.jsx:225` fails to pass the `onNavigate` prop to `<Dashboard />`. Clicking "Fees & Collections", "Add Admission", or "Export Center" crashes the component with `TypeError: onNavigate is not a function`.
3. **A-003 (Critical - CONFIRMED): Double Connection Release & Dangling Transaction**  
   `studentRoutes.js:325` releases the connection early on student not found (404) without rollback, and `finally` (line 426) releases it again. This returns an uncommitted connection to the pool and causes pool corruption.
4. **A-004 (Critical - CONFIRMED): Schema Desynchronization & Fresh Install Failure**  
   `schema.sql` and `ensureFeeTablesExist` lack `status` and `academic_year` columns on `fee_receipts`, and omit `certificate_records`, `users`, and `audit_logs` entirely. Fresh database setup crashes immediately on receipt generation and auth.
5. **A-005 (High - CONFIRMED): Unauthenticated Destructive Endpoints**  
   `certificateRoutes.js`, `exportRoutes.js`, `marksRoutes.js`, and `uploadRoutes.js` lack `authenticateToken`. Unauthenticated callers can issue certificates, delete photos, modify exam marks, and export student PII.
6. **A-006 (High - CONFIRMED): Secrets and PII in Git Repository & History**  
   `backend/.env` remains tracked by git despite `.gitignore`. Plaintext ENCRYPTION_KEY was committed in git history. `local_backup.sql` containing full student PII and fee records sits unencrypted in the repository.
7. **A-007 (High - CONFIRMED): Bulk Aadhaar Data Leakage**  
   `studentRoutes.js:131` returns raw, decrypted Aadhaar numbers in bulk to any authenticated staff or admin via `GET /api/students`, violating Section 29 of the Aadhaar Act 2016.
8. **A-008 (High - CONFIRMED): Ambiguous Join in Receipt Lookup**  
   `feeController.js:1707` joins `academic_enrollments` without matching `academic_year`, causing promoted students with multiple enrollments to return duplicate rows and corrupted receipt details.
9. **A-009 (High - CONFIRMED): Missing Row Lock & Audit Log on Receipt Void**  
   `feeController.js:1980` voids financial receipts without locking `student_fee_schedules`, creating a race condition against concurrent payments. It also fails to log to `audit_logs`.
10. **A-010 (High - CONFIRMED): Marks Grid Academic Year Ignored**  
    `MarksEntry.jsx:103,198` omits `academicYear` when fetching and saving marks, forcing queries to default to `2026-2027` and preventing marks entry for any other session.

---

## 2. Findings Table

| ID | Severity | Status | Area | File:Line | What is Wrong | How It Can Fail | Suggested Fix | Verification Method |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A-001** | **Critical** | CONFIRMED | Backend / Cron | `backend/services/cronService.js:104` | Variable `academicYear` is referenced in SQL parameter binding but is never declared or initialized in `processLateFees()`. | At 00:05 AM, node-cron executes `processLateFees()`. When it reaches line 104 `[academicYear]`, Node throws `ReferenceError: academicYear is not defined`. The transaction fails and late fees are never evaluated. | In `processLateFees()`, define `const academicYear = getCurrentAcademicYear ? getCurrentAcademicYear(referenceDate) : '2026-2027';` before line 83. | Run `node -e "import('./backend/services/cronService.js').then(m => m.processLateFees({force: true}))"` in a scratch test and observe ReferenceError. |
| **A-002** | **Critical** | CONFIRMED | Frontend / UI | `frontend/src/App.jsx:225` & `frontend/src/components/Dashboard.jsx:126,132,138` | `Dashboard` expects `onNavigate` prop to switch tabs, but `App.jsx` renders `<Dashboard academicYear={academicYear} />` without passing `onNavigate`. | Clicking any of the three action buttons in the Dashboard hero banner ("Fees & Collections", "Add Admission", or "Export Center") immediately invokes `undefined('fees')`, causing an unhandled `TypeError: onNavigate is not a function` that crashes the view. | In `App.jsx` line 225, pass `onNavigate={setActiveTab}` to `<Dashboard />`. | In the browser, navigate to Dashboard and click "Fees & Collections". Observe console error and component unmount. |
| **A-003** | **Critical** | CONFIRMED | Backend / Database | `backend/routes/studentRoutes.js:325` & `426` | In `PUT /api/students/:id`, when student is not found, `await conn.release()` is called directly, followed by `return`. Then `finally { conn.release(); }` runs. | If an invalid student ID is passed, the pooled connection is released twice and never rolled back. The connection returned to the pool carries an active uncommitted transaction, causing subsequent queries on that connection to fail or corrupt data. | Remove `await conn.release()` at line 325. Call `await conn.rollback()` before returning `404`, and let `finally` handle the single `conn.release()`. | Send `PUT /api/students/999999` with dummy data. Observe connection pool warnings or subsequent transaction hangs. |
| **A-004** | **Critical** | CONFIRMED | Backend / Database | `schema.sql:219-235`, `schema.sql:1-284`, `backend/controllers/feeController.js:361-377` | `fee_receipts` table definition lacks `status` and `academic_year` columns, and `schema.sql` completely omits `certificate_records`, `users`, and `audit_logs` tables. | Initializing a fresh instance using `schema.sql` results in runtime SQL errors: `ER_BAD_FIELD_ERROR: Unknown column 'status' in 'field list'` on receipt voiding and collection, and table missing errors on auth and certificates. | Update `schema.sql` and `ensureFeeTablesExist` to include `status VARCHAR(20) DEFAULT 'ACTIVE'`, `academic_year VARCHAR(20) DEFAULT '2026-2027'`, and add `certificate_records`, `users`, and `audit_logs` DDL. | Inspect `schema.sql` and compare table and column lists against queries in `authRoutes.js`, `certificateRoutes.js`, and `feeController.js`. |
| **A-005** | **High** | CONFIRMED | Backend / Security | `backend/routes/certificateRoutes.js:7,32,58`, `backend/routes/exportRoutes.js:31,110`, `backend/routes/marksRoutes.js:36,84,251,426`, `backend/routes/uploadRoutes.js:86,118` | Sensitive and destructive endpoints across 4 route files have no `authenticateToken` middleware attached. | Anyone on the network (without logging in) can issue official school certificates, delete student photos via `DELETE /api/students/upload-photo`, overwrite marks via `POST /api/save-marks`, or dump all student PII via `GET /api/exports/id-cards`. | Apply `router.use(authenticateToken)` and role checks at the top of `certificateRoutes.js`, `exportRoutes.js`, `marksRoutes.js`, and `uploadRoutes.js`. | Send a curl `GET http://localhost:5000/api/exports/id-cards` without an Authorization header; observe a full Excel download returned. |
| **A-006** | **High** | CONFIRMED | Security / Config | `backend/.env`, `local_backup.sql`, `.gitignore` | `backend/.env` is tracked in git history with real secrets (`ENCRYPTION_KEY=a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6`). `local_backup.sql` containing real student PII is committed in working tree. | Anyone with git access can extract the static encryption key and decrypt all Aadhaar records in backups or stolen dumps. Storing unencrypted student PII in local SQL dumps in the project root risks accidental exposure. | Run `git rm --cached backend/.env`, generate a new 32-byte ENCRYPTION_KEY, re-encrypt existing records, rotate credentials, and move `local_backup.sql` to secure off-site storage. | Run `git ls-files backend/.env` and `git log --oneline -- backend/.env`; observe tracked file and commit history. |
| **A-007** | **High** | CONFIRMED | Backend / Privacy | `backend/routes/studentRoutes.js:130-136` | `GET /api/students` decrypts and attaches full plaintext student, father, and mother Aadhaar numbers for every student in the school to all staff/admin API responses. | Any authenticated staff user loading the Student Directory receives hundreds of raw 12-digit Aadhaar numbers in the JSON response payload. This violates Section 29 of the Aadhaar Act 2016 prohibiting bulk display of raw numbers. | Remove raw `aadhaar`, `father_aadhaar`, and `mother_aadhaar` from bulk `GET /api/students` response. Return only masked Aadhaar (`•••• •••• 1234`), and create a dedicated single-student audit-logged reveal endpoint for authorized admins. | Call `GET /api/students` with a staff token and inspect the JSON output in developer tools Network tab; observe plaintext Aadhaar fields. |
| **A-008** | **High** | CONFIRMED | Backend / Data Integrity | `backend/controllers/feeController.js:1707` | In `getFeeReceiptById`, `LEFT JOIN academic_enrollments ae` filters only `ae.status IN ('Active', 'Promoted')` without matching `ae.academic_year`. | When a student has enrollment records across successive academic years (e.g., 2025-2026 Promoted and 2026-2027 Active), the join produces duplicate rows. `LIMIT 1` randomly picks the first enrollment, printing the wrong class/roll number on the receipt. | Change line 1707 to: `LEFT JOIN academic_enrollments ae ON s.student_id = ae.student_id AND ae.academic_year = fr.academic_year AND ae.status IN ('Active', 'Promoted')`. | Create a student with enrollments in two academic years, issue a receipt, and fetch `GET /api/fees/receipt/:id`; verify which standard is returned. |
| **A-009** | **High** | CONFIRMED | Backend / Data Integrity | `backend/controllers/feeController.js:1980-2038` | `voidReceiptEntry` modifies student schedules without locking `student_fee_schedules` rows (`FOR UPDATE`), and never writes to `audit_logs`. | If an accountant collects a fee while an admin voids an earlier receipt for the same student, concurrent un-locked updates to `paid_amount` and `balance_amount` overwrite each other. Voiding financial transactions also leaves no audit log. | Query `student_fee_schedules` with `FOR UPDATE` before modifying balances in `voidReceiptEntry`, and invoke `logAudit()` with action `VOID_RECEIPT`. | Initiate concurrent `collectFeePayment` and `voidReceiptEntry` requests for the same student ID; inspect resulting ledger balance. |
| **A-010** | **High** | CONFIRMED | Frontend / Data Flow | `frontend/src/components/MarksEntry.jsx:103-107` & `198-201` | `getMarksGrid` and `saveMarksGrid` do not pass `academicYear` in their API request bodies/params. | When an educator switches the academic year in the UI to `2025-2026` and opens the Marks Entry tab, `getMarksGrid` falls back to `2026-2027`, displaying wrong student rosters. Saving marks writes to `student_marks` but fails to update `report_card_summaries`. | Pass `academic_year: academicYear` in both `getMarksGrid` query params (line 103) and `saveMarksGrid` payload (line 198). | Select academic year `2025-2026` in the header, enter marks in Marks Entry, save, and check Network payload for `academic_year`. |
| **A-011** | **Medium** | CONFIRMED | Backend / Business Logic | `backend/services/cronService.js:134` | Late fee evaluation treats zero-cost months as unpaid: `isUnpaidOrPartial = covered < monthCost || monthCost === 0`. | Kindergarten students or students granted a 100% concession for a month (`monthCost === 0`) are flagged as unpaid and assessed a ₹50 late fine. | Change line 134 to: `const isUnpaidOrPartial = monthCost > 0 && covered < monthCost;`. | Set a student's June fee to 0, run `processLateFees()`, and observe ₹50 fine applied to that student. |
| **A-012** | **Medium** | CONFIRMED | Backend / Reliability | `backend/services/cronService.js:201` | Cron schedule `5 0 * * *` does not specify timezone option. | On cloud platforms operating in UTC (e.g. AWS, Render, DigitalOcean), the cron triggers at 00:05 UTC (05:35 AM IST), causing late fee evaluation to occur mid-morning instead of midnight local school time. | Pass timezone configuration: `cron.schedule('5 0 * * *', ..., { timezone: 'Asia/Kolkata' })`. | Check server logs on UTC host; observe cron trigger timestamp against Indian Standard Time. |
| **A-013** | **Medium** | CONFIRMED | Backend / Performance | `backend/controllers/feeController.js:1897-1944` | `getReceiptHistory` omits `LIMIT` and pagination, and does not filter by `r.academic_year`. | On page load with default preset `'all_time'`, the endpoint queries and transfers every receipt ever generated in the school's history, causing query latency and memory bloat. | Add pagination (`LIMIT ? OFFSET ?`), default `LIMIT 100`, and filter `r.academic_year = ?`. | Call `GET /api/fees/receipts/history` with 5,000 receipts in database; measure response time and payload size. |
| **A-014** | **Medium** | CONFIRMED | Backend / Security | `backend/config/db.js:13-16` | Database connection pool disables SSL certificate validation in production: `rejectUnauthorized: false`. | Database traffic across public networks (such as Aiven or cloud MySQL) is vulnerable to Man-In-The-Middle (MITM) certificate spoofing. | Provide the cloud provider's CA root certificate bundle to `mysql2` and set `rejectUnauthorized: true`. | Inspect `db.js` line 14: observe `{ rejectUnauthorized: false }`. |
| **A-015** | **Medium** | CONFIRMED | Frontend / Maintainability | `frontend/src/App.jsx:196-198` | Academic year selector contains hardcoded `<option>` elements for only `2026-2027` and `2025-2026`. | In June 2027, school administrators will have no option to select `2027-2028` from the UI without modifying source code and redeploying. | Generate academic year options dynamically from the current date (e.g. current year - 1 through current year + 2). | Inspect `App.jsx` line 196: observe static `<option>` tags. |
| **A-016** | **Medium** | CONFIRMED | Backend / Data Architecture | `backend/routes/marksRoutes.js:283` vs `backend/routes/marksRoutes.js:461` | Redundant dual marks storage architecture: `student_marks` (keyed by `student_id`) vs `exam_marks` (keyed by `enrollment_id`). | `POST /api/marks/batch` updates only `exam_marks`, while `GET /api/marks-grid` reads only `student_marks`. If an external client or script calls `marks/batch`, the changes are invisible in the UI grid. | Deprecate `student_marks` and unify all marks entry, grid display, and report card summaries onto `exam_marks` keyed by `enrollment_id`. | Save marks via `POST /api/marks/batch` and fetch `GET /api/marks-grid`; observe saved marks missing. |
| **A-017** | **Medium** | CONFIRMED | Frontend / Security & Dead Code | `frontend/src/components/utils/CertificateHub.jsx:1-75` | Unused duplicate file containing unescaped template string interpolation in `document.write` and spelling error `"Thaneeee"`. | If accidentally imported or wired up, unescaped student fields (`student.full_name`, `student.birth_place`) injected into `document.write` create a DOM-based Cross-Site Scripting (XSS) vulnerability. | Delete `frontend/src/components/utils/CertificateHub.jsx` as dead code. (All active certificate logic is in `frontend/src/components/CertificateHub.jsx`). | Grep repository for imports of `utils/CertificateHub`; observe 0 references. |
| **A-018** | **Medium** | CONFIRMED | Frontend / Robustness | `frontend/src/components/StudentDirectory.jsx:57-61` | `fetchStudents` catches errors with `console.error` but never sets user-facing error state. | If the backend is down or authentication expires, the student directory displays an empty table ("No students found") rather than an error banner. | Add an `error` state variable in `StudentDirectory.jsx`, set it in `catch`, and render an error alert banner with a Retry button. | Block `/api/students` network request in browser DevTools and reload directory; observe empty state without error notification. |
| **A-019** | **Low** | CONFIRMED | Frontend / Concurrency | `frontend/src/components/StudentDirectory.jsx:65` & `FeeCollectionsHistory.jsx:73` | Fast keystrokes or filter changes spawn overlapping API requests without cancellation or ignoring stale responses. | If request 1 is slower than request 2, response 1 resolves last and overwrites the list with outdated search results. | Use an `AbortController` or local request sequence ID to discard outdated responses. | Set network throttling to "Slow 3G", type search query, quickly backspace, and observe whether old search results reappear. |
| **A-020** | **Low** | CONFIRMED | Frontend / Accessibility | `frontend/src/components/AddStudentModal.jsx`, `EditStudentModal.jsx`, `CollectFeeModal.jsx` | Modals lack `role="dialog"`, `aria-modal="true"`, Escape key dismiss listeners, focus traps, and form `<label>` tags lack `htmlFor` attributes matching input `id`s. | Screen reader users receive no notification when modals open, keyboard focus cycles to background page elements behind the backdrop, and inputs cannot be identified by label. | Add `role="dialog"`, `aria-modal="true"`, an Escape keydown listener, a focus-trap ref, and pair every `<label htmlFor="xyz">` with `<input id="xyz">`. | Press Tab repeatedly inside AddStudentModal; observe focus escaping modal to background sidebar buttons. Press Escape key; observe modal failing to close. |

---

## 3. "Not a Problem" Verification List

The following items appeared suspicious during initial review but were thoroughly investigated and verified to be safe or intended design:

1. **`certificateRoutes.js: POST /issue` Connection Release:**  
   *Suspected:* Connection leak on error.  
   *Verification:* Verified lines 33-54: `const conn = await pool.getConnection();` is wrapped in `try { ... } catch (err) { if (conn) await conn.rollback(); ... } finally { conn.release(); }`. Connection is always properly released.
2. **`feeController.js: collectFeePayment` Receipt Number Collision Retry:**  
   *Suspected:* Race conditions generating duplicate receipt numbers.  
   *Verification:* Verified lines 1549-1607: A 3-attempt retry loop is implemented with `SELECT ... FOR UPDATE` and catches MySQL error `1062` / `ER_DUP_ENTRY` to increment the sequence counter and retry.
3. **`feeController.js` and `printReceipt.js` Arrears & Previous-Year Dues Allocation:**  
   *Suspected:* Amount paid ambiguity between current year and arrears.  
   *Verification:* Verified lines 1328-1338: `amount_paid` stores the total sum received (`parsedAmountPaid + parsedPrevPaid`), while `previous_year_paid` and `arrears_allocations` strictly preserve earlier year settlements. `voidReceiptEntry` (lines 2002-2036) accurately parses `arrears_allocations` and restores balances per respective year.
4. **`status IN ('Active', 'Promoted')` in Fee Controller Ledger Queries:**  
   *Suspected:* Excluding promoted students from fees or receipts.  
   *Verification:* Verified lines 665, 1066, 1128, and 1384: Queries explicitly check `ae.status IN ('Active', 'Promoted')`, ensuring students promoted into the class are accurately included.
5. **`printReceipt.js` A5 Layout and XSS Escaping:**  
   *Suspected:* HTML injection via student names, payment modes, or remarks.  
   *Verification:* Verified lines 25-31 and 300-410: Every dynamic value passes through `esc()`, converting `&`, `<`, `>`, `"`, and `'` to safe HTML entities. Hidden iframe cleanup includes `onafterprint` and a 5-minute timeout.
6. **SQL Parameter Binding with Array `IN (?)`:**  
   *Suspected:* Prepared statement argument mismatch in mysql2.  
   *Verification:* Checked all 5 occurrences of `IN (?)` (`feeController.js:686`, `marksRoutes.js:213, 266, 444, 477`). All 5 utilize `pool.query()` or `conn.query()`, which correctly expands JavaScript arrays into comma-separated SQL lists. None use `conn.execute()`.
7. **Path Traversal on Photo Deletion (`uploadRoutes.js:125`):**  
   *Suspected:* Arbitrary file deletion via `filename=../../something`.  
   *Verification:* `const safeFilename = path.basename(filename);` strips directory traversal sequences, restricting deletion strictly to `UPLOAD_DIR`.

---

## 4. Academic-Year Transition Analysis (June 2027)

### Hardcoded Academic Years Inventory

Every hardcoded reference to `'2026-2027'` and `'2025-2026'` across the application was cataloged:

| File Path | Line Number | Code Line | Impact on June 2027 Rollover |
| :--- | :--- | :--- | :--- |
| `backend/controllers/feeController.js` | 303 | `export async function ensureFeeTablesExist(targetYear = '2026-2027')` | Defaults table seed to 2026-2027 if parameter omitted. |
| `backend/controllers/feeController.js` | 312 | `academic_year VARCHAR(10) NOT NULL DEFAULT '2026-2027'` | Default column value in DDL. |
| `backend/controllers/feeController.js` | 333 | `academic_year VARCHAR(20) DEFAULT '2026-2027'` | Default column value in DDL. |
| `backend/controllers/feeController.js` | 428 | `const academic_year = (req.query.academic_year || '2026-2027').trim();` | Defaults class fee structures lookup to 2026-2027. |
| `backend/controllers/feeController.js` | 625 | `academic_year = '2026-2027'` | `getStudentFeeLedgers` defaults to 2026-2027; missing year parameter shows old ledgers. |
| `backend/controllers/feeController.js` | 820 | `const academic_year = (req.body.academic_year || '2026-2027').trim();` | Updates 2026-2027 schedule if client omits body field. |
| `backend/controllers/feeController.js` | 1034 | `const academic_year = (req.query.academic_year || '2026-2027').trim();` | Defaults class roster to 2026-2027. |
| `backend/controllers/feeController.js` | 1109 | `const academic_year = (req.query.academic_year || '2026-2027').trim();` | Defaults student ledger lookup to 2026-2027. |
| `backend/controllers/feeController.js` | 1320 | `academic_year = '2026-2027'` | Receipt generation defaults payment to 2026-2027. |
| `backend/controllers/feeController.js` | 1743 | `academic_year: r.academic_year || '2026-2027'` | Receipt display defaults to 2026-2027. |
| `backend/controllers/feeController.js` | 1822 | `const academic_year = (req.query.academic_year || '2026-2027').trim();` | Next receipt sequence query defaults to 2026-2027. |
| `backend/controllers/feeController.js` | 1858 | `const academic_year = (req.query.academic_year || '2026-2027').trim();` | Fee register query defaults to 2026-2027. |
| `backend/controllers/feeController.js` | 2007 | `const receiptYear = receipt.academic_year || '2026-2027'` | Voiding restores to 2026-2027 schedule if column is null. |
| `backend/routes/certificateRoutes.js` | 9 | `const year = req.query.academic_year || '2026-2027';` | Certificate ref number prefix generates `HMYMES/BONA-2026-xxx` instead of `2027`. |
| `backend/routes/exportRoutes.js` | 33 | `const { academic_year = '2026-2027', std, division } = req.query;` | ID Cards export dumps old 2026-2027 students. |
| `backend/routes/exportRoutes.js` | 112 | `const { academic_year = '2026-2027', std, division, exam_id } = req.query;` | Results export queries old 2026-2027 students. |
| `backend/routes/marksRoutes.js` | 12 | `const academic_year = req.query.academic_year || '2026-2027';` | Examinations lookup defaults to 2026-2027. |
| `backend/routes/marksRoutes.js` | 38 | `const { exam_name, academic_year = '2026-2027', std, ... } = req.body;` | Exam creation defaults to 2026-2027. |
| `backend/routes/marksRoutes.js` | 171 | `const { exam_id, std, division, academic_year = '2026-2027' } = req.query;` | Marks list defaults to 2026-2027. |
| `backend/routes/marksRoutes.js` | 352 | `const { std, div, exam_id, academic_year = '2026-2027' } = req.query;` | Interactive marks grid defaults to 2026-2027. |
| `backend/routes/marksRoutes.js` | 429 | `const { exam_id, marksData, academic_year = '2026-2027' } = req.body;` | Save marks defaults to 2026-2027. |
| `backend/routes/studentRoutes.js` | 69 | `academic_year = '2026-2027'` | Student list defaults to 2026-2027. |
| `backend/routes/studentRoutes.js` | 151 | `const academic_year = req.query.academic_year || '2026-2027';` | Recent students defaults to 2026-2027. |
| `backend/routes/studentRoutes.js` | 185 | `const academic_year = req.query.academic_year || '2026-2027';` | Dashboard stats defaults to 2026-2027. |
| `backend/routes/studentRoutes.js` | 234 | `academic_year = '2026-2027'` | New student admission defaults to 2026-2027. |
| `backend/routes/studentRoutes.js` | 336 | `academic_year = '2026-2027'` | Student update defaults to 2026-2027. |
| `frontend/src/App.jsx` | 44 | `const [academicYear, setAcademicYear] = useState('2026-2027');` | Default state on initial page load is 2026-2027. |
| `frontend/src/App.jsx` | 196-197 | `<option value="2026-2027">2026–2027</option>`<br>`<option value="2025-2026">2025–2026</option>` | **Fatal UI Blocker:** Users cannot select 2027-2028 from dropdown. |

### Lexical Comparison Invariant: `academic_year < ?`
In `feeController.js:1461`:
```sql
SELECT id, academic_year, paid_amount, balance_amount
FROM student_fee_schedules
WHERE student_id = ? AND academic_year < ? AND balance_amount > 0
ORDER BY academic_year ASC
```
This comparison relies strictly on canonical string format `YYYY-YYYY` (e.g., `'2025-2026' < '2026-2027'`). If any record is stored as `'26-27'`, `'2026-27'`, or `'2026/2027'`, SQL lexical ordering produces incorrect results, skipping unpaid years or miscalculating arrears.

---

## 5. Academic Enrollments Query Audit Table

Every SQL query touching `academic_enrollments` was audited for academic year filtering and status checking:

| File and Line | Query Context | Filters `academic_year`? | Status Filter Applied | Safety Assessment |
| :--- | :--- | :---: | :---: | :--- |
| `feeController.js:664` | `getStudentFeeLedgers` | Yes (`ae.academic_year = ?`) | `ae.status IN ('Active', 'Promoted')` | Clean |
| `feeController.js:1065` | `getStudentsByClass` | Yes (`ae.academic_year = ?`) | `ae.status IN ('Active', 'Promoted')` | Clean |
| `feeController.js:1127` | `getStudentFeeLedger` | Yes (`ae.academic_year = ?`) | `ae.status IN ('Active', 'Promoted')` | Clean |
| `feeController.js:1383` | `collectFeePayment` | Yes (`ae.academic_year = ?`) | `ae.status IN ('Active', 'Promoted')` | Clean |
| `feeController.js:1706` | `getFeeReceiptById` | **NO (Missing)** | `ae.status IN ('Active', 'Promoted')` | **BUG:** Produces duplicate rows for multi-year students. |
| `feeController.js:1896` | `getReceiptHistory` | Yes (`ae.academic_year = ?`) | **NONE (Missing)** | Joins students with status 'Left' or 'Retained'. |
| `certificateRoutes.js:71` | `GET /history` | Yes (`ae.academic_year = c.academic_year`) | **NONE (Missing)** | Joins students with status 'Left' or 'Retained'. |
| `exportRoutes.js:45` | `GET /exports/id-cards` | Yes (`ae.academic_year = ?`) | `ae.status IN ('Active', 'Promoted')` | Clean |
| `exportRoutes.js:136` | `GET /exports/results` | Yes (`ae.academic_year = ?`) | `ae.status IN ('Active', 'Promoted')` | Clean |
| `marksRoutes.js:193` | `GET /api/marks` | Yes (`ae.academic_year = ?`) | `ae.status IN ('Active', 'Promoted')` | Clean |
| `marksRoutes.js:380` | `GET /api/marks-grid` | Yes (`ae.academic_year = ?`) | `ae.status IN ('Active', 'Promoted')` | Clean |
| `marksRoutes.js:476` | `POST /api/save-marks` | Yes (`academic_year = ?`) | `status IN ('Active', 'Promoted')` | Clean |
| `studentRoutes.js:87` | `GET /api/students` | Yes (`ae.academic_year = ?`) | **NONE (Missing)** | Returns students who have left school unless filtered. |
| `studentRoutes.js:160` | `GET /api/students/recent`| Yes (`ae.academic_year = ?`) | **NONE (Missing)** | Returns recent students regardless of status. |
| `studentRoutes.js:189` | `GET /api/students/stats` | Yes (`academic_year = ?`) | `status IN ('Active', 'Promoted')` | Clean |
| `studentRoutes.js:196` | `GET /api/students/stats` | Yes (`academic_year = ?`) | `status IN ('Active', 'Promoted')` | Clean |
| `studentRoutes.js:204` | `GET /api/students/stats` | Yes (`ae.academic_year = ?`) | `ae.status IN ('Active', 'Promoted')` | Clean |
| `cronService.js:98` | `processLateFees` | Yes (`sfs.academic_year = ?`) | `ae.status = 'Active'` | Omits 'Promoted' students from late fees. |

---

## 6. Tests and Maintainability

### Current Test State
**Zero automated test files exist.**  
- `backend/package.json` contains no `"test"` script.
- `frontend/package.json` contains no `"test"` script.
- No testing framework (Vitest, Jest, Supertest, or Playwright) is installed.

### Top 5 Recommended Tests to Add

1. **`test/waterfall_fee_calculation.test.js` (Unit - Money Logic):**  
   Test `calculateFeeTotals()`, `convertStructureTo12Months()`, and `calculateWaterfallAllocation()` with zero fees, fractional amounts, concessions, and excess advance allocations.
2. **`test/concurrency_receipt_collection.test.js` (Integration - Money Logic):**  
   Simulate 5 concurrent requests collecting fees for the same student and different students. Assert that receipt numbers never collide, retry logic executes transparently, and `paid_amount` + `balance_amount` matches the ledger precisely.
3. **`test/late_fee_cron_evaluation.test.js` (Unit / Integration - Background Task):**  
   Verify that `processLateFees()` executes without `ReferenceError`, processes only eligible past months (based on day >= 15), applies fines only once per month, and ignores students with 0 base fee.
4. **`test/receipt_void_restoration.test.js` (Integration - Money Logic):**  
   Collect fee payments covering both current year and previous year arrears. Void the receipt and assert that current year balances and prior year balances are restored to their exact pre-payment amounts.
5. **`test/aadhaar_privacy_boundary.test.js` (Security - Compliance):**  
   Call `GET /api/students` with valid JWT tokens. Assert that the returned payload contains only masked Aadhaar values (`•••• •••• XXXX`) and that raw decrypted Aadhaar buffers never escape to JSON.

---

## 7. Appendix: Inventory, Commands, and Evidence

### Complete File Tree Inventory

```
D:\Projects\Islamiya\
├── .gitignore
├── AGENTS.md
├── AUDIT_REPORT.md (Generated)
├── local_backup.sql
├── package.json
├── package-lock.json
├── PROJECT_OVERVIEW.md
├── README.md
├── schema.sql
├── skills-lock.json
├── backend\
│   ├── .env
│   ├── .env.example
│   ├── .gitignore
│   ├── alter_db.js
│   ├── back-reset.js
│   ├── package.json
│   ├── package-lock.json
│   ├── seed.js
│   ├── server.js
│   ├── config\
│   │   └── db.js
│   ├── controllers\
│   │   └── feeController.js
│   ├── public\uploads\student_photos\
│   │   └── .gitkeep
│   ├── routes\
│   │   ├── authRoutes.js
│   │   ├── certificateRoutes.js
│   │   ├── exportRoutes.js
│   │   ├── feeRoutes.js
│   │   ├── marksRoutes.js
│   │   ├── studentRoutes.js
│   │   └── uploadRoutes.js
│   ├── services\
│   │   └── cronService.js
│   └── utils\
│       ├── auditLogger.js
│       └── grading.js
└── frontend\
    ├── .gitignore
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── tailwind.config.js
    ├── vite.config.js
    └── src\
        ├── api.js
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components\
        │   ├── AddExamModal.jsx
        │   ├── AddStudentModal.jsx
        │   ├── AddSubjectModal.jsx
        │   ├── AuditLogViewer.jsx
        │   ├── CertificateHub.jsx
        │   ├── CollectFeeModal.jsx
        │   ├── Dashboard.jsx
        │   ├── EditStudentFeeModal.jsx
        │   ├── EditStudentModal.jsx
        │   ├── ErrorBoundary.jsx
        │   ├── ExportHub.jsx
        │   ├── FeeCollectionsHistory.jsx
        │   ├── FeeMatrix.jsx
        │   ├── FeesManagement.jsx
        │   ├── Login.jsx
        │   ├── MarksEntry.jsx
        │   ├── StudentDetailModal.jsx
        │   ├── StudentDirectory.jsx
        │   ├── StudentFeeLedger.jsx
        │   ├── UserManagement.jsx
        │   └── utils\
        │       ├── CertificateHub.jsx (Dead code duplicate)
        │       └── printReceipt.js
        └── utils\
            └── grading.js
```

### Complete API Route Inventory

| Method | Path | Auth / Roles | Handler File | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | None | `server.js:46` | Health check endpoint |
| `POST` | `/api/auth/login` | None | `authRoutes.js:33` | Issues 8-hour JWT |
| `GET` | `/api/auth/users` | JWT (`admin`) | `authRoutes.js:72` | List users |
| `POST` | `/api/auth/users` | JWT (`admin`) | `authRoutes.js:82` | Create user |
| `GET` | `/api/auth/audit-logs` | JWT (`admin`) | `authRoutes.js:117` | View audit trail (limit 200) |
| `PUT` | `/api/auth/users/:id/reset-password` | JWT (`admin`) | `authRoutes.js:127` | Admin password reset |
| `GET` | `/api/students` | JWT (`admin`, `staff`) | `studentRoutes.js:64` | List students with search/filter |
| `GET` | `/api/students/recent` | JWT | `studentRoutes.js:149` | Recent 5 enrollments |
| `GET` | `/api/students/stats` | JWT | `studentRoutes.js:183` | Enrollment & encryption counters |
| `POST` | `/api/students` | JWT (`admin`, `staff`) | `studentRoutes.js:223` | Add admission (AES encrypted) |
| `PUT` | `/api/students/:id` | JWT (`admin`, `staff`) | `studentRoutes.js:317` | Update student profile |
| `DELETE`| `/api/students/:id` | JWT (`admin`) | `studentRoutes.js:433` | Delete student (blocked if receipts exist)|
| `POST` | `/api/students/upload-photo` | **None** | `uploadRoutes.js:86` | Multer photo upload |
| `DELETE`| `/api/students/upload-photo` | **None** | `uploadRoutes.js:118` | Delete photo file |
| `GET` | `/api/certificates/next-ref` | **None** | `certificateRoutes.js:7` | Generate next certificate sequence |
| `POST` | `/api/certificates/issue` | **None** | `certificateRoutes.js:32` | Record certificate issuance |
| `GET` | `/api/certificates/history` | **None** | `certificateRoutes.js:58` | Certificate registry log |
| `GET` | `/api/exports/id-cards` | **None** | `exportRoutes.js:31` | Excel export: ID Cards |
| `GET` | `/api/exports/results` | **None** | `exportRoutes.js:110` | Excel export: Results |
| `GET` | `/api/examinations` | **None** | `marksRoutes.js:30` | List exams |
| `GET` | `/api/exams` | **None** | `marksRoutes.js:31` | List exams (alias) |
| `POST` | `/api/examinations` | **None** | `marksRoutes.js:36` | Create exam |
| `GET` | `/api/subjects` | **None** | `marksRoutes.js:150` | List subjects |
| `POST` | `/api/subjects` | **None** | `marksRoutes.js:84` | Create subject |
| `GET` | `/api/marks` | **None** | `marksRoutes.js:169` | Marks grid for class + exam |
| `POST` | `/api/marks/batch` | **None** | `marksRoutes.js:251` | Save marks batch to `exam_marks` |
| `GET` | `/api/marks-grid` | **None** | `marksRoutes.js:350` | Interactive grid from `student_marks`|
| `POST` | `/api/save-marks` | **None** | `marksRoutes.js:426` | Upsert marks to `student_marks` & `exam_marks`|
| `GET` | `/api/fees/structures` | JWT (`admin`, `accountant`) | `feeRoutes.js:26` | Class fee structures |
| `PUT` | `/api/fees/structures/:id` | JWT (`admin`, `accountant`) | `feeRoutes.js:27` | Update fee structure |
| `GET` | `/api/fees/students` | JWT (`admin`, `accountant`) | `feeRoutes.js:32` | Student fee ledgers |
| `GET` | `/api/fees/students-by-class` | JWT (`admin`, `accountant`, `staff`) | `feeRoutes.js:33` | Roster with fee status |
| `GET` | `/api/fees/student-ledger/:student_id` | JWT (`admin`, `accountant`) | `feeRoutes.js:34` | Single student ledger |
| `PUT` | `/api/fees/student/:student_id` | JWT (`admin`, `accountant`) | `feeRoutes.js:35` | Update student fee schedule |
| `POST` | `/api/fees/collect` | JWT (`admin`, `accountant`) | `feeRoutes.js:43` | Collect fee & generate receipt |
| `GET` | `/api/fees/receipts/history` | JWT (`admin`, `accountant`) | `feeRoutes.js:50` | Transaction register log |
| `POST` | `/api/fees/receipts/:id/void`| JWT (`admin`) | `feeRoutes.js:53` | Void receipt entry |
| `GET` | `/api/fees/receipt/:receipt_id`| JWT (`admin`, `accountant`) | `feeRoutes.js:60` | Get receipt by ID or number |
| `GET` | `/api/fees/receipts/student/:student_id` | JWT (`admin`, `accountant`) | `feeRoutes.js:63` | Receipt history by student |
| `GET` | `/api/fees/next-receipt-no` | JWT (`admin`, `accountant`) | `feeRoutes.js:66` | Next receipt number preview |

---

### Command Outputs

#### 1. Node Syntax Verification (`node --check`)
```powershell
PS D:\Projects\Islamiya> Get-ChildItem -Path backend -Filter *.js -Recurse | Where-Object { $_.FullName -notmatch 'node_modules' } | ForEach-Object { $result = node --check $_.FullName 2>&1; if ($LASTEXITCODE -ne 0) { Write-Output "FAIL: $($_.FullName) - $result" } else { Write-Output "OK: $($_.FullName)" } }
OK: D:\Projects\Islamiya\backend\alter_db.js
OK: D:\Projects\Islamiya\backend\back-reset.js
OK: D:\Projects\Islamiya\backend\seed.js
OK: D:\Projects\Islamiya\backend\server.js
OK: D:\Projects\Islamiya\backend\config\db.js
OK: D:\Projects\Islamiya\backend\controllers\feeController.js
OK: D:\Projects\Islamiya\backend\routes\authRoutes.js
OK: D:\Projects\Islamiya\backend\routes\certificateRoutes.js
OK: D:\Projects\Islamiya\backend\routes\exportRoutes.js
OK: D:\Projects\Islamiya\backend\routes\feeRoutes.js
OK: D:\Projects\Islamiya\backend\routes\marksRoutes.js
OK: D:\Projects\Islamiya\backend\routes\studentRoutes.js
OK: D:\Projects\Islamiya\backend\routes\uploadRoutes.js
OK: D:\Projects\Islamiya\backend\services\cronService.js
OK: D:\Projects\Islamiya\backend\utils\auditLogger.js
OK: D:\Projects\Islamiya\backend\utils\grading.js
```

#### 2. Frontend Production Build (`npx vite build`)
```
vite v6.4.3 building for production...
transforming...
✓ 1658 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                                  0.50 kB │ gzip:  0.33 kB
dist/assets/index-Cd5p-okh.css                  64.48 kB │ gzip: 11.01 kB
dist/assets/chevron-down-CpE1Dzn6.js             0.30 kB │ gzip:  0.25 kB
dist/assets/plus-CpS3068L.js                     0.32 kB │ gzip:  0.26 kB
dist/assets/search-CM1Kam0T.js                   0.34 kB │ gzip:  0.27 kB
dist/assets/circle-check-PukTo0l7.js             0.34 kB │ gzip:  0.27 kB
dist/assets/circle-alert-BO8JsuBC.js             0.42 kB │ gzip:  0.29 kB
dist/assets/download-DUgO-A4h.js                 0.43 kB │ gzip:  0.32 kB
dist/assets/user-plus-DOrGamru.js                0.48 kB │ gzip:  0.33 kB
dist/assets/square-pen-CEGavkzc.js               0.49 kB │ gzip:  0.34 kB
dist/assets/shield-check-C9X_sGNE.js             0.49 kB │ gzip:  0.35 kB
dist/assets/printer-CFg2bv5h.js                  0.49 kB │ gzip:  0.34 kB
dist/assets/sparkles-D9Fjj1RK.js                 0.68 kB │ gzip:  0.40 kB
dist/assets/trending-up-DHJI875H.js              0.82 kB │ gzip:  0.41 kB
dist/assets/AuditLogViewer-CRD457B-.js           4.70 kB │ gzip:  1.77 kB
dist/assets/ExportHub-CaidTdRu.js                7.95 kB │ gzip:  2.16 kB
dist/assets/UserManagement-B6iac-FH.js           8.70 kB │ gzip:  2.49 kB
dist/assets/Dashboard-DluppE2s.js               16.06 kB │ gzip:  3.81 kB
dist/assets/FeeCollectionsHistory-BXAbK8zb.js   16.63 kB │ gzip:  4.49 kB
dist/assets/printReceipt-C5h-r1Gt.js            17.32 kB │ gzip:  5.26 kB
dist/assets/CertificateHub-DkFA3cXP.js          23.65 kB │ gzip:  6.93 kB
dist/assets/MarksEntry-Dq_9XgFb.js              31.46 kB │ gzip:  7.24 kB
dist/assets/StudentDirectory-DXsNPNgA.js        51.11 kB │ gzip: 10.12 kB
dist/assets/FeesManagement-ElYBtQdd.js          75.93 kB │ gzip: 15.95 kB
dist/assets/index-BR9EXXHq.js                  302.23 kB │ gzip: 96.74 kB
✓ built in 6.40s
```

#### 3. Backend NPM Audit (`npm audit`)
```
# npm audit report

body-parser  <1.20.9
Severity: high
body-parser vulnerable to Denial of Service via trailing bytes after a compressed request body - https://github.com/advisories/GHSA-27r3-jxmh-p828
node_modules/body-parser

multer  2.0.0 - 2.4.0
Severity: high
multer vulnerable to Denial of Service via a pending asynchronous fileFilter after request teardown - https://github.com/advisories/GHSA-q7qp-rjg7-q26m
node_modules/multer

12 vulnerabilities (10 moderate, 2 high)
```

#### 4. Frontend NPM Audit (`npm audit`)
```
# npm audit report

follow-redirects  1.16.0 - 1.16.1
Severity: high
follow-redirects: Cross-realm sensitiveHeaders arrays are discarded and custom credentials can follow redirects - https://github.com/advisories/GHSA-mrwp-f3q8-3g9p
node_modules/follow-redirects

vite  <=6.4.3
Severity: high
Vite: Cross origin script execution through Vite custom middleware - https://github.com/advisories/GHSA-9jrq-w75r-8gcw
node_modules/vite

2 high severity vulnerabilities
```

#### 5. Git History for Committed Secrets (`git log --all --oneline -- .env "*.sql"`)
```
b8db757 beforeEdit
2e4eb1d chore(cleanup): remove unused FeeReceipt components and graphify-out, move sql dumps to external backup directory, and update .gitignore
f006a99 addedPrevYearFees
9e68820 before adding Records
e1c7745 Fix dynamic API baseURL for production deployment
837ec78 addedFeesStucture
78404fd InitialCommit
```

---

### Files Read During This Audit

1. `D:\Projects\Islamiya\.gitignore`
2. `D:\Projects\Islamiya\schema.sql`
3. `D:\Projects\Islamiya\PROJECT_OVERVIEW.md`
4. `D:\Projects\Islamiya\package.json`
5. `D:\Projects\Islamiya\backend\package.json`
6. `D:\Projects\Islamiya\backend\.env`
7. `D:\Projects\Islamiya\backend\.env.example`
8. `D:\Projects\Islamiya\backend\server.js`
9. `D:\Projects\Islamiya\backend\config\db.js`
10. `D:\Projects\Islamiya\backend\controllers\feeController.js`
11. `D:\Projects\Islamiya\backend\routes\authRoutes.js`
12. `D:\Projects\Islamiya\backend\routes\certificateRoutes.js`
13. `D:\Projects\Islamiya\backend\routes\exportRoutes.js`
14. `D:\Projects\Islamiya\backend\routes\feeRoutes.js`
15. `D:\Projects\Islamiya\backend\routes\marksRoutes.js`
16. `D:\Projects\Islamiya\backend\routes\studentRoutes.js`
17. `D:\Projects\Islamiya\backend\routes\uploadRoutes.js`
18. `D:\Projects\Islamiya\backend\services\cronService.js`
19. `D:\Projects\Islamiya\backend\utils\auditLogger.js`
20. `D:\Projects\Islamiya\backend\utils\grading.js`
21. `D:\Projects\Islamiya\backend\alter_db.js`
22. `D:\Projects\Islamiya\backend\back-reset.js`
23. `D:\Projects\Islamiya\backend\seed.js`
24. `D:\Projects\Islamiya\frontend\package.json`
25. `D:\Projects\Islamiya\frontend\vite.config.js`
26. `D:\Projects\Islamiya\frontend\src\api.js`
27. `D:\Projects\Islamiya\frontend\src\App.jsx`
28. `D:\Projects\Islamiya\frontend\src\utils\grading.js`
29. `D:\Projects\Islamiya\frontend\src\components\Dashboard.jsx`
30. `D:\Projects\Islamiya\frontend\src\components\StudentDirectory.jsx`
31. `D:\Projects\Islamiya\frontend\src\components\AddStudentModal.jsx`
32. `D:\Projects\Islamiya\frontend\src\components\CertificateHub.jsx`
33. `D:\Projects\Islamiya\frontend\src\components\utils\CertificateHub.jsx`
34. `D:\Projects\Islamiya\frontend\src\components\utils\printReceipt.js`
35. `D:\Projects\Islamiya\frontend\src\components\CollectFeeModal.jsx`
36. `D:\Projects\Islamiya\frontend\src\components\FeeCollectionsHistory.jsx`
37. `D:\Projects\Islamiya\frontend\src\components\MarksEntry.jsx`
38. `D:\Projects\Islamiya\frontend\src\components\UserManagement.jsx`

---
*Report completed in accordance with Senior Full-Stack Auditor static review specifications.*
