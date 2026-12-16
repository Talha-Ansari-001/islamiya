# End-to-End Browser QA Report — H.M.Y. Matru English School ERP

**Run date:** 2026-12-02 (IST)
**Frontend:** https://hmy-school.vercel.app/ (Vercel)
**Backend:** https://islamiya.onrender.com/api/ (Render)
**Account:** `admin` (System Administrator)
**Academic year:** 2026–2027
**Browser:** Chromium via `playwright-cli`, session `qa2`
**Tracked requests:** 78 — 64×200, 4×201, 8×304, 1×404, 1×FAILED

---

## 1. Executive Summary

| # | Workflow | Result | Evidence |
|---|----------|--------|----------|
| 1 | Authentication & session persistence | **PASS*** | Login 200 on retry, `hmy_token` cookie set, session survived reload and module navigation |
| 2 | Student admission + profile photo | **PASS** | Photo upload 201, student create 201 (`student_id 127`), photo GET 200 (`image/png`, 2,528 B), masked Aadhaar |
| 3 | Fee collection + register update | **PASS** | Collect 201, receipt `HMY-RCP-2026-0055` (₹920), balance ₹10,420, register updated |
| 4 | Bonafide / Character certificate | **PASS** | Issue 201, `HMYMES/BONA-2026-017`, Issued Log 16 → 17, A5 preview rendered |
| 5 | Dashboard spot-check | **PASS** | 122 active students (was 121), QA student in recent list |
| 6 | Marks Entry Grid spot-check | **PASS** | 5th Div A loaded, QA student at roll #11, Semester 1 Exam (5th) selected |
| 7 | ID Cards Excel export | **PASS** | 200, `ID_Cards_5th_A.xlsx` (8,005 B), QA row + photo filename present |
| 8 | Results Excel export | **PASS** | 200, `Results_5th_Exam20.xlsx` (7,802 B), QA row + TOTAL/MAX MARKS/PERCENTAGE/GRADE |
| 9 | Audit Logs spot-check | **PARTIAL** | Student creation logged; fee collection and certificate issuance are **not** audited; IP recorded as `::1` |

\* First login attempt failed after a 15 s client timeout during a Render cold start; the UI incorrectly reported it as bad credentials. The retry succeeded.

**Overall verdict: core business workflows PASS. Audit coverage and login error handling need fixes.**

No JavaScript page errors, CORS errors, 4xx/5xx API responses, or broken images occurred during the student, fee, certificate, or export flows. The only console/network errors were the favicon 404 and the cold-start login timeout.

---

## 2. Step-by-Step Execution Log

### Step 1 — Authentication & Session

1. Opened `https://hmy-school.vercel.app/`. Login page rendered correctly.
   - Console 404: `/vite.svg` (missing favicon).
   - Console verbose: missing `autocomplete` attributes on username/password.
2. Filled `admin` / `password123` and clicked **Sign In**.
   - `POST /api/auth/login` → `net::ERR_ABORTED` after **15,000 ms**.
   - Console: `Login failed: AxiosError: timeout of 15000ms exceeded`.
   - UI banner: **“Invalid username or password.”** — misleading for a network timeout.
3. Warmed the API: `GET /api/health` → **200** in **0.96 s**.
4. Retried **Sign In** → `POST /api/auth/login` **200**. Dashboard loaded (`GET /api/students/stats` and `/recent` → 200).
5. Cookie `hmy_token` present for `islamiya.onrender.com` (JWT, role `admin`).
6. Reloaded the page → still authenticated. Navigated through all modules → no 401s, no login redirects.

### Step 2 — Student Admission with Photo

1. Student Directory → **Add Student**. Modal “New Student Admission & Enrollment” opened.
2. Uploaded a local 400×400 PNG via the file input; preview rendered.
3. Filled all fields:

   | Field | Value |
   |-------|-------|
   | Standard / Division / Roll | 5th / A / 11 |
   | GR No | `HMY-QA-122` |
   | Name | QA Automation Testcase |
   | DOB / Blood group | 2015-06-15 / B+ |
   | Aadhaar (masked) | `•••• •••• 7777` |
   | Father / Mother Aadhaar (masked) | `•••• •••• 6666` / `•••• •••• 5555` |
   | Address | QA Test House, Plot 00, Test Mohalla, Bhiwandi, Maharashtra 421302 |
   | Contact / Emergency / Email | 9000000001 / 9000000002 / qa.test@example.com |

