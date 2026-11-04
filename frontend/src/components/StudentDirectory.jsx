import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Search,
  Plus,
  Loader2,
  Users,
  Eye,
  Edit,
  Trash2,
  ShieldCheck,
  CreditCard,
  Download,
  AlertCircle,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { getStudents, deleteStudent, downloadIdCards } from '../api';
import AddStudentModal from './AddStudentModal';
import EditStudentModal from './EditStudentModal';
import StudentDetailModal from './StudentDetailModal';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];
const DIVISIONS = ['A', 'B', 'C', 'D'];

export default function StudentDirectory({ academicYear = '2026-2027', currentUser }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedStudentForView, setSelectedStudentForView] = useState(null);
  const [selectedStudentForEdit, setSelectedStudentForEdit] = useState(null);
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [notification, setNotification] = useState('');
  const [error, setError] = useState(null);
  const [downloadingId, setDownloadingId] = useState(false);
  const requestIdRef = useRef(0);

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
    try {
      await deleteStudent(studentToDelete.student_id);
      setNotification(`Student ${studentToDelete.student_name} deleted successfully.`);
      setTimeout(() => setNotification(''), 4000);
      setStudentToDelete(null);
      fetchStudents();
    } catch (err) {
      console.error(err);
      setNotification('Failed to delete student.');
    } finally {
      setDeleting(false);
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
      setNotification('Filtered class ID Cards exported successfully!');
      setTimeout(() => setNotification(''), 4000);
    } catch (err) {
      console.error(err);
      setNotification('Failed to download ID cards.');
    } finally {
      setDownloadingId(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B] tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-[#044D3A]" /> Student Master Directory
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage student admissions, encrypted identities, and class allocations for {academicYear}.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleExportClassIdCards}
            disabled={downloadingId}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm rounded-xl hover:bg-slate-50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 shadow-2xs cursor-pointer disabled:opacity-60"
          >
            {downloadingId ? <Loader2 className="w-4 h-4 animate-spin text-[#044D3A]" /> : <CreditCard className="w-4 h-4 text-[#044D3A]" />}
            Export ID Cards
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#044D3A] text-white font-bold text-xs sm:text-sm rounded-xl hover:bg-[#033c2d] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Student
          </button>
        </div>
      </div>

      {notification && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-medium transition ${
            notification.includes('success')
              ? 'bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notification}
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between px-4 py-3 rounded-xl text-xs sm:text-sm font-medium bg-red-50 text-red-700 border border-red-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchStudents}
            className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-800 text-xs font-bold rounded-lg cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          FILTER BAR: STANDARD & DIVISION DROPDOWNS & REAL-TIME SEARCH
      ─────────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-xs flex flex-wrap gap-4 items-center">
        {/* Standard Dropdown */}
        <div className="flex flex-col min-w-[140px] flex-1 sm:flex-initial">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Standard Filter
          </label>
          <select
            value={filters.std}
            onChange={(e) => handleFilterChange('std', e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] transition-all duration-200 cursor-pointer"
          >
            <option value="">All Standards (Jr. KG - 10th)</option>
            {STANDARDS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Division Dropdown */}
        <div className="flex flex-col min-w-[120px] flex-1 sm:flex-initial">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Division Filter
          </label>
          <select
            value={filters.division}
            onChange={(e) => handleFilterChange('division', e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] transition-all duration-200 cursor-pointer"
          >
            <option value="">All Divisions</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>Division {d}</option>
            ))}
          </select>
        </div>

        {/* Real-time Search Input */}
        <div className="flex flex-col w-full sm:flex-1 sm:min-w-[200px]">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Search Student
          </label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student name, GR No, or surname..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="border border-slate-200 rounded-xl pl-10 pr-3.5 py-2 text-xs sm:text-sm w-full bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] transition-all duration-200"
            />
          </div>
        </div>

        {/* Active counter pill */}
        <div className="self-end pb-1 text-xs text-slate-500 font-medium">
          Showing <strong className="text-[#044D3A] font-bold">{students.length}</strong> enrolled records
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          STUDENT MASTER TABLE (AVATARS, MASKED IDENTITIES, ACTIONS)
      ─────────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#044D3A]" />
            <p className="text-xs font-semibold text-slate-500">Filtering student database...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-16 px-4 space-y-3">
            <Users className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No student profiles match your filter criteria.</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Try adjusting the Standard/Division dropdown or clear search terms to see all enrolled students.
            </p>
            <button
              onClick={() => {
                setFilters({ std: '', division: '', search: '' });
              }}
              className="text-xs font-bold text-[#044D3A] underline"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm m-4 sm:m-6 mt-0">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-200/80">
                  <th className="py-3.5 px-4 sm:px-6">Student Info</th>
                  <th className="py-3.5 px-3">Class Allocation</th>
                  <th className="py-3.5 px-3">DOB & Blood</th>
                  <th className="py-3.5 px-3">Primary Contact</th>
                  <th className="py-3.5 px-3">Masked Identity Status</th>
                  <th className="py-3.5 px-3 text-center">Status</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {students.map((st) => {
                  const initials = `${st.first_name?.charAt(0) || st.student_name?.charAt(0) || 'S'}${
                    st.last_name?.charAt(0) || ''
                  }`;

                  return (
                    <tr key={st.enrollment_id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Avatar Thumbnail + Name + GR No */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#EAF8F4] text-[#044D3A] font-extrabold flex items-center justify-center text-xs shrink-0 border border-[#044D3A]/20 shadow-2xs">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-[#1E293B] hover:text-[#044D3A] transition truncate max-w-[140px] sm:max-w-xs" title={st.student_name}>
                              {st.student_name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500">
                              GR: {st.gr_no} • {st.gender}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Standard, Division, Roll No */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800">
                          {st.std} – Div {st.division}
                        </span>
                        <span className="ml-2 font-mono text-xs font-bold text-[#044D3A]">
                          #{st.roll_no}
                        </span>
                      </td>

                      {/* DOB & Blood Group */}
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                        <div>{st.dob ? new Date(st.dob).toLocaleDateString('en-IN') : '–'}</div>
                        <span className="text-[10px] font-bold text-slate-400">
                          {st.blood_group ? `Grp: ${st.blood_group}` : 'Grp: N/A'}
                        </span>
                      </td>

                      {/* Contact */}
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {st.contact_no}
                      </td>

                      {/* Masked Identity Status (AES-256) */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-mono">{st.aadhaar_masked || '•••• •••• ••••'}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          {st.status || 'Active'}
                        </span>
                      </td>

                      {/* Action Icons: Eye, Edit, Trash2 */}
                      <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {/* Eye: View Detail Profile */}
                          <button
                            onClick={() => setSelectedStudentForView(st)}
                            title="View Student Master Profile"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#044D3A] hover:bg-[#EAF8F4] focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit: Edit student profile */}
                          <button
                            onClick={() => setSelectedStudentForEdit(st)}
                            title="Edit Student Information"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all duration-200 cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {/* Trash2: Delete student */}
                          <button
                            onClick={() => setStudentToDelete(st)}
                            title="Delete Student Record"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* ─────────────────────────────────────────────────────────────
          MODALS: ADD, EDIT, VIEW DETAIL, DELETE CONFIRMATION
      ─────────────────────────────────────────────────────────────── */}
      {/* 1. Add Student Modal */}
      {showAddModal && (
        <AddStudentModal
          academicYear={academicYear}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            setNotification('New student admission created successfully!');
            setTimeout(() => setNotification(''), 4000);
            fetchStudents();
          }}
        />
      )}

      {/* 2. View Detail Modal (Eye) */}
      {selectedStudentForView && (
        <StudentDetailModal
          student={selectedStudentForView}
          onClose={() => setSelectedStudentForView(null)}
          currentUser={currentUser}
        />
      )}

      {/* 3. Edit Student Modal (Edit) */}
      {selectedStudentForEdit && (
        <EditStudentModal
          student={selectedStudentForEdit}
          onClose={() => setSelectedStudentForEdit(null)}
          onSuccess={() => {
            setSelectedStudentForEdit(null);
            setNotification('Student record updated successfully.');
            setTimeout(() => setNotification(''), 4000);
            fetchStudents();
          }}
          currentUser={currentUser}
        />
      )}

      {/* 4. Delete Confirmation Dialog (Trash2) */}
      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-3 bg-red-100 rounded-2xl shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">Delete Student Record?</h3>
                <p className="text-xs text-slate-500">This action will delete all academic enrollments.</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              Are you sure you want to permanently delete{' '}
              <strong className="text-[#1E293B]">{studentToDelete.student_name}</strong> (GR No:{' '}
              {studentToDelete.gr_no})?
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStudentToDelete(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl text-xs hover:bg-slate-50 transition-all duration-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs transition-all duration-200 cursor-pointer disabled:opacity-60 shadow-xs hover:shadow-md"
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
