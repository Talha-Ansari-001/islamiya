// Simple test to check if server is running
var http = require('http');
http.get('http://localhost:5000/api/health', function(res) {
  console.log('Server running, status:', res.statusCode);
}).on('error', function(e) {
  console.log('Server not running on port 5000:', e.message);
});