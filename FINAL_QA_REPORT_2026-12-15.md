# Final QA Verification Report

**Project:** H.M.Y. Matru English School ERP  
**Test date:** 15 December 2026  
**Build tested:** Local working tree at commit `5cd38cb` plus uncommitted working-tree changes  
**Test type:** Black-box UI testing with Playwright CLI, network inspection, API checks, and read-only SQL verification  
**Overall verdict:** **NOT READY FOR FINAL HANDOVER — 3 blocking defects open**

---

## 1. Executive Summary

Five of nine sections passed completely. Four sections are rated **PARTIAL** because of reproducible defects:

- Editing a student silently moves the date of birth back by one day.
- Issued certificate logs and reprints show the issue date one day early.
- The Marks Entry Grid displays the wrong grade badge for every non-failing grade.
- Audit log client IPs can be overridden with an `X-Forwarded-For` header in the current working tree.

The core business flows — login, role separation, dashboard, admissions, fee collection, receipt voiding, certificate issuance, Excel exports, marks persistence, user creation, and audit logging — all worked. No HTTP 5xx responses or uncaught page errors were observed.

The three date/grade defects exist in the committed baseline (the affected files are not part of the uncommitted fix set) and are therefore expected to be present in production as well, although production was not directly retested.

---

## 2. Target Environment & Scope

| Item | Detail |
|---|---|
| Frontend | `http://localhost:5173` — Vite 6 + React, local working tree |
| Backend | `http://localhost:5000` — Express API, local working tree |
| Database | Isolated temporary MySQL 8.0.43 instance on `127.0.0.1:3307`, seeded from `local_backup.sql` |
| Browser | Chromium via Playwright CLI, desktop viewport |
| Source state | Commit `5cd38cb` + uncommitted fixes; source files inspected directly |
| Roles tested | `admin`, Principal (`staff`), `accountant` |
| Production URLs | `hmy-school.vercel.app`, `islamiya.onrender.com` — **not tested** |
| Production reason | The fix set is uncommitted and not deployed; production would not exercise the same code |
| Database safety | The machine's real `MySQL80` service remained stopped. The backup was loaded into a throwaway instance and discarded after testing. |
| Test accounts | Temporary QA accounts created only in the throwaway database |

### Tested in scope

Authentication and session lifecycle, dashboard year switching, student CRUD and photo handling, fee collection and ledger updates, receipt register/print/void, certificate issue and reprint, ID-card and results exports, marks entry and persistence, user creation/password reset, and audit log contents and role access.

### Not tested / limitations

- Production deployment and production data.
- Real Render cold-start timing; cold start was simulated by stalling the login request for 31 seconds.
- Native operating-system print dialog and physical/PDF print output; generated print HTML was inspected inside the hidden print frame.
- Mobile/tablet layouts and browsers other than Chromium.
- Login rate-limit lockout after five failed attempts.
- Malicious file-upload content, only valid PNG upload was exercised.
- Concurrent multi-user edits, backup/restore, and encryption-at-rest verification.

---

## 3. Section-by-Section Verdict

| # | Section | Status | Key Evidence | Blocking / Non-Blocking Issues |
|---|---|---|---|---|
| 1 | Authentication, Session & Roles | **PASS** | Correct offline, 401, and 30.4 s cold-start messages; all three roles log in; Principal label correct; logout and expiry redirect cleanly | None |
| 2 | Dashboard | **PASS** | Year switch 2026–2027 ↔ 2025–2026 updates metrics, session line and recent students; all API calls HTTP 200; no console errors | None |
| 3 | Student Directory | **PARTIAL** | Create with middle name/photo, detail modal, archive-on-409, delete, and photo fallback work | **Blocking:** edit changes DOB by −1 day (D-01) |
| 4 | Fees Collection | **PASS** | Receipt created HTTP 201; ledger updated; correct prefill and partial-month allocation; no Aadhaar exposure | None |
| 5 | Sales / Fee Register | **PASS** | Receipt found and filtered; print preview correct; void requires reason and reverses ledger; audit entry written | None |
| 6 | Certificates | **PARTIAL** | Serial, preview, issuance and issued-log count all correct | **Blocking:** issued log and reprint show date −1 day (D-02) |
| 7 | ID Cards & Exports | **PASS** | Both XLSX downloads succeed from UI and API; valid ZIP magic; role access enforced | Cosmetic: results filename omits division (D-06) |
| 8 | Marks Entry Grid | **PARTIAL** | Marks save HTTP 200 and persist exactly after reload; all 9 admin tabs remain stable | **Blocking:** grade badge wrong for all grades except F (D-03); bulk save writes zero rows for untouched students (D-05) |
| 9 | User Management & Audit Logs | **PARTIAL** | User create 201, reset 200, login with new password; audit entries complete; no raw Aadhaar found | **Non-blocking security:** audit IP can be spoofed via `X-Forwarded-For` (D-04) |

