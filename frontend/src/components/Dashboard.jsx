import { useEffect, useState } from 'react';
import {
  Users,
  Building2,
  CreditCard,
  ShieldCheck,
  Download,
  Plus,
  Loader2,
  FileSpreadsheet,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Wallet,
} from 'lucide-react';
import { getStudentStats, getRecentStudents, downloadIdCards, downloadResults, getExams } from '../api';

export default function Dashboard({ academicYear = '2026-2027', onNavigate = () => {} }) {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalClasses: 0,
    totalEncrypted: 0,
    complianceRate: 100,
  });
  const [recentStudents, setRecentStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(false);
  const [downloadingResults, setDownloadingResults] = useState(false);
  const [downloadMessage, setDownloadMessage] = useState('');
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setFetchError('');

    Promise.all([
      getStudentStats(academicYear),
      getRecentStudents(academicYear),
    ])
      .then(([statsData, recentData]) => {
        if (!isMounted) return;
        setStats(statsData || { totalStudents: 0, totalClasses: 0, totalEncrypted: 0, complianceRate: 100 });
        setRecentStudents(recentData || []);
      })
      .catch((err) => {
        console.error('Failed to load dashboard data:', err);
        if (isMounted) setFetchError('Failed to load dashboard metrics. Please check network connection and retry.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [academicYear]);

  // Quick Action 1: Direct 1-Click ID Cards Excel Download
  const handleQuickDownloadIdCards = async () => {
    setDownloadingId(true);
    setDownloadMessage('');
    try {
      await downloadIdCards({ academic_year: academicYear });
      setDownloadMessage('ID Cards Excel successfully downloaded!');
      setTimeout(() => setDownloadMessage(''), 4000);
    } catch (err) {
      console.error(err);
      setDownloadMessage('Failed to download ID Cards Excel.');
    } finally {
      setDownloadingId(false);
    }
  };

  // Quick Action 2: Direct 1-Click Results Download (first available exam)
  const handleQuickDownloadResults = async () => {
    setDownloadingResults(true);
    setDownloadMessage('');
    try {
      const exams = await getExams({ academic_year: academicYear });
      const examId = exams.length > 0 ? exams[0].exam_id : 1;
      await downloadResults({
        academic_year: academicYear,
        exam_id: examId,
        std: exams.length > 0 ? exams[0].std : '1st',
      });
      setDownloadMessage('Examination results Excel successfully downloaded!');
      setTimeout(() => setDownloadMessage(''), 4000);
    } catch (err) {
      console.error(err);
      setDownloadMessage('Failed to download results Excel.');
    } finally {
      setDownloadingResults(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <Loader2 className="w-10 h-10 animate-spin text-[#044D3A]" />
        <p className="text-sm font-medium text-slate-500">Loading school dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#044D3A] via-[#06634c] to-[#044D3A] text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 backdrop-blur-xs text-emerald-100">
            <Sparkles className="w-3.5 h-3.5 text-emerald-300" /> Academic Session {academicYear}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            H.M.Y. Matru English School Overview
          </h2>
          <p className="text-emerald-100/90 text-sm max-w-xl">
            Managing admissions, Aadhaar encrypted records, class divisions, and standardized examination grading from Jr. KG to 10th grade.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => onNavigate('fees')}
            className="flex items-center gap-2 px-4 py-2.5 bg-white text-[#044D3A] font-bold text-xs sm:text-sm rounded-xl hover:bg-emerald-50 transition-all duration-200 shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-white/50 cursor-pointer"
          >
            <Wallet className="w-4 h-4" /> Fees & Collections
          </button>
          <button
            onClick={() => onNavigate('students')}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm rounded-xl transition-all duration-200 border border-white/20 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-white/50 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Admission
          </button>
          <button
            onClick={() => onNavigate('exports')}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm rounded-xl transition-all duration-200 border border-white/20 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-white/50 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Center
          </button>
        </div>
      </div>

      {fetchError && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium bg-red-50 text-red-700 border border-red-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {downloadMessage && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition ${
            downloadMessage.includes('success')
              ? 'bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {downloadMessage}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          1. STAT COUNTER CARDS
      ─────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Active Students */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all duration-200">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Enrolled Students
              </p>
              <h3 className="text-3xl font-extrabold text-[#1E293B] mt-1.5">
                {stats.totalStudents}
              </h3>
              <p className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                <span>●</span> All standards Jr. KG – 10th
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#EAF8F4] flex items-center justify-center text-[#044D3A] shadow-xs">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Total Classes */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all duration-200">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Standards & Classes
              </p>
              <h3 className="text-3xl font-extrabold text-[#1E293B] mt-1.5">
                {stats.totalClasses}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium mt-1">
                Divisions A, B, C, D configured
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 shadow-xs">
              <Building2 className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* ID Cards Ready */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all duration-200">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                ID Cards Ready for Print
              </p>
              <h3 className="text-3xl font-extrabold text-[#1E293B] mt-1.5">
                {stats.totalStudents}
              </h3>
              <p className="text-[11px] text-blue-600 font-semibold mt-1">
                Formatted with photo filenames
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 shadow-xs">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Aadhaar Security Compliance */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all duration-200">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Aadhaar Data Compliance
              </p>
              <h3 className="text-3xl font-extrabold text-[#044D3A] mt-1.5">
                {stats.complianceRate}%
              </h3>
              <p className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> AES-256-CBC Encrypted
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-[#044D3A] shadow-xs">
              <ShieldCheck className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. QUICK ACTION TRIGGERS (DIRECT EXCEL DOWNLOADS)
      ─────────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Download className="w-5 h-5 text-[#044D3A]" /> Direct Quick Export Actions
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Stream structured and styled Excel (.xlsx) files directly from the backend API.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#044D3A] bg-[#EAF8F4] px-3 py-1 rounded-full border border-[#044D3A]/20">
            ExcelJS Format
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {/* Action 1: ID Cards */}
          <div className="border border-slate-200 rounded-2xl p-4.5 bg-gradient-to-br from-white to-slate-50/50 flex flex-col justify-between space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EAF8F4] text-[#044D3A] flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#1E293B]">Export ID Cards (.xlsx)</h4>
                <p className="text-xs text-slate-500">
                  Full student identity master data with formatted headers & photos.
                </p>
              </div>
            </div>
            <button
              onClick={handleQuickDownloadIdCards}
              disabled={downloadingId}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 bg-[#044D3A] text-white text-xs font-bold rounded-xl hover:bg-[#033c2d] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {downloadingId ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Generating Workbook...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Download ID Cards Excel
                </>
              )}
            </button>
          </div>

          {/* Action 2: Results Tabulation */}
          <div className="border border-slate-200 rounded-2xl p-4.5 bg-gradient-to-br from-white to-slate-50/50 flex flex-col justify-between space-y-3 hover:shadow-sm transition-all duration-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 shadow-xs">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#1E293B]">Export Exam Results (.xlsx)</h4>
                <p className="text-xs text-slate-500">
                  Tabulated marks, percentages, grades, and pass/fail summary.
                </p>
              </div>
            </div>
            <button
              onClick={handleQuickDownloadResults}
              disabled={downloadingResults}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 bg-[#1E293B] text-white text-xs font-bold rounded-xl hover:bg-slate-800 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-slate-700 transition-all duration-200 shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {downloadingResults ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Generating Tabulation...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Download Results Excel
                </>
              )}
            </button>
          </div>

          {/* Action 3: New Admission trigger */}
          <div className="border border-dashed border-[#044D3A]/40 rounded-2xl p-4.5 bg-[#EAF8F4]/40 flex flex-col justify-between space-y-3 hover:shadow-sm transition-all duration-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#044D3A] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#044D3A]">Register New Student</h4>
                <p className="text-xs text-slate-600">
                  Enrolls student with automated Aadhaar AES-256 binary encryption.
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('students')}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 bg-white border border-[#044D3A]/30 text-[#044D3A] text-xs font-bold rounded-xl hover:bg-white hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 shadow-2xs cursor-pointer"
            >
              Open Student Directory <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. RECENTLY ENROLLED STUDENTS TABLE
      ─────────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#044D3A]" /> Recently Enrolled Students
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest admissions enrolled in academic year {academicYear} with verified encryption tags.
            </p>
          </div>
          <button
            onClick={() => onNavigate('students')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#044D3A] hover:text-[#06634c] transition cursor-pointer"
          >
            View Full Directory <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentStudents.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-500">
              No students enrolled yet for {academicYear}.
            </p>
            <button
              onClick={() => onNavigate('students')}
              className="text-xs font-bold text-[#044D3A] hover:underline cursor-pointer"
            >
              + Add First Student
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm m-4 sm:m-6 mt-0">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200/80">
                  <th className="py-3.5 px-4 sm:px-6 min-w-[190px] sm:min-w-[220px]">Student Details</th>
                  <th className="py-3.5 px-4">Standard & Div</th>
                  <th className="py-3.5 px-4">Roll No</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Identity Security</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {recentStudents.map((st) => {
                  const initials = `${st.student_name?.charAt(0) || 'S'}${st.student_name?.split(' ')[1]?.charAt(0) || ''}`;
                  return (
                    <tr key={st.student_id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 sm:px-6 min-w-[190px] sm:min-w-[220px]">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#EAF8F4] text-[#044D3A] font-bold flex items-center justify-center text-xs shrink-0 border border-[#044D3A]/20">
                            {initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-[#1E293B] leading-snug break-words whitespace-normal" title={st.student_name}>
                              {st.student_name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                              GR: {st.gr_no}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800">
                          {st.std} – Div {st.division}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-700 whitespace-nowrap">
                        #{st.roll_no}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono text-xs whitespace-nowrap">
                        {st.contact_no}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20">
                          <ShieldCheck className="w-3.5 h-3.5" /> {st.identity_status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          Active
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
