# PROJECT_OVERVIEW.md — H.M.Y. Matru English School ERP

> **Context Document for AI Agents & Engineering Teams**  
> **Agency:** Quantify Infotech  
> **Institution:** H.M.Y. Matru English School (Govt. Recognised), Hafiz Nagar, Diwan Shah, Narpoli, Bhiwandi, Maharashtra  
> **Status:** Active Production & Staging Codebase  
> **Checked against code:** November 2026  

---

## 1. Project Summary

| Parameter | Specification |
|---|---|
| **Author / Development Agency** | Quantify Infotech |
| **Institution** | H.M.Y. Matru English School |
| **System Purpose** | Complete School ERP: Admissions, Fee Ledgers & Collections, Certificates, Marks & Grading, ID Card & Result Excel Exports |
| **Backend Stack** | Node.js (ESM `"type": "module"`), Express 4, mysql2 3, node-cron 4, ExcelJS 4, multer 2, crypto (AES-256-CBC), dotenv 16 |
| **Frontend Stack** | React 19, Vite 6, Tailwind CSS 4, Axios 1.7, Lucide React 0.468 |
| **Backend Dev Port** | `5000` (`process.env.PORT || 5000`, `server.js` line 14) |
| **Frontend Dev Port** | `5173` (Vite dev server with proxies for `/api` and `/uploads` forwarding to `http://localhost:5000`) |
| **Dev OS / Shell** | Windows. Command line: `cmd.exe` (`&&` works). Agent PowerShell commands use `;`. |
| **Backend Startup** | `node --watch server.js` |
| **Frontend Startup** | `npm run dev` (`vite`) |

*Note on Testing Data:* Academic year `2025-2026` records (prior year enrollments and fee schedules) were seeded via migration/scripts for testing previous-year arrears waterfall logic. Treat it as sample data.

---

## 2. Tech Stack & Architecture

### Backend Architecture
- **Layered Structure:** Clean separation of concerns across route handlers (`routes/`), business controllers (`controllers/feeController.js`), background schedulers (`services/cronService.js`), and database configuration (`config/db.js`).
- **Database Engine:** MySQL / MariaDB via `mysql2/promise` connection pool.
  - Features updated demographics on `students`: `dob` (DATE), `birth_place` (VARCHAR), and `caste` (VARCHAR with safe SQL-level default `'General'`).
  - Strict relational integrity with foreign keys, transactional cascades, and unique constraints.
  - Dedicated `certificate_records` table tracking serial numbers, student IDs, academic years, and issue dates.
- **Identity Security (Aadhaar Compliance):** UIDAI & DPDP compliance via AES-256-CBC encryption using `crypto.createCipheriv` and a 32-byte secret key (`ENCRYPTION_KEY`). Ciphertext binary blobs are never exposed raw; sensitive values are masked (`•••• •••• 1234`) on transmission.
- **Automated Schedulers:** Nightly cron at `00:05` daily (`cronService.js`) applying ₹50 late fee to active students for overdue academic months in the current year.

### Frontend Architecture
- **Single Page Application:** React 19 SPA powered by Vite 6 and Tailwind CSS 4.
- **Lazy Loading & Performance:** All core views split via `React.lazy()` and wrapped in `<Suspense>` with fallback loaders.
- **Defensive Error Handling:** Root wrapped in `<ErrorBoundary>` component (`main.jsx`).
- **Centralized HTTP Client:** Centralized Axios instance (`src/api.js`) configured with base URL sanitization and 15-second request timeout.
- **Silent Printing Engine:** In-app document and receipt printing implemented using transient hidden `<iframe>` DOM injection, ensuring instant browser print dialogues without popup blockers or tab clutter.

---

## 3. Directory Structure

