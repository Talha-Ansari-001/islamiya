# RBAC & End-to-End Workflow Audit Report — H.M.Y. Matru English School ERP

**RBAC Audit Date:** Sat Nov 07 2026  
**E2E Workflow QA Date:** Wed Dec 02 2026  
**Fix Verification Date:** Mon Dec 14 2026 — local build against an isolated MySQL 8 database  
**Full Section QA Date:** Tue Dec 15 2026 — local build against a fresh isolated MySQL 8 database  
**Tool:** Playwright CLI (`microsoft/playwright-cli`) + static code analysis  
**Production Frontend:** https://hmy-school.vercel.app/  
**Production Backend:** https://islamiya.onrender.com/api/

---

## Executive Summary

| Test | Result |
|------|--------|
| Frontend loads | ✅ PASS |
| Accountant login (`ibrahim`/`ibrahim`) | ✅ PASS |
| Session cookie (`hmy_token`) set | ✅ PASS |
| Cookie attributes (HttpOnly, Secure, SameSite=None) | ✅ PASS |
| Admin dashboard loads without 401 errors | ✅ PASS |
| Accountant accessible modules | 4 of 9 working |
| Unauthenticated access blocked | ✅ PASS (401 on all protected endpoints) |
| Files containing `staff` role references | 14 files |
| Files modified for 'staff' → 'Principal' display remap | 2 files (frontend only) |
| E2E business workflows (admin, 2026-12-02) | ✅ 8 PASS / 1 PARTIAL |
| Audit coverage — fee collection & certificate issuance | ❌ Not logged |
| Audit client IP | ❌ Always `::1` in production |

**Overall Verdict (as of 2026-11-07): ✅ FUNCTIONAL WITH RBAC GAPS**

The application functions correctly for authenticated users, but there are role-based access control gaps:
- **ID Cards & Exports**: Accountant can see the module button but downloading ID Cards returns HTTP 403
- **Results Excel**: Returns HTTP 403 for accountant
- **User Management, Audit Logs, Marks Entry Grid**: Buttons visible on initial login but disappear after navigation (frontend issue); API-level access not confirmed

The 2026-12-02 E2E run (section 11) confirmed the core admin workflows — admission, fees, certificates, and exports — work end to end. Remaining issues: fee collection and certificate issuance are not audited, audit IPs are always `::1`, and login timeouts show a misleading bad-credentials message.

### Fix Verification — 2026-12-14

The issues above were re-checked against the current working tree and a local runtime (isolated MySQL 8 seeded from `local_backup.sql`, Vite on `:5173`, API on `:5000`, Chromium via Playwright CLI). Full detail in **Section 12**.

| Area | Status (working tree) |
|------|-----------------------|
| Principal UI remap preserved (`staff` internally) | ✅ FIXED |
| Fee / certificate audit entries, no Aadhaar, middle name | ✅ FIXED |
| Client IP behind proxy (`trust proxy`) | ⚠️ PARTIAL — XFF spoofing still open |
| Login timeout / network / 401 messaging, 30 s retry | ✅ FIXED |
| Expired-session redirect | ✅ FIXED |
| Accountant RBAC consistency + sidebar persistence | ✅ FIXED |
| Student archive workflow for 409 conflicts | ✅ FIXED |
| Favicon `/vite.svg` 404 | ✅ FIXED locally (file untracked) |
| Student photo render + initials fallback | ✅ FIXED |
| Build / syntax checks | ✅ PASS |
| Lint / typecheck / automated tests | ⚠️ Not configured |
| Production deployment of these fixes | ⚠️ UNVERIFIED — changes are uncommitted |

**Overall Verdict (2026-12-14): ✅ ALL REPORTED ISSUES FIXED IN THE WORKING TREE EXCEPT AUDIT-IP HARDENING — ⚠️ NOT YET COMMITTED OR DEPLOYED.**

### Latest Full QA Verification — 2026-12-15

A fresh, section-by-section pass was run against the current working tree and a new throwaway MySQL 8 database seeded from `local_backup.sql`. Each module was exercised separately, with UI, network status and database state checked. Production was not retested because the fixes remain uncommitted. Full standalone client report: `FINAL_QA_REPORT_2026-12-15.md`; detailed evidence is in **Section 13** below.

| Section | Status (working tree) |
|---------|-----------------------|
| 1. Authentication, session & role display | ✅ PASS |
| 2. Dashboard | ✅ PASS |
| 3. Student Directory | ⚠️ PARTIAL — student edit shifts DOB back one day |
| 4. Fees Collection | ✅ PASS |
| 5. Sales / Fee Register | ✅ PASS |
| 6. Certificates | ⚠️ PARTIAL — issued log/reprint date is one day early |
| 7. ID Cards & Exports | ✅ PASS |
| 8. Marks Entry Grid | ⚠️ PARTIAL — grade badge shows C for all non-F grades |
| 9. User Management & Audit Logs | ⚠️ PARTIAL — audit IP still spoofable via XFF |

**Overall Verdict (2026-12-15): ⚠️ NOT READY FOR FINAL HANDOVER — 3 blocking defects open.**

Core flows pass: all three roles log in correctly, dashboard year switching works, student create/photo/archive/delete works, fee collection and voiding reconcile the ledger, certificate issuance and serials work, both XLSX exports download with correct permissions, marks persist, and users/audit entries are created without raw Aadhaar. The blocking issues are date and grade-display defects, not failures of the main workflows.

---

## 1. Authentication & Cookie Verification

### 1.1 Login Flow