4. Submitted:
   - `POST /api/students/upload-photo?gr_no=HMY-QA-122` → **201**
   - `POST /api/students` → **201**
   - Body: `{"message":"Student profile created and identity encrypted successfully","student_id":127,"gr_no":"HMY-QA-122"}`
5. Student Directory shows `QA Automation Testcase`, `GR: HMY-QA-122`, `5th – Div A #11`.
6. Profile dialog shows masked Aadhaar (`•••• •••• 7777`, father 6666, mother 5555) and photo reference `HMY-QA-122.png`.
7. `GET /api/students/127/photo` (authenticated) → **200**, `image/png`, **2,528 bytes**. No 404/403 and no broken image.
   - Note: the directory/profile views use initials and the photo filename; the actual image is rendered in the certificate preview and referenced by the ID-card export.

### Step 3 — Fees & Collections

1. Filtered 5th / Division A and searched `HMY-QA-122`. Ledger row: total ₹11,340, paid ₹0, balance ₹11,340.
2. Opened **Collect Fee**. Modal prefilled June ₹920; receipt preview `HMY-RCP-2026-0055`.
3. Added remark `QA E2E test payment - cleanup required`; clicked **Save & Generate Receipt**.
   - `POST /api/fees/collect` → **201**
   - Receipt: `receipt_id 57`, `HMY-RCP-2026-0055`, ₹920, June 2026, Cash, remaining balance **₹10,420**.
4. UI: “Payment of ₹920 collected successfully!” and “Receipt #HMY-RCP-2026-0055 Generated Successfully”; receipt iframe rendered.
5. Sales / Fee Register shows the new **ACTIVE** receipt at the top.

### Step 4 — Bonafide / Character Certificate

1. Selected 5th / Division A, searched `HMY-QA-122`, selected the student.
2. A5 preview rendered with GR, class, DOB, school details; next serial `HMYMES/BONA-2026-017`.
3. Clicked **Print A5 & Issue Certificate**:
   - `POST /api/certificates/issue` → **201**
   - Body: `{"success":true,"certificate_id":20,"ref_no":"HMYMES/BONA-2026-017"}`
   - Issued Log count **16 → 17**; record listed with date `2026-12-02` and place `BHIWANDI`.
4. The app issues a combined **“BONAFIDE AND CHARACTER CERTIFICATE”**; there is no separate Character-only option.
5. Success toast auto-dismisses after 5 s and was not captured in the snapshot; API response and Issued Log confirm success.

### Step 5 — Spot Checks

| Module | Result | Details |
|--------|--------|---------|
| Dashboard | PASS | 122 active students; QA student in recent admissions |
| Marks Entry Grid | PASS | 5th Div A grid loaded; QA student at #11; “Semester 1 Exam (5th)” selected |
| ID Cards & Exports | PASS | `GET /api/exports/id-cards?...std=5th&division=A` → 200; workbook contains `HMY-QA-122`, `QA Automation Testcase`, `HMY-QA-122.png` |
| Results export | PASS | `GET /api/exports/results?...exam_id=20&std=5th&division=A` → 200; workbook contains QA row and TOTAL / MAX MARKS / PERCENTAGE / GRADE columns |
| Audit Logs | PARTIAL | `GET /api/auth/audit-logs` → 200; `CREATE_STUDENT` for ID 127 logged; no fee or certificate events |

### Audit Log Detail

- Total entries: **103**. Action types: `LOGIN_SUCCESS` 57, `LOGIN_FAILED` 29, `LOGOUT` 11, `CREATE_USER` 3, `CREATE_STUDENT` 2, `VOID_RECEIPT` 1.
- Newest entry: `CREATE_STUDENT` at `2026-12-02T13:23:43Z` (18:53:43 IST), target `student (ID: 127)`, payload:
  `{"gr_no":"HMY-QA-122","full_name":"QA Testcase","std":"5th","division":"A","roll_no":11}`
