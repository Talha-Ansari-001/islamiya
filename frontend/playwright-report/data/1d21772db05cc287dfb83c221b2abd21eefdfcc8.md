# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: e2e-audit.spec.js >> 2. STUDENT ADMISSION FORM - FIXED >> 2.4 Fill all new fields via real UI and submit
- Location: tests\e2e-audit.spec.js:298:3

# Error details

```
TimeoutError: locator.waitFor: Timeout 10000ms exceeded.
Call log:
  - waiting for locator('button:has-text("Add Student"), button:has-text("Create Student"), button:has-text("+ Add")') to be visible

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

# Test source

```ts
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
  250 | });
  251 | 
  252 | test.describe('5. CERTIFICATES & EXPORTS', () => {
  253 | 
  254 |   test('5.1 Issue certificate', async ({ page }) => {
  255 |     const consoleLogs = captureConsole(page);
  256 |     const netErrors = captureNetwork(page);
  257 |     await login(page, CREDENTIALS.admin);
  258 |     await page.click('text=Bonafide Certificates', { timeout: 5000 }).catch(() => {});
  259 |     await page.waitForTimeout(1000);
  260 |     logEvidence('CERT', '5.1 Issue certificate', `Certificates module loaded`);
  261 |     logEvidence('CONSOLE', '5.1 Issue certificate', `Console errors: ${JSON.stringify(consoleLogs)}`);
  262 |     logEvidence('NETWORK', '5.1 Issue certificate', `4xx/5xx responses: ${JSON.stringify(netErrors)}`);
  263 |   });
  264 | 
  265 |   test('5.2 ID Cards and Results exports', async ({ page }) => {
  266 |     await login(page, CREDENTIALS.admin);
  267 |     await page.click('text=ID Cards & Exports', { timeout: 5000 }).catch(() => {});
  268 |     await page.waitForTimeout(1000);
  269 |     logEvidence('EXPORT', '5.2 Exports', `Exports module loaded`);
  270 |   });
  271 | });
  272 | 
  273 | test.describe('6. MARKS ENTRY GRID, USER MANAGEMENT & AUDIT LOGS', () => {
  274 | 
  275 |   test('6.1 Marks entry grid', async ({ page }) => {
  276 |     const consoleLogs = captureConsole(page);
  277 |     const netErrors = captureNetwork(page);
  278 |     await login(page, CREDENTIALS.admin);
  279 |     await page.click('text=Marks Entry Grid', { timeout: 5000 }).catch(() => {});
  280 |     await page.waitForTimeout(1000);
  281 |     logEvidence('MARKS', '6.1 Marks entry', `Marks module loaded`);
  282 |     logEvidence('CONSOLE', '6.1 Marks entry', `Console errors: ${JSON.stringify(consoleLogs)}`);
  283 |     logEvidence('NETWORK', '6.1 Marks entry', `4xx/5xx responses: ${JSON.stringify(netErrors)}`);
  284 |   });
  285 | 
  286 |   test('6.2 User management and audit logs', async ({ page }) => {
  287 |     await login(page, CREDENTIALS.admin);
  288 |     await page.click('text=User Management', { timeout: 5000 }).catch(() => {});
  289 |     await page.waitForTimeout(1000);
  290 |     await page.click('text=Audit Logs', { timeout: 5000 }).catch(() => {});
  291 |     await page.waitForTimeout(1000);
  292 |     logEvidence('AUDIT', '6.2 User mgmt & audit', `User Management and Audit Logs modules loaded`);
  293 |   });
  294 | });
  295 | 
  296 | test.describe('2. STUDENT ADMISSION FORM - FIXED', () => {
  297 | 
  298 |   test('2.4 Fill all new fields via real UI and submit', async ({ page }) => {
  299 |     const consoleLogs = captureConsole(page);
  300 |     const netErrors = captureNetwork(page);
  301 |     await login(page, CREDENTIALS.admin);
  302 | 
  303 |     // Navigate to Student Directory
  304 |     await page.click('text=Student Directory', { timeout: 5000 }).catch(() => {});
  305 |     await page.waitForTimeout(2000);
  306 | 
  307 |     // Wait for the Add Student button to be visible
  308 |     const addBtn = page.locator('button:has-text("Add Student"), button:has-text("Create Student"), button:has-text("+ Add")');
> 309 |     await addBtn.waitFor({ state: 'visible', timeout: 10000 });
      |                  ^ TimeoutError: locator.waitFor: Timeout 10000ms exceeded.
  310 |     await addBtn.first().click();
  311 |     await page.waitForTimeout(1500);
  312 |     await expect(page.locator('#add-student-title')).toBeVisible({ timeout: 10000 });
  313 | 
  314 |     // Fill basic required fields via real UI interactions
  315 |     await page.fill('input[name="gr_no"]', 'QA-E2E-FIX-001');
  316 |     await page.fill('input[name="first_name"]', 'QA');
  317 |     await page.fill('input[name="middle_name"]', 'Test');
  318 |     await page.fill('input[name="last_name"]', 'Student');
  319 |     await page.fill('input[name="dob"]', '2010-06-15');
  320 |     await page.fill('input[name="contact_no"]', '9876543210');
  321 |     await page.fill('input[name="address_line"]', 'Test Address Line');
  322 |     await page.fill('input[name="roll_no"]', '99');
  323 | 
  324 |     // Fill new parent & demographic fields
  325 |     await page.fill('input[name="father_qualification"]', 'Graduate');
  326 |     await page.fill('input[name="mother_name"]', 'Test Mother');
  327 |     await page.fill('input[name="mother_qualification"]', 'Undergraduate');
  328 |     await page.fill('input[name="place_of_birth"]', 'Bhiwandi');
  329 |     await page.fill('input[name="district"]', 'Thane');
  330 |     await page.fill('input[name="weight"]', '30 kg');
  331 |     await page.fill('input[name="height"]', '120 cm');
  332 |     await page.fill('input[name="nationality"]', 'Indian');
  333 |     await page.fill('input[name="religion"]', 'Islam');
  334 |     await page.fill('input[name="caste"]', 'General');
  335 |     await page.fill('input[name="sub_caste"]', '—');
  336 |     await page.fill('input[name="annual_income"]', '250000');
  337 | 
  338 |     // Verify auto-calculated age
  339 |     const ageValue = await page.locator('input[name="age"]').inputValue();
  340 |     logEvidence('UI', '2.4 Auto-calculated Age', `Age: ${ageValue}`);
  341 |     expect(Number.isInteger(parseInt(ageValue, 10))).toBe(true);
  342 | 
  343 |     // Toggle Transferred Student section (click legend to expand)
  344 |     const transferredLegend = page.locator('legend:has-text("Transferred Student")');
  345 |     if ((await transferredLegend.count()) > 0) {
  346 |       await transferredLegend.click();
  347 |       await page.waitForTimeout(500);
  348 |       await page.fill('input[name="last_school_attended"]', 'Previous School');
  349 |       await page.fill('input[name="last_school_std"]', '5th');
  350 |       await page.fill('input[name="last_school_result"]', 'Passed');
  351 |       await page.fill('input[name="last_school_udise_no"]', 'UDISE123');
  352 |       await page.fill('input[name="last_school_uid_no"]', 'UID456');
  353 |     }
  354 | 
  355 |     // Submit the form
  356 |     const saveBtn = page.locator('button:has-text("Confirm & Save Admission")');
  357 |     await saveBtn.click();
  358 |     await page.waitForTimeout(3000);
  359 | 
  360 |     // Check for error messages in the UI
  361 |     const errorMsg = await page.locator('.bg-\\[#FEF2F2\\], .text-\\[\\#B91C1C\\]').textContent().catch(() => '');
  362 |     const modalClosed = await page.locator('#add-student-title').count() === 0;
  363 |     logEvidence('API', '2.4 Submit new student', `Modal closed: ${modalClosed}, Error msg: ${errorMsg.substring(0, 200)}`);
  364 |     logEvidence('CONSOLE', '2.4 Submit new student', `Console errors: ${JSON.stringify(consoleLogs)}`);
  365 |     logEvidence('NETWORK', '2.4 Submit new student', `4xx/5xx responses: ${JSON.stringify(netErrors)}`);
  366 | 
  367 |     expect(modalClosed).toBe(true);
  368 |     expect(consoleLogs.length).toBe(0);
  369 |     expect(netErrors.length).toBe(0);
  370 |   });
  371 | 
  372 |   test('2.5 Verify submitted student in database via API', async ({ page }) => {
  373 |     const consoleLogs = captureConsole(page);
  374 |     const netErrors = captureNetwork(page);
  375 |     await login(page, CREDENTIALS.admin);
  376 | 
  377 |     const cookies = await page.context().cookies();
  378 |     const tokenCookie = cookies.find(c => c.name === 'hmy_token');
  379 |     const authHeader = tokenCookie ? `hmy_token=${tokenCookie.value}` : '';
  380 | 
  381 |     const response = await page.request.get(`${API_BASE}/api/students?search=QA-E2E-FIX-001`, {
  382 |       headers: { Cookie: authHeader },
  383 |     });
  384 |     const body = await response.json();
  385 |     console.log('API STATUS:', response.status());
  386 | 
  387 |     const student = Array.isArray(body) ? body.find(s => s.gr_no === 'QA-E2E-FIX-001') : null;
  388 |     logEvidence('DB', '2.5 Verify student in database', `Student found: ${!!student}, API status: ${response.status()}`);
  389 | 
  390 |     if (student) {
  391 |       const fieldChecks = {
  392 |         father_qualification: student.father_qualification === 'Graduate' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.father_qualification)})`,
  393 |         mother_name: student.mother_name === 'Test Mother' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.mother_name)})`,
  394 |         mother_qualification: student.mother_qualification === 'Undergraduate' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.mother_qualification)})`,
  395 |         place_of_birth: student.place_of_birth === 'Bhiwandi' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.place_of_birth)})`,
  396 |         district: student.district === 'Thane' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.district)})`,
  397 |         weight: student.weight === '30 kg' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.weight)})`,
  398 |         height: student.height === '120 cm' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.height)})`,
  399 |         nationality: student.nationality === 'Indian' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.nationality)})`,
  400 |         religion: student.religion === 'Islam' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.religion)})`,
  401 |         caste: student.caste === 'General' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.caste)})`,
  402 |         sub_caste: student.sub_caste === '—' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.sub_caste)})`,
  403 |         annual_income: student.annual_income === '250000' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.annual_income)})`,
  404 |         is_transferred: (student.is_transferred === '1' || student.is_transferred === 1) ? 'PASS' : `FAIL (got: ${JSON.stringify(student.is_transferred)})`,
  405 |         last_school_attended: student.last_school_attended === 'Previous School' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.last_school_attended)})`,
  406 |         last_school_std: student.last_school_std === '5th' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.last_school_std)})`,
  407 |         last_school_result: student.last_school_result === 'Passed' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.last_school_result)})`,
  408 |         last_school_udise_no: student.last_school_udise_no === 'UDISE123' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.last_school_udise_no)})`,
  409 |         last_school_uid_no: student.last_school_uid_no === 'UID456' ? 'PASS' : `FAIL (got: ${JSON.stringify(student.last_school_uid_no)})`,
```