| Step | Result | Details |
|------|--------|---------|
| Navigate to https://hmy-school.vercel.app/ | ✅ PASS | Login page renders correctly |
| Fill username: `ibrahim` | ✅ PASS | Value accepted |
| Fill password: `ibrahim` | ✅ PASS | Value accepted |
| Click "Sign In" | ✅ PASS | Redirected to dashboard |
| Dashboard loads | ✅ PASS | Displays "Accountant" role, 120 students |

### 1.2 Session Cookie Verification

| Check | Result | Details |
|-------|--------|---------|
| `hmy_token` cookie present | ✅ PASS | Cookie set with JWT token |
| Cookie domain | ✅ PASS | `islamiya.onrender.com` |
| Cookie path | ✅ PASS | `/` |
| Cookie `HttpOnly` | ✅ PASS | Prevents XSS theft via document.cookie |
| Cookie `Secure` | ✅ PASS | Only sent over HTTPS |
| Cookie `SameSite=None` | ✅ PASS | Enables cross-origin requests (Vercel → Render) |

### 1.3 Dashboard Load After Login

| Check | Result | Details |
|-------|--------|---------|
| Redirect to dashboard | ✅ PASS | Page URL: `https://hmy-school.vercel.app/` |
| User role displayed | ✅ PASS | Displays "accountant" for ibrahim |
| Username displayed | ✅ PASS | "Ibrahim Ansari" |
| Academic year selector | ✅ PASS | Options: 2024–2025, 2025–2026, 2026–2027, 2027–2028 |
| Dashboard metrics | ✅ PASS | 120 students, 12 classes, 120 ID cards, 100% Aadhaar encryption |
| Console errors | ⚠️ 1 minor | `404` for `/vite.svg` (missing favicon — cosmetic only) |
| API errors (401/500) | ✅ None | All API calls return 200 |

---

## 2. Module Workflow Verification (Accountant Role)

All 9 sidebar buttons were visible immediately after login. After navigating between modules, some buttons disappear from the sidebar (frontend behavior). Results below reflect what was successfully tested:

| # | Module | Status | Details |
|---|--------|--------|---------|
| 1 | **Dashboard** | ✅ PASS | 120 active students, 12 classes, ₹1,04,550 net dues, 68% collection rate, 100% Aadhaar encryption |
| 2 | **Student Directory** | ✅ PASS | 120 students listed, masked Aadhaar (`•••• •••• 0076`), per-row View/Edit/Delete actions visible |
| 3 | **Fees & Collections** | ✅ PASS | Per-student ledger with 12-month fee slots, ₹1,04,550 net dues, 68% collection rate, Collect Fee modal renders |
| 4 | **Sales / Fee Register** | ✅ PASS | ₹92,450 collected, 47 active transactions, 1 VOIDED receipt, Re-Print/Void actions per row |
| 5 | **Certificates** | ✅ PASS | 15 certificates issued, Bonafide & Character A5 format, auto serial ref (`HMYMES/BONA-2026-016`), student selection, print preview |
| 6 | **ID Cards & Exports** | ❌ FAIL | Module loads but `GET /api/exports/id-cards` returns HTTP 403 (Forbidden) |
| 7 | **Marks Entry Grid** | ⚠️ UNVERIFIED | Button visible on initial login but not accessible after navigating to other modules (sidebar buttons change dynamically) |
| 8 | **User Management** | ⚠️ UNVERIFIED | Button visible on initial login but not accessible after navigating to other modules |
| 9 | **Audit Logs** | ⚠️ UNVERIFIED | Button visible on initial login but not accessible after navigating to other modules |

---

## 3. Security & Role Boundary Checks

### 3.1 Unauthenticated Access

| Test | Result | Details |
|------|--------|---------|
| Logout | ✅ PASS | `POST /api/auth/logout` returns HTTP 200 |
| Protected endpoints without session | ✅ PASS | All return HTTP 401 |
| Dashboard without session | ⚠️ PARTIAL | Page loads but metrics show 0 and error banner "Failed to load dashboard metrics" — no redirect to login |

### 3.2 Role-Based Access Control

| Role | Dashboard | Student Directory | Fees & Collections | Sales/Fee Register | Certificates | ID Cards Export | Marks Entry Grid | User Management | Audit Logs |
|------|-----------|-------------------|-------------------|-------------------|-------------|----------------|-----------------|---------------|------------|
| **Admin** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Accountant** | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ (403) | ⚠️ | ⚠️ | ⚠️ |
| **Staff** | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ⚠️ |

**RBAC Issues Identified:**

1. **ID Cards Export returns 403 for Accountant** — The accountant can see the "ID Cards & Exports" button in the sidebar, but clicking "Download ID Cards Excel" triggers `GET /api/exports/id-cards` which returns HTTP 403. This indicates the backend does not authorize accountant role for ID card exports, despite the UI showing the button.

2. **Results Export returns 403 for Accountant** — Same issue as above for exam results export (`GET /api/examinations` returns 403).

3. **Sidebar buttons disappear after navigation** — When navigating between modules, some sidebar buttons disappear (Marks Entry Grid, User Management, Audit Logs disappear after visiting other modules). This is a frontend state management issue that could confuse users about module availability.

4. **No automatic redirect on session expiry** — After logging out, accessing the dashboard shows degraded content (0 metrics) with an error banner instead of redirecting to login.

---

## 5. Console Errors & Network Anomalies

