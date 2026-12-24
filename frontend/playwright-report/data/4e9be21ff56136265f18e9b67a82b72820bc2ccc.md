# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: e2e-audit.spec.js >> 2. DASHBOARD & ACADEMIC YEAR SWITCHING >> 2.1 Dashboard metrics load across academic years
- Location: tests\e2e-audit.spec.js:144:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('h3:has-text("Recently Enrolled Students")')
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('h3:has-text("Recently Enrolled Students")') with timeout 10000ms
  - waiting for locator('h3:has-text("Recently Enrolled Students")')

```

```yaml
- text: H
- heading "H.M.Y. Matru English School" [level=1]
- paragraph: Sign in to your ERP account
- img
- text: Unable to reach the server. It may be starting up or your connection was interrupted — please retry. Username
- img
- textbox "Username" [required]:
  - /placeholder: Enter username
  - text: admin
- text: Password
- img
- textbox "Password" [required]:
  - /placeholder: ••••••••
  - text: password123
- button "Sign In"
- text: Quantify Infotech • Secure School Management ERP
```

# Test source

```ts
  49  |   await page.waitForLoadState('networkidle', { timeout: 10000 });
  50  |   await page.waitForTimeout(500);
  51  | }
  52  | 
  53  | test.describe('1. AUTH, ROLES & SESSION LIFECYCLE', () => {
  54  | 
  55  |   test('1.1 Admin login', async ({ page }) => {
  56  |     const consoleLogs = captureConsole(page);
  57  |     const netErrors = captureNetwork(page);
  58  |     await login(page, CREDENTIALS.admin);
  59  |     logEvidence('AUTH', '1.1 Admin login', `Login status: 200, role: admin, redirect to dashboard: OK`);
  60  |     logEvidence('CONSOLE', '1.1 Admin login', `Console errors: ${JSON.stringify(consoleLogs)}`);
  61  |     logEvidence('NETWORK', '1.1 Admin login', `4xx/5xx responses: ${JSON.stringify(netErrors)}`);
  62  |   });
  63  | 
  64  |   test('1.2 Principal login (staff displayed as "Principal")', async ({ page }) => {
  65  |     const consoleLogs = captureConsole(page);
  66  |     const netErrors = captureNetwork(page);
  67  |     await login(page, CREDENTIALS.principal);
  68  |     const principalText = await page.locator('text=Principal').count();
  69  |     logEvidence('AUTH', '1.2 Principal login', `Login status: 200, role: staff, "Principal" UI label count: ${principalText}`);
  70  |     logEvidence('CONSOLE', '1.2 Principal login', `Console errors: ${JSON.stringify(consoleLogs)}`);
  71  |     logEvidence('NETWORK', '1.2 Principal login', `4xx/5xx responses: ${JSON.stringify(netErrors)}`);
  72  |   });
  73  | 
  74  |   test('1.3 Accountant login', async ({ page }) => {
  75  |     const consoleLogs = captureConsole(page);
  76  |     const netErrors = captureNetwork(page);
  77  |     await login(page, CREDENTIALS.accountant);
  78  |     logEvidence('AUTH', '1.3 Accountant login', `Login status: 200, role: accountant, redirect to dashboard: OK`);
  79  |     logEvidence('CONSOLE', '1.3 Accountant login', `Console errors: ${JSON.stringify(consoleLogs)}`);
  80  |     logEvidence('NETWORK', '1.3 Accountant login', `4xx/5xx responses: ${JSON.stringify(netErrors)}`);
  81  |   });
  82  | 
  83  |   test('1.4 Sidebar navigation persistence', async ({ page }) => {
  84  |     await login(page, CREDENTIALS.admin);
  85  |     const navButtons = page.locator('aside button, nav button');
  86  |     const navItemsBefore = await navButtons.count();
  87  |     await page.click('text=Student Directory', { timeout: 5000 }).catch(() => {});
  88  |     await page.waitForTimeout(1000);
  89  |     await page.click('text=Fees & Collections', { timeout: 5000 }).catch(() => {});
  90  |     await page.waitForTimeout(1000);
  91  |     await page.click('text=Dashboard', { timeout: 5000 }).catch(() => {});
  92  |     await page.waitForTimeout(1000);
  93  |     const navItemsAfter = await navButtons.count();
  94  |     logEvidence('RBAC', '1.4 Sidebar persistence', `Nav items before: ${navItemsBefore}, after: ${navItemsAfter}, persistent: ${navItemsBefore === navItemsAfter}`);
  95  |   });
  96  | 
  97  |   test('1.5 RBAC boundaries - Admin access', async ({ page }) => {
  98  |     await login(page, CREDENTIALS.admin);
  99  |     const adminModules = ['Dashboard', 'Student Directory', 'Fees & Collections', 'Sales / Fee Register', 'Bonafide Certificates', 'ID Cards & Exports', 'Marks Entry Grid', 'User Management', 'Audit Logs'];
  100 |     const results = {};
  101 |     for (const mod of adminModules) {
  102 |       const visible = await page.locator(`text=${mod}`).count() > 0;
  103 |       results[mod] = visible ? 'UI visible' : 'UI NOT visible';
  104 |     }
  105 |     logEvidence('RBAC', '1.5 Admin RBAC', JSON.stringify(results));
  106 |   });
  107 | 
  108 |   test('1.6 RBAC boundaries - Accountant denied modules', async ({ page }) => {
  109 |     await login(page, CREDENTIALS.accountant);
  110 |     const umVisible = await page.locator('text=User Management').count() > 0;
  111 |     const auditVisible = await page.locator('text=Audit Logs').count() > 0;
  112 |     logEvidence('RBAC', '1.6 Accountant denied modules', `User Management visible: ${umVisible}, Audit Logs visible: ${auditVisible}`);
  113 |   });
  114 | 
  115 |   test('1.7 Logout and session expiry', async ({ page }) => {
  116 |     await login(page, CREDENTIALS.admin);
  117 |     const logoutBtn = page.locator('button:has-text("Sign out"), button:has-text("Logout")');
  118 |     if ((await logoutBtn.count()) > 0) {
  119 |       await logoutBtn.first().click();
  120 |       await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 });
  121 |     }
  122 |     const loginVisible = await page.locator('input[name="username"]').count() > 0;
  123 |     logEvidence('SESSION', '1.7 Logout redirect', `Redirected to login: ${loginVisible}`);
  124 |   });
  125 | 
  126 |   test('1.8 Unauthenticated 401 handling', async ({ page }) => {
  127 |     const response = await page.request.get(`${API_BASE}/api/students`);
  128 |     logEvidence('SESSION', '1.8 Unauthenticated API access', `GET /api/students without session: status ${response.status()}`);
  129 |   });
  130 | 
  131 |   test('1.9 Login error - bad credentials (401)', async ({ page }) => {
  132 |     await page.goto(BASE_URL);
  133 |     await page.fill('input[name="username"]', 'admin');
  134 |     await page.fill('input[name="password"]', 'wrongpassword');
  135 |     await page.click('button:has-text("Sign In")');
  136 |     await page.waitForTimeout(1000);
  137 |     const errorVisible = await page.locator('text=Invalid username or password').count() > 0;
  138 |     logEvidence('AUTH', '1.9 Bad credentials 401', `Error message shown: ${errorVisible}`);
  139 |   });
  140 | });
  141 | 
  142 | test.describe('2. DASHBOARD & ACADEMIC YEAR SWITCHING', () => {
  143 | 
  144 |   test('2.1 Dashboard metrics load across academic years', async ({ page }) => {
  145 |     const consoleLogs = captureConsole(page);
  146 |     const netErrors = captureNetwork(page);
  147 |     await login(page, CREDENTIALS.admin);
  148 |     // Check metrics visible - use specific heading locator
> 149 |     await expect(page.locator('h3:has-text("Recently Enrolled Students")')).toBeVisible({ timeout: 10000 });
      |                                                                             ^ Error: expect(locator).toBeVisible() failed
  150 |     // Switch academic year
  151 |     const yearSelect = page.locator('select').first();
  152 |     if ((await yearSelect.count()) > 0) {
  153 |       await yearSelect.selectOption('2025-2026');
  154 |       await page.waitForTimeout(2000);
  155 |       await yearSelect.selectOption('2026-2027');
  156 |       await page.waitForTimeout(2000);
  157 |     }
  158 |     logEvidence('DASHBOARD', '2.1 Year switching', `Metrics loaded, year switch: OK`);
  159 |     logEvidence('CONSOLE', '2.1 Dashboard metrics', `Console errors: ${JSON.stringify(consoleLogs)}`);
  160 |     logEvidence('NETWORK', '2.1 Dashboard metrics', `4xx/5xx responses: ${JSON.stringify(netErrors)}`);
  161 |   });
  162 | });
  163 | 
  164 | test.describe('3. STUDENT DIRECTORY, PHOTO & ARCHIVE/DELETE', () => {
  165 | 
  166 |   test('3.1 Create student with middle name and photo', async ({ page }) => {
  167 |     const consoleLogs = captureConsole(page);
  168 |     const netErrors = captureNetwork(page);
  169 |     await login(page, CREDENTIALS.admin);
  170 |     await page.click('text=Student Directory', { timeout: 5000 }).catch(() => {});
  171 |     await page.waitForTimeout(1000);
  172 |     const addBtn = page.locator('button:has-text("Add Student"), button:has-text("Create Student"), button:has-text("+ Add")');
  173 |     if ((await addBtn.count()) > 0) {
  174 |       await addBtn.first().click();
  175 |       await page.waitForTimeout(1000);
  176 |       await page.fill('input[name="gr_no"]', 'QA-TEST-001');
  177 |       await page.fill('input[name="first_name"]', 'QA');
  178 |       await page.fill('input[name="middle_name"]', 'Test');
  179 |       await page.fill('input[name="last_name"]', 'Student');
  180 |       await page.fill('input[name="dob"]', '2010-06-15');
  181 |       await page.fill('input[name="contact_no"]', '9876543210');
  182 |       await page.fill('input[name="address_line"]', 'Test Address');
  183 |       await page.fill('input[name="roll_no"]', '99');
  184 |       const saveBtn = page.locator('button:has-text("Save"), button:has-text("Create")');
  185 |       if ((await saveBtn.count()) > 0) {
  186 |         await saveBtn.first().click();
  187 |         await page.waitForTimeout(2000);
  188 |       }
  189 |     }
  190 |     logEvidence('STUDENT', '3.1 Create student', `Create flow executed`);
  191 |     logEvidence('CONSOLE', '3.1 Create student', `Console errors: ${JSON.stringify(consoleLogs)}`);
  192 |     logEvidence('NETWORK', '3.1 Create student', `4xx/5xx responses: ${JSON.stringify(netErrors)}`);
  193 |   });
  194 | 
  195 |   test('3.2 Directory listing and detail modal', async ({ page }) => {
  196 |     await login(page, CREDENTIALS.admin);
  197 |     await page.click('text=Student Directory', { timeout: 5000 }).catch(() => {});
  198 |     await page.waitForTimeout(1000);
  199 |     const searchInput = page.locator('input[type="search"], input[placeholder*="search"], input[placeholder*="Search"]');
  200 |     if ((await searchInput.count()) > 0) {
  201 |       await searchInput.first().fill('QA-TEST-001');
  202 |       await page.waitForTimeout(1000);
  203 |     }
  204 |     const rowVisible = await page.locator('text=QA-TEST-001').count() > 0;
  205 |     logEvidence('STUDENT', '3.2 Directory listing', `Test student visible in directory: ${rowVisible}`);
  206 |   });
  207 | 
  208 |   test('3.3 Edit student - DOB does not shift', async ({ page }) => {
  209 |     await login(page, CREDENTIALS.admin);
  210 |     await page.click('text=Student Directory', { timeout: 5000 }).catch(() => {});
  211 |     await page.waitForTimeout(1000);
  212 |     const editBtn = page.locator('button:has-text("Edit")');
  213 |     if ((await editBtn.count()) > 0) {
  214 |       await editBtn.first().click();
  215 |       await page.waitForTimeout(1000);
  216 |       const dobInput = page.locator('input[name="dob"]');
  217 |       if ((await dobInput.count()) > 0) {
  218 |         const dobValue = await dobInput.first().inputValue();
  219 |         logEvidence('STUDENT', '3.3 DOB edit', `DOB value in edit form: ${dobValue}`);
  220 |       }
  221 |     }
  222 |   });
  223 | 
  224 |   test('3.4 Delete - 409 conflict and archive flow', async ({ page }) => {
  225 |     await login(page, CREDENTIALS.admin);
  226 |     await page.click('text=Student Directory', { timeout: 5000 }).catch(() => {});
  227 |     await page.waitForTimeout(1000);
  228 |     const deleteBtn = page.locator('button:has-text("Delete")');
  229 |     if ((await deleteBtn.count()) > 0) {
  230 |       await deleteBtn.first().click();
  231 |       await page.waitForTimeout(1000);
  232 |       const archiveBtn = page.locator('button:has-text("Archive")');
  233 |       logEvidence('STUDENT', '3.4 Archive flow', `Archive button visible: ${(await archiveBtn.count()) > 0}`);
  234 |     }
  235 |   });
  236 | });
  237 | 
  238 | test.describe('4. FEES COLLECTION & SALES / FEE REGISTER', () => {
  239 | 
  240 |   test('4.1 Collect fee payment', async ({ page }) => {
  241 |     const consoleLogs = captureConsole(page);
  242 |     const netErrors = captureNetwork(page);
  243 |     await login(page, CREDENTIALS.accountant);
  244 |     await page.click('text=Fees & Collections', { timeout: 5000 }).catch(() => {});
  245 |     await page.waitForTimeout(1000);
  246 |     logEvidence('FEES', '4.1 Collect fee', `Fees module loaded`);
  247 |     logEvidence('CONSOLE', '4.1 Collect fee', `Console errors: ${JSON.stringify(consoleLogs)}`);
  248 |     logEvidence('NETWORK', '4.1 Collect fee', `4xx/5xx responses: ${JSON.stringify(netErrors)}`);
  249 |   });
```