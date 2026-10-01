import { useState, useEffect, useCallback } from 'react';
import {
  Save,
  Loader2,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  AlertCircle,
  FileSpreadsheet,
  Plus,
} from 'lucide-react';
import { getExaminations, getMarks, saveMarks } from '../api';
import AddExamModal from './AddExamModal';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];
const DIVISIONS = ['A', 'B', 'C', 'D'];

function getGrade(pct) {
  if (pct >= 90) return 'A1';
  if (pct >= 80) return 'A2';
  if (pct >= 70) return 'B1';
  if (pct >= 60) return 'B2';
  if (pct >= 50) return 'C1';
  if (pct >= 40) return 'C2';
  if (pct >= 35) return 'D';
  return 'F';
}

export default function MarksEntry({ academicYear = '2026-2027' }) {
  const [exams, setExams] = useState([]);
  const [filters, setFilters] = useState({
    std: '1st',
    division: 'A',
    exam_id: '',
  });
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingExams, setLoadingExams] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [showAddExamModal, setShowAddExamModal] = useState(false);

  // Load examinations dynamically when standard or academic year changes
  const loadExaminations = useCallback(
    async (selectedStd, selectExamIdAfter = null) => {
      setLoadingExams(true);
      try {
        const data = await getExaminations({
          academic_year: academicYear,
          std: selectedStd,
        });
        setExams(data || []);

        if (selectExamIdAfter) {
          setFilters((p) => ({ ...p, exam_id: String(selectExamIdAfter) }));
        } else if (data && data.length > 0) {
          // If current exam_id exists in new list, keep it; otherwise select first
          setFilters((p) => {
            const exists = data.some((e) => String(e.exam_id) === String(p.exam_id));
            return {
              ...p,
              exam_id: exists ? p.exam_id : String(data[0].exam_id),
            };
          });
        } else {
          setFilters((p) => ({ ...p, exam_id: '' }));
        }
      } catch (err) {
        console.error('Failed to load examinations:', err);
      } finally {
        setLoadingExams(false);
      }
    },
    [academicYear]
  );

  // Trigger exam fetch whenever academicYear or standard changes
  useEffect(() => {
    loadExaminations(filters.std);
  }, [loadExaminations, filters.std]);

  // Fetch marks grid whenever exam_id, std, division, or academicYear changes
  const fetchMarks = useCallback(async () => {
    if (!filters.exam_id) {
      setSubjects([]);
      setStudents([]);
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const data = await getMarks({
        academic_year: academicYear,
        std: filters.std,
        division: filters.division,
        exam_id: filters.exam_id,
      });
      setSubjects(data.subjects || []);
      setStudents(data.students || []);
    } catch (err) {
      console.error('Failed to fetch marks:', err);
    } finally {
      setLoading(false);
    }
  }, [academicYear, filters]);

  useEffect(() => {
    fetchMarks();
  }, [fetchMarks]);

  const handleMarkChange = (studentIdx, subjectIdx, value) => {
    setStudents((prev) => {
      const updated = [...prev];
      updated[studentIdx] = {
        ...updated[studentIdx],
        subjects: [...updated[studentIdx].subjects],
      };
      updated[studentIdx].subjects[subjectIdx] = {
        ...updated[studentIdx].subjects[subjectIdx],
        marks_obtained: value === '' ? 0 : parseFloat(value) || 0,
      };
      return updated;
    });
  };

  const handleAbsentToggle = (studentIdx, subjectIdx) => {
    setStudents((prev) => {
      const updated = [...prev];
      updated[studentIdx] = {
        ...updated[studentIdx],
        subjects: [...updated[studentIdx].subjects],
      };
      const sub = updated[studentIdx].subjects[subjectIdx];
      updated[studentIdx].subjects[subjectIdx] = {
        ...sub,
        is_absent: sub.is_absent ? 0 : 1,
        marks_obtained: sub.is_absent ? sub.marks_obtained : 0,
      };
      return updated;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const marks = [];
      for (const student of students) {
        for (const sub of student.subjects) {
          marks.push({
            enrollment_id: student.enrollment_id,
            subject_id: sub.subject_id,
            marks_obtained: sub.marks_obtained,
            is_absent: sub.is_absent,
          });
        }
      }
      await saveMarks({ exam_id: parseInt(filters.exam_id, 10), marks });
      setMessage('Subject marks saved and report card summaries updated successfully!');
      setTimeout(() => setMessage(''), 5000);
    } catch {
      setMessage('Failed to save examination marks.');
    } finally {
      setSaving(false);
    }
  };

  // Called when newly created exam is submitted from AddExamModal
  const handleExamCreated = (newExam) => {
    setShowAddExamModal(false);
    setMessage(`Exam "${newExam.exam_name}" created and loaded successfully.`);
    setTimeout(() => setMessage(''), 5000);

    // If new exam matches current standard, reload and select it;
    // If it was created for another standard, switch standard and load it
    if (newExam.std === filters.std) {
      loadExaminations(newExam.std, newExam.exam_id);
    } else {
      setFilters((p) => ({ ...p, std: newExam.std, exam_id: String(newExam.exam_id) }));
    }
  };

  const computeTotal = (student) => {
    return student.subjects.reduce((sum, s) => sum + (s.is_absent ? 0 : s.marks_obtained), 0);
  };

  const computeMaxMarks = (student) => {
    return student.subjects.reduce((sum, s) => sum + s.max_marks, 0);
  };

  const selectClass =
    'border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer';

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#1E293B] tracking-tight flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-[#044D3A]" /> Marks Entry Grid & Grading
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Spreadsheet-style subject score input with real-time percentage, grade, and pass/fail calculation.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowAddExamModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20 font-bold text-xs sm:text-sm rounded-xl hover:bg-[#044D3A] hover:text-white transition shadow-2xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Exam
          </button>
          {students.length > 0 && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#044D3A] text-white font-bold text-xs sm:text-sm rounded-xl hover:bg-[#06634c] transition shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving Scores...' : 'Save All Marks'}
            </button>
          )}
        </div>
      </div>

      {/* Selectors Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-xs flex flex-wrap gap-4 items-center">
        {/* Standard Selector */}
        <div className="flex flex-col min-w-[140px]">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Standard
          </label>
          <select
            value={filters.std}
            onChange={(e) => setFilters((p) => ({ ...p, std: e.target.value }))}
            className={selectClass}
          >
            {STANDARDS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Division Selector */}
        <div className="flex flex-col min-w-[120px]">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Division
          </label>
          <select
            value={filters.division}
            onChange={(e) => setFilters((p) => ({ ...p, division: e.target.value }))}
            className={selectClass}
          >
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>
                Division {d}
              </option>
            ))}
          </select>
        </div>

        {/* Examination Selector with + Add Exam Button beside dropdown */}
        <div className="flex flex-col flex-1 min-w-[280px]">
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Examination
            </label>
            <span className="text-[10px] text-slate-400">
              {loadingExams ? 'Refreshing...' : `${exams.length} exam(s) available`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filters.exam_id}
              onChange={(e) => setFilters((p) => ({ ...p, exam_id: e.target.value }))}
              className={`${selectClass} flex-1`}
              disabled={loadingExams}
            >
              {exams.length === 0 ? (
                <option value="">No exams found (Create one)</option>
              ) : (
                <>
                  <option value="">Select Exam</option>
                  {exams.map((ex) => (
                    <option key={ex.exam_id} value={ex.exam_id}>
                      {ex.exam_name} ({ex.std})
                    </option>
                  ))}
                </>
              )}
            </select>

            {/* + Add Exam button beside the dropdown */}
            <button
              type="button"
              onClick={() => setShowAddExamModal(true)}
              title="Add a new examination for this Standard"
              className="flex items-center gap-1.5 px-3 py-2 bg-[#044D3A] text-white hover:bg-[#06634c] transition rounded-xl text-xs font-bold shrink-0 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Exam</span>
            </button>
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-2xl text-xs sm:text-sm font-medium transition ${
            message.includes('success')
              ? 'bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {message}
        </div>
      )}

      {/* Spreadsheet Table / Empty States */}
      {!filters.exam_id ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-16 text-center space-y-3">
          <FileSpreadsheet className="w-12 h-12 text-slate-300 mx-auto" />
          {exams.length === 0 ? (
            <>
              <p className="text-base font-bold text-slate-700">
                No examinations found for {filters.std} in Session {academicYear}
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Create an examination (e.g. Unit Test 1, Semester 1 Exam) to begin entering student subject scores.
              </p>
              <button
                type="button"
                onClick={() => setShowAddExamModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#044D3A] text-white text-xs font-bold rounded-xl hover:bg-[#06634c] transition shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Create Examination for {filters.std}
              </button>
            </>
          ) : (
            <>
              <p className="text-base font-bold text-slate-700">
                Please choose an examination to load class scores.
              </p>
              <p className="text-xs text-slate-400">
                Select an exam from the dropdown above or click "+ Add Exam" to define a new test.
              </p>
            </>
          )}
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#044D3A]" />
          <p className="text-xs font-semibold text-slate-500">Loading spreadsheet grid...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-16 text-center space-y-2">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-600">
            No students enrolled in {filters.std} – Division {filters.division}.
          </p>
          <p className="text-xs text-slate-400">
            Switch division or add students in the Student Directory.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="bg-[#044D3A] text-white font-semibold">
                  <th className="py-3 px-3 sticky left-0 bg-[#044D3A] z-10 w-12 text-center">Roll</th>
                  <th className="py-3 px-4 sticky left-12 bg-[#044D3A] z-10 min-w-[160px]">Student Name</th>
                  {subjects.map((sub) => (
                    <th key={sub.subject_id} className="py-3 px-2 text-center whitespace-nowrap min-w-[90px]">
                      <div>{sub.subject_name}</div>
                      <div className="text-[10px] font-normal text-emerald-200">
                        Max: {sub.max_marks} • Pass: {sub.passing_marks}
                      </div>
                    </th>
                  ))}
                  <th className="py-3 px-3 text-center bg-[#033c2d]">Total</th>
                  <th className="py-3 px-3 text-center bg-[#033c2d]">%</th>
                  <th className="py-3 px-3 text-center bg-[#033c2d]">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {students.map((student, sIdx) => {
                  const total = computeTotal(student);
                  const maxMarks = computeMaxMarks(student);
                  const pct = maxMarks > 0 ? (total / maxMarks) * 100 : 0;
                  const grade = getGrade(pct);

                  return (
                    <tr key={student.enrollment_id} className="hover:bg-slate-50 transition">
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-[#044D3A] sticky left-0 bg-white z-10">
                        #{student.roll_no}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-[#1E293B] sticky left-12 bg-white z-10 whitespace-nowrap">
                        {student.student_name}
                        <div className="text-[10px] font-mono text-slate-400 font-normal">GR: {student.gr_no}</div>
                      </td>

                      {/* Dynamic Subject Inputs */}
                      {student.subjects.map((sub, subIdx) => (
                        <td key={sub.subject_id} className="py-2 px-1 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              max={sub.max_marks}
                              value={sub.is_absent ? '' : sub.marks_obtained}
                              disabled={Boolean(sub.is_absent)}
                              onChange={(e) => handleMarkChange(sIdx, subIdx, e.target.value)}
                              className={`w-16 text-center border rounded-lg px-1.5 py-1 text-xs font-mono font-bold focus:outline-none transition ${
                                sub.is_absent
                                  ? 'bg-slate-100 text-slate-400 border-slate-200'
                                  : sub.marks_obtained < sub.passing_marks
                                  ? 'border-red-300 bg-red-50 text-red-700'
                                  : 'border-emerald-300 bg-[#EAF8F4] text-[#044D3A]'
                              }`}
                            />
                            <label className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={Boolean(sub.is_absent)}
                                onChange={() => handleAbsentToggle(sIdx, subIdx)}
                                className="w-3 h-3 text-[#044D3A] rounded border-slate-300 cursor-pointer"
                              />
                              AB
                            </label>
                          </div>
                        </td>
                      ))}

                      {/* Total */}
                      <td className="py-2.5 px-3 text-center font-mono font-extrabold text-[#1E293B] bg-slate-50/50">
                        {total}
                        <span className="text-[10px] text-slate-400 block font-normal">/{maxMarks}</span>
                      </td>

                      {/* Percentage */}
                      <td
                        className={`py-2.5 px-3 text-center font-mono font-extrabold bg-slate-50/50 ${
                          pct >= 35 ? 'text-[#044D3A]' : 'text-red-600'
                        }`}
                      >
                        {pct.toFixed(1)}%
                      </td>

                      {/* Grade */}
                      <td className="py-2.5 px-3 text-center bg-slate-50/50">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-extrabold ${
                            grade === 'F'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20'
                          }`}
                        >
                          {grade}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              Don't forget to save changes after editing mark entries.
            </span>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#044D3A] text-white font-bold text-xs sm:text-sm rounded-xl hover:bg-[#06634c] transition shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Saving Scores...' : 'Save All Marks'}
            </button>
          </div>
        </div>
      )}

      {/* Modal: Add Exam */}
      {showAddExamModal && (
        <AddExamModal
          defaultStd={filters.std}
          academicYear={academicYear}
          onClose={() => setShowAddExamModal(false)}
          onSuccess={handleExamCreated}
        />
      )}
    </div>
  );
}
