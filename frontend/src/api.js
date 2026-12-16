import axios from 'axios';

// 1. Resolve API Base URL from Vercel environment variable or fallback to localhost
const RAW_BASE_URL = import.meta.env.DEV
  ? 'http://localhost:5000'
  : (import.meta.env.VITE_API_BASE_URL || 'https://islamiya.onrender.com');
const CLEAN_BASE_URL = RAW_BASE_URL.replace(/\/+$/, ''); // Remove trailing slashes

// Centralized Axios Instance configured for Render / local development
const api = axios.create({
  baseURL: `${CLEAN_BASE_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
  withCredentials: true, // Required for cookies across domains in production
});

let onUnauthorizedCallback = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorizedCallback = fn;
};

api.interceptors.response.use(
  (response) => response,
  (err) => {
    const status = err.response?.status;
    const url = err.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/logout');
    const isExpiredSession =
      status === 401 ||
      (status === 403 && /session expired|invalid/i.test(err.response?.data?.error || ''));

    if (!isAuthEndpoint && isExpiredSession && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    return Promise.reject(err);
  }
);

// ── Auth ────────────────────────────────────────────────────────────────────
export const login = (credentials) =>
  api.post('/auth/login', credentials, { timeout: 30000 }).then(r => r.data);
export const logout = () => api.post('/auth/logout').then(r => r.data);

// ── Students ────────────────────────────────────────────────────────────────
export const getStudents = (params) => api.get('/students', { params }).then(r => r.data);
export const getRecentStudents = (academic_year) =>
  api.get('/students/recent', { params: { academic_year } }).then(r => r.data);
export const getStudentStats = (academic_year) =>
  api.get('/students/stats', { params: { academic_year } }).then(r => r.data);
export const createStudent = (data) => api.post('/students', data).then(r => r.data);
export const updateStudent = (id, data) => api.put(`/students/${id}`, data).then(r => r.data);
export const archiveStudent = (id, academic_year) =>
  api.patch(`/students/${id}/archive`, { academic_year }).then(r => r.data);
export const deleteStudent = (id) => api.delete(`/students/${id}`).then(r => r.data);
export const getStudentAadhaar = (id) => api.get(`/students/${id}/aadhaar`).then(r => r.data);
export const getStudentPhotoBlob = (id) =>
  api.get(`/students/${id}/photo`, { responseType: 'blob' }).then(r => r.data);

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
export const createSubject = (data) => api.post('/subjects', data).then(r => r.data);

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

// ── Fees Reports  ────────────────────────────────────────────────

export const getReceiptHistory = (params) =>
  api.get('/fees/receipts/history', { params }).then(r => r.data);

export const voidReceipt = (receiptId, data) =>
  api.post(`/fees/receipts/${receiptId}/void`, data).then(r => r.data);

// ── Exports (blob downloads) ────────────────────────────────────────────────
export const downloadIdCards = async (params) => {
  const res = await api.get('/exports/id-cards', { params, responseType: 'blob' });
  triggerDownload(res.data, `ID_Cards_${params.std || 'All'}_${params.division || 'All'}.xlsx`);
};

export const downloadResults = async (params) => {
  const res = await api.get('/exports/results', { params, responseType: 'blob' });
  triggerDownload(res.data, `Results_${params.std || 'All'}_${params.division || 'All'}_Exam${params.exam_id}.xlsx`);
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