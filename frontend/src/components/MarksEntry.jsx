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
import { calculateGrade } from '../utils/grading';
import AddExamModal from './AddExamModal';
import AddSubjectModal from './AddSubjectModal';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];

const DIVISIONS = ['Division A', 'Division B', 'Division C', 'Division D'];

export default function MarksEntry({ academicYear = '2026-2027' }) {
  const [exams, setExams] = useState([]);
  const [filters, setFilters] = useState({
    std: '1st',
    div: 'Division A',
    exam_id: '',
  });

  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [marksMap, setMarksMap] = useState({});
  const [initialMarksMap, setInitialMarksMap] = useState({});

  const [loading, setLoading] = useState(false);
  const [loadingExams, setLoadingExams] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [showAddExamModal, setShowAddExamModal] = useState(false);
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);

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
        academic_year: academicYear,
      });

      const fetchedSubjects = data.subjects || [];
      const fetchedStudents = data.students || [];
      const fetchedMarks = data.marks || [];

      const newMarksMap = {};
      for (const m of fetchedMarks) {
        const key = `${m.student_id}_${m.subject_id}`;
        newMarksMap[key] = m.marks_obtained;
      }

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

  const handleScoreChange = (studentId, subjectId, rawValue) => {
    const key = `${studentId}_${subjectId}`;
    if (rawValue === '') {
      setMarksMap((prev) => ({ ...prev, [key]: '' }));
      return;
    }

    const num = parseFloat(rawValue);
    if (isNaN(num)) return;

    const sub = subjects.find((s) => s.subject_id === subjectId);
    const clamped = Math.max(0, Math.min(sub?.max_marks || 100, num));
    setMarksMap((prev) => ({ ...prev, [key]: clamped }));
  };

  const hasUnsavedChanges = useMemo(() => {
    const keys = Object.keys(marksMap);
    for (const k of keys) {
      const current = marksMap[k] === '' ? 0 : Number(marksMap[k]);
      const initial = initialMarksMap[k] === '' ? 0 : Number(initialMarksMap[k]);
      if (current !== initial) return true;
    }
    return false;
  }, [marksMap, initialMarksMap]);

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
            marks_obtained: Math.max(0, Math.min(sub.max_marks || 100, val)),
          });
        }
      }

      const response = await saveMarksGrid({
        exam_id: parseInt(filters.exam_id, 10),
        marksData,
        academic_year: academicYear,
      });

      setInitialMarksMap({ ...marksMap });
      setStatusMessage({
        type: 'success',
        text: response.message || `Successfully saved ${marksData.length} marks entries`,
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

  const handleResetMarks = () => {
    setMarksMap({ ...initialMarksMap });
    setStatusMessage({
      type: 'success',
      text: 'Marks grid reset to last saved state.',
    });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleExamCreated = (newExam) => {
    setShowAddExamModal(false);
    setStatusMessage({
      type: 'success',
      text: `Examination "${newExam.exam_name}" created successfully`,
    });
    setTimeout(() => setStatusMessage(null), 5000);

    if (newExam.std === filters.std) {
      loadExaminations(newExam.std, newExam.exam_id);
    } else {
      setFilters((p) => ({ ...p, std: newExam.std, exam_id: String(newExam.exam_id) }));
    }
  };

  const handleSubjectCreated = (newSubject) => {
    setShowAddSubjectModal(false);
    setStatusMessage({
      type: 'success',
      text: `Subject "${newSubject.subject_name}" created successfully`,
    });
    setTimeout(() => setStatusMessage(null), 5000);
    if (newSubject.std === filters.std) {
      fetchMarksGrid();
    } else {
      setFilters((p) => ({ ...p, std: newSubject.std }));
    }
  };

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

  const metricByStudentId = useMemo(() => {
    const map = {};
    for (const m of studentMetrics) {
      map[m.student_id] = m;
    }
    return map;
  }, [studentMetrics]);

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
    'border border-[#E2E8F0] rounded-lg px-3 py-2 text-[10px] sm:text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#0F172A] tracking-tight flex items-center gap-2.5">
            <GraduationCap className="w-4 h-4 text-[#044D3A]" /> Marks Entry Grid & Grading
          </h2>
          <p className="text-[10px] sm:text-xs text-[#475569] mt-0.5">
            Interactive spreadsheet editor for subject scores with real-time percentage, grade, and pass/fail calculation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={handleResetMarks}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[#F1F5F9] text-[#0F172A] font-medium text-[10px] sm:text-xs rounded-lg hover:bg-[#E2E8F0] transition-colors cursor-pointer"
              title="Discard unsaved edits"
            >
              <RotateCcw className="w-3 h-3" /> Discard
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddExamModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20 font-medium text-[10px] sm:text-xs rounded-lg hover:bg-[#044D3A] hover:text-white transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Add Exam
          </button>

          <button
            type="button"
            onClick={() => setShowAddSubjectModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20 font-medium text-[10px] sm:text-xs rounded-lg hover:bg-[#044D3A] hover:text-white transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Add Subject
          </button>

          {students.length > 0 && (
            <button
              type="button"
              onClick={handleSaveMarks}
              disabled={saving}
              className={`flex items-center gap-2 px-5 py-2.5 font-medium text-[10px] sm:text-xs rounded-lg transition-colors shadow-sm cursor-pointer ${
                hasUnsavedChanges
                  ? 'bg-[#044D3A] text-white hover:bg-[#033c2d] ring-2 ring-[#044D3A]/20'
                  : 'bg-[#044D3A] text-white hover:bg-[#033c2d]'
              } disabled:opacity-60`}
            >
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
              {saving ? 'Saving...' : 'Save All Marks'}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm flex flex-wrap gap-4 items-center">
        <div className="flex flex-col min-w-[140px]">
          <label className="text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Standard</label>
          <select
            value={filters.std}
            onChange={(e) => setFilters((p) => ({ ...p, std: e.target.value }))}
            className={selectClass}
          >
            {STANDARDS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col min-w-[140px]">
          <label className="text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Division</label>
          <select
            value={filters.div}
            onChange={(e) => setFilters((p) => ({ ...p, div: e.target.value }))}
            className={selectClass}
          >
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col w-full sm:flex-1 sm:min-w-[200px]">
          <div className="flex items-center justify-between mb-1">
            <label className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">
              Examination
            </label>
            <span className="text-[10px] text-[#475569] font-medium">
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
              className="flex items-center gap-1.5 px-3 py-2 bg-[#044D3A] text-white hover:bg-[#033c2d] transition-colors rounded-lg text-[10px] font-medium shrink-0 shadow-sm cursor-pointer"
            >
              <Plus className="w-2.5 h-2.5" />
              <span>Add Exam</span>
            </button>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`flex items-center justify-between px-4 py-3 rounded-lg text-[10px] sm:text-xs font-medium transition shadow-sm ${statusMessage.type === 'success' ? 'bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20' : 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'}`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-3 h-3 shrink-0 text-[#044D3A]" />
            ) : (
              <AlertCircle className="w-3 h-3 shrink-0 text-[#B91C1C]" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-[10px] opacity-70 hover:opacity-100 cursor-pointer font-bold ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {students.length > 0 && filters.exam_id && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border border-[#E2E8F0]/80 rounded-lg p-4 shadow-sm flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#475569] flex items-center justify-center shadow-sm">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Students</p>
              <p className="text-lg font-semibold text-[#0F172A]">{students.length}</p>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0]/80 rounded-lg p-4 shadow-sm flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#044D3A] flex items-center justify-center shadow-sm">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Class Average</p>
              <p className="text-lg font-semibold text-[#044D3A]">{classStats.avgPct.toFixed(1)}%</p>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0]/80 rounded-lg p-4 shadow-sm flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#044D3A] flex items-center justify-center shadow-sm">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Passing (≥40%)</p>
              <p className="text-lg font-semibold text-[#0F172A]">
                {classStats.passedCount}
                <span className="text-[10px] font-normal text-[#475569]"> / {students.length}</span>
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0]/80 rounded-lg p-4 shadow-sm flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center shadow-sm">
              <XCircle className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">{'Failing (<40%)'}</p>
              <p className="text-lg font-semibold text-[#B91C1C]">{classStats.failedCount}</p>
            </div>
          </div>
        </div>
      )}

      {!filters.exam_id ? (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-10 text-center space-y-3">
          <FileSpreadsheet className="w-8 h-8 text-[#94A3B8] mx-auto" />
          {exams.length === 0 ? (
            <>
              <p className="text-sm font-semibold text-[#0F172A]">
                No examinations found for {filters.std} in Session {academicYear}
              </p>
              <p className="text-[10px] text-[#475569] max-w-md mx-auto">
                Create an examination (e.g. Unit Test 1, Semester 1) to begin entering student subject scores.
              </p>
              <button
                type="button"
                onClick={() => setShowAddExamModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#044D3A] text-white text-[10px] font-medium rounded-lg hover:bg-[#033c2d] transition-colors shadow-sm cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Create Examination for {filters.std}
              </button>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-[#0F172A]">
                Please choose an examination to load class scores.
              </p>
              <p className="text-[10px] text-[#475569]">
                Select an exam from the dropdown above or click "+ Add Exam" to define a new test.
              </p>
            </>
          )}
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3 bg-white border border-[#E2E8F0] rounded-lg">
          <Loader2 className="w-6 h-6 animate-spin text-[#044D3A]" />
          <p className="text-[10px] font-semibold text-[#475569]">Loading spreadsheet grid & marks...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-10 text-center space-y-2">
          <AlertCircle className="w-6 h-6 text-[#94A3B8] mx-auto" />
          <p className="text-sm font-semibold text-[#0F172A]">
            No active students enrolled in {filters.std} – {filters.div}.
          </p>
          <p className="text-[10px] text-[#475569]">
            Switch division or add students in the Student Directory.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] shadow-sm m-2 sm:m-6 overscroll-x-contain">
            <table className="w-full text-[10px] sm:text-xs text-left border-separate border-spacing-0">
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
                <tr className="bg-[#044D3A] text-white font-medium">
                  <th className="py-3 px-3 sticky left-0 z-30 w-16 min-w-[4rem] max-w-[4rem] text-center bg-[#044D3A] text-white font-medium border-b border-[#0F172A]/20 border-r border-[#0F172A]/20">
                    Roll
                  </th>
                  <th className="py-3 px-4 sticky left-16 z-30 w-[180px] sm:w-[200px] min-w-[180px] sm:min-w-[200px] bg-[#044D3A] text-white font-medium border-b border-[#0F172A]/20 border-r border-[#0F172A]/20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.25)]">
                    Student Name
                  </th>

                  {subjects.map((sub) => (
                    <th
                      key={sub.subject_id}
                      className="py-3 px-3 text-center whitespace-nowrap min-w-[100px] bg-[#044D3A] text-white font-medium border-b border-[#0F172A]/20 border-l border-[#0F172A]/20"
                    >
                      <div className="font-medium text-[10px]">{sub.subject_name}</div>
                      <div className="text-[10px] font-normal text-[#044D3A]/80">
                        Max: {sub.max_marks || 100} • Pass: {sub.passing_marks || 35}
                      </div>
                    </th>
                  ))}

                  <th className="py-3 px-3.5 text-center bg-[#033c2d] text-white font-medium min-w-[85px] border-b border-[#0F172A]/20 border-l border-[#0F172A]/20">
                    Total
                  </th>
                  <th className="py-3 px-3.5 text-center bg-[#033c2d] text-white font-medium min-w-[80px] border-b border-[#0F172A]/20 border-l border-[#0F172A]/20">
                    %
                  </th>
                  <th className="py-3 px-3.5 text-center bg-[#033c2d] text-white font-medium min-w-[85px] border-b border-[#0F172A]/20 border-l border-[#0F172A]/20">
                    Grade
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E2E8F0] font-medium">
                {students.map((student) => {
                  const metrics = metricByStudentId[student.student_id] || {
                    totalObtained: 0,
                    totalMax: 0,
                    percentage: 0,
                    grade: 'F',
                  };

                  const isFailing = metrics.percentage < 40;

                  return (
                    <tr key={student.student_id} className="hover:bg-[#F8FAFC]/50 transition group">
                      <td className="py-2.5 px-3 text-center font-mono font-medium text-[#044D3A] sticky left-0 z-20 w-16 min-w-[4rem] max-w-[4rem] bg-white group-hover:bg-[#F8FAFC] border-b border-[#E2E8F0] border-r border-[#E2E8F0]">
                        #{student.roll_no}
                      </td>

                      <td className="py-2.5 px-4 font-medium text-[#0F172A] sticky left-16 z-20 w-[180px] sm:w-[200px] min-w-[180px] sm:min-w-[200px] max-w-[220px] sm:max-w-none whitespace-nowrap bg-white group-hover:bg-[#F8FAFC] border-b border-[#E2E8F0] border-r border-[#E2E8F0] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                        <div className="truncate">{student.student_name}</div>
                        <div className="text-[10px] font-mono text-[#475569] font-normal">
                          GR: {student.gr_no}
                        </div>
                      </td>

                      {subjects.map((sub) => {
                        const key = `${student.student_id}_${sub.subject_id}`;
                        const currentVal = marksMap[key] !== undefined ? marksMap[key] : '';
                        const numericVal = currentVal === '' ? 0 : Number(currentVal);
                        const isSubBelowPass = numericVal < (sub.passing_marks || 35);

                        return (
                          <td
                            key={sub.subject_id}
                            className="py-2 px-2 text-center border-b border-[#E2E8F0] border-l border-[#E2E8F0] bg-white group-hover:bg-[#F8FAFC]/50"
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
                              className={`w-16 text-center rounded-lg px-2 py-1.5 text-[10px] font-mono font-medium border transition-colors focus:outline-none focus:ring-2 focus:ring-[#044D3A] ${
                                isSubBelowPass
                                  ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
                                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#044D3A]'
                              }`}
                              placeholder="0"
                            />
                          </td>
                        );
                      })}

                      <td className="py-2.5 px-3.5 text-center font-mono font-semibold text-[#0F172A] bg-[#F8FAFC]/50 border-b border-[#E2E8F0] border-l border-[#E2E8F0]/80">
                        <span>{metrics.totalObtained}</span>
                        <span className="text-[10px] text-[#475569] block font-normal">/{metrics.totalMax}</span>
                      </td>

                      <td
                        className={`py-2.5 px-3.5 text-center font-mono font-semibold bg-[#F8FAFC]/50 border-b border-[#E2E8F0] border-l border-[#E2E8F0]/80 ${isFailing ? 'text-[#B91C1C] font-black' : 'text-[#044D3A] font-medium'}`}
                      >
                        {metrics.percentage.toFixed(1)}%
                      </td>

                      <td className="py-2.5 px-3.5 text-center bg-[#F8FAFC]/50 border-b border-[#E2E8F0] border-l border-[#E2E8F0]/80">
                        {metrics.grade === 'F' ? (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-[10px] font-black bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] shadow-sm">
                            F
                          </span>
                        ) : metrics.grade === 'A+' ? (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-[10px] font-black bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20">
                            A+
                          </span>
                        ) : metrics.grade === 'A' ? (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-[10px] font-medium bg-[#F0FDFA] text-[#0F766E] border border-[#0F766E]/20">
                            A
                          </span>
                        ) : metrics.grade === 'B' ? (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-[10px] font-medium bg-[#EFF6FF] text-[#155E75] border border-[#155E75]/20">
                            B
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-[10px] font-medium bg-[#FFFBEB] text-[#92400e] border border-[#FCD34D]/20">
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

          <div className="p-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-[10px] text-[#475569] font-medium">
              Scores are validated between 0 and 100 with real-time percentage and grade calculations.
              Click "Save All Marks" to commit changes.
            </span>

            <div className="flex items-center gap-2">
              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={handleResetMarks}
                  className="px-4 py-2 bg-[#F1F5F9] text-[#0F172A] font-medium text-[10px] rounded-lg hover:bg-[#E2E8F0] transition-colors cursor-pointer"
                >
                  Discard Changes
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveMarks}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 bg-[#044D3A] text-white font-medium text-[10px] sm:text-xs rounded-lg hover:bg-[#033c2d] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-3 h-3 animate-spin" />}
                {saving ? 'Saving Marks...' : 'Save All Marks'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddExamModal && (
        <AddExamModal
          defaultStd={filters.std}
          academicYear={academicYear}
          onClose={() => setShowAddExamModal(false)}
          onSuccess={handleExamCreated}
        />
      )}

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