- **No `COLLECT_FEE`, `CREATE_RECEIPT`, or `ISSUE_CERTIFICATE` action types exist**, even though both actions succeeded in this run.
- IP address for production actions is `::1`; the real client IP is not recorded.

---

## 3. Network, Console & API Error Table

### 3.1 Errors and non-2xx responses

| # | Method | URL | Status | Error / Payload | Root-cause hypothesis |
|---|--------|-----|--------|-----------------|-----------------------|
| 1 | GET | `https://hmy-school.vercel.app/vite.svg` | **404** | `Failed to load resource: 404` | `frontend/index.html` references `/vite.svg`, but no `public/vite.svg` exists in the build |
| 2 | POST | `https://islamiya.onrender.com/api/auth/login` | **FAILED** (`net::ERR_ABORTED`) | `AxiosError: timeout of 15000ms exceeded`; UI showed “Invalid username or password.” | Render free-tier cold start exceeded the frontend’s 15 s Axios timeout; the request was aborted client-side |
| 3 | POST | `https://islamiya.onrender.com/api/auth/login` (retry) | **200** | Session established | Backend warm after `GET /api/health` |

**No other 4xx/5xx responses occurred.** Request distribution: 64×200, 4×201, 8×304, 1×404, 1×FAILED.

### 3.2 Console messages

| Level | Message | Source |
|-------|---------|--------|
| ERROR | `Failed to load resource: the server responded with a status of 404 ()` | `/vite.svg` |
| ERROR | `Login failed: AxiosError: timeout of 15000ms exceeded` | `Login.jsx:32` (`console.error`) |
| VERBOSE | Input elements should have autocomplete attributes (`current-password`, `new-password`) | Login form |

No `pageerror` events, no CORS errors, no unhandled promise rejections.

### 3.3 Critical successful API calls

| Method | Endpoint | Status | Result |
|--------|----------|--------|--------|
| GET | `/api/health` | 200 | Warm-up, 0.96 s |
| POST | `/api/auth/login` | 200 | `admin` session |
| GET | `/api/students/stats?academic_year=2026-2027` | 200 | 122 active students |
| POST | `/api/students/upload-photo?gr_no=HMY-QA-122` | 201 | Photo stored |
| POST | `/api/students` | 201 | `student_id 127` |
| GET | `/api/students/127/photo` | 200 | `image/png`, 2,528 B |
| POST | `/api/fees/collect` | 201 | `receipt_id 57`, balance ₹10,420 |
| POST | `/api/certificates/issue` | 201 | `certificate_id 20` |
| GET | `/api/exports/id-cards?...` | 200 | 8,005 B workbook |
| GET | `/api/exports/results?...` | 200 | 7,802 B workbook |
| GET | `/api/auth/audit-logs` | 200 | 103 entries |

---

## 4. Data Hygiene Note

### 4.1 Test records created (production)

| Entity | ID | Identifier | Details |
|--------|----|------------|---------|
| Student | **127** | GR `HMY-QA-122` | “QA Automation Testcase”, 5th Div A, roll 11, DOB 2015-06-15 |
| Photo | — | `HMY-QA-122.png` | 2,528 B PNG, uploaded to backend upload storage |
| Fee receipt | **57** | `HMY-RCP-2026-0055` | ₹920 Cash, June 2026, remark `QA E2E test payment - cleanup required` |
| Certificate | **20** | `HMYMES/BONA-2026-017` | Bonafide & Character, issued 2026-12-02, place BHIWANDI |
| Audit log | — | `CREATE_STUDENT` | Target student 127, timestamp 2026-12-02T13:23:43Z |

Dashboard count changed **121 → 122**; fee collection totals include the ₹920 test receipt.

**Aadhaar redaction:** only masked forms are recorded in this report — student `•••• •••• 7777`, father `•••• •••• 6666`, mother `•••• •••• 5555`. Full numbers were test values and are intentionally omitted.

### 4.2 Cleanup constraints

