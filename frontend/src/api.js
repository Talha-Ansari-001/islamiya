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
