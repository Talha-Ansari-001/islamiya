const mysql = require('mysql2/promise');
mysql.createConnection({host: 'localhost', user: 'root'}).then(conn => {
  return conn.query('SHOW DATABASES');
}).then((rows) => {
  console.log('Databases:');
  rows.forEach(db => console.log(`  ${db.Database}`));
  // Check islamaid_test
  return conn.query('SHOW TABLES FROM islamaid_test');
}).then((rows) => {
  console.log('Tables in islamaid_test:');
  rows.forEach(t => console.log(`  ${t.Table_name}`));
}).catch(e => console.error(e));