- `DELETE /api/students/127` returns **409 Deletion Blocked** while any fee receipt exists. The API checks for receipts regardless of status, so voiding receipt 57 does **not** unblock deletion.
- There is **no delete endpoint for certificates**, and no archive/cleanup UI despite the 409 message advising “Archive the student enrollment instead.”
- Direct database cleanup (admin only, after backup/verification) would be:

```sql
-- Verify first
SELECT student_id, gr_no, first_name, last_name FROM students WHERE student_id = 127;

-- Single statement; FK cascades remove enrollments, fee receipts, certificates, marks
DELETE FROM students WHERE student_id = 127;
```

- Also delete the uploaded file `HMY-QA-122.png` from the backend upload directory.
- The `CREATE_STUDENT` audit entry is intentionally immutable and will remain after cleanup.

**Recommendation:** leave the records in place until the school confirms, then run the cleanup with a DB snapshot. Do not run destructive SQL against production without a backup.

---

## 5. Actionable Fixes (Prioritized)

### P1 — Financial / compliance

1. **Audit fee collection and certificate issuance.**
   `backend/routes/feeRoutes.js` (`POST /collect`) and `backend/routes/certificateRoutes.js` (`POST /issue`) do not call `logAudit`. Add entries with `receipt_id`/`receipt_no`/amount/student_id and `certificate_id`/`ref_no`/student_id. Never log Aadhaar values.

2. **Record the real client IP.**
   `backend/utils/auditLogger.js` uses `req.ip` without Express trust-proxy configuration, so Render logs `::1` for every action. Set `app.set('trust proxy', 1)` in the server entry point and prefer `req.headers['x-forwarded-for']` (first hop) before `req.ip`.

### P2 — Reliability / operations

3. **Separate network failures from bad credentials on login.**
   `frontend/src/components/Login.jsx:33` falls back to “Invalid username or password.” for every error. If `!err.response`, show “Server is waking up or unreachable — please retry” and optionally retry once. Raise the Axios timeout from 15 s to ~30 s for the login call to survive Render cold starts.

4. **Provide an archive/cleanup path for students with receipts.**
   The 409 message tells admins to “archive the student enrollment”, but no archive feature exists and certificates have no delete endpoint. Add an admin-only archive flag or a guarded purge flow with typed confirmation and audit logging.

### P3 — UI / data quality

5. **Fix the favicon 404.** `frontend/index.html:5` points to `/vite.svg`; add `frontend/public/vite.svg` or replace the link with the school logo/remove it.

6. **Show the uploaded photo in the student profile.** `StudentDetailModal.jsx` displays only `photo_filename`; render `GET /api/students/:id/photo` with an initials fallback so admissions staff can visually confirm the upload.

7. **Add autocomplete attributes** (`autocomplete="username"`, `autocomplete="current-password"`) to the login inputs to silence the console warnings and improve password-manager behavior.

8. **Include the middle name in the audit payload.** `CREATE_STUDENT` recorded `full_name: "QA Testcase"` instead of “QA Automation Testcase”; align the audit payload with the stored full name.

### Known pre-existing issues (from the earlier RBAC audit, not re-tested in this run)

- Accountant role receives **403** on `GET /api/exports/id-cards` and `GET /api/examinations`.
- Accountant sidebar buttons disappear after navigation.
- No global 401 → login redirect when a session expires.

---

## 6. Artifacts

| Artifact | Path |
|----------|------|
| ID Cards workbook | `.playwright-cli/ID-Cards-5th-A.xlsx` (8,005 B) |
| Results workbook | `.playwright-cli/Results-5th-Exam20.xlsx` (7,802 B) |
| Test photo | `C:\Users\user\AppData\Local\Temp\opencode\qa-artifacts\student-photo.png` |
| Admission modal screenshot | `.playwright-cli/element-2026-12-02T13-23-32-566Z.png` |
| Playwright console log | `.playwright-cli/console-2026-12-02T13-18-49-685Z.log` |

---

*Report generated from a live production run. All test identifiers are prefixed `QA`/`HMY-QA` for easy filtering.*