---

## 4. Detailed Findings per Section

### 4.1 Authentication, Session & Role Display — PASS

**Steps tested**

1. Inspected login form autocomplete attributes.
2. Submitted login while the browser context was offline.
3. Submitted a wrong password.
4. Stalled the login response for 31 seconds to simulate a Render cold start.
5. Logged in as admin, Principal and accountant; captured portal labels, sidebar modules and header role.
6. Logged out and verified cookie/local-storage cleanup.
7. Cleared the session cookie while navigating, then reloaded with stale local storage.

**Observed behaviour**

- Login inputs expose `autocomplete="username"` and `autocomplete="current-password"`.
- Offline attempt shows: “Unable to reach the server…” and does not show an invalid-password message.
- Wrong password returns HTTP 401 and shows: “Invalid username or password.”
- Cold-start simulation timed out at **30,395 ms** and showed the dedicated cold-start message with the instruction to click Sign In again. It did not reuse the 401 message.
- Admin login: 200. Principal QA account: 200. Accountant QA account: 200.
- Principal UI shows “Principal Portal”, “MODULES (PRINCIPAL)” and “Role: Principal”; the raw role token `staff` is not visible.
- Principal navigation: 5 modules. Accountant navigation: 4 modules. No forbidden module appears in either sidebar.
- Logout clears the HttpOnly session cookie and `hmy_user` local storage, and returns to the login screen.
- Clearing the cookie during navigation and reloading with stale local storage both redirect to login with “Your session has expired. Please sign in again.” No dashboard error banner is shown.

**Network / console**

- Expected 401 responses and Axios error log lines occur only during the forced offline, wrong-password and expiry cases.
- No unexpected console errors and no page errors.

**Minor cosmetic note:** the accountant portal label renders as `accountant Portal` (lowercase role token), while Principal is title-cased. No functional impact.

---

### 4.2 Dashboard — PASS

**Steps tested**

1. Loaded the dashboard for academic year 2026–2027.
2. Switched to 2025–2026 and observed metrics, session line and recent students.
3. Switched back to 2026–2027.
4. Checked quick-action visibility and captured all dashboard API traffic.

**Observed behaviour**

| Year | Students | Classes | Encrypted IDs | Compliance | Recent rows | Session line |
|---|---:|---:|---:|---:|---:|---|
| 2026–2027 | 120 | 12 | 120 | 100% | 5 | Academic Session 2026-2027 |
| 2025–2026 | 110 | 11 | 110 | 100% | 5 | Academic Session 2025-2026 |

- Returning to 2026–2027 restored 120 / 12 / 120 / 100% and five recent rows.
- “Download ID Cards Excel”, “Download Results Excel” and “Add Admission” quick actions were visible.
- `GET /api/students/stats` and `/api/students/recent` returned 200 for both years.
- No failed API calls, console errors or page errors.

---

### 4.3 Student Directory — PARTIAL

**Steps tested**

1. Created a student through the UI with first, middle and last name, DOB `2014-05-05`, 10th/A, roll 12, and a 200×200 PNG photo.
2. Opened the detail modal and inspected the photo and Aadhaar display.
3. Edited city and contact number.
4. Attempted to delete a student with an existing receipt, then used the archive flow.
5. Deleted a student without receipts.
6. Opened a student with no photo to verify the initials fallback.
7. Reopened a seeded student's edit form and compared it with the database value.

**Observed behaviour**

- Photo upload: `POST /api/students/upload-photo` → 201.
- Student creation: `POST /api/students` → 201, student ID 128, GR `QA3-MAIN-001`.
- Directory row showed the full name including middle name, class/division, DOB, blood group, contact and masked Aadhaar.
- Detail modal displayed the uploaded photo as a 200×200 image and showed only masked Aadhaar. No raw Aadhaar was visible.
- Edit save: `PUT /api/students/128` → 200.
- Delete with receipt: `DELETE /api/students/126` → 409 with the message “Cannot delete student because financial payment receipts (e.g. HMY-RCP-2026-0052) exist. Archive the student enrollment instead.”
- Archive confirmation replaced delete: `PATCH /api/students/126/archive` → 200; row status became `Left (Archived)`.
- Student without receipts: `DELETE /api/students/127` → 200; row disappeared.
- Student without a photo showed initials with no `<img>` element, and the detail modal still loaded correctly.
- Sidebar remained at the same 9 admin modules after all operations.

