# H.M.Y. Matru English School Management System (Jr. KG - 10th)

A full-stack school management web application built for **H.M.Y. Matru English School** based on MySQL 8.0+, Express.js, and React + Vite + Tailwind CSS.

---

## 🛠 Tech Stack

- **Backend:** Node.js (ES Modules), Express 4.x, `mysql2/promise`, `exceljs`, `cors`, `dotenv`, Node `crypto` (AES-256-CBC)
- **Frontend:** React 19, Vite 6, Tailwind CSS v4, `lucide-react`, `axios`
- **Database:** MySQL 8.0+ (`schema.sql`)
- **Orchestration:** `concurrently`

---

## 📂 Project Architecture

```
Islamiya/
├── package.json               # Root scripts with concurrently
├── schema.sql                 # MySQL schema definition
├── backend/
│   ├── .env                   # Database credentials & AES encryption key
│   ├── package.json           # Backend dependencies
│   ├── server.js              # Express app entry & middleware
│   ├── seed.js                # Database seeder (subjects, exams, sample records)
│   ├── config/
│   │   └── db.js              # MySQL connection pool
│   └── routes/
│       ├── studentRoutes.js   # GET /api/students, /api/students/stats, POST /api/students
│       ├── exportRoutes.js    # GET /api/exports/id-cards, /api/exports/results (.xlsx streaming)
│       └── marksRoutes.js     # GET /api/exams, /api/subjects, /api/marks, POST /api/marks/batch
└── frontend/
    ├── package.json           # Frontend dependencies
    ├── vite.config.js         # Vite config with Tailwind & /api proxy to port 5000
    ├── index.html             # HTML entry
    └── src/
        ├── App.jsx            # Branded header & tab navigation
        ├── api.js             # Axios client & file download utilities
        ├── index.css          # Tailwind CSS v4 styles
        ├── main.jsx           # React DOM root
        └── components/
            ├── Dashboard.jsx        # Counters & quick export actions
            ├── StudentDirectory.jsx # Search, filter (Std/Div), student table
            ├── AddStudentModal.jsx  # Student enrollment form modal
            ├── ExportHub.jsx        # ID Cards & Result sheets Excel downloads
            └── MarksEntry.jsx       # Spreadsheet mark entry grid with live stats
```

---

## 🚀 Getting Started

### 1. Database Setup
Make sure your MySQL server is running, then run the schema:
```bash
npm run db:setup
```
*(Or import [schema.sql](file:///D:/Projects/Islamiya/schema.sql) directly via MySQL Workbench / phpMyAdmin).*

### 2. Seed Initial Subjects, Exams & Sample Students (Optional but Recommended)
Populate subjects for Jr. KG through 10th grade and exams:
```bash
npm run db:seed
```

### 3. Run Application Concurrently
Start both backend (port `5000`) and frontend (Vite default port `5173`):
```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔒 Security & Sensitive Data Handling
- Student Aadhaar numbers are encrypted using **AES-256-CBC** with a cryptographically secure random Initialization Vector (IV) stored directly in the `aadhaar_encrypted` VARBINARY column before committing database transactions.
