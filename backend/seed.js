import pool from './config/db.js';
import crypto from 'crypto';

const ALGO = 'aes-256-cbc';
function encryptAadhaar(plainText) {
  if (!plainText) return null;
  const key = Buffer.from((process.env.ENCRYPTION_KEY || 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6').padEnd(32, '0').slice(0, 32));
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  return Buffer.concat([iv, Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()])]);
}

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th'
];

const STANDARD_SUBJECTS = {
  'Jr. KG': [
    { code: 'ENG-JKG', name: 'English Rhymes & Oral', max: 50, pass: 18 },
    { code: 'MATH-JKG', name: 'Number Work', max: 50, pass: 18 },
    { code: 'ART-JKG', name: 'Colouring & Drawing', max: 50, pass: 18 },
    { code: 'EVS-JKG', name: 'General Awareness', max: 50, pass: 18 }
  ],
  'Sr. KG': [
    { code: 'ENG-SKG', name: 'English Phonics & Writing', max: 50, pass: 18 },
    { code: 'MATH-SKG', name: 'Basic Arithmetic', max: 50, pass: 18 },
    { code: 'ART-SKG', name: 'Craft & Drawing', max: 50, pass: 18 },
    { code: 'EVS-SKG', name: 'Environmental Science', max: 50, pass: 18 }
  ],
  'default_primary': [
    { code: 'ENG', name: 'English', max: 100, pass: 35 },
    { code: 'URD', name: 'Urdu', max: 100, pass: 35 },
    { code: 'MAR', name: 'Marathi', max: 100, pass: 35 },
    { code: 'HIN', name: 'Hindi', max: 100, pass: 35 },
    { code: 'MTH', name: 'Mathematics', max: 100, pass: 35 },
    { code: 'EVS', name: 'General Science / EVS', max: 100, pass: 35 },
    { code: 'SOC', name: 'Social Studies', max: 100, pass: 35 }
  ],
  'default_secondary': [
    { code: 'ENG', name: 'English Higher', max: 100, pass: 35 },
    { code: 'URD', name: 'Urdu', max: 100, pass: 35 },
    { code: 'MAR', name: 'Marathi', max: 100, pass: 35 },
    { code: 'HIN', name: 'Hindi', max: 100, pass: 35 },
    { code: 'MTH-1', name: 'Mathematics (Algebra)', max: 100, pass: 35 },
    { code: 'MTH-2', name: 'Mathematics (Geometry)', max: 100, pass: 35 },
    { code: 'SCI-1', name: 'Science & Tech Part 1', max: 100, pass: 35 },
    { code: 'SCI-2', name: 'Science & Tech Part 2', max: 100, pass: 35 },
    { code: 'HIST', name: 'History & Civics', max: 100, pass: 35 },
    { code: 'GEOG', name: 'Geography', max: 100, pass: 35 }
  ]
};