```
D:\Projects\Islamiya\
├── backend/
│   ├── .env                           # Environment variables & secrets (gitignored)
│   ├── .env.example                   # Template for required environment configuration
│   ├── .gitignore                     # Ignores node_modules, dist, .env, .env.*
│   ├── alter_db.js                    # Database migration helper script
│   ├── package.json                   # Backend manifest (islamiya-backend v1.0.0)
│   ├── seed.js                        # Database seeder script
│   ├── server.js                      # Express app entry point; registers middleware & routes
│   ├── config/
│   │   └── db.js                      # mysql2 pool configuration with conditional TLS/SSL
│   ├── controllers/
│   │   └── feeController.js           # Fee engine: schedules, waterfall collection, receipts, voiding
│   ├── routes/
│   │   ├── certificateRoutes.js       # /api/certificates — Bonafide ref generation, issue, history
│   │   ├── exportRoutes.js            # /api/exports — ExcelJS exports for ID Cards and Marks Results
│   │   ├── feeRoutes.js               # /api/fees — Fee matrix, ledgers, collection & receipt routes
│   │   ├── marksRoutes.js             # /api/marks, exams, subjects, marks-grid, batch save
│   │   ├── studentRoutes.js           # /api/students — Master student CRUD & Aadhaar AES encryption
│   │   └── uploadRoutes.js            # /api/students/upload-photo — Multer disk storage for photos
│   ├── services/
│   │   └── cronService.js             # Automated late-fee cron running daily at 00:05
│   ├── utils/
│   │   └── grading.js                 # Unified backend 8-tier grading scale (getGrade A1..F)
│   └── public/
│       └── uploads/student_photos/    # Static storage for immutable student photo files
│
├── frontend/
│   ├── package.json                   # Frontend manifest (islamiya-frontend v1.0.0)
│   ├── vite.config.js                 # Vite bundler config with /api & /uploads dev proxy
│   ├── src/
│   │   ├── api.js                     # Axios instance & named API invocation methods
│   │   ├── App.jsx                    # Root app shell with sidebar nav & academic year switcher
│   │   ├── main.jsx                   # React 19 entry point with ErrorBoundary
│   │   ├── index.css                  # Global Tailwind CSS 4 theme imports
│   │   ├── components/
│   │   │   ├── AddExamModal.jsx       # Modal to create exam terms
│   │   │   ├── AddStudentModal.jsx    # Modal for student admission & enrollment
│   │   │   ├── AddSubjectModal.jsx    # Modal for subject registration with max marks
│   │   │   ├── CertificateHub.jsx     # Bonafide & Character certificate generator & history
│   │   │   ├── CollectFeeModal.jsx    # Interactive fee collection & live receipt preview
│   │   │   ├── Dashboard.jsx          # High-level metrics, enrollment stats & quick actions
│   │   │   ├── EditStudentFeeModal.jsx# Customization of individual student fee concessions/installments
│   │   │   ├── EditStudentModal.jsx   # Profile modification modal for student records
│   │   │   ├── ErrorBoundary.jsx      # Fallback UI boundary catching render errors
│   │   │   ├── ExportHub.jsx          # Excel report generator hub
│   │   │   ├── FeeCollectionsHistory.jsx # Register audit log, re-print, and payment voiding
│   │   │   ├── FeeMatrix.jsx          # Class-wise standard fee rate schedule table
│   │   │   ├── FeesManagement.jsx     # Master ledger interface & student fee grid
│   │   │   ├── MarksEntry.jsx         # Interactive tabular marks grid with sticky headers
│   │   │   ├── StudentDetailModal.jsx # Read-only comprehensive student profile viewer
│   │   │   ├── StudentDirectory.jsx   # Searchable & filterable student directory
│   │   │   ├── StudentFeeLedger.jsx   # Detailed per-student 12-month payment timeline
│   │   │   └── utils/
│   │   │       └── printReceipt.js    # Standardized A5 receipt builder & hidden iframe printer
│   │   └── utils/
│   │       └── grading.js             # Frontend 8-tier grade evaluator (calculateGrade A1..F)
│   └── dist/                          # Production build output directory (gitignored)
│
├── schema.sql                         # Complete database schema reference definition
└── PROJECT_OVERVIEW.md                # Project architecture & engineering documentation
```

---

## 4. Core Modules & Features

### 4.1 Dashboard & Navigation
- **Navigation Shell:** Responsive layout featuring a persistent desktop sidebar, mobile slide-over drawer, and user status indicator.
- **Academic Year Context:** Global switcher for academic years (`2026-2027`, `2025-2026`, `2027-2028`) driving filtered views across all modules.
- **Compliance Badge:** Aadhaar compliance card highlighting AES-256 encrypted status for UIDAI & DPDP standards.
- **Quick Metrics:** Student count, class divisions count, and Aadhaar encryption rate.

### 4.2 Student Directory
- **Admissions & Master Data:** Student admission flow capturing personal details, parent names, emergency contacts, residential addresses, and demographic attributes (`dob`, `birth_place`, `caste`).
- **Class Enrollment:** Tracks academic enrollments with class standard (`Jr. KG` through `10th`), division (`A`, `B`, `C`, `D`), roll numbers, and enrollment status (`Active`, `Promoted`).
- **Aadhaar Encryption:** Automatically encrypts student and parental Aadhaar numbers using AES-256-CBC with initialization vectors (IV). Masked for non-administrative views.
- **Student Photos:** Direct image upload via Multer, stored on disk named after student GR numbers and served statically with aggressive client-side caching.