| # | URL | Method | Status | Type | Severity |
|---|-----|--------|--------|------|----------|
| 1 | `https://hmy-school.vercel.app/vite.svg` | GET | 404 | Missing favicon resource | Low — cosmetic |
| 2 | `https://islamiya.onrender.com/api/exports/id-cards` | GET | 403 | Forbidden for accountant | **High — RBAC violation** |
| 3 | `https://islamiya.onrender.com/api/examinations` | GET | 403 | Forbidden for accountant | **High — RBAC violation** |

---

## 6. Screenshot Evidence

A screenshot of the failed login state (from prior testing before env var fix) was captured:
- **File:** `.playwright-cli/page-2026-11-06T19-29-09-724Z.png`
- **State:** Login page with "Internal server error" message (before env var fix)

During this RBAC audit, the production app was fully operational with admin access. No additional screenshots of failures were captured since all admin modules loaded successfully.

---

## 7. Comparison: Admin vs Accountant vs Staff

| Module | Admin | Accountant | Staff |
|--------|-------|------------|-------|
| Dashboard | ✅ Full access | ✅ Full access | ⚠️ Untested |
| Student Directory | ✅ Full access | ✅ Read access | ⚠️ Untested |
| Fees & Collections | ✅ Full access | ✅ Full access | ⚠️ Untested |
| Sales/Fee Register | ✅ Full access | ✅ Full access | ⚠️ Untested |
| Certificates | ✅ Full access | ✅ Full access | ⚠️ Untested |
| ID Cards Export | ✅ Full access | ❌ 403 Forbidden | ⚠️ Untested |
| Results Export | ✅ Full access | ❌ 403 Forbidden | ⚠️ Untested |
| Marks Entry Grid | ✅ Full access | ⚠️ Button visible but not accessible after navigation | ⚠️ Untested |
| User Management | ✅ Full access | ⚠️ Button visible but not accessible after navigation | ⚠️ Untested |
| Audit Logs | ✅ Full access | ⚠️ Button visible but not accessible after navigation | ⚠️ Untested |

---

## 8. Frontend 'staff' → 'Principal' Display Remap (Completed)

The following frontend files were modified to display "Principal" instead of "staff" in the UI, while **keeping all internal `role` values as `'staff'`** so backend authorization continues to work unchanged:

### `frontend/src/App.jsx` — 5 edits
| Line | Change |
|------|--------|
| 105 | Mobile header: `{user.role === 'staff' ? 'Principal' : user.role} Portal` |
| 129 | Sidebar header: `{user.role === 'staff' ? 'Principal' : user.role} Portal` |
| 143 | Modules heading: `Modules ({user.role === 'staff' ? 'Principal' : user.role})` |
| 177 | Sidebar footer: `Role: {user.role === 'staff' ? 'Principal' : user.role}` |
| 224 | Main header badge: `{user.role === 'staff' ? 'Principal' : user.role}` |

**Unchanged:** `ALL_NAV_ITEMS` `roles` arrays (lines 31–37) still contain `'staff'`; admin-only checks on lines 247–248 (`user.role === 'admin'`) unchanged.

### `frontend/src/components/UserManagement.jsx` — 3 edits
| Line | Change |
|------|--------|
| 6 | ROLES array: `{ value: 'staff', label: 'Principal (Directory, Exports, Marks, Certificates)' }` — label changed, value stays `'staff'` |
| 178 | `<option value="staff">Principal</option>` — label changed, value stays `'staff'` |
| 237 | Badge display: `{u.role === 'staff' ? 'Principal' : u.role}` |

### Backend Files — ZERO changes
| File | Status |
|------|--------|
| `backend/routes/authRoutes.js` | `requireRole('admin', 'staff')` unchanged |
| `backend/routes/studentRoutes.js` | `requireRole('admin', 'staff')` unchanged (3 occurrences) |
| `backend/routes/marksRoutes.js` | `requireRole('admin', 'staff')` unchanged |
| `backend/routes/feeRoutes.js` | `requireRole('admin', 'accountant', 'staff')` unchanged |
| `backend/routes/uploadRoutes.js` | `requireRole('admin', 'staff')` unchanged (2 occurrences) |
| `backend/routes/certificateRoutes.js` | `requireRole('admin', 'staff', 'accountant')` unchanged |
| `backend/routes/exportRoutes.js` | `requireRole('admin', 'staff')` unchanged |

### Database Schema — Zero changes
| File | Status |
|------|--------|
| `schema.sql` | `role ENUM('admin', 'staff', 'accountant') NOT NULL DEFAULT 'staff'` unchanged |

---

## 9. Complete File Inventory — Every File Referencing `staff`

### Frontend (7 files)

| File | References `staff`? | Modified? |
|------|---------------------|-----------|
| `frontend/src/App.jsx` | Yes — 5 display locations | ✅ Yes — display only |
| `frontend/src/components/UserManagement.jsx` | Yes — 4 locations | ✅ Yes — label/display only |
| `frontend/src/components/Login.jsx` | Yes — stores user object | ❌ No |
| `frontend/src/components/EditStudentModal.jsx` | Yes — admin check only | ❌ No |
| `frontend/src/components/StudentDetailModal.jsx` | Yes — admin check only | ❌ No |

### Backend (8 files)

| File | References `staff`? | Modified? |
|------|---------------------|-----------|
| `backend/routes/authRoutes.js` | Yes — `requireRole('admin', 'staff')`, JWT payload | ❌ No |
| `backend/routes/studentRoutes.js` | Yes — 3 occurrences | ❌ No |
| `backend/routes/marksRoutes.js` | Yes — 1 occurrence | ❌ No |
| `backend/routes/feeRoutes.js` | Yes — 1 occurrence | ❌ No |
| `backend/routes/uploadRoutes.js` | Yes — 2 occurrences | ❌ No |
| `backend/routes/certificateRoutes.js` | Yes — 1 occurrence | ❌ No |
| `backend/routes/exportRoutes.js` | Yes — 1 occurrence | ❌ No |

