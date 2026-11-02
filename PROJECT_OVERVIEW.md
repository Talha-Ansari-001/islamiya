# PROJECT_OVERVIEW.md — H.M.Y. Matru English School ERP

> **Purpose:** Ground-truth context document for AI agents.  
> Checked against the code in this session.  
> When a fact could not be confirmed from code it is marked **(verify)**.

---

## 1. Project Summary

| Field | Value |
|---|---|
| Agency / author | Quantify Infotech |
| School | H.M.Y. Matru English School, Hafiz Nagar, Diwan Shah, Narpoli, Bhiwandi |
| Purpose | School ERP: student records, fee collection, marks entry, Excel exports |
| Backend stack | Node.js (ESM, `"type":"module"`), Express 4, mysql2 3, node-cron 4, ExcelJS 4, multer 2, dotenv 16 |
| Frontend stack | React 19, Vite 6, Tailwind CSS 4, Axios 1.7, lucide-react 0.468 |
| Backend dev port | 5000 (`process.env.PORT \|\| 5000`, `server.js` line 14) |
| Frontend dev port | Vite default 5173; Vite proxy forwards `/api` and `/uploads` to `http://localhost:5000` |
| Dev OS / shell | Windows. User runs cmd.exe; the agent's own shell may be PowerShell (use `;` there) |
| Dev command (backend) | `node --watch server.js` |
| Dev command (frontend) | `vite` |

Academic year 2025-2026 data (enrollments one class lower, fee schedules) was created by a one-off SQL script for testing, not by the app. Treat it as sample data.

---

## 2. Directory Structure

```
D:\Projects\Islamiya\
├── backend/
│   ├── .env                        # Secrets — never commit (gitignored)
│   ├── .env.example                # Template for required env vars
│   ├── .gitignore                  # Ignores node_modules, dist, .env, .env.*
│   ├── alter_db.js                 # One-shot migration helper (manual run)
│   ├── package.json                # Backend manifest (islamiya-backend v1.0.0)
│   ├── seed.js                     # Seed script (npm run seed)
│   ├── server.js                   # Express entry point; registers all routes
│   ├── config/
│   │   └── db.js                   # mysql2 connection pool; SSL conditional on NODE_ENV
│   ├── controllers/
│   │   └── feeController.js        # All fee logic: schedules, collection, receipts, void
│   ├── routes/
│   │   ├── exportRoutes.js         # /api/exports/* — Excel ID cards and results
│   │   ├── feeRoutes.js            # /api/fees/* — thin router, delegates to feeController
│   │   ├── marksRoutes.js          # /api/examinations, /api/subjects, /api/marks, /api/marks-grid, /api/save-marks
│   │   ├── studentRoutes.js        # /api/students — CRUD + Aadhaar AES-256-CBC encryption
│   │   └── uploadRoutes.js         # /api/students/upload-photo, DELETE — photo file handling via multer
│   ├── services/
│   │   └── cronService.js          # Late-fee cron (node-cron, 00:05 daily, Rs.50/month/student)
│   └── public/
│       └── uploads/student_photos/ # Static photo storage; served at /uploads/student_photos/
│
├── frontend/
│   ├── package.json                # Frontend manifest (islamiya-frontend v1.0.0)
│   ├── vite.config.js              # Vite config; proxies /api and /uploads to localhost:5000
│   ├── src/
│   │   ├── api.js                  # Centralized Axios instance (baseURL, timeout 15000 ms); named API functions
│   │   ├── App.jsx                 # Root layout; React.lazy + Suspense for all 6 views; academic year selector
│   │   ├── main.jsx                # ReactDOM.createRoot; wraps App in ErrorBoundary
│   │   ├── index.css               # Global Tailwind CSS entry
│   │   ├── components/
│   │   │   ├── AddExamModal.jsx    # Modal to create an examination
│   │   │   ├── AddStudentModal.jsx # Modal to add a new student
│   │   │   ├── AddSubjectModal.jsx # Modal to create a subject
│   │   │   ├── CollectFeeModal.jsx # Full fee-collection flow; uses printReceipt.js
│   │   │   ├── Dashboard.jsx       # Summary metrics and recent students
│   │   │   ├── EditStudentFeeModal.jsx # Edit individual student fee schedule
│   │   │   ├── EditStudentModal.jsx    # Edit student profile
│   │   │   ├── ErrorBoundary.jsx   # React error boundary (wraps App in main.jsx)
│   │   │   ├── ExportHub.jsx       # Excel download triggers (ID cards, results)
│   │   │   ├── FeeCollectionsHistory.jsx # Audit log, re-print, void; uses printReceipt.js
│   │   │   ├── FeeMatrix.jsx       # Read-only fee rate matrix view
│   │   │   ├── FeesManagement.jsx  # Main fees view; hosts CollectFeeModal
│   │   │   ├── MarksEntry.jsx      # Marks grid; imports calculateGrade from src/utils/grading.js
│   │   │   ├── StudentDetailModal.jsx # Student detail read-only view
│   │   │   ├── StudentDirectory.jsx   # Student listing with search/filter
│   │   │   ├── StudentFeeLedger.jsx   # Per-student fee ledger view
│   │   │   └── utils/
│   │   │       └── printReceipt.js # The ONLY receipt print builder — see Fee Module Rules
│   │   └── utils/
│   │       └── grading.js          # Frontend-only grading: calculateGrade(pct) returns A1..F
│   └── dist/                       # Vite build output (gitignored)
│
├── schema.sql                      # Reference DDL (kept via !schema.sql rule in root .gitignore)
├── .gitignore                      # Root: ignores node_modules, dist, .env/.env.*, *.sql (except schema.sql)
└── PROJECT_OVERVIEW.md             # This file
```

