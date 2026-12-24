# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: e2e-audit.spec.js >> 1. AUTH, ROLES & SESSION LIFECYCLE >> 1.8 Unauthenticated 401 handling
- Location: tests\e2e-audit.spec.js:126:3

# Error details

```
AggregateError: apiRequestContext.get: connect ECONNREFUSED ::1:5000
connect ECONNREFUSED 127.0.0.1:5000
Call log:
  - → GET http://localhost:5000/api/students
    - user-agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/160.0.8195.19 Safari/537.36
    - accept: */*
    - accept-encoding: gzip,deflate,br

```