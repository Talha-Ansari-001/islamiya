import mysql from 'mysql2/promise';

const isProduction = process.env.NODE_ENV === 'production';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
  database: process.env.DB_NAME || 'islamiya_school_db',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // DATE columns are calendar values, not instants: keep them as 'YYYY-MM-DD'
  // so JSON serialisation cannot shift the day in non-UTC timezones.
  dateStrings: ['DATE'],
  connectionLimit: 10,
  queueLimit: 0,
  // Automatically disable SSL for local MySQL, enable SSL for Aiven in production
  ssl: isProduction
    ? {
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
        ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA } : {}),
      }
    : false,
  dateStrings: ['DATE'],
});

export default pool;