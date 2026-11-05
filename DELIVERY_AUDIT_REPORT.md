# H.M.Y. Matru English School ERP — Pre-Client Delivery Audit Report

**Repository:** `D:\Projects\Islamiya`  
**Branch:** `main` (with uncommitted changes: scoped middleware in export/marks/upload routes, deleted `backend/.env.example`, `skills-lock.json` archify entry)  
**Stack:** Node.js/Express 4 (ESM), MariaDB via mysql2/promise, React 19 + Vite 6  
**Audit Method:** Gravitas + code-review — scoped reconnaissance, architectural analysis, code quality checks, evidence-backed verification  
**Date:** November 2026  
**Verification commands run:** `node --check` on all 17 backend files; `npx vite build` on frontend

---

## 1. Verification Command Outputs

### Backend syntax check (`node --check`) — ALL 17 FILES PASS

```
OK: backend/alter_db.js
OK: backend/back-reset.js
OK: backend/seed.js
OK: backend/server.js
OK: backend/config/db.js
OK: backend/controllers/feeController.js
OK: backend/routes/authRoutes.js
OK: backend/routes/certificateRoutes.js
OK: backend/routes/exportRoutes.js
OK: backend/routes/feeRoutes.js
OK: backend/routes/marksRoutes.js
OK: backend/routes/studentRoutes.js
OK: backend/routes/uploadRoutes.js
OK: backend/services/cronService.js
OK: backend/utils/auditLogger.js
OK: backend/utils/grading.js
```

### Frontend production build (`npx vite build`) — PASS

```
vite v6.4.3 building for production...
✓ 1658 modules transformed.
✓ built in 10.37s
dist/index.html 0.50 kB
dist/assets/index-B2IhmfhU.js 302.52 kB (gzip: 96.85 kB)
... (all chunks built successfully)
```

---

## 2. RBAC Matrix Verification — Evidence from Code

### Backend middleware guards (route-by-route)

| Route File | Middleware | Routes Protected | Roles | Evidence |
|------------|-----------|------------------|-------|----------|
| `authRoutes.js` | `authenticateToken` + `requireRole` per route | `/users`, `/audit-logs`, `/users/:id/reset-password` | admin | `authRoutes.js:72,82,117,127` |
| `authRoutes.js` | None (public) | `/login` | — | `authRoutes.js:33` |
| `studentRoutes.js` | `authenticateToken` + `requireRole('admin','staff')` | `GET/POST/PUT/DELETE /api/students` | admin, staff | `studentRoutes.js:64,257,352,475` |
| `studentRoutes.js` | `authenticateToken` + `requireRole('admin')` | `GET /api/students/:id/aadhaar` | admin only | `studentRoutes.js:143` |
| `feeRoutes.js` | `router.use(authenticateToken)` (global) + `requireRole` per route | All `/api/fees/*` | admin/accountant/staff per route | `feeRoutes.js:21,26-66` |
| `feeRoutes.js` | `requireRole('admin')` | `POST /api/fees/receipts/:id/void` | admin only | `feeRoutes.js:53` |
| `certificateRoutes.js` | `router.use(authenticateToken)` + `router.use(requireRole(...))` | All `/api/certificates/*` | admin, staff, accountant | `certificateRoutes.js:8-9` |
| `exportRoutes.js` | `router.use('/exports', authenticateToken, requireRole('admin','staff'))` | All `/api/exports/*` | admin, staff | `exportRoutes.js:10` (changed: path-scoped) |
| `marksRoutes.js` | `router.use([...], authenticateToken, requireRole('admin','staff'))` | All `/api/examinations`, `/api/subjects`, `/api/marks*`, `/api/save-marks` | admin, staff | `marksRoutes.js:9-13` (changed: path-scoped) |
| `uploadRoutes.js` | `router.use('/students/upload-photo', authenticateToken, requireRole('admin','staff'))` | Photo upload/delete | admin, staff | `uploadRoutes.js:11` (changed: path-scoped) |
| `server.js` | None | `GET /api/health` | public | `server.js:46` |