---

## 3. Fee Module Rules

### 3.1 Data Model

| Table | Purpose |
|---|---|
| `class_fee_structures` | Per-class, per-year fee rates (9 legacy slots + 12 individual month columns). Unique on `(std, academic_year)`. |
| `student_fee_schedules` | Live per-student fee ledger. Unique on `(student_id, academic_year)`. Holds 12 month columns (june through may), `paid_amount`, `balance_amount`, `fine_flags` JSON, `compensation`. |
| `fee_receipts` | One row per payment. Columns: `receipt_no`, `amount_paid` (TOTAL received), `previous_balance`, `remaining_balance`, `payment_mode`, `months_paid` (JSON), `academic_year`, `previous_year_balance`, `previous_year_paid`, `previous_year_remaining`, `previous_year_label`, `arrears_allocations` (JSON), `status` (nullable, `'VOIDED'` when voided). |

`student_fee_ledgers` is **not used** by `feeController.js`. The live ledger is `student_fee_schedules`.

### 3.2 Academic Year Format

Academic years are always `YYYY-YYYY` strings (e.g. `'2026-2027'`).  
Arrears are identified by `academic_year < ?` — string comparison works because the format is lexicographically ordered by start year (`feeController.js` lines 1456, 1140).

### 3.3 Enrollment Status Filtering

**`status = 'Active'` only:**

| File | Line | Query context |
|---|---|---|
| `cronService.js` | 94 | Late-fee cron |

**`status IN ('Active','Promoted')`:**

| File | Line | Query context |
|---|---|---|
| `studentRoutes.js` | 184 | `GET /api/students/stats` — totalStudents |
| `studentRoutes.js` | 191 | `GET /api/students/stats` — totalClasses |
| `studentRoutes.js` | 199 | `GET /api/students/stats` — totalEncrypted |
| `feeController.js` | 665 | `getStudentFeeLedgers` |
| `feeController.js` | 1063 | `getStudentsByClass` |
| `feeController.js` | 1123 | `getStudentFeeLedger` |
| `feeController.js` | 1379 | `collectFeePayment` — student look-up |
| `feeController.js` | 1685 | `getFeeReceiptById` — enrollment join |
| `exportRoutes.js` | 45 | `GET /api/exports/id-cards` |
| `exportRoutes.js` | 137 | `GET /api/exports/results` |
| `marksRoutes.js` | 208 | `GET /api/marks` |
| `marksRoutes.js` | 376 | `GET /api/marks-grid` |
| `marksRoutes.js` | 455 | `POST /api/save-marks` — enrollment lookup |