### Database Schema (1 file)

| File | References `staff`? | Modified? |
|------|---------------------|-----------|
| `schema.sql` | Yes — `ENUM('admin', 'staff', 'accountant')` | ❌ No |

**Total: 15 files** contain `'staff'` references. **2 files** were modified (frontend display only). **13 files** remain unchanged — all backend authorization, database schema, and JWT payload still use `'staff'`.

---

## 10. Recommendations

> **Update 2026-12-15:** this list is historical. The current prioritized handover list is in **Section 13.6**; the 2026-11-07 RBAC items below remain open unless marked fixed in Sections 12 or 13.

1. **Fix `/api/exports/id-cards` authorization** — Allow accountant role to download ID cards, or remove the button from accountant sidebar
2. **Fix `/api/examinations` authorization** — Allow accountant role to access exam data, or remove the button from accountant sidebar
3. **Seed an accountant user** — Create an accountant account for production use and complete RBAC testing
4. **Add frontend route guards** — Redirect to login when session expires (401 responses)
5. **Fix sidebar button persistence** — Buttons should not disappear after navigating between modules
6. **Add automated RBAC tests** — Test all role/module combinations in CI/CD
7. **Plan role rename** — If renaming `'staff'` to `'Principal'` in the database, update all 14 remaining backend/frontend files plus `schema.sql` and existing database rows

---

## 11. End-to-End Business Workflow QA — 2026-12-02 (Admin)

**Scope:** Live production run as `admin` covering authentication, admission with photo, fee collection, certificate issuance, exports, and audit logs. Full standalone report: `E2E-QA-REPORT.md`.

### 11.1 Workflow Results

| # | Workflow | Result | Evidence |
|---|----------|--------|----------|
| 1 | Authentication & session persistence | ✅ PASS* | `POST /api/auth/login` 200 on retry; `hmy_token` cookie; survived reload and module navigation |
| 2 | Student admission + profile photo | ✅ PASS | Photo upload 201; student create 201 (`student_id 127`); photo GET 200 (`image/png`, 2,528 B) |
| 3 | Fee collection + register | ✅ PASS | `POST /api/fees/collect` 201; receipt `HMY-RCP-2026-0055` (₹920); balance ₹10,420; register updated |
| 4 | Bonafide / Character certificate | ✅ PASS | `POST /api/certificates/issue` 201; `HMYMES/BONA-2026-017`; Issued Log 16 → 17 |
| 5 | Dashboard spot-check | ✅ PASS | 122 active students (was 121); QA student in recent list |
| 6 | Marks Entry Grid | ✅ PASS | 5th Div A loaded; QA student at roll #11 |
| 7 | ID Cards export | ✅ PASS | 200; `ID_Cards_5th_A.xlsx` (8,005 B) contains QA row and photo filename |
| 8 | Results export | ✅ PASS | 200; `Results_5th_Exam20.xlsx` (7,802 B) contains QA row and grade columns |
| 9 | Audit Logs | ⚠️ PARTIAL | `CREATE_STUDENT` logged; fee and certificate events absent; IP `::1` |

\* First login attempt failed after a 15 s Axios timeout during a Render cold start; the UI incorrectly showed "Invalid username or password." The retry after `GET /api/health` (200, 0.96 s) succeeded.

**Overall: core admin business workflows PASS. Audit coverage and login error handling need fixes.**

### 11.2 Step-by-Step Highlights