async function seed() {
  console.log('Seeding database...');
  const conn = await pool.getConnection();
  try {
    // 1. Seed Subjects
    for (const std of STANDARDS) {
      let subjects = [];
      if (std === 'Jr. KG') subjects = STANDARD_SUBJECTS['Jr. KG'];
      else if (std === 'Sr. KG') subjects = STANDARD_SUBJECTS['Sr. KG'];
      else if (['9th', '10th'].includes(std)) {
        subjects = STANDARD_SUBJECTS['default_secondary'].map(s => ({
          code: `${s.code}-${std.replace(/\D/g, '')}`,
          name: s.name,
          max: s.max,
          pass: s.pass
        }));
      } else {
        subjects = STANDARD_SUBJECTS['default_primary'].map(s => ({
          code: `${s.code}-${std.replace(/\D/g, '') || std.substring(0, 3)}`,
          name: s.name,
          max: s.max,
          pass: s.pass
        }));
      }

      for (const sub of subjects) {
        await conn.execute(
          `INSERT INTO subjects (subject_code, subject_name, std, max_marks, passing_marks)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE subject_name=VALUES(subject_name), max_marks=VALUES(max_marks), passing_marks=VALUES(passing_marks)`,
          [sub.code, sub.name, std, sub.max, sub.pass]
        );
      }
    }
    console.log('✔ Subjects seeded for Jr. KG to 10th');

    // 2. Seed Examinations
    const examTypes = ['Semester 1 Exam', 'Unit Test 1', 'Semester 2 Annual Exam'];
    for (const std of STANDARDS) {
      for (const examName of examTypes) {
        await conn.execute(
          `INSERT INTO examinations (exam_name, academic_year, std, start_date, end_date)
           VALUES (?, '2026-2027', ?, '2026-10-10', '2026-10-20')
           ON DUPLICATE KEY UPDATE exam_name=VALUES(exam_name)`,
          [examName, std]
        );
      }
    }
    console.log('✔ Examinations seeded for academic year 2026-2027');

    // 3. Seed Sample Students & Enrollments if table is empty
    const [[{ count }]] = await conn.query('SELECT COUNT(*) as count FROM students');
    if (count === 0) {
      console.log('Inserting initial mock student records...');
      const sampleStudents = [
        {
          gr_no: 'IES-2026-001', first_name: 'Zaid', middle_name: 'Ahmed', last_name: 'Ansari',
          gender: 'Male', dob: '2019-05-14', blood_group: 'B+',
          address_line: 'Nadi Naka, Kalyan Road', city: 'Bhiwandi', state: 'Maharashtra', pincode: '421302',
          contact_no: '9820011223', emergency_contact_no: '9820011224', guardian_email: 'zaid.parent@gmail.com',
          aadhaar: '456789123456', photo_filename: 'IES-001.jpg',
          std: '1st', division: 'A', roll_no: 1
        },
        {
          gr_no: 'IES-2026-002', first_name: 'Fatima', middle_name: 'Rizwan', last_name: 'Shaikh',
          gender: 'Female', dob: '2019-08-22', blood_group: 'O+',
          address_line: 'Khadipar, Near Noor Masjid', city: 'Bhiwandi', state: 'Maharashtra', pincode: '421302',
          contact_no: '9833445566', emergency_contact_no: '9833445567', guardian_email: 'fatima.parent@gmail.com',
          aadhaar: '789123456789', photo_filename: 'IES-002.jpg',
          std: '1st', division: 'A', roll_no: 2
        },
        {
          gr_no: 'IES-2026-003', first_name: 'Mohammed', middle_name: 'Farhan', last_name: 'Khan',
          gender: 'Male', dob: '2018-03-10', blood_group: 'AB+',
          address_line: 'Bhandari Compound', city: 'Bhiwandi', state: 'Maharashtra', pincode: '421302',
          contact_no: '9892112233', emergency_contact_no: '9892112234', guardian_email: 'farhan.parent@gmail.com',
          aadhaar: '123456789012', photo_filename: 'IES-003.jpg',
          std: '2nd', division: 'B', roll_no: 1
        },
        {
          gr_no: 'IES-2026-004', first_name: 'Ayesha', middle_name: 'Tariq', last_name: 'Siddiqui',
          gender: 'Female', dob: '2011-12-05', blood_group: 'A+',
          address_line: 'Shanti Nagar, Road No 4', city: 'Bhiwandi', state: 'Maharashtra', pincode: '421302',
          contact_no: '9769001122', emergency_contact_no: '9769001123', guardian_email: 'ayesha.parent@gmail.com',
          aadhaar: '321654987012', photo_filename: 'IES-004.jpg',
          std: '10th', division: 'A', roll_no: 1
        },
        {
          gr_no: 'IES-2026-005', first_name: 'Hamza', middle_name: 'Imran', last_name: 'Qureshi',
          gender: 'Male', dob: '2021-04-18', blood_group: 'O-',
          address_line: 'Chavindra, Bhiwandi', city: 'Bhiwandi', state: 'Maharashtra', pincode: '421302',
          contact_no: '9821887766', emergency_contact_no: '9821887767', guardian_email: 'hamza.parent@gmail.com',
          aadhaar: '987654321098', photo_filename: 'IES-005.jpg',
          std: 'Jr. KG', division: 'A', roll_no: 1
        }
      ];

      for (const st of sampleStudents) {
        const [res] = await conn.execute(
          `INSERT INTO students (gr_no, first_name, middle_name, last_name, gender, dob, blood_group,
            address_line, city, state, pincode, contact_no, emergency_contact_no, guardian_email,
            aadhaar_encrypted, photo_filename)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            st.gr_no, st.first_name, st.middle_name, st.last_name, st.gender, st.dob, st.blood_group,
            st.address_line, st.city, st.state, st.pincode, st.contact_no, st.emergency_contact_no, st.guardian_email,
            encryptAadhaar(st.aadhaar), st.photo_filename
          ]
        );
        const studentId = res.insertId;
        await conn.execute(
          `INSERT INTO academic_enrollments (student_id, academic_year, std, division, roll_no, status)
           VALUES (?, '2026-2027', ?, ?, ?, 'Active')`,
          [studentId, st.std, st.division, st.roll_no]
        );
      }
      console.log('✔ Sample students inserted');
    }

    console.log('Database seeding completed successfully!');
  } catch (err) {
    console.error('Error during seeding:', err);
  } finally {
    conn.release();
    process.exit(0);
  }
}

seed();
