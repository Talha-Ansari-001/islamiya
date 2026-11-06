import pool from './config/db.js';
import crypto from 'crypto';

// ---------------------------------------------------------------------------
// Aadhaar Encryption Helper
// ---------------------------------------------------------------------------
const ALGO = 'aes-256-cbc';
function getEncryptionKey() {
  const key = process.env.ENCRYPTION_KEY;
  if (!key || typeof key !== 'string' || key.trim().length < 32) {
    console.error('FATAL: ENCRYPTION_KEY environment variable is missing or shorter than 32 characters.');
    process.exit(1);
  }
  if (key.trim().length > 32) {
    console.warn('WARN: ENCRYPTION_KEY is longer than 32 characters; only the first 32 characters are used.');
  }
  return Buffer.from(key.trim().slice(0, 32));
}

function encryptAadhaar(plainText) {
  if (!plainText) return null;
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  return Buffer.concat([
    iv,
    Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()])
  ]);
}

// ---------------------------------------------------------------------------
// Standards
// ---------------------------------------------------------------------------
const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th'
];

// ---------------------------------------------------------------------------
// Subjects per Standard
// ---------------------------------------------------------------------------
const STANDARD_SUBJECTS = {
  'Jr. KG': [
    { code: 'ENG-JKG',  name: 'English Rhymes & Oral',   max: 50, pass: 18 },
    { code: 'MATH-JKG', name: 'Number Work',              max: 50, pass: 18 },
    { code: 'ART-JKG',  name: 'Colouring & Drawing',     max: 50, pass: 18 },
    { code: 'EVS-JKG',  name: 'General Awareness',        max: 50, pass: 18 }
  ],
  'Sr. KG': [
    { code: 'ENG-SKG',  name: 'English Phonics & Writing', max: 50, pass: 18 },
    { code: 'MATH-SKG', name: 'Basic Arithmetic',          max: 50, pass: 18 },
    { code: 'ART-SKG',  name: 'Craft & Drawing',           max: 50, pass: 18 },
    { code: 'EVS-SKG',  name: 'Environmental Science',     max: 50, pass: 18 }
  ],
  default_primary: [
    { code: 'ENG',  name: 'English',               max: 100, pass: 35 },
    { code: 'URD',  name: 'Urdu',                  max: 100, pass: 35 },
    { code: 'MAR',  name: 'Marathi',               max: 100, pass: 35 },
    { code: 'HIN',  name: 'Hindi',                 max: 100, pass: 35 },
    { code: 'MTH',  name: 'Mathematics',           max: 100, pass: 35 },
    { code: 'EVS',  name: 'General Science / EVS', max: 100, pass: 35 },
    { code: 'SOC',  name: 'Social Studies',        max: 100, pass: 35 }
  ],
  default_secondary: [
    { code: 'ENG',   name: 'English Higher',            max: 100, pass: 35 },
    { code: 'URD',   name: 'Urdu',                      max: 100, pass: 35 },
    { code: 'MAR',   name: 'Marathi',                   max: 100, pass: 35 },
    { code: 'HIN',   name: 'Hindi',                     max: 100, pass: 35 },
    { code: 'MTH-1', name: 'Mathematics (Algebra)',     max: 100, pass: 35 },
    { code: 'MTH-2', name: 'Mathematics (Geometry)',    max: 100, pass: 35 },
    { code: 'SCI-1', name: 'Science & Tech Part 1',     max: 100, pass: 35 },
    { code: 'SCI-2', name: 'Science & Tech Part 2',     max: 100, pass: 35 },
    { code: 'HIST',  name: 'History & Civics',          max: 100, pass: 35 },
    { code: 'GEOG',  name: 'Geography',                 max: 100, pass: 35 }
  ]
};