- **Auth:** Login page rendered. First `POST /api/auth/login` aborted at 15,000 ms (`AxiosError: timeout of 15000ms exceeded`); UI showed a bad-credentials message. Warm-up health check 200 in 0.96 s; retry 200. Cookie `hmy_token` set. Reload and navigation kept the session; no 401s or CORS errors.
- **Admission:** Uploaded a 400×400 PNG and filled all fields (5th/A/11, `HMY-QA-122`, QA Automation Testcase, DOB 2015-06-15, B+, address, contacts). `POST /api/students/upload-photo?gr_no=HMY-QA-122` 201; `POST /api/students` 201 (`student_id 127`). Directory row appeared; authenticated photo GET 200. No UI error banners.
- **Fees:** Ledger showed ₹11,340 due. Collect modal prefilled June ₹920 and the receipt preview. `POST /api/fees/collect` 201; success banner and receipt iframe rendered; Sales/Fee Register showed the new ACTIVE receipt.
- **Certificate:** A5 preview rendered with GR/class/DOB and next serial. Issue 201 (`certificate_id 20`); Issued Log count incremented and record listed. Only a combined "Bonafide and Character" certificate exists; no separate Character-only option.
- **Exports and spot checks:** ID Cards and Results downloads returned 200; both workbooks were opened and verified to contain the QA student. Dashboard (122), Marks grid (5th A, #11), and Audit Logs loaded without new errors.

### 11.3 Network & Console Errors

| # | Method | URL | Status | Message | Root cause |
|---|--------|-----|--------|---------|------------|
| 1 | GET | `https://hmy-school.vercel.app/vite.svg` | 404 | Failed to load resource: 404 | `frontend/index.html` references `/vite.svg`; file missing from build |
| 2 | POST | `https://islamiya.onrender.com/api/auth/login` | FAILED (`net::ERR_ABORTED`) | `AxiosError: timeout of 15000ms exceeded`; UI: "Invalid username or password." | Render cold start exceeded the 15 s client timeout; request aborted |
| 3 | POST | `https://islamiya.onrender.com/api/auth/login` (retry) | 200 | Session established | Backend warm |

Request tally: **78** tracked — 64×200, 4×201, 8×304, 1×404, 1×FAILED. No other 4xx/5xx, no page errors, no CORS errors, no broken images. Console also showed 3 verbose autocomplete warnings.

### 11.4 Audit Coverage Gap

- 103 entries: `LOGIN_SUCCESS` 57, `LOGIN_FAILED` 29, `LOGOUT` 11, `CREATE_USER` 3, `CREATE_STUDENT` 2, `VOID_RECEIPT` 1.
- `CREATE_STUDENT` for student 127 exists with before/after payload.
- **No `COLLECT_FEE`, `CREATE_RECEIPT`, or `ISSUE_CERTIFICATE` action types exist**, although both actions succeeded.
- All production entries show IP `::1`; the real client IP is not recorded (`req.ip` without Express trust-proxy).
- Minor: the audit payload records `full_name: "QA Testcase"`, omitting the middle name stored on the student.

### 11.5 Test Data & Hygiene

| Entity | ID | Identifier | Details |
|--------|----|------------|---------|
| Student | 127 | `HMY-QA-122` | QA Automation Testcase, 5th Div A, roll 11 |
| Photo | — | `HMY-QA-122.png` | 2,528 B PNG in backend upload storage |
| Fee receipt | 57 | `HMY-RCP-2026-0055` | ₹920 Cash, June 2026, remark "QA E2E test payment - cleanup required" |
| Certificate | 20 | `HMYMES/BONA-2026-017` | Bonafide & Character, issued 2026-12-02, place BHIWANDI |
| Audit log | — | `CREATE_STUDENT` | Target student 127, 2026-12-02T13:23:43Z |

Aadhaar values are redacted: student `•••• •••• 7777`, father `•••• •••• 6666`, mother `•••• •••• 5555`.

**Cleanup constraint:** `DELETE /api/students/127` returns **409** while the fee receipt exists; voiding the receipt does not unblock it, and certificates have no delete endpoint. No archive UI exists despite the 409 message. Records were left in place. DB cleanup (after backup) would be `DELETE FROM students WHERE student_id = 127;` (FK cascades), plus deleting `HMY-QA-122.png` from upload storage. The audit entry remains by design.

> **Update 2026-12-14:** the archive workflow now exists (`PATCH /api/students/:id/archive` plus an “Archive Enrollment Instead” action in the delete-conflict dialog, verified live). See Section 12.

### 11.6 Actionable Fixes (Prioritized)

**P1 — financial / compliance**

1. Write audit entries for `POST /api/fees/collect` and `POST /api/certificates/issue` (`receipt_id`/`ref_no`, amount, student ID; never Aadhaar).
2. Set `app.set('trust proxy', 1)` and record the real client IP instead of `::1`.

**P2 — reliability / operations**

3. In `Login.jsx`, distinguish network/timeout errors from bad credentials; raise the login timeout to ~30 s or retry once on cold start.
4. Add an admin archive/purge flow for students with receipts; the 409 message references archiving that does not exist.

**P3 — UI / data quality**

5. Fix the `/vite.svg` 404 (add the file or replace the favicon link).
6. Render the uploaded photo in `StudentDetailModal` (currently filename only; the directory uses initials).
7. Add `autocomplete="username"` and `autocomplete="current-password"` to the login inputs.
8. Include the middle name in the `CREATE_STUDENT` audit payload.

Existing RBAC gaps from sections 3 and 10 remain open and were not re-tested in this run.

---

## 12. Fix Verification — 2026-12-14 (Local)

**Scope:** Verify that every issue raised in sections 3, 10, and 11.6 is genuinely fixed. Static inspection plus targeted API and browser checks. The machine's real MySQL instance had no usable credentials and no `islamiya_school_db`, so runtime testing used a temporary MySQL 8 instance on `127.0.0.1:3307` loaded from `local_backup.sql`; the Vite dev server ran on `localhost:5173` and the API on `localhost:5000`. Production (Vercel/Render) was not touched.

### 12.1 Status by Item

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | Principal UI remap preserved | ✅ FIXED | `App.jsx:142,166,180,214,261`; `UserManagement.jsx:6,178,237`; internal role and backend stay `staff` |
| 2a | Fee collection audit | ✅ FIXED | `feeController.js:1627-1644`; live `COLLECT_FEE` row with receipt/student/amount/mode/balance only |
| 2b | Certificate issuance audit | ✅ FIXED | `certificateRoutes.js:54-69`; live `ISSUE_CERTIFICATE` row with certificate/ref/student/date/place |
| 2c | Zero Aadhaar in audit data | ✅ FIXED | SQL scan of `before_data`/`after_data` returned `aadhaar_hits = 0`; Audit Logs UI clean |
| 2d | Middle name in `CREATE_STUDENT` | ✅ FIXED | `studentRoutes.js:321-331`; live `full_name: "QAFirst QAMiddle QALast"` |
| 2e | `trust proxy` / client IP | ⚠️ PARTIAL (spoofable) | `server.js:18` sets `trust proxy`, but `auditLogger.js:5-9` prefers the first raw `X-Forwarded-For` value. Browser-local logged `::1`; a forged XFF request logged the supplied value (`203.0.113.9`), confirmed again on 2026-12-15. Use `req.ip`. |
| 3a | Timeout vs network vs 401 | ✅ FIXED | `Login.jsx:34-41`; three distinct messages verified live |
| 3b | Cold-start retry | ✅ FIXED | 30 s login timeout (`api.js:41`); timeout at 30 521 ms, retry succeeded |
| 3c | Autocomplete attributes | ✅ FIXED | DOM: `username` / `current-password` |
| 3d | Expired-session redirect | ✅ FIXED | `api.js:22-37`, `App.jsx:65-72`; live redirect with “Your session has expired…”, storage cleared |
| 4a | Sidebar persistence | ✅ FIXED | `App.jsx:107`; admin 9/9 and accountant 4/4 nav items stable across every tab |
| 4b | Accountant RBAC consistency | ✅ FIXED | Exports/exams/students/audit `403`; fees/certificates `200`; UI hides the denied modules |
| 5a | Archive workflow for 409 | ✅ FIXED | `studentRoutes.js:480`; UI 409 → “Archive Enrollment Instead” → `Left (Archived)`; certificate-only path also verified |
| 5b | Favicon 404 | ✅ FIXED | `index.html:5`, `public/favicon.svg` (305 B); network `favicon.svg` 200, no `vite.svg` request |
| 5c | Photo render + fallback | ✅ FIXED | `StudentDetailModal.jsx:16-26,47,55-63`; 200 `image/png` blob rendered 200×200; missing file → initials, no `<img>` |
| 6a | Frontend build | ✅ PASS | `vite v6.4.3`, 1658 modules, built in 6.07 s |
| 6b | Backend syntax | ✅ PASS | `node --check` OK on `server.js` and the 5 changed route/util/controller files |
| 6c | Lint / typecheck / tests | ⚠️ N/A | No such scripts in root, frontend, or backend `package.json` |

### 12.2 Key Runtime Evidence

**Audit payloads (live):**

```
COLLECT_FEE       target=54 ip=203.0.113.77
{"receipt_id":54,"receipt_no":"HMY-RCP-2026-0052","student_id":124,"gr_no":"IES-2026-120",
 "amount_paid":100,"payment_mode":"Cash","academic_year":"2026-2027","remaining_balance":14300}

ISSUE_CERTIFICATE target=19 ip=203.0.113.77
{"certificate_id":19,"ref_no":"HMYMES/BONA-2026-016","student_id":124,
 "academic_year":"2026-2027","issue_date":"2026-12-14","place":"BHIWANDI"}

CREATE_STUDENT    target=126 ip=203.0.113.11
{"gr_no":"QA-VERIFY-001","full_name":"QAFirst QAMiddle QALast","std":"10th","division":"A","roll_no":99}
```

**Accountant API matrix (live):**

| Endpoint | Status |
|----------|--------|
| `GET /api/exports/id-cards` | 403 |
| `GET /api/examinations` | 403 |
| `GET /api/students` | 403 |
| `GET /api/auth/audit-logs` | 403 |
| `GET /api/fees/structures` | 200 |
| `GET /api/certificates/history` | 200 |

Principal (`staff`) returned 200 for exports, examinations, and students; 403 for fee structures and audit logs — matching the UI.

**Browser (Playwright, Chromium):** admin/principal/accountant logins OK; sidebar items never disappeared while switching tabs; student detail modal rendered the authenticated photo; delete conflict showed the 409 message and the archive action worked; no 5xx. Console errors were limited to expected ones: photo 404 for genuinely missing files and the axios log of the intentional 409 (plus a 401 during the forced-expiry test).

### 12.3 Test Data & Hygiene

All records were created in the temporary database clone only:

| Entity | Identifier | Result |
|--------|------------|--------|
| QA users | `qa_principal` (`staff`), `qa_accountant` | Temp DB only |
| QA students | `QA-VERIFY-001` (126), `QA-PHOTO-001` (127) | 126 deleted; 127 archived |
| Other archived | student ids 123, 124 | `Left (Archived)` |
| Receipts | `HMY-RCP-2026-0052`, `HMY-RCP-2026-0053` | Temp DB only |
| Certificates | `HMYMES/BONA-2026-016`, `HMYMES/QA-CERT-123`, `HMYMES/QA-2026-127` | Temp DB only |

Temporary DB, temp scripts, QA photo, and this run's `.playwright-cli` artifacts were removed afterwards. `MySQL80` was returned to its original stopped state. Test Aadhaar values were redacted and confirmed absent from audit rows.

### 12.4 Remaining Gaps

1. **Not shipped.** All fixes are uncommitted, and `frontend/public/favicon.svg` is **untracked**. Production still runs the old build; the `/vite.svg` 404 remains there, as do the old audit/session behaviors. Deployment is unverified until these changes are committed and released.
2. **Audit IP spoofing.** `auditLogger.js` trusts the first raw `X-Forwarded-For` hop rather than `req.ip`, so a spoofed header can be recorded. Use `req.ip` now that `trust proxy` is set. **Confirmed live on 2026-12-15**; this remains a P2 fix before deployment.
3. **Student recent/stats endpoints.** `/api/students/recent` and `/api/students/stats` (`studentRoutes.js:183,217`) require authentication only, so an accountant can read recent student names even though `/api/students` is 403. Add a role guard if that list is sensitive.
4. **Console noise.** Expected 409 conflicts are logged as `AxiosError` by `StudentDirectory.jsx:117`; missing photo files log 404s. No user impact.
5. **No lint/typecheck/test gate.** Only `vite build` and `node --check` guard these changes against regressions.
6. **Not re-tested:** responsive/mobile layouts and production cookies/CORS after deployment. The exam-marks write path that was untested on 2026-12-14 was exercised on 2026-12-15; persistence passed, but the grade badge defect described in Section 13 was found.

---

## 13. Full Section QA — 2026-12-15 (Local)

**Scope:** Fresh, isolated pass over all nine modules so a failure in one area could not mask another. Every verdict below was checked against the rendered UI, network status and, where relevant, database state. Production (Vercel/Render) was not tested because the fixes are still uncommitted. Standalone client report: `FINAL_QA_REPORT_2026-12-15.md`.

**Build:** `5cd38cb` plus uncommitted working-tree changes  
**Browser:** Chromium via Playwright CLI, desktop viewport  
**Runtime:** Vite `localhost:5173`, Express `localhost:5000`, temporary MySQL 8.0.43 on `127.0.0.1:3307` seeded from `local_backup.sql`  
**Roles:** admin, Principal (`staff`), accountant

### 13.1 Verdict by Section

| # | Section | Status | Key evidence | Defect |
|---|---------|--------|--------------|--------|
| 1 | Authentication, Session & Role Display | ✅ PASS | Autocomplete attrs correct; offline, 401 and cold-start messages distinct; cold start timed out at 30,395 ms; Principal label and 5-module nav correct; accountant 4 modules; logout and expiry redirect cleanly | None |
| 2 | Dashboard | ✅ PASS | 2026–2027: 120 students / 12 classes / 120 IDs / 100%; 2025–2026: 110 / 11 / 110 / 100%; year switch restores correctly; all stats/recent calls 200; no console errors | None |
| 3 | Student Directory | ⚠️ PARTIAL | Create with middle name and photo 201; detail modal 200×200 photo and masked Aadhaar; delete 409 → archive 200; plain delete 200; photo fallback to initials | **D-01** |
| 4 | Fees Collection | ✅ PASS | Receipt `HMY-RCP-2026-0053` (ID 55), ₹100 partial June payment, 201; ledger ₹100 paid / ₹14,300 balance; no raw Aadhaar in responses | None |
| 5 | Sales / Fee Register | ✅ PASS | Register search and totals correct; print preview contains receipt/student/GR; void requires reason, POST 200, row VOIDED; ledger reverted to ₹0 / ₹14,400; audit written | None |
| 6 | Certificates | ⚠️ PARTIAL | Serial `HMYMES/BONA-2026-016`; issue 201 (ID 19); Issued Log 15 → 16; first print rendered correctly from form state; no Aadhaar | **D-02** |
| 7 | ID Cards & Exports | ✅ PASS | UI downloads `ID_Cards_10th_A.xlsx` (8,028 B) and `Results_1st_Exam1.xlsx` (7,731 B); both `PK`; admin/Principal 200, accountant 403 | D-06 (cosmetic) |
| 8 | Marks Entry Grid | ⚠️ PARTIAL | 10th/A, exam 35: entered 75 + nine 90s → 885/1000, 88.5%; save POST 200; values persist exactly after leaving and returning; all 9 admin tabs stable | **D-03**, D-05 |
| 9 | User Management & Audit Logs | ⚠️ PARTIAL | Create user 201; reset password 200; login with new password works; audit entries present for all key actions; no raw Aadhaar; role guards enforced | D-04 |

**Overall: 5 PASS / 4 PARTIAL / 0 FAIL — not ready for final handover.**

### 13.2 Blocking Defects

| ID | Severity | Defect | Evidence | Root cause |
|----|----------|--------|----------|------------|
| **D-01** | P1 | Student edit shifts DOB back one day | `QA3-MAIN-001` created with `2014-05-05`; after an unrelated city/contact edit the database stored `2014-05-04`. Seeded `IES-2026-111` has DB DOB `2011-03-24`, directory shows `24/3/2011`, but the edit form opens `2011-03-23`. | `GET /students` serializes the DATE as `2011-03-23T18:30:00.000Z`; `EditStudentModal.jsx:15` applies `new Date(...).toISOString().split('T')[0]`. |
| **D-02** | P1 | Certificate issued log and reprint show the date one day early | Certificate 19 has DB `issue_date = 2026-12-15`; Issued Log shows `2026-12-14`; reprint iframe shows `Date: 2026-12-14`. | Same DATE/timezone serialization; `CertificateHub.jsx:637` slices the ISO string, `handleReprint` passes the raw serialized date into `buildCertificateHtml`, which slices again at line 59. The first print uses local form-state date and is unaffected. |
| **D-03** | P1 | Marks grade badge is wrong for every non-F grade | 885/1000 = 88.5% displayed badge **C**; expected **A2**. `POST /api/save-marks` returned 200 and all ten values persisted after reload. | `grading.js` returns `A1/A2/B1/B2/C1/C2/D/F`, but `MarksEntry.jsx:666-685` only handles `F`, `A+`, `A`, `B`; every other value falls through to a hard-coded C badge. |

D-01 applies to any student edited when the API server runs in a positive UTC offset; it can corrupt legal dates of birth and propagate into certificates and ID-card exports. D-02 affects the audit trail and reprinted legal certificates. D-03 does not corrupt stored marks or percentages, but makes the on-screen grade incorrect for almost every passing student.

### 13.3 Other Findings

- **D-04 — Audit client IP can be spoofed (P2, already flagged on 2026-12-14).** Browser activity logged `::1`; a direct login with `X-Forwarded-For: 203.0.113.9` was recorded in `audit_logs.ip_address` as `203.0.113.9`. `auditLogger.js:5-9` prefers the first raw XFF value even though `server.js:18` now sets `trust proxy`. Use `req.ip` and verify Render's forwarding behaviour.
- **D-05 — Bulk marks save materialises blanks as zero (P3).** Saving one student's row on exam 35 wrote 110 mark rows for 11 students × 10 subjects; the other ten students received zeros. The action is labelled “Save All Marks”, but consider saving only changed cells or warning before committing blanks as zero.
- **D-06 — Results download filename omits division (P3, cosmetic).** The UI saves `Results_1st_Exam1.xlsx` although the API supplies `Results_1st_A_Exam1.xlsx`. Two divisions of the same standard/exam would overwrite each other locally.

### 13.4 Role Access Matrix (2026-12-15)

| Module | Admin | Principal (`staff`) | Accountant | API evidence |
|--------|:-----:|:-------------------:|:----------:|--------------|
| Dashboard | ✅ | ✅ | ✅ | All roles load |
| Student Directory | ✅ | ✅ | ⛔ | `GET /students`: 200 / 200 / 403 |
| Fees & Collections | ✅ | ⛔ | ✅ | `GET /fees/students`: 200 / 403 / 200 |
| Sales / Fee Register | ✅ | ⛔ | ✅ | Module visible to admin/accountant; routes guarded to the same roles |
| Bonafide Certificates | ✅ | ✅ | ✅ | `GET /certificates/history`: 200 for all three |
| ID Cards & Exports | ✅ | ✅ | ⛔ | Exports: 200 / 200 / 403 |
| Marks Entry Grid | ✅ | ✅ | ⛔ | `/examinations` and `/marks-grid`: 200 / 200 / 403 |
| User Management | ✅ | ⛔ | ⛔ | `GET /auth/users`: 200 / 403 / 403 |
| Audit Logs | ✅ | ⛔ | ⛔ | `GET /auth/audit-logs`: 200 / 403 / 403 |
| Void Receipt | ✅ | ⛔ | ⛔ | Button admin-only; backend route admin-only |

The visible sidebar matched API permissions for all three roles. Principal navigation: Dashboard, Student Directory, Bonafide Certificates, ID Cards & Exports, Marks Entry Grid. Accountant navigation: Dashboard, Fees & Collections, Sales / Fee Register, Bonafide Certificates.

### 13.5 Test Data, Aadhaar Safety & Cleanup

All records were created in the throwaway database only; no production data was touched.

| Entity | Identifier | Result |
|--------|------------|--------|
| Student with photo and edited DOB | `QA3-MAIN-001` (128) | Created, edited, used for marks and certificate |
| Student with receipt / archive flow | `QA3-CONFLICT-001` (126) | Receipt `HMY-RCP-2026-0052`; archived `Left` |
| Student plain delete | `QA3-DELETE-001` (127) | Deleted successfully |
| Existing fee student | `IES-2026-111` (115) | Receipt `HMY-RCP-2026-0053` created then voided; ledger restored |
| Certificate | `HMYMES/BONA-2026-016` (19) | Issued and reprinted |
| Marks | Exam 35 | 110 rows written (11 students × 10 subjects) |
| QA users | `qa_principal`, `qa_accountant`, `qa_ui_user`, `qa_ui_user2` | Created/reset in temp DB |
| Files | QA photo, XLSX downloads, Playwright artifacts | Deleted |
| Temporary MySQL | `127.0.0.1:3307` | Shut down and data directory deleted |

No raw 12-digit Aadhaar was visible in fee responses, receipt print HTML, certificate preview/print frames, audit UI/API payloads, or audit database rows. Only masked values appeared in the student UI. Database encryption-at-rest was not independently verified.

Cleanup verified: frontend/backend stopped, temporary MySQL removed, QA photo removed, temp scripts and artifacts deleted, real `MySQL80` service left **Stopped**.

### 13.6 Prioritized Fix List

**P1 — before final handover**

1. **D-01 — DOB shift.** Normalise MySQL `DATE` values to calendar strings (`dateStrings: ['DATE']`) and update the edit form to consume `YYYY-MM-DD`. Regression test: create → edit unrelated field → reload → DB DOB unchanged.
2. **D-02 — certificate date.** Use the same calendar-date handling for `issue_date`; format the issued log and reprint from the calendar value, not an ISO timestamp. Verify DB, log and reprint all show the same date.
3. **D-03 — grade badge.** Render the actual eight-tier grade returned by `calculateGrade()` and style each grade correctly. Add boundary tests: 90 → A1, 88.5 → A2, 35 → D, 34.9 → F.

**P2 — before deployment**

4. **D-04 — audit IP.** Use `req.ip` after `trust proxy`; remove the first-XFF preference. Confirm a forged header cannot change the recorded IP behind Render's proxy.

**P3 — polish / data quality**

5. **D-05 — bulk marks zeros.** Save only changed cells or warn that blank cells become zero.
6. **D-06 — export filename.** Include the division in the frontend results filename.

### 13.7 Production Status

All fixes and the new findings remain uncommitted. The three P1 defects are in the committed baseline — the affected files (`EditStudentModal.jsx`, `CertificateHub.jsx`, `MarksEntry.jsx`, `grading.js`, `db.js`) are not part of the uncommitted fix set — so they are expected to be live in production as well. Production was not directly retested. After deployment, run a smoke pass on Vercel/Render as admin, Principal and accountant, then repeat the date and grade regression checks above.

---

*Report updated from Playwright CLI runs: RBAC audit on Sat Nov 07 2026; E2E workflow QA on Wed Dec 02 2026; fix verification on Mon Dec 14 2026; full section QA on Tue Dec 15 2026 (local builds, isolated databases).*

