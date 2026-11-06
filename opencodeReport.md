# Production Audit Report — H.M.Y. Matru English School ERP

**Test Date:** Sat Nov 07 2026  
**Tool:** Playwright CLI (`microsoft/playwright-cli`)  
**Browser:** Chromium (headless shell)  
**Production Frontend:** https://hmy-school.vercel.app/  
**Production Backend:** https://islamiya.onrender.com/api/  
**Credentials tested:** `admin` / `password123`

---

## Executive Summary

| Check | Result |
|-------|--------|
| Frontend loads (Vercel) | ✅ PASS |
| Login form renders | ✅ PASS |
| Credential input accepted | ✅ PASS |
| Sign In button clickable | ✅ PASS |
| Login API (`POST /api/auth/login`) | ❌ **FAIL** — HTTP 500 |
| Session cookie (`hmy_token`) set | ❌ **FAIL** — no cookie received |
| Dashboard loads after login | ❌ **FAIL** — login blocked by backend error |

**Overall Verdict: ❌ CRITICAL FAILURE** — The production application cannot be used. Users cannot log in because the backend API at `https://islamiya.onrender.com` returns HTTP 500 on the authentication endpoint.

---

## 1. Navigation & Page Load

| Step | Result | Details |
|------|--------|---------|
| Navigate to https://hmy-school.vercel.app/ | ✅ PASS | Page title: "H.M.Y. Matru English School Management" |
| Login form displays | ✅ PASS | Username field, password field, Sign In button all present |
| Console errors on initial load | 1 error | `404` for `/vite.svg` (missing favicon — minor, non-blocking) |

---

## 2. Login Attempt

| Step | Result | Details |
|------|--------|---------|
| Fill username: `admin` | ✅ PASS | Value accepted in textbox |
| Fill password: `password123` | ✅ PASS | Value accepted in password field |
| Click "Sign In" | ✅ PASS | Button click registered |
| POST `https://islamiya.onrender.com/api/auth/login` | ❌ **HTTP 500** | Backend returns Internal Server Error |
| Error displayed on page | "Internal server error" | Shown in the login error banner |
| Navigation to dashboard | ❌ Blocked | Page remains on login screen |

---

## 3. Network Errors & Failed API Requests

| # | URL | Method | Status | Error Type | Severity |
|---|-----|--------|--------|------------|----------|
| 1 | `https://hmy-school.vercel.app/vite.svg` | GET | 404 | Missing resource (favicon) | Low — cosmetic only |
| 2 | `https://islamiya.onrender.com/api/auth/login` | POST | 500 | **Internal Server Error** | **Critical — blocks all app usage** |

### Error Details from Console

```
[ERROR] Failed to load resource: the server responded with a status of 500 ()
  @ https://islamiya.onrender.com/api/auth/login:0

[ERROR] Login failed: AxiosError: Request failed with status code 500
  at ny (https://hmy-school.vercel.app/assets/index-43L3PdUc.js:162:12196)
  at XMLHttpRequest.L (https://hmy-school.vercel.app/assets/index-43L3PdUc.js:162:19598)
  @ https://hmy-school.vercel.app/assets/index-43L3PdUc.js:167
```

**No CORS failures** were observed — the frontend successfully reaches the backend; the backend itself is returning an error.

---

## 4. Session Cookie Check

| Check | Result | Details |
|-------|--------|---------|
| `hmy_token` cookie set | ❌ **FAIL** | No cookie received — login failed before any token could be issued |
| HttpOnly flag | N/A | No cookie to inspect |
| SameSite flag | N/A | No cookie to inspect |

Since the `/api/auth/login` endpoint returns HTTP 500, no JWT token is ever issued, and therefore no `hmy_token` cookie is set in the browser. The user remains unauthenticated and cannot access any protected module.

---

## 5. Screenshot Evidence

A screenshot of the failed login state was captured:
- **File:** `.playwright-cli/page-2026-11-06T19-29-09-724Z.png`
- **State:** Login page with "Internal server error" message displayed, both credentials filled in

---

## 6. Root Cause Analysis

The frontend (hosted on Vercel at `hmy-school.vercel.app`) is correctly configured and loads without issues. However, it makes API calls to the backend hosted on Render at `islamiya.onrender.com`. The backend's `/api/auth/login` endpoint is returning **HTTP 500 (Internal Server Error)**, which means:

1. The backend server is running and reachable (it responds, not a connection timeout)
2. The server encounters an unhandled exception when processing the login request
3. This could be due to: database connection failure, missing environment variables (JWT_SECRET, ENCRYPTION_KEY), unhandled exception in the login handler, or a crash in the server process

This is a **backend deployment issue** on the Render side, not a frontend or CORS issue.

---

## 7. Recommendations

### Immediate (Critical)

1. **Check Render backend logs** — View the Render dashboard logs for `islamiya.onrender.com` to identify the specific exception causing HTTP 500 on `/api/auth/login`.
2. **Verify environment variables** — Ensure `JWT_SECRET`, `ENCRYPTION_KEY`, `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` are all set in the Render environment.
3. **Verify database connectivity** — Ensure the Render backend can connect to the MySQL database (the login endpoint queries the `users` table).
4. **Redeploy the backend** — After fixing the environment/configuration, redeploy to Render.

### Verification After Fix

Once the backend is fixed, re-run this audit to confirm:
- `POST /api/auth/login` returns HTTP 200 with `Set-Cookie: hmy_token=...; HttpOnly; SameSite=Strict`
- Browser stores the `hmy_token` cookie
- Dashboard loads successfully after login
- All 9 modules are accessible

---

## 8. Screenshot Reference

- **Failure screenshot:** `.playwright-cli/page-2026-11-06T19-29-09-724Z.png` — shows login page with "Internal server error" banner and both credentials filled in.

---

*Report generated by Playwright CLI automated production audit on Sat Nov 07 2026.*
