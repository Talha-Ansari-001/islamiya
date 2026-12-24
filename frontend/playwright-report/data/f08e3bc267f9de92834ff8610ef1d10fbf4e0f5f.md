# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: e2e-audit.spec.js >> 2. STUDENT ADMISSION FORM - FIXED >> 2.5 Verify submitted student in database via API
- Location: tests\e2e-audit.spec.js:372:3

# Error details

```
AggregateError: apiRequestContext.get: connect ECONNREFUSED ::1:5000
connect ECONNREFUSED 127.0.0.1:5000
Call log:
  - → GET http://localhost:5000/api/students?search=QA-E2E-FIX-001
    - user-agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/160.0.8195.19 Safari/537.36
    - accept: */*
    - accept-encoding: gzip,deflate,br
    - Cookie:

```

# Page snapshot

```yaml
- generic [ref=e4]:
  - generic [ref=e5]:
    - generic [ref=e6]: H
    - heading "H.M.Y. Matru English School" [level=1] [ref=e7]
    - paragraph [ref=e8]: Sign in to your ERP account
  - generic [ref=e9]: Unable to reach the server. It may be starting up or your connection was interrupted — please retry.
  - generic [ref=e13]:
    - generic [ref=e14]:
      - generic [ref=e15]: Username
      - textbox "Username" [required] [ref=e20]:
        - /placeholder: Enter username
        - text: admin
    - generic [ref=e21]:
      - generic [ref=e22]: Password
      - textbox "Password" [required] [ref=e27]:
        - /placeholder: ••••••••
        - text: password123
    - button "Sign In" [active] [ref=e28] [cursor=pointer]
  - generic [ref=e30]: Quantify Infotech • Secure School Management ERP
```