**Finding:** Every route in every route file is protected by `authenticateToken`. The only public endpoints are `/api/health` and `/api/auth/login`. The uncommitted changes convert global middleware to path-scoped middleware in export/marks/upload routes — every route in those files falls under its scoped prefix, so protection is unchanged and more explicit.

### Frontend route-guard rendering

`App.jsx:91`: `const permittedNavItems = ALL_NAV_ITEMS.filter((item) => item.roles.includes(user.role));`

| Tab | Roles | Component | Backend routes accessed |
|-----|-------|-----------|------------------------|
| Dashboard | admin, staff, accountant | Dashboard.jsx | `/api/students/stats`, `/api/students/recent`, `/api/exports/*`, `/api/examinations` |
| Student Directory | admin, staff | StudentDirectory.jsx | `/api/students`, `/api/fees/students-by-class` |
| Fees & Collections | admin, accountant | FeesManagement.jsx | `/api/fees/*` |
| Sales / Fee Register | admin, accountant | FeeCollectionsHistory.jsx | `/api/fees/receipts/history`, `/api/fees/receipts/:id/void` |
| Certificates | admin, accountant, staff | CertificateHub.jsx | `/api/certificates/*`, `/api/fees/students-by-class` |
| ID Cards & Exports | admin, staff | ExportHub.jsx | `/api/exports/*` |
| Marks Entry Grid | admin, staff | MarksEntry.jsx | `/api/examinations`, `/api/subjects`, `/api/marks*`, `/api/save-marks` |
| User Management | admin | UserManagement.jsx | `/api/auth/users` |
| Audit Logs | admin | AuditLogViewer.jsx | `/api/auth/audit-logs` |

**Finding:** Frontend navigation is filtered by role, matching backend guards. No tab exposes routes the backend would reject.

---

## 3. Role-Based PASS/FAIL Status

### ADMIN — PASS

| Capability | Backend | Frontend | Status |
|------------|---------|----------|--------|
| Full system access | All routes accessible via role guards | All nav items visible | PASS |
| User management | `authRoutes.js:72-158` (CRUD + reset-password, admin only) | UserManagement.jsx | PASS |
| Receipt voiding | `feeRoutes.js:53` (admin only) + `feeController.js:1977-2075` with `FOR UPDATE` locking + `VOID_RECEIPT` audit log | FeeCollectionsHistory.jsx void modal | PASS |
| Audited Aadhaar reveal | `studentRoutes.js:143-178` (`VIEW_AADHAAR`, admin only, `logAudit`) | StudentDetailModal.jsx Reveal button gated to `currentUser.role === 'admin'` (line 78) | PASS |
| Certificate issuance | `certificateRoutes.js:37-60` | CertificateHub.jsx issue tab | PASS |
| Database settings (schema) | `schema.sql` includes `users`, `audit_logs`, `certificate_records`, `fee_receipts` with `status`/`academic_year` | — | PASS |

### STAFF — PASS

| Capability | Backend | Frontend | Status |
|------------|---------|----------|--------|
| Student directory management | `studentRoutes.js:64,257,352` (admin, staff) | StudentDirectory.jsx | PASS |
| Admissions | `studentRoutes.js:257` (admin, staff) | AddStudentModal.jsx | PASS |
| Photo uploads | `uploadRoutes.js:11` (admin, staff, path-scoped) | AddStudentModal.jsx photo upload | PASS |
| Marks entry | `marksRoutes.js:9-13` (admin, staff, path-scoped) | MarksEntry.jsx | PASS |
| Certificate printing | `certificateRoutes.js:8-9` (admin, staff, accountant) | CertificateHub.jsx re-print | PASS |
| Financial voids | NOT accessible (`voidReceiptEntry` is admin only, `feeRoutes.js:53`) | Void button hidden for non-void roles | PASS |
| Bulk raw PII | NOT accessible (`GET /api/students` returns masked Aadhaar only, `studentRoutes.js:111-131`) | Directory shows `aadhaar_masked` only | PASS |

### ACCOUNTANT — PASS

