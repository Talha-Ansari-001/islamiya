$base = "http://localhost:5000/api"
$token = (Invoke-RestMethod -Method Post -Uri "$base/auth/login" `
  -ContentType "application/json" `
  -Body '{"username":"admin","password":"password123"}').token

$headers = @{ Authorization = "Bearer $token" }

# 1. Create a throwaway student (replace GR/roll if needed)
$created = Invoke-RestMethod -Method Post -Uri "$base/students" -Headers $headers `
  -ContentType "application/json" -Body '{
    "gr_no":"TMP-9999","first_name":"Test","last_name":"Student",
    "gender":"Male","dob":"2016-05-01","address_line":"Bhiwandi",
    "contact_no":"9876543210","academic_year":"2026-2027",
    "std":"5th","division":"A","roll_no":99,
    "mother_name":"Test Mother","height_cm":124.5,"weight_kg":24.2
  }'
$id = $created.student_id

# 2. PUT with filled values -> GET verify
$bodyFilled = @{
  first_name="Test"; last_name="Student"; gender="Male"; dob="2016-05-01"
  address_line="Bhiwandi"; contact_no="9876543210"; academic_year="2026-2027"
  std="5th"; division="A"; roll_no=99
  mother_name="Updated Mother"; height_cm=130.0; weight_kg=26.5
} | ConvertTo-Json

Invoke-RestMethod -Method Put -Uri "$base/students/$id" -Headers $headers `
  -ContentType "application/json" -Body $bodyFilled

(Invoke-RestMethod -Method Get -Uri "$base/students?academic_year=2026-2027&std=5th&division=A" -Headers $headers) |
  Where-Object student_id -eq $id | Select-Object student_id, mother_name, height_cm, weight_kg

# 3. PUT with cleared values -> GET verify NULL
$bodyCleared = @{
  first_name="Test"; last_name="Student"; gender="Male"; dob="2016-05-01"
  address_line="Bhiwandi"; contact_no="9876543210"; academic_year="2026-2027"
  std="5th"; division="A"; roll_no=99
  mother_name=""; height_cm=""; weight_kg=""
} | ConvertTo-Json

Invoke-RestMethod -Method Put -Uri "$base/students/$id" -Headers $headers `
  -ContentType "application/json" -Body $bodyCleared

(Invoke-RestMethod -Method Get -Uri "$base/students?academic_year=2026-2027&std=5th&division=A" -Headers $headers) |
  Where-Object student_id -eq $id | Select-Object student_id, mother_name, height_cm, weight_kg

# 4. Clean up
Invoke-RestMethod -Method Delete -Uri "$base/students/$id" -Headers $headers


how to run this