**Defect D-01 — Editing a student moves DOB back one day (blocking)**

- Student `QA3-MAIN-001` was created with DOB `2014-05-05`.
- After an unrelated edit (city/contact), the database stored `2014-05-04`.
- The directory then displayed `4/5/2014`.
- Reproduced on seeded student `IES-2026-111`: database DOB `2011-03-24`, directory displays `24/3/2011`, but the edit form opens with `2011-03-23`.
- Root cause: MySQL `DATE` is serialized by mysql2 as `2011-03-23T18:30:00.000Z` for a database value of `2011-03-24`. `EditStudentModal.jsx:15` then calls `new Date(student.dob).toISOString().split('T')[0]`, which keeps the UTC date and subtracts a day for the positive local offset.
- Any student edit can therefore corrupt a legal date of birth.

**Network / console**

- Expected 409 delete conflict and 404 photo fetches for a student without a photo.
- No 5xx responses and no page errors.

---

### 4.4 Fees Collection — PASS

**Steps tested**

1. Opened Fees & Collections for 10th/A.
2. Searched for student `IES-2026-111`.
3. Opened the Collect Fee modal, selected the student and checked prefilled values.
4. Entered a partial payment of ₹100 and saved.
5. Rechecked the ledger and receipt data for Aadhaar exposure.

**Observed behaviour**

- Student ledger before payment: total ₹14,400, paid ₹0, balance ₹14,400.
- Modal prefilled ₹1,200 for the first pending month (June), payment mode Cash, and showed June as selected.
- Changed the amount to ₹100 and submitted.
- `POST /api/fees/collect` → 201.
- Receipt `HMY-RCP-2026-0053` (ID 55), amount ₹100, month displayed as `June (Partial)`.
- Toast: “Payment of ₹100 recorded for Tariq Jamil Khan (Receipt: HMY-RCP-2026-0053)”.
- Ledger after payment: paid ₹100, balance ₹14,300, status Due.
- No 12-digit numeric sequence and no `aadhaar` field/word appeared in fee API responses.
- No console errors.

---

### 4.5 Sales / Fee Register & Reports — PASS

**Steps tested**

1. Opened Sales / Fee Register.
2. Searched for receipt `HMY-RCP-2026-0053`.
3. Checked filtered totals and active transaction count.
4. Opened the print preview and inspected the generated receipt HTML.
5. Started the void flow, checked mandatory-reason enforcement, and confirmed the void.
6. Verified database state and the audit entry.

**Observed behaviour**

- Search found the receipt row with student name, GR, 10th/A, `June (Partial)`, Cash, ₹100, status ACTIVE.
- Filtered totals showed ₹100 collected and 1 active transaction.
- Print preview contained the school header, receipt number, student name, GR/roll, class, date and amount.
- Printed output contained no Aadhaar word and no raw 12-digit number.
- Void modal: confirm button was disabled before a reason was entered and enabled after entering a reason.
- `POST /api/fees/receipts/55/void` → 200.
- Row changed to VOIDED; active transaction count changed from 1 to 0; the void action disappeared from the row.
- Database: receipt status `VOIDED`; student ledger reverted to paid ₹0 / balance ₹14,400.
- Audit entry `VOID_RECEIPT` was written with the void reason.

**Limitation:** the browser’s native print dialog was not opened; the print document generated in the hidden frame was verified.

---

### 4.6 Certificates — PARTIAL

**Steps tested**

1. Opened Bonafide Certificates for 10th/A.
2. Searched for student `QA3-MAIN-001`.
3. Checked auto-generated serial, issue date and place.
4. Selected the student, checked the A5 preview, and issued the certificate.
5. Confirmed the issued-log count and reprint output.

**Observed behaviour**

- Auto serial: `HMYMES/BONA-2026-016`.
- Issue date field: `2026-12-15`. Place: `BHIWANDI`.
- Preview contained the student name, GR number and serial number; no Aadhaar.
- `POST /api/certificates/issue` → 201; certificate ID 19.
- Issued Log count incremented from 15 to 16.
- The certificate printed immediately after issuance contained the correct name, GR and serial number.
- No raw 12-digit number appeared in the preview or print frame.