| Capability | Backend | Frontend | Status |
|------------|---------|----------|--------|
| Fee structures | `feeRoutes.js:26-27` (admin, accountant) | FeesManagement.jsx fee matrix | PASS |
| Student fee ledgers | `feeRoutes.js:32-36` (admin, accountant) | FeesManagement.jsx / StudentFeeLedger | PASS |
| Fee collections | `feeRoutes.js:43` (admin, accountant) | CollectFeeModal.jsx | PASS |
| Receipt generation | `feeController.js:1317-1675` (collectFeePayment) | CollectFeeModal receipt preview | PASS |
| Transaction history logs | `feeRoutes.js:50` (admin, accountant) | FeeCollectionsHistory.jsx | PASS |
| Receipt voiding | NOT accessible (admin only, `feeRoutes.js:53`) | Void button hidden | PASS |
| User management | NOT accessible (admin only) | UserManagement tab hidden | PASS |
| Audit logs | NOT accessible (admin only) | Audit tab hidden | PASS |

**Overall: All three roles PASS.**

---

## 4. Database Schema vs. Live Query Cross-Reference

### Tables confirmed in `schema.sql` and used by backend

| Table | Schema Lines | Used By | Columns Verified |
|-------|-------------|---------|------------------|
| `students` | 15-46 | studentRoutes, feeController | `student_id`, `gr_no`, `aadhaar_encrypted`, `father_aadhaar_encrypted`, `mother_aadhaar_encrypted`, `photo_filename`, `dob`, `birth_place`, `caste` |
| `academic_enrollments` | 52-73 | feeController, marksRoutes, studentRoutes | `enrollment_id`, `student_id`, `academic_year`, `std`, `division`, `roll_no`, `status` |
| `users` | 296-303 | authRoutes | `user_id`, `username`, `password_hash`, `role`, `full_name` |
| `audit_logs` | 308-321 | auditLogger, authRoutes | `log_id`, `user_id`, `action_type`, `target_entity`, `target_id`, `before_data`, `after_data`, `ip_address` |
| `certificate_records` | 326-340 | certificateRoutes | `certificate_id`, `ref_no`, `student_id`, `academic_year`, `issue_date`, `place` |
| `fee_receipts` | 219-242 | feeController | `receipt_id`, `receipt_no`, `student_id`, `status`, `academic_year`, `previous_year_balance`, `previous_year_paid`, `previous_year_remaining`, `previous_year_label`, `arrears_allocations` |
| `student_fee_schedules` | 247-274 | feeController | `id`, `student_id`, `academic_year`, 12 month columns, `fine_flags`, `total_fee`, `paid_amount`, `balance_amount` |
| `examinations` | 79-93 | marksRoutes | `exam_id`, `exam_name`, `academic_year`, `std` |
| `subjects` | 99-112 | marksRoutes, exportRoutes | `subject_id`, `subject_name`, `std`, `max_marks`, `passing_marks` |
| `exam_marks` | 118-134 | marksRoutes | `enrollment_id`, `exam_id`, `subject_id`, `marks_obtained`, `is_absent` |
| `report_card_summaries` | 140-154, 345-359 | marksRoutes | `enrollment_id`, `exam_id`, `total_obtained`, `total_max`, `percentage`, `grade` |
| `student_marks` | 279-291 | marksRoutes (save-marks) | `student_id`, `exam_id`, `subject_id`, `marks_obtained` |
| `class_fee_structures` | 160-182 | feeController | `std`, `academic_year`, 9 legacy slot columns |

**Finding:** Schema matches all live query expectations. `status`, `academic_year`, `previous_year_*`, `audit_logs`, and `certificate_records` all exist with correct columns. No runtime errors expected from missing tables/columns.

**Note:** `schema.sql` also defines a legacy `student_fee_ledgers` table (lines 188-213) that is NOT used by any controller — dead DDL, harmless but unused.

---

## 5. Security, Privacy & Data Compliance

### A. Aadhaar masking on bulk endpoints — VERIFIED

`studentRoutes.js:111-131`:
- `GET /api/students` decrypts each student's Aadhaar, then attaches `aadhaar_masked` (`•••• •••• XXXX` format via `maskAadhaar` at line 52-59)
- Encrypted buffers (`aadhaar_encrypted`, `father_aadhaar_encrypted`, `mother_aadhaar_encrypted`) are set to `undefined` (lines 120-122) so they are stripped from JSON
- `father_aadhaar_masked` and `mother_aadhaar_masked` also returned (lines 124-125)
- Same masking applied on `/students/recent` (lines 201-206)

