import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Save,
  Loader2,
  CheckCircle2,
  GraduationCap,
  AlertCircle,
  FileSpreadsheet,
  Plus,
  Users,
  Award,
  TrendingUp,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import { getExaminations, getMarksGrid, saveMarksGrid } from '../api';
import AddExamModal from './AddExamModal';
import AddSubjectModal from './AddSubjectModal';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];

const DIVISIONS = ['Division A', 'Division B', 'Division C', 'Division D'];

/**
 * Grading Scale:
 * 90%+  -> A+
 * 75%+  -> A
 * 60%+  -> B
 * 40%+  -> C
 * < 40% -> F
 */
export function calculateGrade(pct) {
  if (pct >= 90) return 'A+';
  if (pct >= 75) return 'A';
  if (pct >= 60) return 'B';
  if (pct >= 40) return 'C';
  return 'F';
}

export default function MarksEntry({ academicYear = '2026-2027' }) {
  const [exams, setExams] = useState([]);
  const [filters, setFilters] = useState({
    std: '1st',
    div: 'Division A',
    exam_id: '',
  });

  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [marksMap, setMarksMap] = useState({}); // key: `${student_id}_${subject_id}` -> number/string
  const [initialMarksMap, setInitialMarksMap] = useState({});

  const [loading, setLoading] = useState(false);
  const [loadingExams, setLoadingExams] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text: '' }
  const [showAddExamModal, setShowAddExamModal] = useState(false);
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);

  // Load examinations whenever standard or academicYear changes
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
        setStatusMessage({
          type: 'error',
          text: 'Failed to load examinations. Please check network connection.',
        });
      } finally {
        setLoadingExams(false);
      }
    },
    [academicYear]
  );

  useEffect(() => {
    loadExaminations(filters.std);
  }, [loadExaminations, filters.std]);

  // Fetch Marks Grid: subjects, students, and marks
  const fetchMarksGrid = useCallback(async () => {
    if (!filters.exam_id) {
      setSubjects([]);
      setStudents([]);
      setMarksMap({});
      setInitialMarksMap({});
      return;
    }

    setLoading(true);
    setStatusMessage(null);
    try {
      const data = await getMarksGrid({
        std: filters.std,
        div: filters.div,
        exam_id: filters.exam_id,
      });

      const fetchedSubjects = data.subjects || [];
      const fetchedStudents = data.students || [];
      const fetchedMarks = data.marks || [];

      // Build key-value map for fast O(1) score lookups
      const newMarksMap = {};
      for (const m of fetchedMarks) {
        const key = `${m.student_id}_${m.subject_id}`;
        newMarksMap[key] = m.marks_obtained;
      }

      // Initialize any empty cells with 0
      for (const student of fetchedStudents) {
        for (const sub of fetchedSubjects) {
          const key = `${student.student_id}_${sub.subject_id}`;
          if (newMarksMap[key] === undefined) {
            newMarksMap[key] = 0;
          }
        }
      }

      setSubjects(fetchedSubjects);
      setStudents(fetchedStudents);
      setMarksMap(newMarksMap);
      setInitialMarksMap({ ...newMarksMap });
    } catch (err) {
      console.error('Failed to fetch marks grid:', err);
      setStatusMessage({
        type: 'error',
        text: 'Failed to load marks grid. Please check network connection.',
      });
    } finally {
      setLoading(false);
    }
  }, [filters.std, filters.div, filters.exam_id]);

  useEffect(() => {
    fetchMarksGrid();
  }, [fetchMarksGrid]);

  // Handle score change in an editable input
  const handleScoreChange = (studentId, subjectId, rawValue) => {
    const key = `${studentId}_${subjectId}`;
    if (rawValue === '') {
      setMarksMap((prev) => ({ ...prev, [key]: '' }));
      return;
    }

    const num = parseFloat(rawValue);
    if (isNaN(num)) return;

    // Enforce score constraints: min 0 and max 100
    const clamped = Math.max(0, Math.min(100, num));
    setMarksMap((prev) => ({ ...prev, [key]: clamped }));
  };

  // Check if any mark was modified
  const hasUnsavedChanges = useMemo(() => {
    const keys = Object.keys(marksMap);
    for (const k of keys) {
      const current = marksMap[k] === '' ? 0 : Number(marksMap[k]);
      const initial = initialMarksMap[k] === '' ? 0 : Number(initialMarksMap[k]);
      if (current !== initial) return true;
    }
    return false;
  }, [marksMap, initialMarksMap]);

  // Save all marks to POST /api/save-marks
  const handleSaveMarks = async () => {
    if (!filters.exam_id || students.length === 0 || subjects.length === 0) return;

    setSaving(true);
    setStatusMessage(null);

    try {
      const marksData = [];
      for (const student of students) {
        for (const sub of subjects) {
          const key = `${student.student_id}_${sub.subject_id}`;
          const raw = marksMap[key];
          const val = raw === '' || raw === undefined || raw === null ? 0 : Number(raw);
          marksData.push({
            student_id: student.student_id,
            subject_id: sub.subject_id,
            marks_obtained: Math.max(0, Math.min(100, val)),
          });
        }
      }

      const response = await saveMarksGrid({
        exam_id: parseInt(filters.exam_id, 10),
        marksData,
      });

      setInitialMarksMap({ ...marksMap });
      setStatusMessage({
        type: 'success',
        text: response.message || `Successfully saved ${marksData.length} marks entries!`,
      });

      setTimeout(() => {
        setStatusMessage(null);
      }, 5000);
    } catch (err) {
      console.error('Failed to save marks:', err);
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || err.response?.data?.error || 'Failed to save marks.',
      });
    } finally {
      setSaving(false);
    }
  };

  // Reset local changes back to initial fetched state
  const handleResetMarks = () => {
    setMarksMap({ ...initialMarksMap });
    setStatusMessage({
      type: 'success',
      text: 'Marks grid reset to last saved state.',
    });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Add exam modal callback
  const handleExamCreated = (newExam) => {
    setShowAddExamModal(false);
    setStatusMessage({
      type: 'success',
      text: `Examination "${newExam.exam_name}" created successfully.`,
    });
    setTimeout(() => setStatusMessage(null), 5000);

    if (newExam.std === filters.std) {
      loadExaminations(newExam.std, newExam.exam_id);
    } else {
      setFilters((p) => ({ ...p, std: newExam.std, exam_id: String(newExam.exam_id) }));
    }
  };

  // Add subject modal callback
  const handleSubjectCreated = (newSubject) => {
    setShowAddSubjectModal(false);
    setStatusMessage({
      type: 'success',
      text: `Subject "${newSubject.subject_name}" created successfully.`,
    });
    setTimeout(() => setStatusMessage(null), 5000);
    // Refresh grid so the new column appears
    if (newSubject.std === filters.std) {
      fetchMarksGrid();
    } else {
      setFilters((p) => ({ ...p, std: newSubject.std }));
    }
  };

  // Computed per-student metrics
  const studentMetrics = useMemo(() => {
    const totalMaxAllSubjects = subjects.reduce((sum, s) => sum + (Number(s.max_marks) || 100), 0);

    return students.map((student) => {
      let totalObtained = 0;
      for (const sub of subjects) {
        const key = `${student.student_id}_${sub.subject_id}`;
        const score = Number(marksMap[key]) || 0;
        totalObtained += score;
      }

      const percentage = totalMaxAllSubjects > 0 ? (totalObtained / totalMaxAllSubjects) * 100 : 0;
      const grade = calculateGrade(percentage);

      return {
        student_id: student.student_id,
        totalObtained,
        totalMax: totalMaxAllSubjects,
        percentage,
        grade,
      };
    });
  }, [students, subjects, marksMap]);

  // Fast metric lookup by student_id
  const metricByStudentId = useMemo(() => {
    const map = {};
    for (const m of studentMetrics) {
      map[m.student_id] = m;
    }
    return map;
  }, [studentMetrics]);

  // Overall class statistics
  const classStats = useMemo(() => {
    if (studentMetrics.length === 0) {
      return { avgPct: 0, passedCount: 0, failedCount: 0, highestTotal: 0 };
    }
    const sumPct = studentMetrics.reduce((sum, s) => sum + s.percentage, 0);
    const avgPct = sumPct / studentMetrics.length;
    const passedCount = studentMetrics.filter((s) => s.percentage >= 40).length;
    const failedCount = studentMetrics.filter((s) => s.percentage < 40).length;
    const highestTotal = Math.max(...studentMetrics.map((s) => s.totalObtained));

    return {
      avgPct,
      passedCount,
      failedCount,
      highestTotal,
    };
  }, [studentMetrics]);

  const selectClass =
    'border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer';

  return (
    <div className="space-y-6">
      {/* View Header with Save All Marks Button */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B] tracking-tight flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-[#044D3A]" /> Marks Entry Grid &amp; Grading
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Interactive spreadsheet editor for subject scores with real-time percentage, grade, and pass/fail calculation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={handleResetMarks}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-100 text-slate-700 font-semibold text-xs sm:text-sm rounded-xl hover:bg-slate-200 transition cursor-pointer"
              title="Discard unsaved edits"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Discard
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddExamModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20 font-bold text-xs sm:text-sm rounded-xl hover:bg-[#044D3A] hover:text-white transition shadow-2xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Exam
          </button>

          <button
            type="button"
            onClick={() => setShowAddSubjectModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20 font-bold text-xs sm:text-sm rounded-xl hover:bg-[#044D3A] hover:text-white transition shadow-2xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Subject
          </button>

          {/* Top-Right Save All Marks Button */}
          {students.length > 0 && (
            <button
              type="button"
              onClick={handleSaveMarks}
              disabled={saving}
              className={`flex items-center gap-2 px-5 py-2.5 font-bold text-xs sm:text-sm rounded-xl transition shadow-xs cursor-pointer ${
                hasUnsavedChanges
                  ? 'bg-[#044D3A] text-white hover:bg-[#06634c] ring-2 ring-[#044D3A]/30 animate-pulse'
                  : 'bg-[#044D3A] text-white hover:bg-[#06634c]'
              } disabled:opacity-60`}
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving...' : 'Save All Marks'}
            </button>
          )}
        </div>
      </div>

      {/* Selectors Filter Bar */}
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
        <div className="flex flex-col min-w-[140px]">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Division
          </label>
          <select
            value={filters.div}
            onChange={(e) => setFilters((p) => ({ ...p, div: e.target.value }))}
            className={selectClass}
          >
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* Examination Selector */}
        <div className="flex flex-col w-full sm:flex-1 sm:min-w-[200px]">
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Examination
            </label>
            <span className="text-[10px] text-slate-400 font-medium">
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

            <button
              type="button"
              onClick={() => setShowAddExamModal(true)}
              title="Add a new examination"
              className="flex items-center gap-1.5 px-3 py-2 bg-[#044D3A] text-white hover:bg-[#06634c] transition rounded-xl text-xs font-bold shrink-0 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Exam</span>
            </button>
          </div>
        </div>
      </div>

      {/* Status Alerts */}
      {statusMessage && (
        <div
          className={`flex items-center justify-between px-4 py-3 rounded-2xl text-xs sm:text-sm font-medium transition shadow-2xs ${
            statusMessage.type === 'success'
              ? 'bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#044D3A]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer font-bold ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Class Statistics Overview Cards (Visible when students and exam are loaded) */}
      {students.length > 0 && filters.exam_id && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Students</p>
              <p className="text-base sm:text-lg font-black text-slate-800">{students.length}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold shadow-xs">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Class Average</p>
              <p className="text-base sm:text-lg font-black text-emerald-700">
                {classStats.avgPct.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold shadow-xs">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Passing (≥40%)</p>
              <p className="text-base sm:text-lg font-black text-slate-800">
                {classStats.passedCount}{' '}
                <span className="text-xs font-normal text-slate-400">/ {students.length}</span>
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center font-bold shadow-xs">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Failing (&lt;40%)</p>
              <p className="text-base sm:text-lg font-black text-red-600">{classStats.failedCount}</p>
            </div>
          </div>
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
                Create an examination (e.g. Unit Test 1, Semester 1) to begin entering student subject scores.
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
        <div className="flex flex-col items-center justify-center py-20 space-y-3 bg-white rounded-3xl border border-slate-200/90">
          <Loader2 className="w-8 h-8 animate-spin text-[#044D3A]" />
          <p className="text-xs font-semibold text-slate-500">Loading spreadsheet grid &amp; marks...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-16 text-center space-y-2">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-600">
            No active students enrolled in {filters.std} – {filters.div}.
          </p>
          <p className="text-xs text-slate-400">
            Switch division or add students in the Student Directory.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm m-2 sm:m-6 overscroll-x-contain">
            <table className="w-full text-xs sm:text-sm text-left border-separate border-spacing-0">
              <colgroup>
                <col className="w-16 min-w-[4rem]" />
                <col className="w-[180px] sm:w-[200px] min-w-[180px] sm:min-w-[200px]" />
                {subjects.map((sub) => (
                  <col key={sub.subject_id} className="min-w-[100px]" />
                ))}
                <col className="min-w-[85px]" />
                <col className="min-w-[80px]" />
                <col className="min-w-[85px]" />
              </colgroup>
              <thead>
                <tr className="bg-[#044D3A] text-white font-semibold">
                  {/* Roll Header: Fixed width w-16 locked with sticky left-0 */}
                  <th className="py-3.5 px-3 sticky left-0 z-30 w-16 min-w-[4rem] max-w-[4rem] text-center bg-[#044D3A] text-white font-semibold border-b border-emerald-900/60 border-r border-emerald-800/40">
                    Roll
                  </th>
                  {/* Student Name Header: Left offset matched to w-16 (left-16) with right shadow separator */}
                  <th className="py-3.5 px-4 sticky left-16 z-30 w-[180px] sm:w-[200px] min-w-[180px] sm:min-w-[200px] bg-[#044D3A] text-white font-semibold border-b border-emerald-900/60 border-r border-emerald-800/60 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.25)]">
                    Student Name
                  </th>

                  {/* Dynamic Table Headers based on subjects */}
                  {subjects.map((sub) => (
                    <th
                      key={sub.subject_id}
                      className="py-3.5 px-3 text-center whitespace-nowrap min-w-[100px] bg-[#044D3A] text-white font-semibold border-b border-emerald-900/60 border-l border-emerald-800/40"
                    >
                      <div className="font-bold text-white text-xs">{sub.subject_name}</div>
                      <div className="text-[10px] font-normal text-emerald-200">
                        Max: {sub.max_marks || 100} • Pass: {sub.passing_marks || 35}
                      </div>
                    </th>
                  ))}

                  {/* Summary Columns */}
                  <th className="py-3.5 px-3.5 text-center bg-[#033c2d] text-white font-semibold min-w-[85px] border-b border-emerald-900/60 border-l border-emerald-800/60">
                    Total
                  </th>
                  <th className="py-3.5 px-3.5 text-center bg-[#033c2d] text-white font-semibold min-w-[80px] border-b border-emerald-900/60 border-l border-emerald-800/40">
                    %
                  </th>
                  <th className="py-3.5 px-3.5 text-center bg-[#033c2d] text-white font-semibold min-w-[85px] border-b border-emerald-900/60 border-l border-emerald-800/40">
                    Grade
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 font-medium">
                {students.map((student) => {
                  const metrics = metricByStudentId[student.student_id] || {
                    totalObtained: 0,
                    totalMax: 0,
                    percentage: 0,
                    grade: 'F',
                  };

                  const isFailing = metrics.percentage < 40;

                  return (
                    <tr
                      key={student.student_id}
                      className="hover:bg-emerald-50/20 transition group"
                    >
                      {/* Sticky Roll No Cell: Fixed width w-16 locked to left-0 */}
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-[#044D3A] sticky left-0 z-20 w-16 min-w-[4rem] max-w-[4rem] bg-white group-hover:bg-slate-50 border-b border-slate-100 border-r border-slate-100">
                        #{student.roll_no}
                      </td>

                      {/* Sticky Student Name Cell: Left offset left-16 with clean shadow separator */}
                      <td className="py-2.5 px-4 font-bold text-[#1E293B] sticky left-16 z-20 w-[180px] sm:w-[200px] min-w-[180px] sm:min-w-[200px] max-w-[220px] sm:max-w-none whitespace-nowrap bg-white group-hover:bg-slate-50 border-b border-slate-100 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                        <div className="truncate">{student.student_name}</div>
                        <div className="text-[10px] font-mono text-slate-400 font-normal">
                          GR: {student.gr_no}
                        </div>
                      </td>

                      {/* Editable Subject Score Inputs */}
                      {subjects.map((sub) => {
                        const key = `${student.student_id}_${sub.subject_id}`;
                        const currentVal = marksMap[key] !== undefined ? marksMap[key] : '';
                        const numericVal = currentVal === '' ? 0 : Number(currentVal);
                        const isSubBelowPass = numericVal < (sub.passing_marks || 35);

                        return (
                          <td
                            key={sub.subject_id}
                            className="py-2 px-2 text-center border-b border-slate-100 border-l border-slate-100 bg-white group-hover:bg-slate-50/50"
                          >
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="any"
                              value={currentVal}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) =>
                                handleScoreChange(student.student_id, sub.subject_id, e.target.value)
                              }
                              className={`w-18 text-center rounded-xl px-2 py-1.5 text-xs font-mono font-bold border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#044D3A] ${
                                isSubBelowPass
                                  ? 'border-red-300 bg-red-50/70 text-red-700'
                                  : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 focus:border-[#044D3A]'
                              }`}
                              placeholder="0"
                            />
                          </td>
                        );
                      })}

                      {/* Total Obtained */}
                      <td className="py-2.5 px-3.5 text-center font-mono font-extrabold text-[#1E293B] bg-slate-50/70 border-b border-slate-100 border-l border-slate-200/80">
                        <span>{metrics.totalObtained}</span>
                        <span className="text-[10px] text-slate-400 block font-normal">
                          /{metrics.totalMax}
                        </span>
                      </td>

                      {/* Percentage */}
                      <td
                        className={`py-2.5 px-3.5 text-center font-mono font-extrabold bg-slate-50/70 border-b border-slate-100 border-l border-slate-100 ${
                          isFailing ? 'text-red-600 font-black' : 'text-emerald-700 font-bold'
                        }`}
                      >
                        {metrics.percentage.toFixed(1)}%
                      </td>

                      {/* Grade Badges */}
                      <td className="py-2.5 px-3.5 text-center bg-slate-50/70 border-b border-slate-100 border-l border-slate-100">
                        {metrics.grade === 'F' ? (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-black bg-red-100 text-red-700 border border-red-200 shadow-2xs">
                            F
                          </span>
                        ) : metrics.grade === 'A+' ? (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                            A+
                          </span>
                        ) : metrics.grade === 'A' ? (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800 border border-teal-200">
                            A
                          </span>
                        ) : metrics.grade === 'B' ? (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            B
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            C
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table Footer with Summary Notice and Save Button */}
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-xs text-slate-500 font-medium">
              Scores are validated between 0 and 100 with real-time percentage and grade calculations.
              Click "Save All Marks" to commit changes.
            </span>

            <div className="flex items-center gap-2">
              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={handleResetMarks}
                  className="px-4 py-2 bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-300 transition cursor-pointer"
                >
                  Discard Changes
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveMarks}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 bg-[#044D3A] text-white font-bold text-xs sm:text-sm rounded-xl hover:bg-[#06634c] transition shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {saving ? 'Saving Marks...' : 'Save All Marks'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Examination Modal */}
      {showAddExamModal && (
        <AddExamModal
          defaultStd={filters.std}
          academicYear={academicYear}
          onClose={() => setShowAddExamModal(false)}
          onSuccess={handleExamCreated}
        />
      )}

      {/* Add Subject Modal */}
      {showAddSubjectModal && (
        <AddSubjectModal
          defaultStd={filters.std}
          onClose={() => setShowAddSubjectModal(false)}
          onSuccess={handleSubjectCreated}
        />
      )}
    </div>
  );
}
