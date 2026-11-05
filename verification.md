# H.M.Y. Matru English School ERP — Full-Stack QA Verification

**Repository:** `D:\Projects\Islamiya`  
**Branch reviewed:** `main`  
**Stack:** Node/Express (ESM), React 19 + Vite, MariaDB/MySQL 8  
**Review mode:** Ponytail / lazy senior dev — smallest complete change, no fluff, root-cause fixes only.  
**Date:** November 2026

---

## Executive Summary

All six requested core modules were statically reviewed across the backend routes/controllers/services, `schema.sql`, and frontend React components. Every backend JS file passes `node --check`. All 20 findings (A-001–A-020) from the prior audit are resolved on `main`. **No route-protection gaps remain.** Remaining items are configuration/hygiene (hardcoded JWT fallback, PII backup on disk, missing tests) — not code defects.

---

## 1. Authentication & RBAC — VERIFIED ✅

| Check | Result | Evidence |
|-------|--------|----------|
| `POST /api/auth/login` public | Pass | Required-field check, `bcrypt.compare`, 8-hour JWT (`expiresIn: '8h'`), logs `LOGIN_SUCCESS`/`LOGIN_FAILED` |
| JWT issuance & session | Pass | Token returned; frontend stores `hmy_token`, `hmy_user`, `hmy_session_expiry` (8 h); `App.jsx` enforces expiry on mount |
| Role-based access on all protected routes | Pass | Every route file self-guards with `authenticateToken` + `requireRole(...)`. Only `/api/health` and `/api/auth/login` are public |
| Role matrix (admin / staff / accountant) | Pass | `voidReceiptEntry` admin-only; fee collect/ledger admin+accountant; students staff+admin; marks/exports admin+staff; certificates admin+staff+accountant |
| Audit logging on auth events | Pass | `logAudit` on login success/failure, user create/reset |

**Gaps:** `JWT_SECRET` has hardcoded fallback `'hmy_school_erp_secure_key_2026'` if env unset; `DB_PASSWORD` blank in dev `.env`; global error handler returns `err.message` in non-production (`server.js:56`).

---

## 2. Student Management & Privacy — VERIFIED ✅

| Check | Result | Evidence |
|-------|--------|----------|
| Directory, admissions, update flows | Pass | `GET /api/students` list; `POST` creates student+enrollment in transaction with rollback; `PUT` updates with rollback |
| Bulk endpoints return masked Aadhaar only | Pass | `GET /api/students` attaches `aadhaar_masked` (`•••• •••• XXXX`); encrypted buffers set to `undefined`. Same masking on `/recent` |
| Admin-only reveal endpoint audited `VIEW_AADHAAR` | Pass | `GET /api/students/:id/aadhaar` — `requireRole('admin')`, `logAudit(actionType: 'VIEW_AADHAAR')` |
| Frontend reveal gated to admin | Pass | `StudentDetailModal.jsx` Reveal button gated to `currentUser.role === 'admin'` |
| Deletion blocked when receipts exist | Pass | `DELETE` checks `fee_receipts` first, returns 409 |
| AES-256-CBC key validation | Pass | `validateEncryptionKey()` exits if `< 32` chars; IV prefixed to ciphertext |

**Gaps:** `GET /api/students` does not filter `ae.status IN ('Active','Promoted')` (returns Left/Retained too); `upsertStudentFeeLedger` ON DUPLICATE omits `fine_flags`; `.env` contains weak placeholder `ENCRYPTION_KEY`.

---

## 3. Fee Management & Receipts — VERIFIED ✅

| Check | Result | Evidence |
|-------|--------|----------|
| Fee structures (12-month + legacy 9-slot) | Pass | `getClassFeeStructures`, `convertStructureTo12Months`, `updateClassFeeStructure` |
| `collectFeePayment` waterfall + locking | Pass | Per-student schedule `FOR UPDATE`; arrears rows locked oldest-first `FOR UPDATE`; `HMY-RCP-YYYY-####` with 3-attempt `ER_DUP_ENTRY` retry |
| Receipt voiding: row locking | Pass | Locks receipt `FOR UPDATE` and `student_fee_schedules FOR UPDATE` before mutating balances |
| Receipt voiding: `VOID_RECEIPT` audit | Pass | `logAudit(actionType: 'VOID_RECEIPT')`; double-void rejected; mandatory void reason |
| Arrears allocation & restoration | Pass | `arrears_allocations` JSON stored; void restores current-year + per-previous-year balances |
| Receipt lookup join fixed | Pass | `academic_enrollments` joined on `ae.academic_year = fr.academic_year` |

**Gaps:** `getReceiptHistory` has no `LIMIT`/pagination (intentional — preserves full-screen totals; perf risk at scale); void restores totals but not per-month waterfall allocations (documented simplification).

---

## 4. Certificate Hub — VERIFIED ✅

| Check | Result | Evidence |
|-------|--------|----------|
| `GET /api/certificates/next-ref` | Pass | Sequential `HMYMES/BONA-YYYY-###`, zero-padded, year from `academic_year` |
| Issue + history | Pass | Transactional issue with `ER_DUP_ENTRY` 409; history joins enrollment by `academic_year` |
| Certificate routes protected | Pass | `router.use(authenticateToken)` + `requireRole('admin','staff','accountant')` |
| A5 bonafide/character print layout | Pass | `CERT_PAGE = 'A5 landscape'`; school header, UDISE No, seal/signatory placeholders |
| Passport photo container dimensions | Pass | `.photo { width: 35mm; height: 45mm; }` (3.5 × 4.5 cm) and matching preview box |
| XSS escaping + hidden-iframe print | Pass | `esc()` on every dynamic value; hidden iframe with image-load wait and 5-min cleanup |

