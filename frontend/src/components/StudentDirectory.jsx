import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Search,
  Plus,
  Loader2,
  Users,
  Eye,
  Edit,
  Trash2,
  Archive,
  ShieldCheck,
  CreditCard,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { getStudents, deleteStudent, archiveStudent, downloadIdCards } from '../api';
import AddStudentModal from './AddStudentModal';
import EditStudentModal from './EditStudentModal';
import StudentDetailModal from './StudentDetailModal';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];
const DIVISIONS = ['A', 'B', 'C', 'D'];

const formatMetric = (val, unit) => {
  if (val === null || val === undefined || val === '') return '–';
  const num = Number(val);
  if (!Number.isFinite(num)) return '–';
  return `${num.toFixed(1).replace(/\.0$/, '')} ${unit}`;
};

export default function StudentDirectory({ academicYear = '2026-2027', currentUser }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedStudentForView, setSelectedStudentForView] = useState(null);
  const [selectedStudentForEdit, setSelectedStudentForEdit] = useState(null);
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [studentToArchive, setStudentToArchive] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [notification, setNotification] = useState(null);
  const [error, setError] = useState(null);
  const [downloadingId, setDownloadingId] = useState(false);
  const requestIdRef = useRef(0);

  const showToast = (text, type = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const [filters, setFilters] = useState({
    std: '',
    division: '',
    search: '',
  });

  const fetchStudents = useCallback(async () => {
    const currentId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const params = { academic_year: academicYear };
      if (filters.std && filters.std !== 'All') params.std = filters.std;
      if (filters.division && filters.division !== 'All') params.division = filters.division;
      if (filters.search) params.search = filters.search;
      const data = await getStudents(params);
      if (currentId === requestIdRef.current) {
        setStudents(data);
      }
    } catch (err) {
      if (currentId === requestIdRef.current) {
        console.error('Failed to fetch students:', err);
        setError(err.response?.data?.error || 'Failed to load students. Please check your connection and retry.');
      }
    } finally {
      if (currentId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [academicYear, filters]);

  useEffect(() => {
    const timeout = setTimeout(fetchStudents, 250);
    return () => clearTimeout(timeout);
  }, [fetchStudents]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteStudent(studentToDelete.student_id);
      showToast(`Student ${studentToDelete.student_name} deleted successfully.`, 'success');
      setStudentToDelete(null);
      fetchStudents();
    } catch (err) {
      console.error(err);
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to delete student.';
      setDeleteError(msg);
    } finally {
      setDeleting(false);
    }
  };

  const handleArchiveConfirm = async (targetStudent) => {
    const target = targetStudent || studentToArchive || studentToDelete;
    if (!target) return;
    setArchiving(true);
    setDeleteError('');
    try {
      await archiveStudent(target.student_id, academicYear);
      showToast(`Student ${target.student_name} archived (marked as Left).`, 'success');
      setStudentToArchive(null);
      setStudentToDelete(null);
      fetchStudents();
    } catch (err) {
      console.error(err);
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to archive student.';
      if (studentToDelete) {
        setDeleteError(msg);
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setArchiving(false);
    }
  };

  const handleExportClassIdCards = async () => {
    setDownloadingId(true);
    try {
      await downloadIdCards({
        academic_year: academicYear,
        std: filters.std || undefined,
        division: filters.division || undefined,
      });
      showToast('Filtered class ID Cards exported.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to download ID cards.', 'error');
    } finally {
      setDownloadingId(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#0F172A] tracking-tight flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#044D3A]" /> Student Master Directory
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Manage student admissions, encrypted identities, and class allocations for {academicYear}.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleExportClassIdCards}
            disabled={downloadingId}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-[#CBD5E1] text-[#334155] font-medium text-xs sm:text-sm rounded-lg hover:bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-colors disabled:opacity-60 shadow-sm cursor-pointer"
          >
            {downloadingId ? <Loader2 className="w-4 h-4 animate-spin text-[#044D3A]" /> : <CreditCard className="w-4 h-4 text-[#044D3A]" />}
            Export ID Cards
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#044D3A] text-white font-medium text-xs sm:text-sm rounded-lg hover:bg-[#033c2d] focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Student
          </button>
        </div>
      </div>

      {notification && (
        <div className={`flex items-center gap-2 px-4 py-3 rounded-lg text-xs font-medium transition ${notification.type === 'success' ? 'bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20' : 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'}`}>
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notification.text}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between px-4 py-3 rounded-lg text-xs font-medium bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#B91C1C]" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchStudents}
            className="px-3 py-1 bg-white hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-semibold rounded-lg border border-[#FECACA] cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-sm flex flex-wrap gap-3 items-end">
        <div className="flex flex-col min-w-[150px] flex-1 sm:flex-initial">
          <label className="text-[11px] font-semibold text-[#475569] mb-1 uppercase tracking-wide">
            Standard Filter
          </label>
          <select
            value={filters.std}
            onChange={(e) => handleFilterChange('std', e.target.value)}
            className="h-10 border border-[#CBD5E1] rounded-lg px-3 text-xs sm:text-sm font-medium bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] transition-colors cursor-pointer"
          >
            <option value="">All Standards (Jr. KG - 10th)</option>
            {STANDARDS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col min-w-[135px] flex-1 sm:flex-initial">
          <label className="text-[11px] font-semibold text-[#475569] mb-1 uppercase tracking-wide">
            Division Filter
          </label>
          <select
            value={filters.division}
            onChange={(e) => handleFilterChange('division', e.target.value)}
            className="h-10 border border-[#CBD5E1] rounded-lg px-3 text-xs sm:text-sm font-medium bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] transition-colors cursor-pointer"
          >
            <option value="">All Divisions</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>Division {d}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col w-full sm:flex-1 sm:min-w-[220px]">
          <label className="text-[11px] font-semibold text-[#475569] mb-1 uppercase tracking-wide">
            Search Student
          </label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search by student name, GR No, or surname..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="h-10 border border-[#CBD5E1] rounded-lg pl-9 pr-3 text-xs sm:text-sm w-full bg-white font-medium text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] transition-colors"
            />
          </div>
        </div>

        <div className="py-2 text-xs text-[#475569] font-medium whitespace-nowrap">
          Showing <strong className="text-[#044D3A] font-bold">{students.length}</strong> enrolled records
        </div>
      </div>

      {/* Student Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#044D3A]" />
            <p className="text-xs font-semibold text-[#475569]">Filtering student database...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-12 px-4 space-y-3">
            <Users className="w-8 h-8 text-[#94A3B8] mx-auto" />
            <p className="text-sm font-medium text-[#0F172A]">No student profiles match your filter criteria.</p>
            <p className="text-xs text-[#475569] max-w-sm mx-auto">
              Try adjusting the Standard/Division dropdown or clear search terms to see all enrolled students.
            </p>
            <button
              onClick={() => setFilters({ std: '', division: '', search: '' })}
              className="text-xs font-medium text-[#044D3A] underline cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] text-[#334155] font-semibold border-b border-[#E2E8F0]">
                  <th className="py-3 px-4">Student Info</th>
                  <th className="py-3 px-3">Class Allocation</th>
                  <th className="py-3 px-3">DOB & Blood</th>
                  <th className="py-3 px-3">Primary Contact</th>
                  <th className="py-3 px-3">Mother&apos;s Name</th>
                  <th className="py-3 px-3">Identity</th>
                  {/* <th className="py-3 px-3 whitespace-nowrap">Height (cm)</th>
                  <th className="py-3 px-3 whitespace-nowrap">Weight (kg)</th> */}
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] font-medium">
                {students.map((st) => {
                  const initials = `${st.first_name?.charAt(0) || st.student_name?.charAt(0) || 'S'}${st.last_name?.charAt(0) || ''}`;

                  return (
                    <tr key={st.enrollment_id || st.student_id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#ECFDF5] text-[#044D3A] font-bold flex items-center justify-center text-xs shrink-0 border border-[#044D3A]/20">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#0F172A] truncate max-w-[170px] sm:max-w-[220px]" title={st.student_name}>
                              {st.student_name}
                            </div>
                            <div className="text-[11px] font-mono text-[#475569]">
                              GR: {st.gr_no} • {st.gender}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-[#F1F5F9] text-[#0F172A]">
                          {st.std} – Div {st.division}
                        </span>
                        <span className="ml-2 font-mono text-xs font-semibold text-[#044D3A]">
                          #{st.roll_no}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-[#334155] whitespace-nowrap">
                        <div>{st.dob ? new Date(st.dob).toLocaleDateString('en-IN') : '–'}</div>
                        <span className="text-[11px] text-[#64748B]">
                          {st.blood_group ? `Grp: ${st.blood_group}` : 'Grp: N/A'}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-mono text-xs text-[#334155] whitespace-nowrap">
                        {st.contact_no}
                      </td>

                      <td className="py-3 px-3 text-[#0F172A] whitespace-nowrap">
                        {st.mother_name || <span className="text-[#94A3B8]">–</span>}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-mono">{st.aadhaar_masked || 'AES-256'}</span>
                        </div>
                      </td>

                      {/* <td className="py-3 px-3 font-mono text-xs text-[#334155] whitespace-nowrap">
                        {formatMetric(st.height_cm, 'cm')}
                      </td>

                      <td className="py-3 px-3 font-mono text-xs text-[#334155] whitespace-nowrap">
                        {formatMetric(st.weight_kg, 'kg')}
                      </td> */}

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${st.status === 'Left'
                              ? 'bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]'
                              : 'bg-[#ECFDF5] text-[#044D3A]'
                            }`}
                        >
                          {st.status === 'Left' ? 'Left (Archived)' : st.status || 'Active'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setSelectedStudentForView(st)}
                            title="View Student Master Profile"
                            className="p-1.5 rounded-lg text-[#475569] hover:text-[#044D3A] hover:bg-[#ECFDF5] focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setSelectedStudentForEdit(st)}
                            title="Edit Student Information"
                            className="p-1.5 rounded-lg text-[#475569] hover:text-[#92400e] hover:bg-[#FEF3C7] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/20 transition-colors cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {st.status !== 'Left' && (
                            <button
                              onClick={() => setStudentToArchive(st)}
                              title="Archive Student Enrollment (Mark as Left)"
                              className="p-1.5 rounded-lg text-[#475569] hover:text-[#B45309] hover:bg-[#FEF3C7] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/20 transition-colors cursor-pointer"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          )}

                          {currentUser?.role === 'admin' && (
                            <button
                              onClick={() => {
                                setDeleteError('');
                                setStudentToDelete(st);
                              }}
                              title="Delete Student Record"
                              className="p-1.5 rounded-lg text-[#475569] hover:text-[#B91C1C] hover:bg-[#FEF2F2] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {showAddModal && (
        <AddStudentModal
          academicYear={academicYear}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            showToast('New student admission created.', 'success');
            fetchStudents();
          }}
        />
      )}

      {selectedStudentForView && (
        <StudentDetailModal
          student={selectedStudentForView}
          onClose={() => setSelectedStudentForView(null)}
          currentUser={currentUser}
        />
      )}

      {selectedStudentForEdit && (
        <EditStudentModal
          student={selectedStudentForEdit}
          onClose={() => setSelectedStudentForEdit(null)}
          onSuccess={() => {
            setSelectedStudentForEdit(null);
            showToast('Student record updated.', 'success');
            fetchStudents();
          }}
          currentUser={currentUser}
        />
      )}

      {studentToArchive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-5 max-w-md w-full max-h-[90vh] overflow-y-auto border border-[#E2E8F0] space-y-4">
            <div className="flex items-center gap-3 text-[#B45309]">
              <div className="p-2.5 bg-[#FEF3C7] rounded-lg shrink-0">
                <Archive className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">Archive Student Enrollment?</h3>
                <p className="text-xs text-[#475569]">
                  Marks enrollment as Left while preserving fee receipts, certificates, and audit history.
                </p>
              </div>
            </div>

            <p className="text-xs text-[#475569] bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">
              Archive <strong className="text-[#0F172A]">{studentToArchive.student_name}</strong> (GR No: {studentToArchive.gr_no}) for {academicYear}?
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStudentToArchive(null)}
                className="px-4 py-2 border border-[#CBD5E1] text-[#0F172A] font-medium rounded-lg text-xs hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={archiving}
                onClick={() => handleArchiveConfirm(studentToArchive)}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#B45309] text-white text-xs font-medium rounded-lg hover:bg-[#92400E] transition-colors disabled:opacity-60 shadow-sm cursor-pointer"
              >
                {archiving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {archiving ? 'Archiving...' : 'Archive Enrollment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-5 max-w-md w-full max-h-[90vh] overflow-y-auto border border-[#E2E8F0] space-y-4">
            <div className="flex items-center gap-3 text-[#B91C1C]">
              <div className="p-2.5 bg-[#FEF2F2] rounded-lg shrink-0">
                <AlertCircle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">Delete Student Record?</h3>
                <p className="text-xs text-[#475569]">This action will delete all academic enrollments.</p>
              </div>
            </div>

            <p className="text-xs text-[#475569] bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">
              Are you sure you want to permanently delete{' '}
              <strong className="text-[#0F172A]">{studentToDelete.student_name}</strong> (GR No: {studentToDelete.gr_no})?
            </p>

            {deleteError && (
              <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] px-3 py-2.5 rounded-lg text-xs font-medium space-y-2">
                <p>{deleteError}</p>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteError('');
                  setStudentToDelete(null);
                }}
                className="px-4 py-2 border border-[#CBD5E1] text-[#0F172A] font-medium rounded-lg text-xs hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              {studentToDelete.status !== 'Left' && (
                <button
                  type="button"
                  disabled={archiving || deleting}
                  onClick={() => handleArchiveConfirm(studentToDelete)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#B45309] text-white text-xs font-medium rounded-lg hover:bg-[#92400E] transition-colors disabled:opacity-60 shadow-sm cursor-pointer"
                >
                  {archiving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {archiving ? 'Archiving...' : 'Archive Enrollment Instead'}
                </button>
              )}
              <button
                type="button"
                disabled={deleting || archiving}
                onClick={handleDeleteConfirm}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#B91C1C] text-white text-xs font-medium rounded-lg hover:bg-[#991B1B] transition-colors disabled:opacity-60 shadow-sm hover:shadow-md cursor-pointer"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}