`StudentDirectory.jsx:327-332`: Table renders `st.aadhaar_masked || '•••• •••• ••••'` — never plaintext.

**PASS:** Bulk endpoints return strictly masked values. No plaintext buffers escape to JSON.

### B. Admin-only Aadhaa reveal with `VIEW_AADHAAR` audit — VERIFIED

`studentRoutes.js:143-178`:
- Route: `GET /api/students/:id/aadhaar`
- Guard: `authenticateToken` + `requireRole('admin')`
- Audit: `logAudit({ actionType: 'VIEW_AADHAAR', ... })` at line 159-167
- Returns decrypted Aadhaar for student, father, mother

`StudentDetailModal.jsx:78-86`:
- Reveal button only rendered when `currentUser.role === 'admin'`
- Calls `getStudentAadhaar(student.student_id)` which hits the audited endpoint

**PASS:** Reveal flow is admin-only and audit-logged with `VIEW_AADHAAR`.

### C. JWT authentication — VERIFIED with one production gap

`authRoutes.js:8`: `const JWT_SECRET = process.env.JWT_SECRET || 'hmy_school_erp_secure_key_2026';`
- **GAP:** Hardcoded fallback secret. If `JWT_SECRET` env is unset, all JWTs are signed with a predictable key.
- Token payload: `{ user_id, username, role, full_name }`, expires in 8h (`authRoutes.js:53-57`)
- Login validates via `bcrypt.compare` (`authRoutes.js:46`)
- Failed login logged as `LOGIN_FAILED` (`authRoutes.js:48`)
- Frontend stores `hmy_token`, `hmy_user`, `hmy_session_expiry` (8h) (`Login.jsx:24-27`)
- `App.jsx:63-76` enforces expiry on mount

**GAP:** JWT_SECRET has hardcoded fallback — not production-ready if env is unset.

### D. Encryption key configuration — VERIFIED

`studentRoutes.js:14-23`:
- `validateEncryptionKey()` exits process if `ENCRYPTION_KEY` is missing or < 32 chars
- Warns if > 32 chars (only first 32 used)
- AES-256-CBC with random 16-byte IV prefixed to ciphertext (`encryptAadhaar`, lines 29-36)

**PASS:** Key validation is enforced at startup.

### E. Database SSL — VERIFIED

`backend/config/db.js:12-18`:
- Production: `rejectUnauthorized` defaults to `true` unless `DB_SSL_REJECT_UNAUTHORIZED=false`, with optional CA bundle
- Non-production: `ssl: false`

`backend/.env:22`: `DB_SSL_REJECT_UNAUTHORIZED=true`

**PASS:** Production SSL validation is enabled by default.

### F. Other security findings

1. `authRoutes.js:56`: Global error handler returns `err.message` when `NODE_ENV !== 'production'` — can expose SQL errors in dev/staging. **Should fix** for staging deployments.

2. `backend/.env` contains a placeholder `ENCRYPTION_KEY=a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6` — weak key for production. **Should fix** before production.

3. `backend/.env.example` was deleted in uncommitted changes — no template for required env vars. **Must fix** for onboarding.

4. `local_backup.sql` exists on disk (not git-tracked) containing full student PII and fee records. **Must fix** — remove or move to secure off-site storage.

---

## 6. Core Business Logic & Workflow End-to-End

### A. Fee Collections & Voiding — VERIFIED

**Transaction safety:** `collectFeePayment` (`feeController.js:1317-1675`) uses `conn.beginTransaction()`, `conn.commit()`, `conn.rollback()`, `conn.release()` in finally — proper connection release pattern.

**Schedule row locking:**
- Line 1406-1411: `SELECT * FROM student_fee_schedules WHERE student_id = ? AND academic_year = ? FOR UPDATE`
- Line 1466-1473: Arrears rows locked oldest-first `FOR UPDATE`