### 4.3 Fees & Collections
- **Data Model:**
  - `class_fee_structures`: Standard rates per standard and academic year.
  - `student_fee_schedules`: Live individual student ledger tracking 12 chronological month slots (`june` through `may`), compensations/scholarships, `paid_amount`, and `balance_amount`.
  - `fee_receipts`: Immutable transaction receipts tracking payment dates, payment modes (Cash, UPI/Online, Cheque, Bank Transfer), previous-year dues allocations, and void statuses.
- **Waterfall Allocation Engine:** Chronological settlement of fee installments across the 12 calendar school months.
- **Multi-Year Arrears Settlement:** Unpaid balances from prior academic years (`academic_year < current`) are loaded oldest-first, locked with `SELECT ... FOR UPDATE`, and settled before or alongside current-year installments.
- **Receipt Numbering & Collision Safety:** Generated formatted as `HMY-RCP-YYYY-####`. Includes an automatic retry loop (up to 3 attempts) inside the same database transaction on duplicate key collisions (`ER_DUP_ENTRY`).
- **Audit Register & Reversal:** Sales / Fee Register allows searching, filtering by date preset, re-printing receipts, and voiding payments. Voiding restores both current-year and previous-year balances accurately to the respective schedules.
- **Standardized Printing (`printReceipt.js`):** Unified A5 receipt layout rendered into a hidden iframe. Escapes all dynamic parameters, outputs numbers-in-words, and includes school header and signature blocks.

### 4.4 Certificates Module (New)
- **Document Scope:** Issues official Bonafide and Character Certificates.
- **Serial Reference Numbers:** Auto-increments structured reference numbers: `HMYMES/BONA-YYYY-###` (e.g., `HMYMES/BONA-2026-001`).
- **Demographic Integration:** Pulls student demographic records (`full_name`, `std`, `academic_year`, `dob`, `birth_place`, `caste`) directly from student master records, applying `'General'` as a fallback for caste.
- **Interactive Issue Interface:** Standard and division filters, student selection, live in-modal preview, and editable issue date and place (`BHIWANDI`).
- **Silent Printing:** Uses an isolated hidden `<iframe>` to trigger native A4 print dialogs with official school header, Maharashtra government recognition subtext, double green borders, and seal/signatory placeholders.
- **Audit Trail:** Backed by `certificate_records` table and accessible via an audit history log tab displaying past issuances.

### 4.5 ID Cards & Exports (ExportHub)
- **ExcelJS Workbook Generation:** Server-side streaming `.xlsx` spreadsheets formatted with headers, colors, and borders.
- **ID Card Data Export:** Generates consolidated student ID card spreadsheets with GR number, student name, class, division, roll number, DOB, blood group, contact, address, and photo reference.
- **Exam Results Export:** Generates multi-subject marksheets with dynamic subject headers, individual marks, total obtained, maximum marks, percentage, and grade.

### 4.6 Marks Entry Grid
- **Interactive Grid:** High-density desktop grid for rapid marks entry by standard, division, and examination term.
- **Sticky Column Navigation:** Sticky Roll Number (`sticky left-0`) and Student Name (`sticky left-16`) columns for horizontal scrolling on wide class subject lists.
- **Dynamic Max Marks Bounding:** Upper limits are bound to each subject's registered `max_marks` (e.g., 50, 100, 150) rather than a hardcoded 100 limit. Emits warnings if inputted scores exceed bounds.
- **Unified 8-Tier Grading Scale:** Consistent grading across frontend and backend:
  - `90%–100%`: **A1**
  - `80%–89.99%`: **A2**
  - `70%–79.99%`: **B1**
  - `60%–69.99%`: **B2**
  - `50%–59.99%`: **C1**
  - `40%–49.99%`: **C2**
  - `35%–39.99%`: **D**
  - `< 35%`: **F**
- **Dual Table Sync:** Upserts into both `student_marks` and `exam_marks`, recalculating `report_card_summaries` totals and percentages dynamically.

---

## 5. API Map

All API routes are served under the `/api` prefix.

