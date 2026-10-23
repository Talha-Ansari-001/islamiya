import axios from 'axios';

// 1. Resolve API Base URL from Vercel environment variable or fallback to localhost
const RAW_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const CLEAN_BASE_URL = RAW_BASE_URL.replace(/\/+$/, ''); // Remove trailing slashes

// Centralized Axios Instance configured for Render / local development
const api = axios.create({
  baseURL: `${CLEAN_BASE_URL}/api`,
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
export const uploadStudentPhoto = (file, grNo, onProgress) => {
  const formData = new FormData();
  formData.append('photo', file);

  // Use the centralized 'api' instance so VITE_API_BASE_URL is respected
  return api
    .post('/students/upload-photo', formData, {
      params: { gr_no: grNo },
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress
        ? (e) => onProgress(Math.round((e.loaded * 100) / (e.total || 1)))
        : undefined,
    })
    .then((r) => r.data);
};

export const removeStudentPhoto = (filename) =>
  api
    .delete('/students/upload-photo', { params: { filename } })
    .then((r) => r.data)
    .catch(() => null);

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

// Add these to your existing src/api.js file and make sure they are exported

/**
 * Fetch receipt history / sales log with filters
 */
export async function getReceiptHistory(params = {}) {
  // Build query string from parameters (academic_year, preset, start_date, end_date, payment_mode, std, div_name, search)
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.append(key, value);
    }
  });

  const response = await fetch(`/api/fees/receipts/history?${query.toString()}`);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to fetch receipt history');
  }
  return response.json();
}

/**
 * Void a receipt and restore student ledger
 */
export async function voidReceipt(receiptId, { void_reason }) {
  const response = await fetch(`/api/fees/receipts/${receiptId}/void`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ void_reason }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to void receipt');
  }
  return response.json();
}

export default api;