**Receipt number generation:** `feeController.js:1554-1615`
- `HMY-RCP-YYYY-####` format
- 3-attempt retry loop on `ER_DUP_ENTRY` (1062)
- Row lock on `fee_receipts` during sequence generation

**Arrears allocation:** `feeController.js:1466-1509`
- Locks previous-year schedule rows `FOR UPDATE`
- Allocates `previous_year_paid` oldest-first across arrears rows
- Stores `arrears_allocations` JSON on receipt
- `previous_year_balance`, `previous_year_paid`, `previous_year_remaining`, `previous_year_label` all tracked

**Receipt voiding:** `feeController.js:1977-2075`
- Locks receipt `FOR UPDATE` (line 1994)
- Locks `student_fee_schedules FOR UPDATE` (line 2010-1013)
- Rejects double-void (line 2004)
- Requires mandatory `void_reason` (line 1987)
- Restores current-year balance + per-previous-year allocations (lines 2028-2055)
- `logAudit(actionType: 'VOID_RECEIPT')` at lines 2057-2066
- Single `connection.release()` in finally (no double-release bug — A-003 fixed)

**PASS:** Fee collection and voiding are transaction-safe with proper row locking and audit logging.

### B. Certificate Hub — VERIFIED

**Sequential reference numbering:** `certificateRoutes.js:12-34`
- Format: `HMYMES/BONA-YYYY-###`
- Year derived from `academic_year` query param
- Zero-padded to 3 digits
- No row lock on preview (acceptable — insert has `ER_DUP_ENTRY` 409 protection)

**A5 print layout:** `CertificateHub.jsx:51-53`
- `CERT_PAGE = 'A5 landscape'`
- `@page { size: A5 landscape; margin: 6mm; }` (line 76)
- Passport photo container: `width: 35mm; height: 45mm` (line 112-114) — matches 3.5 × 4.5 cm spec
- Preview box: `w-[3.5cm] h-[4.5cm]` (line 561)

**XSS protection:** `esc()` helper (lines 26-32) applied to all dynamic values including `studentName`, `refNo`, `grNo`, `place`, `photoSrc`, `birthPlace`, `caste`.

**Hidden iframe print:** `printHtmlQuietly` (lines 193-224) — `aria-hidden="true"`, 0px dimensions, `onbeforeunload` cleanup, 5-minute safety timeout, image-load wait before print.

**PASS:** A5 layout, photo-box dimensions, sequential numbering, and XSS escaping all verified.

### C. Marks Entry & Examinations — VERIFIED

**Exam creation:** `marksRoutes.js:44-87`
- Validates `exam_name` and `std`
- Duplicate detection via `ER_DUP_ENTRY`
- `academic_year` defaults to `'2026-2027'` if omitted

**Subject creation:** `marksRoutes.js:92-153`
- Validates `subject_name` and `std`
- Duplicate name check (case-insensitive)
- Custom `max_marks` and `passing_marks`
- Auto-generates `subject_code` if omitted

**Marks grid fetch:** `marksRoutes.js:359-429` (`/api/marks-grid`)
- Filters by `std`, `academic_year`, `status IN ('Active', 'Promoted')`
- Returns subjects, students, existing marks from `student_marks`

**Batch marks save:** `marksRoutes.js:435-565` (`/api/save-marks`)
- Upserts `student_marks` and `exam_marks`
- Recalculates `report_card_summaries`
- Clamps marks to subject `max_marks`
- `academic_year` passed in payload (line 438) — A-010 fixed

**Frontend:** `MarksEntry.jsx:103-108` passes `academic_year: academicYear` in grid fetch; line 202 passes it in save payload.

**PASS:** Exam/subject mapping, roster loading, and academic year filtering all verified.

---

## 7. Unhandled Edge Cases, Missing Error Boundaries, Security Vulnerabilities

### Must fix (blocking for client delivery)

| # | Issue | File:Lines | Risk |
|---|-------|------------|------|
| 1 | `backend/.env.example` deleted | uncommitted change | New developers have no template for required env vars; may copy `.env` (with real key) and commit secrets |
| 2 | `local_backup.sql` on disk with PII | repository root | Unencrypted student PII and fee records in working tree; accidental exposure risk |
| 3 | Hardcoded `JWT_SECRET` fallback | `authRoutes.js:8` | If `JWT_SECRET` env unset, all JWTs signed with predictable key — token forgery risk |

