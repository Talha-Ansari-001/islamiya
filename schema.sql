-- ============================================================================
-- H.M.Y. MATRU ENGLISH SCHOOL - DATABASE SCHEMA (MySQL 8.0+)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS islamiya_school_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE islamiya_school_db;

-- ----------------------------------------------------------------------------
-- 1. STUDENTS TABLE
-- Primary master record for every student admitted to the school.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
    student_id INT AUTO_INCREMENT PRIMARY KEY,
    gr_no VARCHAR(20) NOT NULL UNIQUE,          -- General Register No (Unique per student)
    first_name VARCHAR(50) NOT NULL,
    middle_name VARCHAR(50),
    last_name VARCHAR(50) NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    dob DATE NOT NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'),
    
    -- Address Details
    address_line TEXT NOT NULL,
    city VARCHAR(50) DEFAULT 'Bhiwandi',
    state VARCHAR(50) DEFAULT 'Maharashtra',
    pincode VARCHAR(10),
    
    -- Contact Information
    contact_no VARCHAR(15) NOT NULL,            -- Primary Parent Contact
    emergency_contact_no VARCHAR(15),
    guardian_email VARCHAR(100),
    
    -- Identity & Confidential Records
    aadhaar_encrypted VARBINARY(255),           -- Encrypted Aadhaar storing binary ciphertext
    photo_filename VARCHAR(100),                -- e.g., 'GR-1024.jpg'
    
    -- System Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_gr_no (gr_no),
    INDEX idx_student_name (last_name, first_name)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. ACADEMIC ENROLLMENTS TABLE
-- Tracks a student's Standard, Division, and Roll No for each academic year.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS academic_enrollments (
    enrollment_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    academic_year VARCHAR(10) NOT NULL,         -- e.g., '2026-2027'
    std ENUM(
        'Jr. KG', 'Sr. KG', 
        '1st', '2nd', '3rd', '4th', '5th', 
        '6th', '7th', '8th', '9th', '10th'
    ) NOT NULL,
    division ENUM('A', 'B', 'C', 'D') NOT NULL,
    roll_no INT NOT NULL,
    status ENUM('Active', 'Promoted', 'Retained', 'Left') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    
    -- Ensures a student cannot be enrolled twice in the same academic year
    UNIQUE KEY uq_student_year (student_id, academic_year),
    -- Ensures Roll Number uniqueness within a specific class division
    UNIQUE KEY uq_class_roll (academic_year, std, division, roll_no),
    INDEX idx_class_lookup (academic_year, std, division)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. EXAMINATIONS TABLE