### Auth & Administration (`backend/routes/authRoutes.js`)
| Method | Endpoint | Access / Roles | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Authenticate user credentials and issue 8-hour JWT session token |
| `GET` | `/api/auth/users` | Admin | List all staff/admin system accounts |
| `POST` | `/api/auth/users` | Admin | Create new user account with hashed password |
| `PUT` | `/api/auth/users/:id/reset-password` | Admin | Reset credentials for specific user |
| `GET` | `/api/auth/audit-logs` | Admin | View system-wide security and mutation audit logs |

### Students (`backend/routes/studentRoutes.js`)
| Method | Endpoint | Access / Roles | Description |
|---|---|---|---|
| `GET` | `/api/students` | Admin, Staff | List students with standard, division, academic year, and search filters (masked Aadhaar) |
| `GET` | `/api/students/recent` | Authenticated | Fetch last 5 enrolled students for dashboard overview |
| `GET` | `/api/students/stats` | Authenticated | Dashboard statistics (total students, classes, encryption compliance) |
| `POST` | `/api/students` | Admin, Staff | Register student profile and enrollment within a transaction |
| `PUT` | `/api/students/:id` | Admin, Staff | Update student profile, demographics, and enrollment |
| `DELETE` | `/api/students/:id` | Admin | Remove student; blocked if existing fee receipts exist |

### Photo Uploads (`backend/routes/uploadRoutes.js`)
| Method | Endpoint | Access / Roles | Description |
|---|---|---|---|
| `POST` | `/api/students/upload-photo` | Admin, Staff | Upload student photo via Multer disk storage |
| `DELETE` | `/api/students/upload-photo` | Admin, Staff | Delete stored student photo by filename |

### Fees & Receipts (`backend/routes/feeRoutes.js` -> `feeController.js`)
| Method | Endpoint | Access / Roles | Description |
|---|---|---|---|
| `GET` | `/api/fees/structures` | Admin, Accountant | Get class fee rate structures for an academic year |
| `PUT` | `/api/fees/structures/:id` | Admin, Accountant | Update standard fee installment rates |
| `GET` | `/api/fees/students` | Admin, Accountant | Get class student fee schedules |
| `GET` | `/api/fees/students-by-class` | Admin, Staff, Accountant | Get minimal student list with demographics for collection/certificates |
| `GET` | `/api/fees/student-ledger/:student_id` | Admin, Accountant | Get student schedule, payments, and prior year pending dues |
| `PUT` | `/api/fees/student/:student_id` | Admin, Accountant | Upsert individual student fee schedule & concessions |
| `POST` | `/api/fees/collect` | Admin, Accountant | Execute fee payment with waterfall allocation & receipt creation |
| `GET` | `/api/fees/receipts/history` | Admin, Accountant | Query receipt register with date presets and payment filters |
| `POST` | `/api/fees/receipts/:id/void` | Admin | Void receipt, restore student balances, and record audit log |
| `GET` | `/api/fees/receipt/:receipt_id` | Admin, Accountant | Fetch single receipt details by ID or receipt number |
| `GET` | `/api/fees/receipts/student/:student_id` | Admin, Accountant | List all historical receipts for a specific student |
| `GET` | `/api/fees/next-receipt-no` | Admin, Accountant | Preview next sequential receipt number |

### Certificates (`backend/routes/certificateRoutes.js`)
| Method | Endpoint | Access / Roles | Description |
|---|---|---|---|
| `GET` | `/api/certificates/next-ref` | Admin, Staff | Generate next sequential certificate reference number (`HMYMES/BONA-YYYY-###`) |
| `POST` | `/api/certificates/issue` | Admin, Staff | Store certificate issuance record in database |
| `GET` | `/api/certificates/history` | Admin, Staff | Retrieve log of issued certificates with student demographics |

### Marks & Examinations (`backend/routes/marksRoutes.js`)
| Method | Endpoint | Access / Roles | Description |
|---|---|---|---|
| `GET` | `/api/examinations` | Admin, Staff | List examinations by standard and academic year (alias: `/api/exams`) |
| `POST` | `/api/examinations` | Admin, Staff | Create new examination term |
| `GET` | `/api/subjects` | Admin, Staff | List subjects registered for standards |
| `POST` | `/api/subjects` | Admin, Staff | Create subject with custom `max_marks` and `passing_marks` |
| `GET` | `/api/marks` | Admin, Staff | Query marks by examination and class (`exam_marks`) |
| `POST` | `/api/marks/batch` | Admin, Staff | Batch upsert into `exam_marks` and update report summaries |
| `GET` | `/api/marks-grid` | Admin, Staff | Interactive marks grid endpoint (`student_marks`) |
| `POST` | `/api/save-marks` | Admin, Staff | Batch save marks, sync `exam_marks`, and recalculate summaries |