**No status filter (all enrolled for the year):**

| File | Line | Query context |
|---|---|---|
| `studentRoutes.js` | 83 | `GET /api/students` list |
| `studentRoutes.js` | 155 | `GET /api/students/recent` |
| `feeController.js` | 1874 | `getReceiptHistory` — enrollment LEFT JOIN |

### 3.4 The Collect Flow (`POST /api/fees/collect`)

Executed inside a single MySQL transaction (`feeController.js` lines 1367–1595):

1. Validates `student_id`, `amount_paid` (current year) and `previous_year_paid`.  
   `amount_paid` = money for current year; `previous_year_paid` = money for earlier years' dues.  
   The receipt's `amount_paid` column stores the **total** of both (`totalReceived = parsedAmountPaid + parsedPrevPaid`).
2. Locks current-year schedule row with `SELECT … FOR UPDATE` (line 1394).
3. Locks all earlier-year rows where `balance_amount > 0`, ordered oldest-first with `SELECT … FOR UPDATE` (line 1453).
4. Validates that `previous_year_paid` does not exceed total outstanding arrears.
5. Clears previous-year dues oldest-year first (waterfall across `arrearsRows`).
6. Runs `calculateWaterfallAllocation` to assign current-year payment across 12 months chronologically.
7. Generates receipt number under lock: `HMY-RCP-{YYYY}-{seq 4-digit}` where `YYYY` = payment date year (line 1561).
8. Inserts into `fee_receipts` with all arrears columns.
9. Updates `student_fee_schedules` with new `paid_amount` and `balance_amount`.
10. Commits.

### 3.5 Receipt Number Format

`HMY-RCP-{payment_date_year}-{0001…}` — sequence increments per calendar year prefix, not per academic year.

### 3.6 Void Behaviour (`POST /api/fees/receipts/:id/void`)

Runs in a transaction (`feeController.js` lines 1940–2022):
- Marks receipt `status = 'VOIDED'`, appends void reason to `remarks`.
- Reverses the current-year part (`amount_paid - previous_year_paid`) against the receipt's `academic_year` row in `student_fee_schedules`.
- Reverses each previous-year allocation separately using the `arrears_allocations` JSON on the receipt — one `UPDATE` per year row.

### 3.7 Receipt Printing Rules

- **All receipts must go through `printReceipt.js`.** Do not create another print path.
- File: `frontend/src/components/utils/printReceipt.js`
- Exports: `printReceipt`, `buildReceiptHtml`, `convertNumberToWords`, `formatPaymentPeriod`, `SCHOOL`.
- Internal constant `PAPER = 'A5'` controls page size (line 17); change in one place only.
- Prints via a hidden `<iframe>` appended to `document.body` — no popup window.
- Every dynamic value is HTML-escaped through the `esc()` helper (lines 25–31).
- Callers:
  - `CollectFeeModal.jsx` — imports all four functions (line 32); calls `printReceipt` on save (lines 477, 502); uses `buildReceiptHtml` for inline preview (line 1368).
  - `FeeCollectionsHistory.jsx` — imports `printReceipt` (line 20); calls it for re-print (line 363).

---

## 4. Marks Module Rules

- **Grading is duplicated** (known gap — see §7): the 8-tier scale (A1/A2/B1/B2/C1/C2/D/F) exists independently in `marksRoutes.js` (lines 9–18), `exportRoutes.js` (lines 240–249), and `frontend/src/utils/grading.js` (entire file).
- `MarksEntry.jsx` imports `calculateGrade` from `frontend/src/utils/grading.js` (line 17) for live client-side display.
- **Dynamic max marks**: `subjects.max_marks` is stored per subject in the `subjects` table; the marks grid reads and displays it per column.
- **Sticky columns**: Roll No column is `sticky left-0` and Student Name column is `sticky left-16` in the marks grid (`MarksEntry.jsx` lines 603, 607, 654, 659).
- **Year scoping**: All marks queries accept `academic_year` as a parameter; exams are scoped by `std` and `academic_year`.