// ---------------------------------------------------------------------------
// 120 Students — 10 per Standard (Jr. KG → 10th), Division A, AY 2026-2027
// Fields map to schema:
//   students        : gr_no, first_name, middle_name, last_name, gender, dob,
//                     blood_group, address_line, city, state, pincode,
//                     contact_no, emergency_contact_no, guardian_email,
//                     aadhaar_encrypted, photo_filename
//   academic_enrollments : academic_year, std, division, roll_no, status
// ---------------------------------------------------------------------------
const STUDENTS = [
  // ── Jr. KG (DOB ~2022-2023) ───────────────────────────────────────────────
  { gr: 'HMY-2026-001', fn: 'Ayaan',   mn: 'Tariq',       ln: 'Shaikh',    g: 'Male',   dob: '2023-01-15', bg: 'O+',  photo: 'HMY-GR-001.jpg', aadhaar: '987654320001', addr: 'Flat 101, Gulzar Manzil, Shanti Nagar', pin: '421302', ph: '9820110001', eph: '9820110002', email: 'parent.hmy001@example.com', std: 'Jr. KG', div: 'A', roll: 1  },
  { gr: 'HMY-2026-002', fn: 'Zoya',    mn: 'Nadeem',      ln: 'Khan',      g: 'Female', dob: '2022-11-10', bg: 'A+',  photo: 'HMY-GR-002.jpg', aadhaar: '987654320002', addr: 'House 14, Gaibi Nagar, Pipeline Road',   pin: '421302', ph: '9820110003', eph: '9820110004', email: 'parent.hmy002@example.com', std: 'Jr. KG', div: 'A', roll: 2  },
  { gr: 'HMY-2026-003', fn: 'Arham',   mn: 'Rizwan',      ln: 'Ansari',    g: 'Male',   dob: '2022-09-05', bg: 'B+',  photo: 'HMY-GR-003.jpg', aadhaar: '987654320003', addr: 'Room 5, Noor Manzil, Kaneri',            pin: '421302', ph: '9820110005', eph: '9820110006', email: 'parent.hmy003@example.com', std: 'Jr. KG', div: 'A', roll: 3  },
  { gr: 'HMY-2026-004', fn: 'Inaya',   mn: 'Farhan',      ln: 'Qureshi',   g: 'Female', dob: '2023-02-20', bg: 'AB+', photo: 'HMY-GR-004.jpg', aadhaar: '987654320004', addr: 'Bldg 3, Madhavi Compound, Dhamankar Naka', pin: '421302', ph: '9820110007', eph: '9820110008', email: 'parent.hmy004@example.com', std: 'Jr. KG', div: 'A', roll: 4  },
  { gr: 'HMY-2026-005', fn: 'Zaid',    mn: 'Asif',        ln: 'Patel',     g: 'Male',   dob: '2022-12-18', bg: 'O+',  photo: 'HMY-GR-005.jpg', aadhaar: '987654320005', addr: 'Flat 202, Al-Madina Apt, Millat Nagar', pin: '421302', ph: '9820110009', eph: '9820110010', email: 'parent.hmy005@example.com', std: 'Jr. KG', div: 'A', roll: 5  },
  { gr: 'HMY-2026-006', fn: 'Aayat',   mn: 'Imran',       ln: 'Sayyed',    g: 'Female', dob: '2023-03-12', bg: 'A-',  photo: 'HMY-GR-006.jpg', aadhaar: '987654320006', addr: 'House 42, Bengal Pura, Khadipar',        pin: '421302', ph: '9820110011', eph: '9820110012', email: 'parent.hmy006@example.com', std: 'Jr. KG', div: 'A', roll: 6  },
  { gr: 'HMY-2026-007', fn: 'Kabir',   mn: 'Rajesh',      ln: 'Sharma',    g: 'Male',   dob: '2022-10-25', bg: 'B+',  photo: 'HMY-GR-007.jpg', aadhaar: '987654320007', addr: 'Flat 401, Sai Plaza, Kamatghar',         pin: '421302', ph: '9820110013', eph: '9820110014', email: 'parent.hmy007@example.com', std: 'Jr. KG', div: 'A', roll: 7  },
  { gr: 'HMY-2026-008', fn: 'Anabia',  mn: 'Shahid',      ln: 'Momin',     g: 'Female', dob: '2023-01-08', bg: 'O-',  photo: 'HMY-GR-008.jpg', aadhaar: '987654320008', addr: 'Gala 12, Samad Seth Compound, Bhiwandi', pin: '421302', ph: '9820110015', eph: '9820110016', email: 'parent.hmy008@example.com', std: 'Jr. KG', div: 'A', roll: 8  },
  { gr: 'HMY-2026-009', fn: 'Rehan',   mn: 'Waseem',      ln: 'Choudhary', g: 'Male',   dob: '2022-08-14', bg: 'O+',  photo: 'HMY-GR-009.jpg', aadhaar: '987654320009', addr: 'Room 8, Gulshan Colony, Nagaon',         pin: '421302', ph: '9820110017', eph: '9820110018', email: 'parent.hmy009@example.com', std: 'Jr. KG', div: 'A', roll: 9  },
  { gr: 'HMY-2026-010', fn: 'Aliza',   mn: 'Javed',       ln: 'Siddiqui',  g: 'Female', dob: '2023-02-02', bg: 'B+',  photo: 'HMY-GR-010.jpg', aadhaar: '987654320010', addr: 'Flat 303, Rehmat Palace, Patel Compound', pin: '421302', ph: '9820110019', eph: '9820110020', email: 'parent.hmy010@example.com', std: 'Jr. KG', div: 'A', roll: 10 },

  // ── Sr. KG (DOB ~2021-2022) ───────────────────────────────────────────────
  { gr: 'HMY-2026-011', fn: 'Hamza',   mn: 'Iqbal',       ln: 'Khan',      g: 'Male',   dob: '2021-12-14', bg: 'A+',  photo: 'HMY-GR-011.jpg', aadhaar: '987654320011', addr: 'House 5, Gulzar Nagar, Khadipar',        pin: '421302', ph: '9820110021', eph: '9820110022', email: 'parent.hmy011@example.com', std: 'Sr. KG', div: 'A', roll: 1  },
  { gr: 'HMY-2026-012', fn: 'Myra',    mn: 'Sameer',      ln: 'Patil',     g: 'Female', dob: '2022-02-18', bg: 'B+',  photo: 'HMY-GR-012.jpg', aadhaar: '987654320012', addr: 'Flat 102, Siddhivinayak Apt, Narpoli',  pin: '421302', ph: '9820110023', eph: '9820110024', email: 'parent.hmy012@example.com', std: 'Sr. KG', div: 'A', roll: 2  },
  { gr: 'HMY-2026-013', fn: 'Rayyan',  mn: 'Munir',       ln: 'Shaikh',    g: 'Male',   dob: '2021-10-09', bg: 'O+',  photo: 'HMY-GR-013.jpg', aadhaar: '987654320013', addr: 'Room 19, Roshan Baug, Kaneri',           pin: '421302', ph: '9820110025', eph: '9820110026', email: 'parent.hmy013@example.com', std: 'Sr. KG', div: 'A', roll: 3  },
  { gr: 'HMY-2026-014', fn: 'Hafsa',   mn: 'Tanveer',     ln: 'Ansari',    g: 'Female', dob: '2022-03-29', bg: 'AB+', photo: 'HMY-GR-014.jpg', aadhaar: '987654320014', addr: 'Flat 504, Al-Falah Tower, Nizampur',    pin: '421302', ph: '9820110027', eph: '9820110028', email: 'parent.hmy014@example.com', std: 'Sr. KG', div: 'A', roll: 4  },
  { gr: 'HMY-2026-015', fn: 'Ibrahim', mn: 'Naeem',       ln: 'Sayyed',    g: 'Male',   dob: '2021-08-21', bg: 'B-',  photo: 'HMY-GR-015.jpg', aadhaar: '987654320015', addr: 'House 22, Islampura, Mandai',            pin: '421302', ph: '9820110029', eph: '9820110030', email: 'parent.hmy015@example.com', std: 'Sr. KG', div: 'A', roll: 5  },
  { gr: 'HMY-2026-016', fn: 'Zara',    mn: 'Sajid',       ln: 'Qureshi',   g: 'Female', dob: '2022-01-11', bg: 'A+',  photo: 'HMY-GR-016.jpg', aadhaar: '987654320016', addr: 'Room 3, Qureshi Mohalla, Bazar Peth',   pin: '421302', ph: '9820110031', eph: '9820110032', email: 'parent.hmy016@example.com', std: 'Sr. KG', div: 'A', roll: 6  },
  { gr: 'HMY-2026-017', fn: 'Vivaan',  mn: 'Pradeep',     ln: 'Jadhav',    g: 'Male',   dob: '2021-11-04', bg: 'O+',  photo: 'HMY-GR-017.jpg', aadhaar: '987654320017', addr: 'Bldg 2, Shivneri CHS, Anjurphata',      pin: '421302', ph: '9820110033', eph: '9820110034', email: 'parent.hmy017@example.com', std: 'Sr. KG', div: 'A', roll: 7  },
  { gr: 'HMY-2026-018', fn: 'Khadija', mn: 'Salman',      ln: 'Momin',     g: 'Female', dob: '2022-04-15', bg: 'B+',  photo: 'HMY-GR-018.jpg', aadhaar: '987654320018', addr: 'Flat 201, Diamond Heights, Millat Nagar', pin: '421302', ph: '9820110035', eph: '9820110036', email: 'parent.hmy018@example.com', std: 'Sr. KG', div: 'A', roll: 8  },
  { gr: 'HMY-2026-019', fn: 'Faizan',  mn: 'Khalil',      ln: 'Choudhary', g: 'Male',   dob: '2021-09-30', bg: 'O-',  photo: 'HMY-GR-019.jpg', aadhaar: '987654320019', addr: 'House 11, Azmi Nagar, Shanti Nagar',    pin: '421302', ph: '9820110037', eph: '9820110038', email: 'parent.hmy019@example.com', std: 'Sr. KG', div: 'A', roll: 9  },
  { gr: 'HMY-2026-020', fn: 'Ruhi',    mn: 'Adnan',       ln: 'Shaikh',    g: 'Female', dob: '2022-05-19', bg: 'A+',  photo: 'HMY-GR-020.jpg', aadhaar: '987654320020', addr: 'Room 14, Noor Baug, Dargah Road',       pin: '421302', ph: '9820110039', eph: '9820110040', email: 'parent.hmy020@example.com', std: 'Sr. KG', div: 'A', roll: 10 },

  // ── 1st Standard (DOB ~2020-2021) ────────────────────────────────────────
  { gr: 'HMY-2026-021', fn: 'Aamir',    mn: 'Mansoor',    ln: 'Khan',      g: 'Male',   dob: '2020-03-14', bg: 'O+',  photo: 'HMY-GR-021.jpg', aadhaar: '987654320021', addr: 'Bldg 5, Pearl Apt, Teen Batti',          pin: '421302', ph: '9820110041', eph: '9820110042', email: 'parent.hmy021@example.com', std: '1st', div: 'A', roll: 1  },
  { gr: 'HMY-2026-022', fn: 'Zoya',     mn: 'Arif',       ln: 'Shaikh',    g: 'Female', dob: '2020-11-22', bg: 'A+',  photo: 'HMY-GR-022.jpg', aadhaar: '987654320022', addr: 'House 78, Samad Nagar, Kaneri',          pin: '421302', ph: '9820110043', eph: '9820110044', email: 'parent.hmy022@example.com', std: '1st', div: 'A', roll: 2  },
  { gr: 'HMY-2026-023', fn: 'Mohammed', mn: 'Shabbir',    ln: 'Ali',       g: 'Male',   dob: '2021-01-05', bg: 'B+',  photo: 'HMY-GR-023.jpg', aadhaar: '987654320023', addr: 'Room 12, Raza Chawl, Gaibi Nagar',       pin: '421302', ph: '9820110045', eph: '9820110046', email: 'parent.hmy023@example.com', std: '1st', div: 'A', roll: 3  },
  { gr: 'HMY-2026-024', fn: 'Fatima',   mn: 'Ismail',     ln: 'Patel',     g: 'Female', dob: '2020-08-19', bg: 'AB+', photo: 'HMY-GR-024.jpg', aadhaar: '987654320024', addr: 'Flat 301, Yasmeen Palace, Khadipar',    pin: '421302', ph: '9820110047', eph: '9820110048', email: 'parent.hmy024@example.com', std: '1st', div: 'A', roll: 4  },
  { gr: 'HMY-2026-025', fn: 'Rayan',    mn: 'Tariq',      ln: 'Ansari',    g: 'Male',   dob: '2021-05-12', bg: 'O+',  photo: 'HMY-GR-025.jpg', aadhaar: '987654320025', addr: 'Room 4, Momin Galli, Mandai',            pin: '421302', ph: '9820110049', eph: '9820110050', email: 'parent.hmy025@example.com', std: '1st', div: 'A', roll: 5  },
  { gr: 'HMY-2026-026', fn: 'Maryam',   mn: 'Rizwan',     ln: 'Sayyed',    g: 'Female', dob: '2020-12-30', bg: 'A-',  photo: 'HMY-GR-026.jpg', aadhaar: '987654320026', addr: 'House 50, Kotgate, Bazar Peth',          pin: '421302', ph: '9820110051', eph: '9820110052', email: 'parent.hmy026@example.com', std: '1st', div: 'A', roll: 6  },
  { gr: 'HMY-2026-027', fn: 'Ibrahim',  mn: 'Wasim',      ln: 'Qureshi',   g: 'Male',   dob: '2021-02-18', bg: 'B+',  photo: 'HMY-GR-027.jpg', aadhaar: '987654320027', addr: 'Flat 104, Bismillah Heights, Nizampur', pin: '421302', ph: '9820110053', eph: '9820110054', email: 'parent.hmy027@example.com', std: '1st', div: 'A', roll: 7  },
  { gr: 'HMY-2026-028', fn: 'Sara',     mn: 'Nadeem',     ln: 'Siddiqui',  g: 'Female', dob: '2020-09-25', bg: 'O+',  photo: 'HMY-GR-028.jpg', aadhaar: '987654320028', addr: 'House 16, Gulzar Manzil, Shanti Nagar', pin: '421302', ph: '9820110055', eph: '9820110056', email: 'parent.hmy028@example.com', std: '1st', div: 'A', roll: 8  },
  { gr: 'HMY-2026-029', fn: 'Hamza',    mn: 'Nasir',      ln: 'Khan',      g: 'Male',   dob: '2021-04-08', bg: 'AB-', photo: 'HMY-GR-029.jpg', aadhaar: '987654320029', addr: 'Room 9, Bilal Compound, Nagaon',         pin: '421302', ph: '9820110057', eph: '9820110058', email: 'parent.hmy029@example.com', std: '1st', div: 'A', roll: 9  },
  { gr: 'HMY-2026-030', fn: 'Ananya',   mn: 'Rajesh',     ln: 'Sharma',    g: 'Female', dob: '2020-10-15', bg: 'A+',  photo: 'HMY-GR-030.jpg', aadhaar: '987654320030', addr: 'Flat 204, Omkar Tower, Kamatghar',       pin: '421302', ph: '9820110059', eph: '9820110060', email: 'parent.hmy030@example.com', std: '1st', div: 'A', roll: 10 },

  // ── 2nd Standard (DOB ~2019-2020) ────────────────────────────────────────
  { gr: 'HMY-2026-031', fn: 'Bilal',    mn: 'Anwar',      ln: 'Shaikh',    g: 'Male',   dob: '2019-07-21', bg: 'B+',  photo: 'HMY-GR-031.jpg', aadhaar: '987654320031', addr: 'House 9, Fatima Manzil, Khadipar',       pin: '421302', ph: '9820110061', eph: '9820110062', email: 'parent.hmy031@example.com', std: '2nd', div: 'A', roll: 1  },
  { gr: 'HMY-2026-032', fn: 'Alina',    mn: 'Farooq',     ln: 'Ansari',    g: 'Female', dob: '2020-02-14', bg: 'O+',  photo: 'HMY-GR-032.jpg', aadhaar: '987654320032', addr: 'Flat 101, Mehboob Apt, Kaneri',          pin: '421302', ph: '9820110063', eph: '9820110064', email: 'parent.hmy032@example.com', std: '2nd', div: 'A', roll: 2  },
  { gr: 'HMY-2026-033', fn: 'Danish',   mn: 'Mustafa',    ln: 'Khan',      g: 'Male',   dob: '2019-11-03', bg: 'A+',  photo: 'HMY-GR-033.jpg', aadhaar: '987654320033', addr: 'Room 17, Barkat Compound, Shanti Nagar', pin: '421302', ph: '9820110065', eph: '9820110066', email: 'parent.hmy033@example.com', std: '2nd', div: 'A', roll: 3  },
  { gr: 'HMY-2026-034', fn: 'Aamna',    mn: 'Sikandar',   ln: 'Sayyed',    g: 'Female', dob: '2020-04-18', bg: 'AB+', photo: 'HMY-GR-034.jpg', aadhaar: '987654320034', addr: 'House 31, Islampura, Nizampur',          pin: '421302', ph: '9820110067', eph: '9820110068', email: 'parent.hmy034@example.com', std: '2nd', div: 'A', roll: 4  },
  { gr: 'HMY-2026-035', fn: 'Sufiyan',  mn: 'Jalal',      ln: 'Momin',     g: 'Male',   dob: '2019-09-12', bg: 'O-',  photo: 'HMY-GR-035.jpg', aadhaar: '987654320035', addr: 'Flat 402, Al-Raza Tower, Teen Batti',   pin: '421302', ph: '9820110069', eph: '9820110070', email: 'parent.hmy035@example.com', std: '2nd', div: 'A', roll: 5  },
  { gr: 'HMY-2026-036', fn: 'Haniya',   mn: 'Kashif',     ln: 'Patel',     g: 'Female', dob: '2020-01-29', bg: 'B+',  photo: 'HMY-GR-036.jpg', aadhaar: '987654320036', addr: 'Room 11, Rehmat Chawl, Gaibi Nagar',    pin: '421302', ph: '9820110071', eph: '9820110072', email: 'parent.hmy036@example.com', std: '2nd', div: 'A', roll: 6  },
  { gr: 'HMY-2026-037', fn: 'Aarav',    mn: 'Suresh',     ln: 'Gupta',     g: 'Male',   dob: '2019-12-08', bg: 'A+',  photo: 'HMY-GR-037.jpg', aadhaar: '987654320037', addr: 'Flat 203, Ganesh Kripa, Dhamankar Naka', pin: '421302', ph: '9820110073', eph: '9820110074', email: 'parent.hmy037@example.com', std: '2nd', div: 'A', roll: 7  },
  { gr: 'HMY-2026-038', fn: 'Sana',     mn: 'Irfan',      ln: 'Qureshi',   g: 'Female', dob: '2020-05-23', bg: 'O+',  photo: 'HMY-GR-038.jpg', aadhaar: '987654320038', addr: 'House 8, Qureshi Mohalla, Bazar Peth',  pin: '421302', ph: '9820110075', eph: '9820110076', email: 'parent.hmy038@example.com', std: '2nd', div: 'A', roll: 8  },
  { gr: 'HMY-2026-039', fn: 'Owais',    mn: 'Feroz',      ln: 'Choudhary', g: 'Male',   dob: '2019-08-30', bg: 'B-',  photo: 'HMY-GR-039.jpg', aadhaar: '987654320039', addr: 'Room 21, New Basti, Nagaon',             pin: '421302', ph: '9820110077', eph: '9820110078', email: 'parent.hmy039@example.com', std: '2nd', div: 'A', roll: 9  },
  { gr: 'HMY-2026-040', fn: 'Zunaira',  mn: 'Rashid',     ln: 'Siddiqui',  g: 'Female', dob: '2020-03-07', bg: 'AB+', photo: 'HMY-GR-040.jpg', aadhaar: '987654320040', addr: 'Flat 501, Diamond Palace, Millat Nagar', pin: '421302', ph: '9820110079', eph: '9820110080', email: 'parent.hmy040@example.com', std: '2nd', div: 'A', roll: 10 },

  // ── 3rd Standard (DOB ~2018-2019) ────────────────────────────────────────
  { gr: 'HMY-2026-041', fn: 'Adnan',    mn: 'Shakeel',    ln: 'Ansari',    g: 'Male',   dob: '2018-06-15', bg: 'O+',  photo: 'HMY-GR-041.jpg', aadhaar: '987654320041', addr: 'House 14, Noor Baug, Kaneri',            pin: '421302', ph: '9820110081', eph: '9820110082', email: 'parent.hmy041@example.com', std: '3rd', div: 'A', roll: 1  },
  { gr: 'HMY-2026-042', fn: 'Bushra',   mn: 'Jameel',     ln: 'Khan',      g: 'Female', dob: '2019-01-20', bg: 'A+',  photo: 'HMY-GR-042.jpg', aadhaar: '987654320042', addr: 'Flat 202, Royal Apt, Khadipar',          pin: '421302', ph: '9820110083', eph: '9820110084', email: 'parent.hmy042@example.com', std: '3rd', div: 'A', roll: 2  },
  { gr: 'HMY-2026-043', fn: 'Taha',     mn: 'Mukhtar',    ln: 'Shaikh',    g: 'Male',   dob: '2018-10-11', bg: 'B+',  photo: 'HMY-GR-043.jpg', aadhaar: '987654320043', addr: 'Room 6, Gulshan Chawl, Shanti Nagar',   pin: '421302', ph: '9820110085', eph: '9820110086', email: 'parent.hmy043@example.com', std: '3rd', div: 'A', roll: 3  },
  { gr: 'HMY-2026-044', fn: 'Sadia',    mn: 'Ilyas',      ln: 'Patel',     g: 'Female', dob: '2019-03-04', bg: 'O-',  photo: 'HMY-GR-044.jpg', aadhaar: '987654320044', addr: 'Flat 303, Al-Hasan Tower, Millat Nagar', pin: '421302', ph: '9820110087', eph: '9820110088', email: 'parent.hmy044@example.com', std: '3rd', div: 'A', roll: 4  },
  { gr: 'HMY-2026-045', fn: 'Umar',     mn: 'Ashfaq',     ln: 'Sayyed',    g: 'Male',   dob: '2018-08-28', bg: 'AB+', photo: 'HMY-GR-045.jpg', aadhaar: '987654320045', addr: 'House 45, Dargah Mohalla, Mandai',       pin: '421302', ph: '9820110089', eph: '9820110090', email: 'parent.hmy045@example.com', std: '3rd', div: 'A', roll: 5  },
  { gr: 'HMY-2026-046', fn: 'Afrin',    mn: 'Wahid',      ln: 'Momin',     g: 'Female', dob: '2019-02-17', bg: 'A+',  photo: 'HMY-GR-046.jpg', aadhaar: '987654320046', addr: 'Room 19, Patel Compound, Gaibi Nagar',  pin: '421302', ph: '9820110091', eph: '9820110092', email: 'parent.hmy046@example.com', std: '3rd', div: 'A', roll: 6  },
  { gr: 'HMY-2026-047', fn: 'Rohan',    mn: 'Santosh',    ln: 'Mishra',    g: 'Male',   dob: '2018-11-09', bg: 'B+',  photo: 'HMY-GR-047.jpg', aadhaar: '987654320047', addr: 'Flat 101, Radha Krishna CHS, Narpoli',  pin: '421302', ph: '9820110093', eph: '9820110094', email: 'parent.hmy047@example.com', std: '3rd', div: 'A', roll: 7  },
  { gr: 'HMY-2026-048', fn: 'Madiha',   mn: 'Altaf',      ln: 'Qureshi',   g: 'Female', dob: '2019-04-12', bg: 'O+',  photo: 'HMY-GR-048.jpg', aadhaar: '987654320048', addr: 'Room 10, Meat Market Galli, Bazar Peth', pin: '421302', ph: '9820110095', eph: '9820110096', email: 'parent.hmy048@example.com', std: '3rd', div: 'A', roll: 8  },
  { gr: 'HMY-2026-049', fn: 'Arman',    mn: 'Liaquat',    ln: 'Choudhary', g: 'Male',   dob: '2018-07-23', bg: 'AB-', photo: 'HMY-GR-049.jpg', aadhaar: '987654320049', addr: 'House 27, Nagaon Pipeline Road',         pin: '421302', ph: '9820110097', eph: '9820110098', email: 'parent.hmy049@example.com', std: '3rd', div: 'A', roll: 9  },
  { gr: 'HMY-2026-050', fn: 'Sumayya',  mn: 'Khurram',    ln: 'Siddiqui',  g: 'Female', dob: '2019-05-30', bg: 'B+',  photo: 'HMY-GR-050.jpg', aadhaar: '987654320050', addr: 'Flat 404, Rehmat Manzil, Nizampur',     pin: '421302', ph: '9820110099', eph: '9820110100', email: 'parent.hmy050@example.com', std: '3rd', div: 'A', roll: 10 },

  // ── 4th Standard (DOB ~2017-2018) ────────────────────────────────────────
  { gr: 'HMY-2026-051', fn: 'Sameer',   mn: 'Kamran',     ln: 'Khan',      g: 'Male',   dob: '2017-05-18', bg: 'A+',  photo: 'HMY-GR-051.jpg', aadhaar: '987654320051', addr: 'Flat 103, Silver Apt, Teen Batti',       pin: '421302', ph: '9820110101', eph: '9820110102', email: 'parent.hmy051@example.com', std: '4th', div: 'A', roll: 1  },
  { gr: 'HMY-2026-052', fn: 'Tanzeela', mn: 'Abrar',      ln: 'Shaikh',    g: 'Female', dob: '2018-01-24', bg: 'O+',  photo: 'HMY-GR-052.jpg', aadhaar: '987654320052', addr: 'House 56, Samad Seth Compound, Khadipar', pin: '421302', ph: '9820110103', eph: '9820110104', email: 'parent.hmy052@example.com', std: '4th', div: 'A', roll: 2  },
  { gr: 'HMY-2026-053', fn: 'Nabeel',   mn: 'Shaukat',    ln: 'Ansari',    g: 'Male',   dob: '2017-09-02', bg: 'B+',  photo: 'HMY-GR-053.jpg', aadhaar: '987654320053', addr: 'Room 15, Ansari Mohalla, Kaneri',        pin: '421302', ph: '9820110105', eph: '9820110106', email: 'parent.hmy053@example.com', std: '4th', div: 'A', roll: 3  },
  { gr: 'HMY-2026-054', fn: 'Humaira',  mn: 'Rehan',      ln: 'Patel',     g: 'Female', dob: '2018-03-15', bg: 'AB+', photo: 'HMY-GR-054.jpg', aadhaar: '987654320054', addr: 'Flat 204, Yasmin Tower, Nizampur',       pin: '421302', ph: '9820110107', eph: '9820110108', email: 'parent.hmy054@example.com', std: '4th', div: 'A', roll: 4  },
  { gr: 'HMY-2026-055', fn: 'Farhan',   mn: 'Azhar',      ln: 'Sayyed',    g: 'Male',   dob: '2017-12-11', bg: 'O-',  photo: 'HMY-GR-055.jpg', aadhaar: '987654320055', addr: 'House 12, Peerani Pada, Shanti Nagar',  pin: '421302', ph: '9820110109', eph: '9820110110', email: 'parent.hmy055@example.com', std: '4th', div: 'A', roll: 5  },
  { gr: 'HMY-2026-056', fn: 'Iqra',     mn: 'Yusuf',      ln: 'Momin',     g: 'Female', dob: '2018-04-20', bg: 'A-',  photo: 'HMY-GR-056.jpg', aadhaar: '987654320056', addr: 'Room 7, Diamond Chawl, Millat Nagar',   pin: '421302', ph: '9820110111', eph: '9820110112', email: 'parent.hmy056@example.com', std: '4th', div: 'A', roll: 6  },
  { gr: 'HMY-2026-057', fn: 'Yash',     mn: 'Dinesh',     ln: 'Patil',     g: 'Male',   dob: '2017-10-05', bg: 'B+',  photo: 'HMY-GR-057.jpg', aadhaar: '987654320057', addr: 'Flat 302, Trimurti Complex, Kamatghar',  pin: '421302', ph: '9820110113', eph: '9820110114', email: 'parent.hmy057@example.com', std: '4th', div: 'A', roll: 7  },
  { gr: 'HMY-2026-058', fn: 'Misbah',   mn: 'Sharif',     ln: 'Qureshi',   g: 'Female', dob: '2018-02-11', bg: 'O+',  photo: 'HMY-GR-058.jpg', aadhaar: '987654320058', addr: 'House 29, Kasai Wada, Bazar Peth',       pin: '421302', ph: '9820110115', eph: '9820110116', email: 'parent.hmy058@example.com', std: '4th', div: 'A', roll: 8  },
  { gr: 'HMY-2026-059', fn: 'Saad',     mn: 'Mansur',     ln: 'Choudhary', g: 'Male',   dob: '2017-08-16', bg: 'A+',  photo: 'HMY-GR-059.jpg', aadhaar: '987654320059', addr: 'Room 2, Green View, Gaibi Nagar',        pin: '421302', ph: '9820110117', eph: '9820110118', email: 'parent.hmy059@example.com', std: '4th', div: 'A', roll: 9  },
  { gr: 'HMY-2026-060', fn: 'Laiba',    mn: 'Fayyaz',     ln: 'Siddiqui',  g: 'Female', dob: '2018-06-01', bg: 'B+',  photo: 'HMY-GR-060.jpg', aadhaar: '987654320060', addr: 'Flat 503, Al-Kausar Apt, Dhamankar Naka', pin: '421302', ph: '9820110119', eph: '9820110120', email: 'parent.hmy060@example.com', std: '4th', div: 'A', roll: 10 },

  // ── 5th Standard (DOB ~2016-2017) ────────────────────────────────────────
  { gr: 'HMY-2026-061', fn: 'Shahid',   mn: 'Zubair',     ln: 'Shaikh',    g: 'Male',   dob: '2016-04-10', bg: 'O+',  photo: 'HMY-GR-061.jpg', aadhaar: '987654320061', addr: 'House 34, Ansar Nagar, Khadipar',        pin: '421302', ph: '9820110121', eph: '9820110122', email: 'parent.hmy061@example.com', std: '5th', div: 'A', roll: 1  },
  { gr: 'HMY-2026-062', fn: 'Ayesha',   mn: 'Rashid',     ln: 'Khan',      g: 'Female', dob: '2017-01-19', bg: 'A+',  photo: 'HMY-GR-062.jpg', aadhaar: '987654320062', addr: 'Flat 104, Mehbooba Heights, Nizampur',  pin: '421302', ph: '9820110123', eph: '9820110124', email: 'parent.hmy062@example.com', std: '5th', div: 'A', roll: 2  },
  { gr: 'HMY-2026-063', fn: 'Zubair',   mn: 'Afzal',      ln: 'Ansari',    g: 'Male',   dob: '2016-09-27', bg: 'B+',  photo: 'HMY-GR-063.jpg', aadhaar: '987654320063', addr: 'Room 18, Gulshan Colony, Kaneri',        pin: '421302', ph: '9820110125', eph: '9820110126', email: 'parent.hmy063@example.com', std: '5th', div: 'A', roll: 3  },
  { gr: 'HMY-2026-064', fn: 'Mantasha', mn: 'Sohail',     ln: 'Patel',     g: 'Female', dob: '2017-02-14', bg: 'AB+', photo: 'HMY-GR-064.jpg', aadhaar: '987654320064', addr: 'Flat 301, Madina Palace, Millat Nagar',  pin: '421302', ph: '9820110127', eph: '9820110128', email: 'parent.hmy064@example.com', std: '5th', div: 'A', roll: 4  },
  { gr: 'HMY-2026-065', fn: 'Moiz',     mn: 'Nawaz',      ln: 'Sayyed',    g: 'Male',   dob: '2016-11-05', bg: 'O-',  photo: 'HMY-GR-065.jpg', aadhaar: '987654320065', addr: 'House 90, Kotgate, Teen Batti',          pin: '421302', ph: '9820110129', eph: '9820110130', email: 'parent.hmy065@example.com', std: '5th', div: 'A', roll: 5  },
  { gr: 'HMY-2026-066', fn: 'Muskan',   mn: 'Intekhab',   ln: 'Momin',     g: 'Female', dob: '2017-03-31', bg: 'B+',  photo: 'HMY-GR-066.jpg', aadhaar: '987654320066', addr: 'Room 12, Bengal Chawl, Shanti Nagar',   pin: '421302', ph: '9820110131', eph: '9820110132', email: 'parent.hmy066@example.com', std: '5th', div: 'A', roll: 6  },
  { gr: 'HMY-2026-067', fn: 'Aditya',   mn: 'Mahesh',     ln: 'Shinde',    g: 'Male',   dob: '2016-07-22', bg: 'A+',  photo: 'HMY-GR-067.jpg', aadhaar: '987654320067', addr: 'Flat 401, Shivam Complex, Kamatghar',   pin: '421302', ph: '9820110133', eph: '9820110134', email: 'parent.hmy067@example.com', std: '5th', div: 'A', roll: 7  },
  { gr: 'HMY-2026-068', fn: 'Saba',     mn: 'Muzaffar',   ln: 'Qureshi',   g: 'Female', dob: '2017-05-09', bg: 'O+',  photo: 'HMY-GR-068.jpg', aadhaar: '987654320068', addr: 'House 16, Qureshi Baug, Bazar Peth',    pin: '421302', ph: '9820110135', eph: '9820110136', email: 'parent.hmy068@example.com', std: '5th', div: 'A', roll: 8  },
  { gr: 'HMY-2026-069', fn: 'Aasif',    mn: 'Siraj',      ln: 'Choudhary', g: 'Male',   dob: '2016-08-14', bg: 'AB-', photo: 'HMY-GR-069.jpg', aadhaar: '987654320069', addr: 'Room 5, Noor Manzil, Gaibi Nagar',       pin: '421302', ph: '9820110137', eph: '9820110138', email: 'parent.hmy069@example.com', std: '5th', div: 'A', roll: 9  },
  { gr: 'HMY-2026-070', fn: 'Uzma',     mn: 'Irfan',      ln: 'Siddiqui',  g: 'Female', dob: '2017-04-18', bg: 'A-',  photo: 'HMY-GR-070.jpg', aadhaar: '987654320070', addr: 'Flat 202, Crescent Tower, Nagaon',       pin: '421302', ph: '9820110139', eph: '9820110140', email: 'parent.hmy070@example.com', std: '5th', div: 'A', roll: 10 },

  // ── 6th Standard (DOB ~2015-2016) ────────────────────────────────────────
  { gr: 'HMY-2026-071', fn: 'Shoaib',   mn: 'Akram',      ln: 'Khan',      g: 'Male',   dob: '2015-06-25', bg: 'B+',  photo: 'HMY-GR-071.jpg', aadhaar: '987654320071', addr: 'House 41, Islampura, Mandai',            pin: '421302', ph: '9820110141', eph: '9820110142', email: 'parent.hmy071@example.com', std: '6th', div: 'A', roll: 1  },
  { gr: 'HMY-2026-072', fn: 'Sana',     mn: 'Junaid',     ln: 'Shaikh',    g: 'Female', dob: '2016-02-12', bg: 'O+',  photo: 'HMY-GR-072.jpg', aadhaar: '987654320072', addr: 'Flat 102, Al-Badar Apt, Khadipar',       pin: '421302', ph: '9820110143', eph: '9820110144', email: 'parent.hmy072@example.com', std: '6th', div: 'A', roll: 2  },
  { gr: 'HMY-2026-073', fn: 'Aman',     mn: 'Shahabuddin', ln: 'Ansari',   g: 'Male',   dob: '2015-10-19', bg: 'A+',  photo: 'HMY-GR-073.jpg', aadhaar: '987654320073', addr: 'Room 22, Patel Chawl, Kaneri',           pin: '421302', ph: '9820110145', eph: '9820110146', email: 'parent.hmy073@example.com', std: '6th', div: 'A', roll: 3  },
  { gr: 'HMY-2026-074', fn: 'Shifa',    mn: 'Qadeer',     ln: 'Patel',     g: 'Female', dob: '2016-03-22', bg: 'AB+', photo: 'HMY-GR-074.jpg', aadhaar: '987654320074', addr: 'Flat 501, Rahmat Villa, Nizampur',       pin: '421302', ph: '9820110147', eph: '9820110148', email: 'parent.hmy074@example.com', std: '6th', div: 'A', roll: 4  },
  { gr: 'HMY-2026-075', fn: 'Danish',   mn: 'Imtiaz',     ln: 'Sayyed',    g: 'Male',   dob: '2015-08-30', bg: 'O-',  photo: 'HMY-GR-075.jpg', aadhaar: '987654320075', addr: 'House 83, Gulshan Baug, Teen Batti',     pin: '421302', ph: '9820110149', eph: '9820110150', email: 'parent.hmy075@example.com', std: '6th', div: 'A', roll: 5  },
  { gr: 'HMY-2026-076', fn: 'Nida',     mn: 'Mushtaq',    ln: 'Momin',     g: 'Female', dob: '2016-05-14', bg: 'B+',  photo: 'HMY-GR-076.jpg', aadhaar: '987654320076', addr: 'Room 14, Noor Seth Compound, Millat Nagar', pin: '421302', ph: '9820110151', eph: '9820110152', email: 'parent.hmy076@example.com', std: '6th', div: 'A', roll: 6  },
  { gr: 'HMY-2026-077', fn: 'Omkar',    mn: 'Vinod',      ln: 'More',      g: 'Male',   dob: '2015-12-03', bg: 'A+',  photo: 'HMY-GR-077.jpg', aadhaar: '987654320077', addr: 'Flat 203, Siddhi CHS, Narpoli',          pin: '421302', ph: '9820110153', eph: '9820110154', email: 'parent.hmy077@example.com', std: '6th', div: 'A', roll: 7  },
  { gr: 'HMY-2026-078', fn: 'Arshiya',  mn: 'Karamat',    ln: 'Qureshi',   g: 'Female', dob: '2016-01-08', bg: 'O+',  photo: 'HMY-GR-078.jpg', aadhaar: '987654320078', addr: 'Room 4, Kasai Wada, Bazar Peth',         pin: '421302', ph: '9820110155', eph: '9820110156', email: 'parent.hmy078@example.com', std: '6th', div: 'A', roll: 8  },
  { gr: 'HMY-2026-079', fn: 'Tawqeer',  mn: 'Habib',      ln: 'Choudhary', g: 'Male',   dob: '2015-09-17', bg: 'B-',  photo: 'HMY-GR-079.jpg', aadhaar: '987654320079', addr: 'House 5, Nagaon Pipe Compound',          pin: '421302', ph: '9820110157', eph: '9820110158', email: 'parent.hmy079@example.com', std: '6th', div: 'A', roll: 9  },
  { gr: 'HMY-2026-080', fn: 'Farheen',  mn: 'Aslam',      ln: 'Siddiqui',  g: 'Female', dob: '2016-06-21', bg: 'A+',  photo: 'HMY-GR-080.jpg', aadhaar: '987654320080', addr: 'Flat 304, Royal Castle, Dhamankar Naka', pin: '421302', ph: '9820110159', eph: '9820110160', email: 'parent.hmy080@example.com', std: '6th', div: 'A', roll: 10 },

  // ── 7th Standard (DOB ~2014-2015) ────────────────────────────────────────
  { gr: 'HMY-2026-081', fn: 'Arbaaz',   mn: 'Munaf',      ln: 'Shaikh',    g: 'Male',   dob: '2014-04-18', bg: 'O+',  photo: 'HMY-GR-081.jpg', aadhaar: '987654320081', addr: 'House 19, Gaibi Nagar Pipeline Road',   pin: '421302', ph: '9820110161', eph: '9820110162', email: 'parent.hmy081@example.com', std: '7th', div: 'A', roll: 1  },
  { gr: 'HMY-2026-082', fn: 'Nazneen',  mn: 'Rashid',     ln: 'Khan',      g: 'Female', dob: '2015-01-11', bg: 'A+',  photo: 'HMY-GR-082.jpg', aadhaar: '987654320082', addr: 'Flat 101, Diamond Palace, Teen Batti',  pin: '421302', ph: '9820110163', eph: '9820110164', email: 'parent.hmy082@example.com', std: '7th', div: 'A', roll: 2  },
  { gr: 'HMY-2026-083', fn: 'Kaif',     mn: 'Anis',       ln: 'Ansari',    g: 'Male',   dob: '2014-08-09', bg: 'B+',  photo: 'HMY-GR-083.jpg', aadhaar: '987654320083', addr: 'Room 11, Momin Mohalla, Kaneri',         pin: '421302', ph: '9820110165', eph: '9820110166', email: 'parent.hmy083@example.com', std: '7th', div: 'A', roll: 3  },
  { gr: 'HMY-2026-084', fn: 'Tasneem',  mn: 'Habibullah', ln: 'Patel',     g: 'Female', dob: '2015-02-28', bg: 'AB+', photo: 'HMY-GR-084.jpg', aadhaar: '987654320084', addr: 'Flat 403, Golden Tower, Nizampur',       pin: '421302', ph: '9820110167', eph: '9820110168', email: 'parent.hmy084@example.com', std: '7th', div: 'A', roll: 4  },
  { gr: 'HMY-2026-085', fn: 'Wasim',    mn: 'Akhtar',     ln: 'Sayyed',    g: 'Male',   dob: '2014-11-14', bg: 'O-',  photo: 'HMY-GR-085.jpg', aadhaar: '987654320085', addr: 'House 7, Islampura, Khadipar',           pin: '421302', ph: '9820110169', eph: '9820110170', email: 'parent.hmy085@example.com', std: '7th', div: 'A', roll: 5  },
  { gr: 'HMY-2026-086', fn: 'Zeenat',   mn: 'Nizamuddin', ln: 'Momin',     g: 'Female', dob: '2015-03-17', bg: 'B+',  photo: 'HMY-GR-086.jpg', aadhaar: '987654320086', addr: 'Room 23, Madina Chawl, Millat Nagar',   pin: '421302', ph: '9820110171', eph: '9820110172', email: 'parent.hmy086@example.com', std: '7th', div: 'A', roll: 6  },
  { gr: 'HMY-2026-087', fn: 'Pranav',   mn: 'Sanjay',     ln: 'Bhoir',     g: 'Male',   dob: '2014-07-26', bg: 'A+',  photo: 'HMY-GR-087.jpg', aadhaar: '987654320087', addr: 'Flat 301, Sai Kripa CHS, Anjurphata',   pin: '421302', ph: '9820110173', eph: '9820110174', email: 'parent.hmy087@example.com', std: '7th', div: 'A', roll: 7  },
  { gr: 'HMY-2026-088', fn: 'Alfiya',   mn: 'Sultan',     ln: 'Qureshi',   g: 'Female', dob: '2015-04-05', bg: 'O+',  photo: 'HMY-GR-088.jpg', aadhaar: '987654320088', addr: 'House 14, Kasai Mohalla, Bazar Peth',   pin: '421302', ph: '9820110175', eph: '9820110176', email: 'parent.hmy088@example.com', std: '7th', div: 'A', roll: 8  },
  { gr: 'HMY-2026-089', fn: 'Shadab',   mn: 'Rafiq',      ln: 'Choudhary', g: 'Male',   dob: '2014-10-30', bg: 'B-',  photo: 'HMY-GR-089.jpg', aadhaar: '987654320089', addr: 'Room 8, Green Park Chawl, Shanti Nagar', pin: '421302', ph: '9820110177', eph: '9820110178', email: 'parent.hmy089@example.com', std: '7th', div: 'A', roll: 9  },
  { gr: 'HMY-2026-090', fn: 'Rukhsar',  mn: 'Kashif',     ln: 'Siddiqui',  g: 'Female', dob: '2015-05-19', bg: 'AB+', photo: 'HMY-GR-090.jpg', aadhaar: '987654320090', addr: 'Flat 204, Rehmat Heights, Dhamankar Naka', pin: '421302', ph: '9820110179', eph: '9820110180', email: 'parent.hmy090@example.com', std: '7th', div: 'A', roll: 10 },

  // ── 8th Standard (DOB ~2013-2014) ────────────────────────────────────────
  { gr: 'HMY-2026-091', fn: 'Altamash', mn: 'Bashir',     ln: 'Khan',      g: 'Male',   dob: '2013-05-20', bg: 'A+',  photo: 'HMY-GR-091.jpg', aadhaar: '987654320091', addr: 'Flat 302, Noor Heights, Khadipar',       pin: '421302', ph: '9820110181', eph: '9820110182', email: 'parent.hmy091@example.com', std: '8th', div: 'A', roll: 1  },
  { gr: 'HMY-2026-092', fn: 'Sumbul',   mn: 'Ghalib',     ln: 'Shaikh',    g: 'Female', dob: '2014-01-16', bg: 'B+',  photo: 'HMY-GR-092.jpg', aadhaar: '987654320092', addr: 'House 55, Bengal Pura, Shanti Nagar',   pin: '421302', ph: '9820110183', eph: '9820110184', email: 'parent.hmy092@example.com', std: '8th', div: 'A', roll: 2  },
  { gr: 'HMY-2026-093', fn: 'Mudassir', mn: 'Taufiq',     ln: 'Ansari',    g: 'Male',   dob: '2013-09-12', bg: 'O+',  photo: 'HMY-GR-093.jpg', aadhaar: '987654320093', addr: 'Room 17, Barkat Chawl, Kaneri',          pin: '421302', ph: '9820110185', eph: '9820110186', email: 'parent.hmy093@example.com', std: '8th', div: 'A', roll: 3  },
  { gr: 'HMY-2026-094', fn: 'Gulafshan', mn: 'Mumtaz',    ln: 'Patel',     g: 'Female', dob: '2014-03-25', bg: 'AB+', photo: 'HMY-GR-094.jpg', aadhaar: '987654320094', addr: 'Flat 103, Al-Haram Apt, Millat Nagar',  pin: '421302', ph: '9820110187', eph: '9820110188', email: 'parent.hmy094@example.com', std: '8th', div: 'A', roll: 4  },
  { gr: 'HMY-2026-095', fn: 'Zeeshan',  mn: 'Kamal',      ln: 'Sayyed',    g: 'Male',   dob: '2013-12-08', bg: 'A-',  photo: 'HMY-GR-095.jpg', aadhaar: '987654320095', addr: 'House 8, Dargah Road, Mandai',           pin: '421302', ph: '9820110189', eph: '9820110190', email: 'parent.hmy095@example.com', std: '8th', div: 'A', roll: 5  },
  { gr: 'HMY-2026-096', fn: 'Shaista',  mn: 'Parvez',     ln: 'Momin',     g: 'Female', dob: '2014-04-14', bg: 'O+',  photo: 'HMY-GR-096.jpg', aadhaar: '987654320096', addr: 'Room 30, Samad Compound, Nizampur',      pin: '421302', ph: '9820110191', eph: '9820110192', email: 'parent.hmy096@example.com', std: '8th', div: 'A', roll: 6  },
  { gr: 'HMY-2026-097', fn: 'Sahil',    mn: 'Mangesh',    ln: 'Thakur',    g: 'Male',   dob: '2013-08-03', bg: 'B+',  photo: 'HMY-GR-097.jpg', aadhaar: '987654320097', addr: 'Flat 401, Shree Ram Arcade, Kamatghar',  pin: '421302', ph: '9820110193', eph: '9820110194', email: 'parent.hmy097@example.com', std: '8th', div: 'A', roll: 7  },
  { gr: 'HMY-2026-098', fn: 'Mehwish',  mn: 'Naushad',    ln: 'Qureshi',   g: 'Female', dob: '2014-02-19', bg: 'A+',  photo: 'HMY-GR-098.jpg', aadhaar: '987654320098', addr: 'House 12, Meat Market Galli, Bazar Peth', pin: '421302', ph: '9820110195', eph: '9820110196', email: 'parent.hmy098@example.com', std: '8th', div: 'A', roll: 8  },
  { gr: 'HMY-2026-099', fn: 'Noman',    mn: 'Sirajuddin', ln: 'Choudhary', g: 'Male',   dob: '2013-11-27', bg: 'O-',  photo: 'HMY-GR-099.jpg', aadhaar: '987654320099', addr: 'Room 9, Bilal Chawl, Nagaon',            pin: '421302', ph: '9820110197', eph: '9820110198', email: 'parent.hmy099@example.com', std: '8th', div: 'A', roll: 9  },
  { gr: 'HMY-2026-100', fn: 'Heena',    mn: 'Mahmood',    ln: 'Siddiqui',  g: 'Female', dob: '2014-06-10', bg: 'B+',  photo: 'HMY-GR-100.jpg', aadhaar: '987654320100', addr: 'Flat 502, Bismillah Tower, Teen Batti',  pin: '421302', ph: '9820110199', eph: '9820110200', email: 'parent.hmy100@example.com', std: '8th', div: 'A', roll: 10 },

  // ── 9th Standard (DOB ~2012-2013) ────────────────────────────────────────
  { gr: 'HMY-2026-101', fn: 'Danish',   mn: 'Feroz',      ln: 'Shaikh',    g: 'Male',   dob: '2012-04-12', bg: 'O+',  photo: 'HMY-GR-101.jpg', aadhaar: '987654320101', addr: 'House 28, Azmi Nagar, Shanti Nagar',    pin: '421302', ph: '9820110201', eph: '9820110202', email: 'parent.hmy101@example.com', std: '9th', div: 'A', roll: 1  },
  { gr: 'HMY-2026-102', fn: 'Aiman',    mn: 'Shakeer',    ln: 'Khan',      g: 'Female', dob: '2013-01-05', bg: 'A+',  photo: 'HMY-GR-102.jpg', aadhaar: '987654320102', addr: 'Flat 201, Diamond Heights, Teen Batti', pin: '421302', ph: '9820110203', eph: '9820110204', email: 'parent.hmy102@example.com', std: '9th', div: 'A', roll: 2  },
  { gr: 'HMY-2026-103', fn: 'Arsalan',  mn: 'Naveed',     ln: 'Ansari',    g: 'Male',   dob: '2012-08-22', bg: 'B+',  photo: 'HMY-GR-103.jpg', aadhaar: '987654320103', addr: 'Room 14, Momin Galli, Kaneri',           pin: '421302', ph: '9820110205', eph: '9820110206', email: 'parent.hmy103@example.com', std: '9th', div: 'A', roll: 3  },
  { gr: 'HMY-2026-104', fn: 'Sania',    mn: 'Majid',      ln: 'Patel',     g: 'Female', dob: '2013-03-18', bg: 'AB+', photo: 'HMY-GR-104.jpg', aadhaar: '987654320104', addr: 'Flat 304, Rehmat Villa, Khadipar',       pin: '421302', ph: '9820110207', eph: '9820110208', email: 'parent.hmy104@example.com', std: '9th', div: 'A', roll: 4  },
  { gr: 'HMY-2026-105', fn: 'Faheem',   mn: 'Tanweer',    ln: 'Sayyed',    g: 'Male',   dob: '2012-10-31', bg: 'O-',  photo: 'HMY-GR-105.jpg', aadhaar: '987654320105', addr: 'House 61, Kotgate, Bazar Peth',          pin: '421302', ph: '9820110209', eph: '9820110210', email: 'parent.hmy105@example.com', std: '9th', div: 'A', roll: 5  },
  { gr: 'HMY-2026-106', fn: 'Simran',   mn: 'Akhtar',     ln: 'Momin',     g: 'Female', dob: '2013-05-14', bg: 'B+',  photo: 'HMY-GR-106.jpg', aadhaar: '987654320106', addr: 'Room 8, Samad Seth Chawl, Millat Nagar', pin: '421302', ph: '9820110211', eph: '9820110212', email: 'parent.hmy106@example.com', std: '9th', div: 'A', roll: 6  },
  { gr: 'HMY-2026-107', fn: 'Kunal',    mn: 'Ashok',      ln: 'Gaikwad',   g: 'Male',   dob: '2012-06-19', bg: 'A+',  photo: 'HMY-GR-107.jpg', aadhaar: '987654320107', addr: 'Flat 102, Gokul Dham, Narpoli',          pin: '421302', ph: '9820110213', eph: '9820110214', email: 'parent.hmy107@example.com', std: '9th', div: 'A', roll: 7  },
  { gr: 'HMY-2026-108', fn: 'Alishba',  mn: 'Noor',       ln: 'Qureshi',   g: 'Female', dob: '2013-02-27', bg: 'O+',  photo: 'HMY-GR-108.jpg', aadhaar: '987654320108', addr: 'House 19, Kasai Wada, Mandai',           pin: '421302', ph: '9820110215', eph: '9820110216', email: 'parent.hmy108@example.com', std: '9th', div: 'A', roll: 8  },
  { gr: 'HMY-2026-109', fn: 'Salman',   mn: 'Jaleel',     ln: 'Choudhary', g: 'Male',   dob: '2012-11-15', bg: 'B-',  photo: 'HMY-GR-109.jpg', aadhaar: '987654320109', addr: 'Room 21, New Basti, Nagaon',             pin: '421302', ph: '9820110217', eph: '9820110218', email: 'parent.hmy109@example.com', std: '9th', div: 'A', roll: 9  },
  { gr: 'HMY-2026-110', fn: 'Shagufta', mn: 'Imran',      ln: 'Siddiqui',  g: 'Female', dob: '2013-04-09', bg: 'AB-', photo: 'HMY-GR-110.jpg', aadhaar: '987654320110', addr: 'Flat 403, Al-Kausar Tower, Nizampur',   pin: '421302', ph: '9820110219', eph: '9820110220', email: 'parent.hmy110@example.com', std: '9th', div: 'A', roll: 10 },

  // ── 10th Standard (DOB ~2011-2012) ───────────────────────────────────────
  { gr: 'HMY-2026-111', fn: 'Tariq',    mn: 'Jamil',      ln: 'Khan',      g: 'Male',   dob: '2011-03-24', bg: 'A+',  photo: 'HMY-GR-111.jpg', aadhaar: '987654320111', addr: 'House 31, Shanti Nagar Pipeline Road',  pin: '421302', ph: '9820110221', eph: '9820110222', email: 'parent.hmy111@example.com', std: '10th', div: 'A', roll: 1  },
  { gr: 'HMY-2026-112', fn: 'Afreen',   mn: 'Babar',      ln: 'Shaikh',    g: 'Female', dob: '2012-01-18', bg: 'B+',  photo: 'HMY-GR-112.jpg', aadhaar: '987654320112', addr: 'Flat 501, Al-Falah Complex, Khadipar',  pin: '421302', ph: '9820110223', eph: '9820110224', email: 'parent.hmy112@example.com', std: '10th', div: 'A', roll: 2  },
  { gr: 'HMY-2026-113', fn: 'Sameer',   mn: 'Rashid',     ln: 'Ansari',    g: 'Male',   dob: '2011-09-07', bg: 'O+',  photo: 'HMY-GR-113.jpg', aadhaar: '987654320113', addr: 'Room 10, Noor Baug Chawl, Kaneri',       pin: '421302', ph: '9820110225', eph: '9820110226', email: 'parent.hmy113@example.com', std: '10th', div: 'A', roll: 3  },
  { gr: 'HMY-2026-114', fn: 'Zainab',   mn: 'Shoaib',     ln: 'Patel',     g: 'Female', dob: '2012-02-14', bg: 'AB+', photo: 'HMY-GR-114.jpg', aadhaar: '987654320114', addr: 'Flat 202, Crescent Palace, Millat Nagar', pin: '421302', ph: '9820110227', eph: '9820110228', email: 'parent.hmy114@example.com', std: '10th', div: 'A', roll: 4  },
  { gr: 'HMY-2026-115', fn: 'Irfan',    mn: 'Habib',      ln: 'Sayyed',    g: 'Male',   dob: '2011-12-29', bg: 'O-',  photo: 'HMY-GR-115.jpg', aadhaar: '987654320115', addr: 'House 4, Dargah Mohalla, Mandai',        pin: '421302', ph: '9820110229', eph: '9820110230', email: 'parent.hmy115@example.com', std: '10th', div: 'A', roll: 5  },
  { gr: 'HMY-2026-116', fn: 'Shabnam',  mn: 'Mukhtar',    ln: 'Momin',     g: 'Female', dob: '2012-04-22', bg: 'A+',  photo: 'HMY-GR-116.jpg', aadhaar: '987654320116', addr: 'Room 25, Patel Compound, Nizampur',      pin: '421302', ph: '9820110231', eph: '9820110232', email: 'parent.hmy116@example.com', std: '10th', div: 'A', roll: 6  },
  { gr: 'HMY-2026-117', fn: 'Deepak',   mn: 'Ganesh',     ln: 'Pawar',     g: 'Male',   dob: '2011-07-15', bg: 'B+',  photo: 'HMY-GR-117.jpg', aadhaar: '987654320117', addr: 'Flat 303, Sai Shraddha Apt, Dhamankar Naka', pin: '421302', ph: '9820110233', eph: '9820110234', email: 'parent.hmy117@example.com', std: '10th', div: 'A', roll: 7  },
  { gr: 'HMY-2026-118', fn: 'Nahid',    mn: 'Kalam',      ln: 'Qureshi',   g: 'Female', dob: '2012-03-30', bg: 'O+',  photo: 'HMY-GR-118.jpg', aadhaar: '987654320118', addr: 'House 11, Kasai Galli, Bazar Peth',      pin: '421302', ph: '9820110235', eph: '9820110236', email: 'parent.hmy118@example.com', std: '10th', div: 'A', roll: 8  },
  { gr: 'HMY-2026-119', fn: 'Nawaz',    mn: 'Giasuddin',  ln: 'Choudhary', g: 'Male',   dob: '2011-10-18', bg: 'B-',  photo: 'HMY-GR-119.jpg', aadhaar: '987654320119', addr: 'Room 6, Gulshan Basti, Nagaon',          pin: '421302', ph: '9820110237', eph: '9820110238', email: 'parent.hmy119@example.com', std: '10th', div: 'A', roll: 9  },
  { gr: 'HMY-2026-120', fn: 'Rida',     mn: 'Tanveer',    ln: 'Siddiqui',  g: 'Female', dob: '2012-05-11', bg: 'AB+', photo: 'HMY-GR-120.jpg', aadhaar: '987654320120', addr: 'Flat 404, Royal Castle, Teen Batti',     pin: '421302', ph: '9820110239', eph: '9820110240', email: 'parent.hmy120@example.com', std: '10th', div: 'A', roll: 10 }
];