**Defect D-02 — Issued log and reprint show the issue date one day early (blocking)**

- Database `certificate_records.issue_date` = `2026-12-15`.
- Issued Log row displays `2026-12-14`.
- Re-print print preview shows `Date: 2026-12-14`.
- Root cause: the API returns the `DATE` value as `2026-12-14T18:30:00.000Z`. `CertificateHub.jsx:637` slices the ISO string to 10 characters for the log, and `handleReprint` passes the raw serialized date into `buildCertificateHtml`, which also slices it at line 59. The initial print uses the local form-state date, so only the first print is correct.
- This is the same underlying timezone/date-string issue as D-01.

**Network / console**

- No failed API calls, console errors or page errors.

---

### 4.7 ID Cards & Exports — PASS

**Steps tested**

1. Opened ID Cards & Exports.
2. Selected 10th/A for ID cards and downloaded the workbook.
3. Selected 1st/A and “Semester I” for results and downloaded the workbook.
4. Saved both files and verified size and ZIP signature.
5. Called both export endpoints directly as admin, Principal and accountant.

**Observed behaviour**

| Action | UI result | API evidence |
|---|---|---|
| ID cards, 10th/A | `ID_Cards_10th_A.xlsx`, 8,028 bytes | 200, XLSX content type, attachment, `PK` magic |
| Results, 1st/A, Exam 1 | `Results_1st_Exam1.xlsx`, 7,731 bytes | 200, XLSX content type, attachment, `PK` magic |

- Results success message displayed: “Examination Results spreadsheet downloaded.”
- Direct API: admin and Principal both received 200 XLSX files for ID cards and results; accountant received 403 on both.
- Accountant also received 403 on `/api/examinations`; Principal received 200.
- No console errors.

**Cosmetic D-06:** the UI-triggered results filename omits the division (`Results_1st_Exam1.xlsx`), although the API supplies `Results_1st_A_Exam1.xlsx`. Downloading two divisions of the same standard/exam would produce identical local filenames.

---

### 4.8 Marks Entry Grid — PARTIAL

**Steps tested**

1. Opened Marks Entry Grid.
2. Selected 10th, Division A, examination “Semester 1 Exam” (exam ID 35, no pre-existing marks).
3. Confirmed the grid loaded 11 students and 10 subjects with a total maximum of 1,000.
4. Entered 75 in the first subject and 90 in each of the remaining nine subjects for `QA3-MAIN-001`.
5. Checked live total, percentage and grade.
6. Saved all marks, reloaded, navigated back to the grid, and compared values.
7. Visited all nine admin sidebar modules to check navigation stability.

**Observed behaviour**

- Row `#12 QAThree MiddleName Verify` / `QA3-MAIN-001` displayed total **885 / 1000**, percentage **88.5%**, and grade badge **C**.
- Expected grade for 88.5% under the repository’s grading utility is **A2**.
- Save: `POST /api/save-marks` → 200 with “Marks successfully saved and updated”.
- After leaving the page and returning, all ten values were exactly `75, 90, 90, 90, 90, 90, 90, 90, 90, 90`; the total and percentage still displayed 885 / 1000 and 88.5%.
- Database contained the saved marks; no page or console errors.
- All nine admin modules remained in the sidebar and each loaded its main content without layout loss.

**Defect D-03 — Grade badge is wrong for every grade except F (blocking)**

- `calculateGrade()` in `frontend/src/utils/grading.js` returns `A1`, `A2`, `B1`, `B2`, `C1`, `C2`, `D` or `F`.
- `MarksEntry.jsx` still renders branches for `F`, `A+`, `A` and `B`; every other value falls through to a hard-coded **C** badge.
- Confirmed at 88.5%: displayed C, expected A2. Any student scoring A1, A2, B1, B2, C1, C2 or D will see “C”.
- Total and percentage calculations are correct; only the displayed grade is affected.

**Observation D-05 — bulk save materializes blank cells as zero**

- Saving one student’s row also wrote 0 marks for all other students and subjects in the grid: 110 rows for 11 students × 10 subjects.
- This is consistent with a literal “Save All Marks” action, but it can publish zeros for students whose marks were not yet entered. Consider saving only changed cells or asking for confirmation.

---

### 4.9 User Management & Audit Logs — PARTIAL

**Steps tested**

