const http = require('http');
const data = JSON.stringify({
  gr_no: 'HMY-TEST-001',
  first_name: 'Test',
  last_name: 'Student',
  dob: '2015-06-15',
  contact_no: '9876543210',
  address_line: 'Test Address',
  std: '10th',
  division: 'A',
  roll_no: '1'
});

const options = {
  hostname: 'localhost',
  port: 5001,
  path: '/api/students',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, (res) => {
  let response = '';
  res.on('data', (chunk) => { response += chunk; });
  res.on('end', () => {
    console.log(`STATUS: ${res.statusCode}`);
    console.log(`RESPONSE: ${response}`);
  });
});

req.on('error', (e) => { console.error(`problem: ${e.message}`); });

req.write(data);
req.end();