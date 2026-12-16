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
  CheckCircle2,
  AlertCircle,
  Calendar,
  Wallet,
} from 'lucide-react';
import { getStudentStats, getRecentStudents, downloadIdCards, downloadResults, getExams } from '../api';

export default function Dashboard({ academicYear = '2026-2027', onNavigate = () => {}, currentUser = null }) {
  const role = currentUser?.role;
  const canStudents = role === 'admin' || role === 'staff';
  const canFees = role === 'admin' || role === 'accountant';
  const canExports = role === 'admin' || role === 'staff';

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
  const [downloadMessage, setDownloadMessage] = useState(null);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setFetchError('');

    Promise.all([
      getStudentStats(academicYear),
      canStudents ? getRecentStudents(academicYear) : Promise.resolve([]),
    ])
      .then(([statsData, recentData]) => {
        if (!isMounted) return;
        setStats(statsData || { totalStudents: 0, totalClasses: 0, totalEncrypted: 0, complianceRate: 100 });
        setRecentStudents(recentData || []);
      })
      .catch((err) => {
        console.error('Failed to load dashboard data:', err);
        if (isMounted) setFetchError('Failed to load dashboard metrics. Please check your connection and retry.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [academicYear, canStudents]);

  const handleQuickDownloadIdCards = async () => {
    setDownloadingId(true);
    setDownloadMessage(null);
    try {
      await downloadIdCards({ academic_year: academicYear });
      setDownloadMessage({ type: 'success', text: 'ID Cards Excel downloaded successfully.' });
      setTimeout(() => setDownloadMessage(null), 4000);
    } catch (err) {
      console.error(err);
      setDownloadMessage({
        type: 'error',
        text: err.response?.status === 403
          ? 'Access denied: Insufficient permissions to export ID Cards.'
          : 'Failed to download ID Cards Excel.',
      });
    } finally {
      setDownloadingId(false);
    }
  };

  const handleQuickDownloadResults = async () => {
    setDownloadingResults(true);
    setDownloadMessage(null);
    try {
      const exams = await getExams({ academic_year: academicYear });
      const examId = exams.length > 0 ? exams[0].exam_id : 1;
      await downloadResults({
        academic_year: academicYear,
        exam_id: examId,
        std: exams.length > 0 ? exams[0].std : '1st',
      });
      setDownloadMessage({ type: 'success', text: 'Examination results downloaded successfully.' });
      setTimeout(() => setDownloadMessage(null), 4000);
    } catch (err) {
      console.error(err);
      setDownloadMessage({
        type: 'error',
        text: err.response?.status === 403
          ? 'Access denied: Insufficient permissions to export examination results.'
          : 'Failed to download results Excel.',
      });
    } finally {
      setDownloadingResults(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-3">
        <Loader2 className="w-5 h-5 animate-spin text-[#044D3A]" />
        <p className="text-[10px] font-medium text-[#475569]">Loading school dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#044D3A] text-white rounded-xl p-5 sm:p-6 shadow-sm">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-medium bg-white/15">
            Academic Session {academicYear}
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
            H.M.Y. Matru English School Overview
          </h2>
          <p className="text-white/90 text-xs max-w-xl">
            Managing admissions, Aadhaar encrypted records, class divisions, and standardized examination grading from Jr. KG to 10th grade.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canFees && (
            <button
              onClick={() => onNavigate('fees')}
              className="flex items-center gap-2 px-4 py-2.5 bg-white text-[#044D3A] font-medium text-xs sm:text-sm rounded-lg hover:bg-[#F8FAFC] transition-colors focus:outline-none focus:ring-2 focus:ring-white/50 cursor-pointer"
            >
              <Wallet className="w-3 h-3" /> Fees & Collections
            </button>
          )}
          {canStudents && (
            <button
              onClick={() => onNavigate('students')}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-medium text-xs sm:text-sm rounded-lg border border-white/20 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-white/50 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Admission
            </button>
          )}
          {canExports && (
            <button
              onClick={() => onNavigate('exports')}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-medium text-xs sm:text-sm rounded-lg border border-white/20 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-white/50 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3 h-3" /> Export Center
            </button>
          )}
        </div>
      </div>

      {fetchError && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg text-[10px] font-medium bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {downloadMessage && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-lg text-[10px] font-medium transition ${downloadMessage.type === 'success' ? 'bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20' : 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'}`}
        >
          {downloadMessage.type === 'success' ? (
            <CheckCircle2 className="w-3 h-3 shrink-0" />
          ) : (
            <AlertCircle className="w-3 h-3 shrink-0" />
          )}
          <span>{downloadMessage.text}</span>
        </div>
      )}

      {/* Stat Counter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Active Enrolled Students</p>
              <h3 className="text-xl sm:text-2xl font-semibold text-[#0F172A] mt-1">{stats.totalStudents}</h3>
              <p className="text-[10px] text-[#475569] font-medium mt-1.5 flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-[#044D3A]"></span> All standards Jr. KG – 10th
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] flex items-center justify-center text-[#044D3A]">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Active Standards & Classes</p>
              <h3 className="text-xl sm:text-2xl font-semibold text-[#0F172A] mt-1">{stats.totalClasses}</h3>
              <p className="text-[10px] text-[#475569] font-medium mt-1">Divisions A, B, C, D configured</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] flex items-center justify-center text-[#475569]">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">ID Cards Ready for Print</p>
              <h3 className="text-xl sm:text-2xl font-semibold text-[#0F172A] mt-1">{stats.totalStudents}</h3>
              <p className="text-[10px] text-[#044D3A] font-medium mt-1">Formatted with photo filenames</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] flex items-center justify-center text-[#475569]">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Aadhaar Data Compliance</p>
              <h3 className="text-xl sm:text-2xl font-semibold text-[#044D3A] mt-1">{stats.complianceRate}%</h3>
              <p className="text-[10px] text-[#044D3A] font-medium mt-1 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> AES-256-CBC Encrypted
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] flex items-center justify-center text-[#044D3A]">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Triggers (Admin / Principal only) */}
      {(canExports || canStudents) && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div>
              <h3 className="text-xs font-semibold text-[#0F172A] flex items-center gap-2">
                <Download className="w-3 h-3 text-[#044D3A]" /> Direct Quick Export Actions
              </h3>
              <p className="text-[10px] text-[#475569] mt-0.5">
                Stream structured and styled Excel (.xlsx) files directly from the backend API.
              </p>
            </div>
            <span className="text-[10px] font-medium text-[#044D3A] bg-[#ECFDF5] px-3 py-1 rounded-full border border-[#044D3A]/20">
              ExcelJS Format
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {canExports && (
              <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]/50 flex flex-col justify-between space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#044D3A] flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#0F172A]">Export ID Cards (.xlsx)</h4>
                    <p className="text-[10px] text-[#475569]">
                      Full student identity master data with formatted headers & photos.
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleQuickDownloadIdCards}
                  disabled={downloadingId}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-[#044D3A] text-white text-[10px] font-semibold rounded-lg hover:bg-[#033c2d] focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {downloadingId ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" /> Generating Workbook...
                    </>
                  ) : (
                    <>
                      <Download className="w-3 h-3" /> Download ID Cards Excel
                    </>
                  )}
                </button>
              </div>
            )}

            {canExports && (
              <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]/50 flex flex-col justify-between space-y-3 hover:shadow-sm transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#044D3A] flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#0F172A]">Export Exam Results (.xlsx)</h4>
                    <p className="text-[10px] text-[#475569]">
                      Tabulated marks, percentages, grades, and pass/fail summary.
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleQuickDownloadResults}
                  disabled={downloadingResults}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-[#0F172A] text-white text-[10px] font-semibold rounded-lg hover:bg-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#0F172A] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {downloadingResults ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" /> Generating Tabulation...
                    </>
                  ) : (
                    <>
                      <Download className="w-3 h-3" /> Download Results Excel
                    </>
                  )}
                </button>
              </div>
            )}

            {canStudents && (
              <div className="border border-[#E2E8F0] dashed rounded-lg p-4 bg-[#ECFDF5]/40 flex flex-col justify-between space-y-3 hover:shadow-sm transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#044D3A] text-white flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#044D3A]">Register New Student</h4>
                    <p className="text-[10px] text-[#475569]">
                      Enrolls student with automated Aadhaar AES-256 binary encryption.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('students')}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-white border border-[#044D3A]/30 text-[#044D3A] text-[10px] font-semibold rounded-lg hover:bg-white hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-colors cursor-pointer"
                >
                  Open Student Directory <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recently Enrolled Students Table — names are restricted to student-data roles */}
      {canStudents && (
      <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-semibold text-[#0F172A] flex items-center gap-2">
              <Users className="w-3 h-3 text-[#044D3A]" /> Recently Enrolled Students
            </h3>
            <p className="text-[10px] text-[#475569] mt-0.5">
              Latest admissions enrolled in academic year {academicYear} with verified encryption tags.
            </p>
          </div>
          {canStudents && (
            <button
              onClick={() => onNavigate('students')}
              className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#044D3A] hover:text-[#033c2d] transition-colors cursor-pointer"
            >
              View Full Directory <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {recentStudents.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-[#94A3B8] mx-auto" />
            <p className="text-sm font-medium text-[#475569]">
              No students enrolled yet for {academicYear}.
            </p>
            {canStudents && (
              <button
                onClick={() => onNavigate('students')}
                className="text-[10px] font-medium text-[#044D3A] hover:underline cursor-pointer"
              >
                + Add First Student
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] shadow-sm m-3 sm:m-5 mt-0">
            <table className="w-full text-left text-[10px] sm:text-xs">
              <thead>
                <tr className="bg-[#F8FAFC]/50 text-[#475569] font-medium border-b border-[#E2E8F0]">
                  <th className="py-3 px-4 sm:px-6 min-w-[190px] sm:min-w-[220px]">Student Details</th>
                  <th className="py-3 px-4">Standard & Div</th>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Identity Security</th>
                  <th className="py-3 px-4 sm:px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] font-medium">
                {recentStudents.map((st) => {
                  const initials = `${st.student_name?.charAt(0) || 'S'}${st.student_name?.split(' ')[1]?.charAt(0) || ''}`;
                  return (
                    <tr key={st.student_id} className="hover:bg-[#F8FAFC]/50 transition-colors">
                      <td className="py-3 px-4 sm:px-6 min-w-[190px] sm:min-w-[220px]">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#ECFDF5] text-[#044D3A] font-medium flex items-center justify-center text-[10px] shrink-0 border border-[#044D3A]/20">
                            {initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-[#0F172A] leading-snug break-words whitespace-normal" title={st.student_name}>
                              {st.student_name}
                            </div>
                            <div className="text-[10px] font-mono text-[#475569] mt-0.5">
                              GR: {st.gr_no}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#F1F5F9] text-[#0F172A]">
                          {st.std} – Div {st.division}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-[#475569] whitespace-nowrap">
                        #{st.roll_no}
                      </td>
                      <td className="py-3 px-4 text-[#475569] font-mono text-[10px] whitespace-nowrap">
                        {st.contact_no}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20">
                          <ShieldCheck className="w-3 h-3" /> {st.identity_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 sm:px-6 text-right whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#ECFDF5] text-[#044D3A]">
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
      )}
    </div>
  );
}