1. Opened User Management as admin.
2. Created a user with role Principal (`staff`) and verified the displayed role label.
3. Reset that user’s password through the inline action.
4. Logged out and logged in as the new user with the new password.
5. Created a second user to capture clean HTTP statuses.
6. Opened Audit Logs and searched for each key action type.
7. Queried user and audit APIs as admin, Principal and accountant.
8. Compared a browser-originated audit IP with a request carrying `X-Forwarded-For`.
9. Scanned audit payloads and the student Aadhaar column for raw 12-digit values.

**Observed behaviour**

- Create user: `POST /api/auth/users` → 201. Row appeared with the Principal label.
- Reset password: `PUT /api/auth/users/:id/reset-password` → 200; “Password updated” toast.
- Login with the reset password succeeded; the new user saw “Principal Portal”, “Role: Principal” and the five Principal modules, with no admin, fees, users or audit modules.
- Audit Logs loaded 84 entries in the table at capture time; the API returned 88 entries by the end of the run.
- Audit entries confirmed for:
  - `CREATE_USER` (5), including the test accounts;
  - `RESET_USER_PASSWORD`;
  - `CREATE_STUDENT` (3);
  - `COLLECT_FEE` (2);
  - `ISSUE_CERTIFICATE` (1);
  - `VOID_RECEIPT` (1);
  - `ARCHIVE_STUDENT` (1);
  - `LOGIN_SUCCESS` (35 at capture).
- Audit table shows timestamp, user, action type, target entity, before/after payload and IP address.
- User API response fields are `user_id`, `username`, `role`, `full_name`, `created_at`; no password hash is returned.
- Admin gets 200 on `/auth/users` and `/auth/audit-logs`; Principal and accountant both get 403.
- No raw 12-digit Aadhaar sequence was visible in the audit UI, audit API payload, or audit database rows. The student Aadhaar column contained no raw 12-digit values.
- No console errors or page errors.

**Defect D-04 — Audit IP accepts a spoofed X-Forwarded-For value (non-blocking security)**

- Browser-originated audit entries logged `::1` as expected.
- A login request sent with `X-Forwarded-For: 203.0.113.9` was recorded in `audit_logs.ip_address` as `203.0.113.9`.
- `backend/utils/auditLogger.js` takes the **first** value from `X-Forwarded-For`; this is client-controlled. `backend/server.js` also sets `trust proxy`, so `req.ip` already provides proxy-aware addressing.
- Fix before deployment: remove the manual first-header preference and use `req.ip`; verify the chosen Render proxy overwrites rather than blindly appends client-supplied forwarding headers.

---

## 5. Role Access Matrix

**Legend:** ✅ allowed and observed; ⛔ blocked (HTTP 403 or module absent from UI); n/a not applicable.

| Module | Admin | Principal (`staff`) | Accountant | Evidence |
|---|:---:|:---:|:---:|---|
| Dashboard | ✅ | ✅ | ✅ | All three roles load the dashboard |
| Student Directory | ✅ | ✅ | ⛔ | `GET /students`: 200 / 200 / 403; module hidden for accountant |
| Fees & Collections | ✅ | ⛔ | ✅ | `GET /fees/students`: 200 / 403 / 200 |
| Sales / Fee Register | ✅ | ⛔ | ✅ | Module visible to admin/accountant only; API routes guarded for admin/accountant |
| Bonafide Certificates | ✅ | ✅ | ✅ | `GET /certificates/history`: 200 for all three |
| ID Cards & Exports | ✅ | ✅ | ⛔ | Exports: 200 / 200 / 403 |
| Marks Entry Grid | ✅ | ✅ | ⛔ | `/examinations` and `/marks-grid`: 200 / 200 / 403 |
| User Management | ✅ | ⛔ | ⛔ | `/auth/users`: 200 / 403 / 403 |
| Audit Logs | ✅ | ⛔ | ⛔ | `/auth/audit-logs`: 200 / 403 / 403 |
| Void Receipt | ✅ | ⛔ | ⛔ | Void button rendered only for admin; backend route is admin-only |

The visible sidebar matches the API permissions for every tested role.

---

## 6. Test Data & Cleanup Log

All test records were confined to the temporary database on port 3307. No production database, production API, or production file storage was used.

