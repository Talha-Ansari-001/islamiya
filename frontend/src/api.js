import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// ── Students ────────────────────────────────────────────────────────────────
export const getStudents = (params) => api.get('/students', { params }).then(r => r.data);
export const getRecentStudents = (academic_year) =>
  api.get('/students/recent', { params: { academic_year } }).then(r => r.data);
export const getStudentStats = (academic_year) =>
  api.get('/students/stats', { params: { academic_year } }).then(r => r.data);
export const createStudent = (data) => api.post('/students', data).then(r => r.data);
export const updateStudent = (id, data) => api.put(`/students/${id}`, data).then(r => r.data);
export const deleteStudent = (id) => api.delete(`/students/${id}`).then(r => r.data);

// ── Photo Upload ─────────────────────────────────────────────────────────────
/**
 * Upload a student photo file.
 * @param {File}   file   - The image File object from input/drop
 * @param {string} grNo   - GR No used to rename the file on the server (e.g. "IES-2026-009")
 * @param {Function} [onProgress] - optional (0-100) progress callback
 * @returns {{ filename: string, url: string, message: string }}
 */
export const uploadStudentPhoto = (file, grNo, onProgress) => {
  const formData = new FormData();
  formData.append('photo', file);

  return axios
    .post(`/api/students/upload-photo`, formData, {
      params  : { gr_no: grNo },
      headers : { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress
        ? (e) => onProgress(Math.round((e.loaded * 100) / (e.total || 1)))
        : undefined,
    })
    .then((r) => r.data);
};

/**
 * Remove a previously uploaded photo from the server (e.g. form reset / change).
 * @param {string} filename - e.g. "IES-2026-009.jpg"
 */
export const removeStudentPhoto = (filename) =>
  axios
    .delete(`/api/students/upload-photo`, { params: { filename } })
    .then((r) => r.data)
    .catch(() => null); // Silent — don't block UX on cleanup failure

// ── Exams & Subjects ────────────────────────────────────────────────────────
export const getExaminations = (params) => api.get('/examinations', { params }).then(r => r.data);
export const createExamination = (data) => api.post('/examinations', data).then(r => r.data);
export const getExams = (params) => api.get('/examinations', { params }).then(r => r.data);
export const getSubjects = (params) => api.get('/subjects', { params }).then(r => r.data);

// ── Marks ───────────────────────────────────────────────────────────────────
export const getMarks = (params) => api.get('/marks', { params }).then(r => r.data);
export const saveMarks = (data) => api.post('/marks/batch', data).then(r => r.data);
export const getMarksGrid = (params) => api.get('/marks-grid', { params }).then(r => r.data);
export const saveMarksGrid = (data) => api.post('/save-marks', data).then(r => r.data);

// ── Fees ────────────────────────────────────────────────────────────────────
export const getFeeStructures = (params) => api.get('/fees/structures', { params }).then(r => r.data);
export const updateFeeStructure = (id, data) => api.put(`/fees/structures/${id}`, data).then(r => r.data);
export const getStudentFeeLedgers = (params) => api.get('/fees/students', { params }).then(r => r.data);
export const updateStudentFeeLedger = (studentId, data) => api.put(`/fees/student/${studentId}`, data).then(r => r.data);
export const getStudentsByClass = (params) => api.get('/fees/students-by-class', { params }).then(r => r.data);
export const getStudentLedger = (studentId, params) => api.get(`/fees/student-ledger/${studentId}`, { params }).then(r => r.data);
export const collectFeePayment = (data) => api.post('/fees/collect', data).then(r => r.data);
export const getFeeReceipt = (receiptId) => api.get(`/fees/receipt/${receiptId}`).then(r => r.data);
export const getStudentReceipts = (studentId) => api.get(`/fees/receipts/student/${studentId}`).then(r => r.data);
export const getNextReceiptNumber = (params) => api.get('/fees/next-receipt-no', { params }).then(r => r.data);

// ── Exports (blob downloads) ────────────────────────────────────────────────
export const downloadIdCards = async (params) => {
  const res = await api.get('/exports/id-cards', { params, responseType: 'blob' });
  triggerDownload(res.data, `ID_Cards_${params.std || 'All'}_${params.division || 'All'}.xlsx`);
};

export const downloadResults = async (params) => {
  const res = await api.get('/exports/results', { params, responseType: 'blob' });
  triggerDownload(res.data, `Results_${params.std || 'All'}_Exam${params.exam_id}.xlsx`);
};

function triggerDownload(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export default api;