// ---------------------------------------------------------------------------
// Main Seed Function
// ---------------------------------------------------------------------------
async function seed() {
  console.log('🌱 Starting database seeding...\n');
  const conn = await pool.getConnection();

  try {
    // ── 1. Seed Subjects ────────────────────────────────────────────────────
    for (const std of STANDARDS) {
      let subjects = [];
      if (std === 'Jr. KG') {
        subjects = STANDARD_SUBJECTS['Jr. KG'];
      } else if (std === 'Sr. KG') {
        subjects = STANDARD_SUBJECTS['Sr. KG'];
      } else if (['9th', '10th'].includes(std)) {
        subjects = STANDARD_SUBJECTS['default_secondary'].map(s => ({
          code: `${s.code}-${std.replace(/\D/g, '')}`,
          name: s.name, max: s.max, pass: s.pass
        }));
      } else {
        subjects = STANDARD_SUBJECTS['default_primary'].map(s => ({
          code: `${s.code}-${std.replace(/\D/g, '') || std.substring(0, 3)}`,
          name: s.name, max: s.max, pass: s.pass
        }));
      }

      for (const sub of subjects) {
        await conn.execute(
          `INSERT INTO subjects (subject_code, subject_name, std, max_marks, passing_marks)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             subject_name   = VALUES(subject_name),
             max_marks      = VALUES(max_marks),
             passing_marks  = VALUES(passing_marks)`,
          [sub.code, sub.name, std, sub.max, sub.pass]
        );
      }
    }
    console.log('✔  Subjects seeded for Jr. KG → 10th');

    // ── 2. Seed Examinations ────────────────────────────────────────────────
    const examTypes = ['Semester 1 Exam', 'Unit Test 1', 'Semester 2 Annual Exam'];
    for (const std of STANDARDS) {
      for (const examName of examTypes) {
        await conn.execute(
          `INSERT INTO examinations (exam_name, academic_year, std, start_date, end_date)
           VALUES (?, '2026-2027', ?, '2026-10-10', '2026-10-20')
           ON DUPLICATE KEY UPDATE exam_name = VALUES(exam_name)`,
          [examName, std]
        );
      }
    }
    console.log('✔  Examinations seeded for academic year 2026-2027');

    // ── 3. Seed 120 Students + Enrollments ─────────────────────────────────
    console.log('\n📋 Inserting 120 students across Jr. KG → 10th (Division A)...');
    let inserted = 0;
    let skipped  = 0;

    for (const st of STUDENTS) {
      // Upsert into students table
      const [res] = await conn.execute(
        `INSERT INTO students
           (gr_no, first_name, middle_name, last_name, gender, dob, blood_group,
            address_line, city, state, pincode,
            contact_no, emergency_contact_no, guardian_email,
            aadhaar_encrypted, photo_filename)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           first_name           = VALUES(first_name),
           middle_name          = VALUES(middle_name),
           last_name            = VALUES(last_name),
           gender               = VALUES(gender),
           dob                  = VALUES(dob),
           blood_group          = VALUES(blood_group),
           address_line         = VALUES(address_line),
           city                 = VALUES(city),
           state                = VALUES(state),
           pincode              = VALUES(pincode),
           contact_no           = VALUES(contact_no),
           emergency_contact_no = VALUES(emergency_contact_no),
           guardian_email       = VALUES(guardian_email),
           aadhaar_encrypted    = VALUES(aadhaar_encrypted),
           photo_filename       = VALUES(photo_filename)`,
        [
          st.gr, st.fn, st.mn, st.ln, st.g, st.dob, st.bg,
          st.addr, 'Bhiwandi', 'Maharashtra', st.pin,
          st.ph, st.eph, st.email,
          encryptAadhaar(st.aadhaar), st.photo
        ]
      );

      // Resolve student_id (insertId=0 on duplicate key update)
      let studentId = res.insertId;
      if (!studentId) {
        const [[row]] = await conn.execute(
          'SELECT student_id FROM students WHERE gr_no = ?', [st.gr]
        );
        studentId = row.student_id;
        skipped++;
      } else {
        inserted++;
      }

      // Upsert into academic_enrollments
      await conn.execute(
        `INSERT INTO academic_enrollments
           (student_id, academic_year, std, division, roll_no, status)
         VALUES (?, '2026-2027', ?, ?, ?, 'Active')
         ON DUPLICATE KEY UPDATE
           std      = VALUES(std),
           division = VALUES(division),
           roll_no  = VALUES(roll_no),
           status   = VALUES(status)`,
        [studentId, st.std, st.div, st.roll]
      );
    }

    console.log(`✔  Students: ${inserted} newly inserted, ${skipped} updated (already existed)`);
    console.log(`✔  Academic enrollments upserted for all ${STUDENTS.length} students\n`);
    console.log('🎉 Database seeding completed successfully!');

  } catch (err) {
    console.error('❌ Error during seeding:', err);
    process.exit(1);
  } finally {
    conn.release();
    process.exit(0);
  }
}

seed();
