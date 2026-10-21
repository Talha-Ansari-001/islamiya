# Graph Report - Islamiya  (2026-10-19)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 263 nodes · 494 edges · 16 communities (15 shown, 1 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a62cbf5a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- api.js
- detect_project.py
- frontend/package.json
- StudentDirectory.jsx
- feeController.js
- scripts
- CollectFeeModal.jsx
- db.js
- backend/package.json
- uploadRoutes.js
- verify.sh
- server.js
- dependencies
- seed.js
- studentRoutes.js
- run-checks.sh

## God Nodes (most connected - your core abstractions)
1. `react` - 13 edges
2. `lucide-react` - 13 edges
3. `ensureFeeTablesExist()` - 12 edges
4. `roundToTwo()` - 12 edges
5. `CollectFeeModal()` - 11 edges
6. `scripts` - 10 edges
7. `StudentDirectory()` - 9 edges
8. `downloadIdCards()` - 8 edges
9. `Dashboard()` - 8 edges
10. `FeesManagement()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `StudentDirectory()` --calls--> `downloadIdCards()`  [EXTRACTED]
  frontend/src/components/StudentDirectory.jsx → frontend/src/api.js
- `App()` --calls--> `StudentDirectory()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/StudentDirectory.jsx
- `FeesManagement()` --calls--> `CollectFeeModal()`  [EXTRACTED]
  frontend/src/components/FeesManagement.jsx → frontend/src/components/CollectFeeModal.jsx
- `AddExamModal()` --calls--> `createExamination()`  [EXTRACTED]
  frontend/src/components/AddExamModal.jsx → frontend/src/api.js
- `Dashboard()` --calls--> `downloadIdCards()`  [EXTRACTED]
  frontend/src/components/Dashboard.jsx → frontend/src/api.js

## Import Cycles
- None detected.

## Communities (16 total, 1 thin omitted)

### Community 0 - "api.js"
Cohesion: 0.09
Nodes (34): api, createExamination(), downloadIdCards(), downloadResults(), getExaminations(), getExams(), getFeeStructures(), getMarksGrid() (+26 more)

### Community 1 - "detect_project.py"
Cohesion: 0.13
Nodes (10): count_source_files(), detect_language(), main(), suggest_budget(), imported_plugin_names(), main(), sha256(), main() (+2 more)

### Community 2 - "frontend/package.json"
Cohesion: 0.08
Nodes (24): dependencies, axios, lucide-react, react, react-dom, devDependencies, tailwindcss, @tailwindcss/vite (+16 more)

### Community 3 - "StudentDirectory.jsx"
Cohesion: 0.12
Nodes (22): createStudent(), deleteStudent(), getStudents(), removeStudentPhoto(), updateStudent(), uploadStudentPhoto(), ACCEPTED_TYPES, AddStudentModal() (+14 more)

### Community 4 - "feeController.js"
Cohesion: 0.27
Nodes (20): calculateFeeTotals(), calculateTotalBaseFee(), calculateWaterfallAllocation(), collectFeePayment(), DEFAULT_FEE_RATES, ensureFeeTablesExist(), formatPaymentPeriod(), getClassFeeStructures() (+12 more)

### Community 5 - "scripts"
Cohesion: 0.11
Nodes (17): description, devDependencies, concurrently, name, private, scripts, db:seed, db:setup (+9 more)

### Community 6 - "CollectFeeModal.jsx"
Cohesion: 0.21
Nodes (14): collectFeePayment(), getNextReceiptNumber(), getStudentLedger(), getStudentReceipts(), getStudentsByClass(), CollectFeeModal(), computeWaterfallPreview(), convertNumberToWords() (+6 more)

### Community 7 - "db.js"
Cohesion: 0.20
Nodes (7): pool, cellBorder, headerStyle, router, dotenv, exceljs, mysql2

### Community 8 - "backend/package.json"
Cohesion: 0.17
Nodes (11): description, main, name, scripts, dev, seed, start, type (+3 more)

### Community 9 - "uploadRoutes.js"
Cohesion: 0.17
Nodes (7): ALLOWED_MIME, __dirname, __filename, router, storage, upload, UPLOAD_DIR

### Community 10 - "verify.sh"
Cohesion: 0.58
Nodes (10): log_fail(), log_info(), log_pass(), log_warn(), verify.sh script, detect_language(), verify_go(), verify_python() (+2 more)

### Community 11 - "server.js"
Cohesion: 0.22
Nodes (6): router, router, app, __dirname, __filename, express

### Community 12 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, cors, dotenv, exceljs, express, multer, mysql2

### Community 13 - "seed.js"
Cohesion: 0.33
Nodes (5): encryptAadhaar(), seed(), STANDARD_SUBJECTS, STANDARDS, STUDENTS

### Community 14 - "studentRoutes.js"
Cohesion: 0.47
Nodes (4): decryptAadhaar(), encryptAadhaar(), getSecretKey(), router

## Knowledge Gaps
- **2 isolated node(s):** `tailwindcss`, `concurrently`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 110 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `api.js` to `frontend/package.json`, `StudentDirectory.jsx`, `CollectFeeModal.jsx`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **What connects `tailwindcss`, `concurrently` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09485815602836879 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `StudentDirectory.jsx` to `api.js`, `frontend/package.json`, `CollectFeeModal.jsx`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `detect_project.py` be split into smaller, more focused modules?**
  _Cohesion score 0.12698412698412698 - nodes in this community are weakly interconnected._
- **Why does `express` connect `server.js` to `feeController.js`, `db.js`, `backend/package.json`, `uploadRoutes.js`, `studentRoutes.js`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `frontend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08307692307692308 - nodes in this community are weakly interconnected._