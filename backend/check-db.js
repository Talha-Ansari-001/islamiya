const mysql = require('mysql2/promise');
mysql.createConnection({host: 'localhost', user: 'root'}).then(conn => {
  return conn.query('SHOW DATABASES');
}).then(([rows]]) => {
  console.log('All databases:');
  rows.forEach(db => console.log(`  ${db.Database}`));
  // Check islmiai_school_db
  return conn.query('SHOW TABLES FROM islmiai_school_db');
}).then(([rows]]) => {
  console.log('Tables in islmiai_school_db:');
  rows.forEach(t => console.log(`  ${t.Table_name}`));
  // Check students columns
  return conn.query('SHOW COLUMNS FROM students FROM islmiai_school_db');
}).then(([rows]]) => {
  console.log('Students columns in islmiai_school_db:');
  rows.forEach(col => console.log(`  ${col.Field} ${col.Type}`));
}).catch(e => console.error('DB error:', e));