-- Defines exams (e.g., Semester 1, Mid-Term, Annual Exam).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS examinations (
    exam_id INT AUTO_INCREMENT PRIMARY KEY,
    exam_name VARCHAR(50) NOT NULL,             -- e.g., 'Semester 1', 'Unit Test 1'
    academic_year VARCHAR(10) NOT NULL,
    std ENUM(
        'Jr. KG', 'Sr. KG', 
        '1st', '2nd', '3rd', '4th', '5th', 
        '6th', '7th', '8th', '9th', '10th'
    ) NOT NULL,
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE KEY uq_exam_year_std (exam_name, academic_year, std)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. SUBJECTS TABLE
-- Defines subjects taught per Standard.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subjects (
    subject_id INT AUTO_INCREMENT PRIMARY KEY,
    subject_code VARCHAR(20) NOT NULL,          -- e.g., 'ENG-05', 'MATH-08'
    subject_name VARCHAR(50) NOT NULL,          -- e.g., 'English', 'Mathematics'
    std ENUM(
        'Jr. KG', 'Sr. KG', 
        '1st', '2nd', '3rd', '4th', '5th', 
        '6th', '7th', '8th', '9th', '10th'
    ) NOT NULL,
    max_marks INT NOT NULL DEFAULT 100,
    passing_marks INT NOT NULL DEFAULT 35,
    
    UNIQUE KEY uq_subject_code_std (subject_code, std)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. EXAM MARKS TABLE
-- Stores individual student subject scores.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exam_marks (
    mark_id INT AUTO_INCREMENT PRIMARY KEY,
    enrollment_id INT NOT NULL,
    exam_id INT NOT NULL,
    subject_id INT NOT NULL,
    marks_obtained DECIMAL(5,2) DEFAULT 0.00,
    is_absent TINYINT(1) DEFAULT 0,              -- 1 if absent, 0 if present
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (enrollment_id) REFERENCES academic_enrollments(enrollment_id) ON DELETE CASCADE,
    FOREIGN KEY (exam_id) REFERENCES examinations(exam_id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(subject_id) ON DELETE CASCADE,
    
    -- Prevents duplicate marks entry for same student, exam, and subject
    UNIQUE KEY uq_student_exam_subject (enrollment_id, exam_id, subject_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. REPORT CARD SUMMARIES TABLE
-- Stores pre-calculated aggregated result data for fast report printing.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS report_card_summaries (
    summary_id INT AUTO_INCREMENT PRIMARY KEY,
    enrollment_id INT NOT NULL,
    exam_id INT NOT NULL,
    total_obtained DECIMAL(6,2) NOT NULL,
    total_max INT NOT NULL,
    percentage DECIMAL(5,2) NOT NULL,
    grade VARCHAR(5) NOT NULL,                  -- e.g., 'A1', 'A2', 'B1', 'F'
    result_status ENUM('PASS', 'FAIL', 'WITHHELD', 'ATKT') DEFAULT 'PASS',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (enrollment_id) REFERENCES academic_enrollments(enrollment_id) ON DELETE CASCADE,
    FOREIGN KEY (exam_id) REFERENCES examinations(exam_id) ON DELETE CASCADE,
    UNIQUE KEY uq_summary_enrollment_exam (enrollment_id, exam_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. CLASS FEE STRUCTURES TABLE
-- Defines default installment amounts and base fees per Standard and Academic Year.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS class_fee_structures (
    id INT AUTO_INCREMENT PRIMARY KEY,
    std ENUM(
        'Jr. KG', 'Sr. KG', 
        '1st', '2nd', '3rd', '4th', '5th', 
        '6th', '7th', '8th', '9th', '10th'
    ) NOT NULL,
    academic_year VARCHAR(10) NOT NULL DEFAULT '2026-2027',
    june_july DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    august DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    september DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    october_november DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    december DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    january_activity DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    february DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    march_april DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    may DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_base_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    UNIQUE KEY uq_std_academic_year (std, academic_year)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 8. STUDENT FEE LEDGERS TABLE
-- Tracks individual student installment values, compensation, paid, and balance.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_fee_ledgers (
    ledger_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    academic_year VARCHAR(10) NOT NULL DEFAULT '2026-2027',
    june_july DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    august DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    september DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    october_november DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    december DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    january_activity DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    february DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    march_april DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    may DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    compensation DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    net_payable DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    paid_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    balance_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    UNIQUE KEY uq_student_year_ledger (student_id, academic_year),
    INDEX idx_fee_student_year (student_id, academic_year)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 9. FEE RECEIPTS TABLE
-- Tracks payment receipts, installment months covered, amounts, and balances.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fee_receipts (
    receipt_id INT AUTO_INCREMENT PRIMARY KEY,
    receipt_no VARCHAR(50) NOT NULL UNIQUE,
    student_id INT NOT NULL,
    payment_date DATE NOT NULL,
    months_paid LONGTEXT NOT NULL CHECK (json_valid(months_paid)),
    amount_paid DECIMAL(10, 2) NOT NULL,
    previous_balance DECIMAL(10, 2) NOT NULL,
    remaining_balance DECIMAL(10, 2) NOT NULL,
    payment_mode ENUM('Cash', 'UPI / Online', 'Cheque', 'Bank Transfer') DEFAULT 'Cash',
    remarks VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    INDEX idx_receipt_student (student_id),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    academic_year VARCHAR(20) DEFAULT '2026-2027',
    previous_year_balance DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    previous_year_paid DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    previous_year_remaining DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    previous_year_label VARCHAR(60) DEFAULT NULL,
    arrears_allocations LONGTEXT DEFAULT NULL,
    INDEX idx_receipt_date (payment_date)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 10. STUDENT FEE SCHEDULES (12 Months Installments)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_fee_schedules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    academic_year VARCHAR(20) DEFAULT '2026-2027',
    june DECIMAL(10,2) DEFAULT 0.00,
    july DECIMAL(10,2) DEFAULT 0.00,
    august DECIMAL(10,2) DEFAULT 0.00,
    september DECIMAL(10,2) DEFAULT 0.00,
    october DECIMAL(10,2) DEFAULT 0.00,
    november DECIMAL(10,2) DEFAULT 0.00,
    december DECIMAL(10,2) DEFAULT 0.00,
    january DECIMAL(10,2) DEFAULT 0.00,
    february DECIMAL(10,2) DEFAULT 0.00,
    march DECIMAL(10,2) DEFAULT 0.00,
    april DECIMAL(10,2) DEFAULT 0.00,
    may DECIMAL(10,2) DEFAULT 0.00,
    fine_flags LONGTEXT DEFAULT NULL,
    total_fee DECIMAL(10,2) DEFAULT 0.00,
    compensation DECIMAL(10,2) DEFAULT 0.00,
    net_payable DECIMAL(10,2) DEFAULT 0.00,
    paid_amount DECIMAL(10,2) DEFAULT 0.00,
    balance_amount DECIMAL(10,2) DEFAULT 0.00,
    remarks VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_year_schedule (student_id, academic_year),
    CONSTRAINT fk_sfs_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 11. STUDENT MARKS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_marks (
    mark_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    exam_id INT NOT NULL,
    subject_id INT NOT NULL,
    marks_obtained DECIMAL(5,2) DEFAULT 0.00,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_exam_subject (student_id, exam_id, subject_id),
    KEY idx_student_marks_subject (subject_id),
    CONSTRAINT fk_sm_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE CASCADE,
    CONSTRAINT fk_sm_exam FOREIGN KEY (exam_id) REFERENCES examinations (exam_id) ON DELETE CASCADE,
    CONSTRAINT fk_sm_subject FOREIGN KEY (subject_id) REFERENCES subjects (subject_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 12. USERS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'staff', 'accountant') NOT NULL DEFAULT 'staff',
    full_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 13. AUDIT LOGS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT DEFAULT NULL,
    username VARCHAR(50) DEFAULT NULL,
    action_type VARCHAR(50) NOT NULL,
    target_entity VARCHAR(100) DEFAULT NULL,
    target_id INT DEFAULT NULL,
    before_data LONGTEXT DEFAULT NULL CHECK (json_valid(before_data) OR before_data IS NULL),
    after_data LONGTEXT DEFAULT NULL CHECK (json_valid(after_data) OR after_data IS NULL),
    ip_address VARCHAR(45) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_audit_user (user_id),
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 14. CERTIFICATE RECORDS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS certificate_records (
    certificate_id INT AUTO_INCREMENT PRIMARY KEY,
    ref_no VARCHAR(100) NOT NULL UNIQUE,
    student_id INT NOT NULL,
    certificate_type VARCHAR(50) NOT NULL DEFAULT 'Bonafide & Character',
    academic_year VARCHAR(20) NOT NULL,
    issue_date DATE NOT NULL,
    place VARCHAR(100) DEFAULT 'BHIWANDI',
    issued_by VARCHAR(100) DEFAULT 'School Office',
    remarks VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_cert_student (student_id),
    KEY idx_cert_ref (ref_no),
    CONSTRAINT fk_cert_student FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 15. REPORT CARD SUMMARIES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS report_card_summaries (
    summary_id INT AUTO_INCREMENT PRIMARY KEY,
    enrollment_id INT NOT NULL,
    exam_id INT NOT NULL,
    total_obtained DECIMAL(6,2) NOT NULL,
    total_max INT NOT NULL,
    percentage DECIMAL(5,2) NOT NULL,
    grade VARCHAR(5) NOT NULL,
    result_status ENUM('PASS','FAIL','WITHHELD','ATKT') DEFAULT 'PASS',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_summary_enrollment_exam (enrollment_id, exam_id),
    KEY idx_summary_exam (exam_id),
    CONSTRAINT fk_summary_enrollment FOREIGN KEY (enrollment_id) REFERENCES academic_enrollments (enrollment_id) ON DELETE CASCADE,
    CONSTRAINT fk_summary_exam FOREIGN KEY (exam_id) REFERENCES examinations (exam_id) ON DELETE CASCADE
) ENGINE=InnoDB;