### Excel Exports (`backend/routes/exportRoutes.js`)
| Method | Endpoint | Access / Roles | Description |
|---|---|---|---|
| `GET` | `/api/exports/id-cards` | Admin, Staff | Download styled Excel sheet of student ID records |
| `GET` | `/api/exports/results` | Admin, Staff | Download styled Excel marksheet with subject scores and grades |

### System Health
| Method | Endpoint | Access / Roles | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check returning status and server timestamp |

---

## 6. Engineering Directives for AI Agents

1. **Strict Parameterized Queries:** Always use `pool.query(sql, params)` or `conn.query/execute(sql, params)`. Never concatenate or interpolate user input directly into SQL strings. When filtering with arrays (e.g. `IN (?)`), use `pool.query` as `execute` does not expand arrays in `mysql2`.
2. **Zero Hardcoded Credentials:** Read database credentials, ports, and encryption keys from `process.env`. Never commit keys to source files.
3. **Async Error Forwarding:** All Express route handlers must catch exceptions and delegate them to `next(err)` to ensure centralized handling by the global error middleware.
4. **Connection Release Pattern:** Always ensure transactional connections are released in a `finally` block:
   ```javascript
   const conn = await pool.getConnection();
   try {
     await conn.beginTransaction();
     // ... database operations ...
     await conn.commit();
   } catch (err) {
     if (conn) {
       try { await conn.rollback(); } catch (_) {}
     }
     next(err);
   } finally {
     if (conn) conn.release();
   }
   ```
5. **Preserve Single Source of Truth for Printing:**
   - Fee receipts **must** be rendered through `frontend/src/components/utils/printReceipt.js`.
   - Bonafide and Character certificates use the hidden iframe pattern in `CertificateHub.jsx`.
   - Never open external popups with `window.open` for standard documents to avoid browser popup blocks.
6. **Academic Year Format Invariant:** Academic years must always conform to `YYYY-YYYY` (e.g., `'2026-2027'`).
7. **Scoped Reconnaissance Before Edits:** Do not modify `collectFeePayment` or `voidReceiptEntry` unless the assignment is explicitly focused on fee transaction logic.

---

## 7. Known Gaps & System Notes

### Known Gaps (Read-Only Review)
| # | Issue | File | Line(s) | Description |
|---|---|---|---|---|
| 1 | **Role-Based Authentication Active** | `backend/server.js` | 1–64 | Global JWT authentication (`authenticateToken`) and role-based guards (`requireRole`) are active across all modules (`authRoutes`, `studentRoutes`, `feeRoutes`, `certificateRoutes`, `marksRoutes`, `exportRoutes`, `uploadRoutes`). Only `/api/health` and `/api/auth/login` remain public. |
| 2 | **Development SSL Setting** | `backend/config/db.js` | 13–16 | In non-production environments (`NODE_ENV !== 'production'`), `ssl` defaults to `false`. Requires care when pointing local dev to remote cloud databases (e.g., Aiven). |
| 3 | **Error Message Detail in Development** | `backend/server.js` | 49–56 | Global error handler returns `err.message` when `NODE_ENV !== 'production'`, which can expose internal SQL errors in testing environments. |

### System Notes
- **Unified Grading:** Backend grading logic is centralized in [`backend/utils/grading.js`](file:///D:/Projects/Islamiya/backend/utils/grading.js) and imported by `marksRoutes.js` and `exportRoutes.js`. Frontend uses matching logic in [`frontend/src/utils/grading.js`](file:///D:/Projects/Islamiya/frontend/src/utils/grading.js).
- **AES Key Length Validation:** `backend/routes/studentRoutes.js` validates that `ENCRYPTION_KEY` is at least 32 characters (exiting on failure) and issues a warning if it exceeds 32 characters (since only the first 32 characters are sliced).
- **Receipt Collision Protection:** `collectFeePayment` implements a 3-attempt retry loop on MySQL duplicate entry error (`1062` / `ER_DUP_ENTRY`) to safeguard against race conditions on sequence generation.
- **Cron Year Scoping:** `cronService.js` scopes late-fee calculations strictly to active students enrolled in the current academic year (`2026-2027`).
- **Axios Configuration:** `frontend/src/api.js` sets a 15,000ms timeout with default JSON headers, without global interceptors.
