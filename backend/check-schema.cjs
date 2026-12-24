const mysql = require('mysql2/promise');
mysql.createConnection({
  host: 'localhost',
  user: 'root',
  database: 'islamiya_test'
}).then(conn => {
  return conn.query('SHOW COLUMNS FROM students');
}).then(([rows]) => {
  console.log('Students table columns:');
  rows.forEach(col => {
    console.log(`  ${col.Field} ${col.Type} ${col.Null} ${col.Key} ${col.Default ? 'DEFAULT ' + col.Default : 'NULL'}`);
  });
  // Check for critical columns
  const required = ['gr_no', 'first_name', 'last_name', 'aadhaar_encrypted', 'father_aadhaar_encrypted', 'mother_aadhaar_encrypted', 'birth_place'];
  const found = required.filter(r => rows.some(r => r.Field === r));
  const missing = required.filter(r => !rows.some(r => r.Field === r));
  console.log(`\nRequired columns found: ${found.join(', ')}`);
  if (missing.length > 0) console.log(`Missing columns: ${missing.join(', ')}`);
  console.log(`Total columns: ${rows.length}`);
  process.exit(0);
}).catch(e => {
  console.error('DB error:', e);
  process.exit(1);
});