---

## 5. API Map

All routes registered under the `/api` prefix in `server.js`.

### Students (`studentRoutes.js`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/students` | List students with filters (std, division, academic_year, search) |
| GET | `/api/students/recent` | Last 5 enrolled students for dashboard |
| GET | `/api/students/stats` | Dashboard counters (totalStudents, totalClasses, totalEncrypted) |
| POST | `/api/students` | Create student + enrollment in one transaction |
| PUT | `/api/students/:id` | Update student profile and enrollment |
| DELETE | `/api/students/:id` | Delete student; blocked if `fee_receipts` rows exist |

### Photo Upload (`uploadRoutes.js`)

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/students/upload-photo` | Upload student photo via multer |
| DELETE | `/api/students/upload-photo` | Delete photo by filename |

### Marks (`marksRoutes.js`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/examinations` | List examinations (also aliased as `/api/exams`) |
| POST | `/api/examinations` | Create examination |
| GET | `/api/subjects` | List subjects |
| POST | `/api/subjects` | Create subject |
| GET | `/api/marks` | Marks grid by exam_id + class (reads `exam_marks` table) |
| POST | `/api/marks/batch` | Batch upsert into `exam_marks`; recalculates `report_card_summaries` |
| GET | `/api/marks-grid` | Interactive marks grid (reads `student_marks` table) |
| POST | `/api/save-marks` | Batch upsert into `student_marks` + sync `exam_marks` + recalculate summaries |

### Fees (`feeRoutes.js` -> `feeController.js`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/fees/structures` | Class fee rate structures for a year |
| PUT | `/api/fees/structures/:id` | Update class fee structure |
| GET | `/api/fees/students` | Student fee schedules for a class |
| GET | `/api/fees/students-by-class` | Minimal student list for collection modal |
| GET | `/api/fees/student-ledger/:student_id` | Full per-student ledger with `previous_years_pending` and `previous_years_breakdown` |
| PUT | `/api/fees/student/:student_id` | Upsert student fee schedule (also available as `/api/fees/students/:student_id`) |
| POST | `/api/fees/collect` | Record fee payment; generates receipt |
| GET | `/api/fees/receipts/history` | Receipt audit log with date/mode/class filters |
| POST | `/api/fees/receipts/:id/void` | Void a receipt and reverse ledger entries |
| GET | `/api/fees/receipt/:receipt_id` | Fetch a single receipt by numeric id or receipt_no string |
| GET | `/api/fees/receipts/student/:student_id` | All receipts for a student |
| GET | `/api/fees/next-receipt-no` | Preview next receipt number |

### Exports (`exportRoutes.js`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/exports/id-cards` | Download `.xlsx` of student ID card data |
| GET | `/api/exports/results` | Download `.xlsx` of exam results with grades |

### Health

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Liveness check; returns `{status:'ok', timestamp}` |

---

## 6. Directives for AI Agents

1. **Parameterized queries only.** Use `pool.query(sql, params)` or `conn.query/execute(sql, params)`. Never interpolate user input into SQL strings. Note: `pool.execute` (mysql2) does NOT expand arrays for `IN (?)` — use `pool.query` when the parameter is an array.

2. **No hardcoded secrets.** All keys and credentials come from `process.env`. Never write a literal key or password into source code.

3. **Every async route handler must have try/catch.** Propagate errors to `next(err)` so the global error handler in `server.js` handles them.

4. **Transactions must always release the connection.** Required pattern:
   ```js
   const conn = await pool.getConnection();
   try {
     await conn.beginTransaction();
     // … work …
     await conn.commit();
   } catch (err) {
     try { await conn.rollback(); } catch (_) {}
     next(err);
   } finally {
     conn.release();
   }
   ```