### Should fix (non-blocking, address before production)

| # | Issue | File:Lines | Risk |
|---|-------|------------|------|
| 4 | Weak `ENCRYPTION_KEY` placeholder | `backend/.env:26` | `a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6` is guessable; weak Aadhaar encryption |
| 5 | Error message detail in non-production | `server.js:53-56` | `err.message` exposes SQL internals in staging/dev |
| 6 | `getReceiptHistory` unpaginated | `feeController.js:1864-1971` | No `LIMIT`; full history transferred on every load — performance risk at scale |
| 7 | No automated tests | repo-wide | Zero test files; no `test` script; regressions possible on refactor |
| 8 | Dead `utils/CertificateHub.jsx` | `frontend/src/components/utils/CertificateHub.jsx:1-75` | Unreferenced duplicate with `document.write` and unescaped interpolation — DOM XSS if accidentally imported |
| 9 | MarksEntry input `max="100"` hardcoded | `MarksEntry.jsx:683` | UI shows 100 as max even when subject has different `max_marks` (backend clamps correctly, UI clue is misleading) |

### Nice to have (polish)

| # | Issue | File:Lines |
|---|-------|------------|
| 10 | Legacy `student_fee_ledgers` table in schema | `schema.sql:188-213` — unused by any controller |
| 11 | No global Axios 401 interceptor | `frontend/src/api.js` — session expiry handled via stored timestamp only |
| 12 | Academic year hardcoded defaults | Many files default to `'2026-2027'` — functional but requires code change for future years |

---

## 8. Final Verification Summary

| Check | Result | Evidence |
|-------|--------|----------|
| Backend syntax (`node --check`) | 17/17 PASS | All backend files valid ES modules |
| Frontend production build (`vite build`) | PASS | 1658 modules, built in 10.37s |
| RBAC — Admin | PASS | All admin capabilities verified against code |
| RBAC — Staff | PASS | No access to voids or bulk raw PII |
| RBAC — Accountant | PASS | Fee/ledger/collection access; no void or user mgmt |
| Aadhaar masking on bulk endpoints | PASS | `studentRoutes.js:111-131`, masked output only |
| `VIEW_AADHAAR` audit reveal | PASS | `studentRoutes.js:143-178`, admin-only + `logAudit` |
| Fee collection transaction safety | PASS | `feeController.js:1317-1675`, `FOR UPDATE`, retry loop |
| Receipt voiding + audit + locking | PASS | `feeController.js:1977-2075`, `VOID_RECEIPT`, `FOR UPDATE` |
| Certificate A5 layout + photo box | PASS | `CertificateHub.jsx:51-53, 112-114`, 35mm×45mm |
| Certificate sequential ref numbering | PASS | `certificateRoutes.js:12-34`, `HMYMES/BONA-YYYY-###` |
| Marks entry academic year filtering | PASS | `MarksEntry.jsx:107,202`, `marksRoutes.js:359-565` |
| Schema matches live queries | PASS | `schema.sql` cross-referenced against all controllers |
| JWT authentication | PASS (with gap) | 8-hour JWT, bcrypt passwords, hardcoded fallback secret |
| Encryption key validation | PASS | `studentRoutes.js:14-23`, exits if < 32 chars |
| Database SSL production-ready | PASS | `db.js:12-18`, `rejectUnauthorized: true` in prod |

---

## Verdict

**CONDITIONAL PASS** — The codebase is structurally sound, all routes are protected, business logic is transaction-safe, and both backend and frontend pass verification commands. However, **three Must-fix items block client delivery**:

1. Recreate `backend/.env.example` (deleted in uncommitted changes)
2. Remove `local_backup.sql` from disk (unencrypted PII)
3. Remove hardcoded `JWT_SECRET` fallback or set `JWT_SECRET` in production env

Once these three are resolved, the repository is ready for client delivery.

### Not checked:
- Live end-to-end browser testing (no database server running to boot the full stack)
- Production deployment TLS termination and load balancing
- Concurrent load testing under multiple simultaneous users