| Test item | Identifier | Action | Cleanup |
|---|---|---|---|
| Student with photo, middle name, corrupted edit | `QA3-MAIN-001`, ID 128 | Created via UI; photo uploaded; edited; marks and certificate recorded | Temp DB discarded; uploaded photo deleted |
| Student with receipt, archive flow | `QA3-CONFLICT-001`, ID 126 | Created via API setup; receipt created; archived as Left | Temp DB discarded |
| Student with plain delete | `QA3-DELETE-001`, ID 127 | Created and deleted via UI | Temp DB discarded |
| Existing student used for fee test | `IES-2026-111`, ID 115 | ₹100 receipt created and then voided; ledger restored | Temp DB discarded |
| Receipt for archive test | `HMY-RCP-2026-0052` | Active receipt on archived student | Temp DB discarded |
| Receipt for fee/void test | `HMY-RCP-2026-0053`, ID 55 | Created, printed, voided | Temp DB discarded |
| Certificate | `HMYMES/BONA-2026-016`, ID 19 | Issued and reprinted | Temp DB discarded |
| Marks | Exam 35, 110 mark rows | Entered through the grid | Temp DB discarded |
| QA users | `qa_principal`, `qa_accountant`, `qa_ui_user`, `qa_ui_user2` | Created/reset during testing | Temp DB discarded |
| QA photo | `qa2-photo.png` | Used for upload test | Deleted |
| Downloaded workbooks | ID cards and results XLSX | Download verification | Deleted |
| Playwright artifacts | Console log, page snapshot, download copies | Generated during this run | Deleted |
| Temporary MySQL instance | `127.0.0.1:3307` | Seeded from backup | Shut down and data directory deleted |

**Environment restored**

- Frontend and backend processes stopped.
- Temporary MySQL 8 instance shut down and removed.
- Real `MySQL80` service remains **Stopped**.
- No changes were made to production data or tracked source files during testing.

---

## 7. Prioritized Fix List Before Handover

### P1 — Must fix before client handover

| ID | Defect | Recommended fix | Verification |
|---|---|---|---|
| **D-01** | Student edit shifts DOB back one day | Treat MySQL `DATE` as a calendar date, not a UTC timestamp. Prefer `dateStrings: ['DATE']` in the mysql2 pool and update `EditStudentModal` to use the returned `YYYY-MM-DD` string. Add a create → edit → reload → DB comparison test. | Created DOB, edit form value and DB value must remain identical for at least three timezone offsets. |
| **D-02** | Certificate issued log/reprint date is one day early | Apply the same calendar-date handling to certificate `issue_date`; format the issued-log row and reprint from a local `YYYY-MM-DD` value rather than slicing an ISO timestamp. | DB, issued log and reprint must all show `2026-12-15` for a certificate issued on that date. |
| **D-03** | Marks grade badge shows C for A1/A2/B1/B2/C1/C2/D | Update the badge mapping in `MarksEntry.jsx` to render the actual value returned by `calculateGrade()`, with correct colours for all eight grades. | 88.5% must show A2; add boundary tests for 90 (A1), 80 (A2), 35 (D) and 34.9 (F). |

### P2 — Fix before deployment

| ID | Defect | Recommended fix | Verification |
|---|---|---|---|
| **D-04** | Audit IP can be set with a spoofed `X-Forwarded-For` header | Use proxy-aware `req.ip` after `trust proxy`; do not prefer the first client-supplied forwarding header. Confirm Render’s forwarding behaviour. | A request with a forged `X-Forwarded-For` must still record the real client IP, or the trusted proxy IP, not the forged value. |

### P3 — Improve before/after handover

| ID | Item | Recommendation |
|---|---|---|
| **D-05** | “Save All Marks” writes zeros for untouched students | Save only changed cells, or warn that blank cells will be stored as zero. Otherwise a partial entry can publish zeros for the whole class. |
| **D-06** | Results download filename omits division | Include the division in the frontend download filename to avoid overwriting results for another division of the same standard/exam. |

---

## 8. Sign-off

The application is functionally strong across all tested roles, and the earlier fix set behaves correctly in the local working tree. Handover should wait for the three P1 defects to be fixed and regression-tested. The P2 audit-IP change should be resolved before the working tree is deployed, because it is part of the uncommitted changes.

After fixes, repeat at minimum:

1. Create and edit a student across a date boundary; confirm DOB is unchanged in the database.
2. Issue and reprint a certificate; confirm the date matches in the database, log and print.
3. Enter marks for known percentages; confirm all eight grade labels.
4. Run one production smoke test on the deployed URLs with an admin, a Principal and an accountant.