5. **Minimal scope.** Change only what the task requires. Do not refactor, rename, or restructure code outside the task boundary.

6. **Ask the user to commit to git before starting any task** that modifies more than one file, or that touches `collectFeePayment` or `voidReceiptEntry`.

7. **Do not modify `collectFeePayment` or `voidReceiptEntry` unless the task is explicitly about them.** These functions are the financial heart of the system; a mistake destroys audit integrity.

8. **All receipt printing must go through `printReceipt.js`.** Do not create a second print path, a new window, or a fetch-to-print pattern.

9. **`academic_year` is always `'YYYY-YYYY'`.** Generate or validate this format whenever you construct or accept year values.

10. **Enrollment status.** Most fee and marks queries intentionally include `'Promoted'` students. The late-fee cron uses `status = 'Active'` only. Match the pattern already used in the code you are touching.

---

## 7. Known Gaps

> These were found in a read-only review. Do not fix any of them unless the task explicitly asks.

| # | Gap | File | Line(s) |
|---|---|---|---|
| 1 | **No authentication middleware.** `server.js` registers zero auth middleware. `req.user` is referenced in `studentRoutes.js` to gate Aadhaar decryption for admin, but nothing ever sets `req.user` — the admin branch is dead code. Planned roles: Account (fees), Teacher (marks + students), Admin (everything). Do not add login unless asked. | `server.js` | 1–63 |
| 2 | **AES key: server exits on missing key (correct); silent truncation if key > 32 chars.** `validateEncryptionKey()` calls `process.exit(1)` when key is absent or shorter than 32 characters. Only the first 32 characters are used (`key.trim().slice(0,32)`); excess characters are silently discarded. | `studentRoutes.js` | 12–21 |
| 3 | **SSL `rejectUnauthorized` not set in development.** In dev, `ssl: false` — no TLS. Risky if dev connects to a remote database. | `config/db.js` | 13–16 |
| 4 | **`err.message` returned to client in non-production.** The global error handler sends `err.message` when `NODE_ENV !== 'production'`, which can expose SQL errors to clients in staging. | `server.js` | 50–57 |
| 5 | **Grading logic duplicated in three places.** `marksRoutes.js` (lines 9–18), `exportRoutes.js` (lines 240–249), and `frontend/src/utils/grading.js` each define the same 8-tier scale independently. A grade change must be applied in all three. | `marksRoutes.js`, `exportRoutes.js`, `grading.js` | 9, 240, 1 |
| 6 | **Late-fee cron excludes `'Promoted'` students.** `cronService.js` joins with `ae.status = 'Active'` only (line 94); students marked Promoted who still have an unpaid balance are skipped. | `cronService.js` | 94 |
| 7 | **`getReceiptHistory` has no enrollment status filter.** The LEFT JOIN on `academic_enrollments` (line 1874) has no `status` condition, so `ae.std` and `ae.division` can be null or ambiguous for students with multiple enrollment records. | `feeController.js` | 1874 |
| 8 | **`GET /api/students` has no status filter.** Returns all enrollment rows for the academic year regardless of status. | `studentRoutes.js` | 83 |
| 9 | **`save-marks` clamps marks to `[0, 100]` regardless of `max_marks`.** Subjects with a different `max_marks` (e.g. 50 or 150) are silently capped at 100. `POST /api/marks/batch` does not clamp at all. | `marksRoutes.js` | 437, 467 |
| 10 | **Receipt number sequence can collide under concurrent load.** The lock-then-insert approach catches collisions as a `UNIQUE` constraint error rather than retrying with the next sequence number. | `feeController.js` | 1542–1561 |
| 11 | **No axios interceptors.** `api.js` sets `timeout: 15000` and base headers but registers no request or response interceptors. There is no global token injection or error normalization at the HTTP layer. | `frontend/src/api.js` | 8–12 |