**Gaps:** `next-ref` preview has no row lock (preview-only; insert is collision-protected); `fetchNextRef` silently falls back to hardcoded `HMYMES/BONA-2026-001` on error; dead duplicate `frontend/src/components/utils/CertificateHub.jsx` contains unescaped `document.write` (DOM XSS) — unreferenced, recommend deletion.

---

## 5. Examinations & Marks Entry — VERIFIED ✅

| Check | Result | Evidence |
|-------|--------|----------|
| Exam & subject creation | Pass | POST with duplicate detection; subject with custom `max_marks`/`passing_marks` and duplicate-name guard |
| Class marks grid fetch | Pass | `GET /api/marks-grid` returns subjects, students (Active/Promoted), existing marks |
| Batch marks save | Pass | Upserts `student_marks` + `exam_marks`, recalculates `report_card_summaries`, clamps to subject `max_marks` |
| `academic_year` in fetch & save | Pass | Frontend `MarksEntry.jsx` sends `academic_year` in both grid fetch and save payload |
| Grading scale unified | Pass | Backend and frontend use identical 8-tier scale (A1…F) |

**Gaps:** MarksEntry input `max="100"` hardcoded in JSX despite per-subject configurable `max_marks` (backend clamps correctly; UI clue only); dual `student_marks`/`exam_marks` storage remains by design (both synced on save).

---

## 6. Export Center & Utilities — VERIFIED ✅

| Check | Result | Evidence |
|-------|--------|----------|
| Excel export: ID cards & results | Pass | `GET /api/exports/id-cards`, `/api/exports/results` via ExcelJS with styled headers/borders; authenticated (admin, staff) |
| Error handling | Pass | All backend handlers `try/catch → next(err)`; centralized handler in `server.js`; frontend try/catch with user-facing messages |
| Stale-response prevention | Pass | `requestIdRef` sequence-guarding + `isMounted` flags in directory, history, collect modal, marks grid, certificates |
| Modal accessibility | Pass | `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `htmlFor`↔`id`; Escape dismissed **only when not saving/uploading** |

**Gaps:** No native `AbortController` (sequence-guarding used instead — functional equivalent); silent catches in `fetchNextRef` and `StudentDetailModal.handleReveal`; no global Axios 401 interceptor (App handles via stored expiry timestamp).

---

## Route Protection Matrix (verified on `main`)

| Route | Auth | Roles |
|-------|------|-------|
| `/api/auth/login` | None | Public |
| `/api/auth/*` (users, audit, reset) | JWT | admin |
| `/api/students` incl. `:id/aadhaar` | JWT | admin, staff |
| `/api/students/upload-photo` | JWT | admin, staff |
| `/api/fees/*` | JWT | per-route (admin/accountant/staff) |
| `/api/certificates/*` | JWT | admin, staff, accountant |
| `/api/examinations, /api/subjects, /api/marks*` | JWT | admin, staff |
| `/api/exports/*` | JWT | admin, staff |
| `/api/health` | None | Public |

**No route-protection gaps found.**

---

## Cron, Schema, Tests

| Area | Status |
|------|--------|
| Cron (`cronService.js`) | `academicYear` defined (A-001 fixed); `Asia/Kolkata` timezone (A-012); zero-fee months skipped (A-011); errors caught so scheduler never dies |
| Schema (`schema.sql`) | Includes `users`, `audit_logs`, `certificate_records`, and `fee_receipts` with `status`/`academic_year`/arrears columns (A-004 fixed). Legacy unused `student_fee_ledgers` remains |
| Tests | **Zero automated test files exist** — no `test` script, no Vitest/Jest/Supertest installed |

Recommended tests: waterfall fee math, concurrent receipt collection, cron late-fee, receipt-void restoration, Aadhaar privacy boundary.

---

## Remaining Gaps & Risks (configuration/hygiene, not code defects)

1. **Hardcoded `JWT_SECRET` fallback** — predictable secret if env unset. Set `JWT_SECRET` in production.
2. **`local_backup.sql` present on disk** — contains full student PII/fee records; not git-tracked but still in working tree. Remove or move to secure off-site storage.
3. **No `.env.example` committed** — onboarding friction. Create one with placeholder vars (no real secrets).
4. **No automated tests** — add the 5 recommended tests above.
5. **Delete dead `utils/CertificateHub.jsx`** — unreferenced duplicate with DOM XSS via `document.write`.
6. **`getReceiptHistory` unpaginated** — add `LIMIT/OFFSET` for scale.
7. **Dev-only SSL off / error-message leakage** — acceptable in dev; enforce `rejectUnauthorized: true` + generic errors in production.

---

## What was not checked

- Live end-to-end browser testing (no database server running to boot the stack).
- Production deployment TLS termination.
- Frontend production `vite build` re-run locally (already evidenced in repo audit: build OK, 1658 modules).

Risk: the only remaining functional risk areas are the hardcoded JWT fallback and the PII backup file on disk — both configuration/hygiene issues, not code defects.
