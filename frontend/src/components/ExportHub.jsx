import { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  Loader2,
  CreditCard,
  GraduationCap,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { getExams, downloadIdCards, downloadResults } from '../api';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];
const DIVISIONS = ['A', 'B', 'C', 'D'];

export default function ExportHub({ academicYear = '2026-2027' }) {
  const [exams, setExams] = useState([]);
  const [downloading, setDownloading] = useState({ idCards: false, results: false });
  const [message, setMessage] = useState(null);

  const [idFilters, setIdFilters] = useState({ std: '', division: '' });
  const [resFilters, setResFilters] = useState({ std: '', division: '', exam_id: '' });

  useEffect(() => {
    getExams({ academic_year: academicYear, std: resFilters.std || undefined })
      .then(setExams)
      .catch((err) => {
        console.error(err);
        if (err.response?.status === 403) {
          setMessage({ type: 'error', text: 'Access denied: Insufficient permissions to load examinations.' });
        }
      });
  }, [academicYear, resFilters.std]);

  const handleIdCardsDownload = async () => {
    setDownloading((p) => ({ ...p, idCards: true }));
    setMessage(null);
    try {
      await downloadIdCards({
        academic_year: academicYear,
        std: idFilters.std || undefined,
        division: idFilters.division || undefined,
      });
      setMessage({ type: 'success', text: 'ID Cards Excel workbook downloaded.' });
      setTimeout(() => setMessage(null), 5000);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.status === 403
          ? 'Access denied: Insufficient permissions to download ID Cards.'
          : 'Failed to generate ID Cards Excel.',
      });
    } finally {
      setDownloading((p) => ({ ...p, idCards: false }));
    }
  };

  const handleResultsDownload = async () => {
    if (!resFilters.exam_id) {
      setMessage({ type: 'error', text: 'Please select an examination to export results.' });
      return;
    }
    setDownloading((p) => ({ ...p, results: true }));
    setMessage(null);
    try {
      await downloadResults({
        academic_year: academicYear,
        exam_id: resFilters.exam_id,
        std: resFilters.std || undefined,
        division: resFilters.division || undefined,
      });
      setMessage({ type: 'success', text: 'Examination Results spreadsheet downloaded.' });
      setTimeout(() => setMessage(null), 5000);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.status === 403
          ? 'Access denied: Insufficient permissions to download examination results.'
          : 'Failed to generate Examination Results spreadsheet.',
      });
    } finally {
      setDownloading((p) => ({ ...p, results: false }));
    }
  };

  const selectClass =
    'border border-[#E2E8F0] rounded-lg px-3 py-2 text-[10px] sm:text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#0F172A] tracking-tight flex items-center gap-2.5">
          <CreditCard className="w-4 h-4 text-[#044D3A]" /> Export Hub & Data Center
        </h2>
        <p className="text-[10px] sm:text-xs text-[#475569] mt-0.5">
          Stream production-ready, styled Microsoft Excel (.xlsx) workbooks for student identity cards and examination tabulations.
        </p>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-lg text-[10px] font-medium transition ${message.type === 'success' ? 'bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20' : 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'}`}
        >
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] text-[#044D3A] flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#0F172A]">Student ID Cards Master</h3>
                  <p className="text-[10px] text-[#475569]">Official identity card tabulation</p>
                </div>
              </div>
              <span className="text-[10px] font-medium text-[#044D3A] bg-[#ECFDF5] px-2.5 py-1 rounded-full border border-[#044D3A]/20">
                ExcelJS Styled
              </span>
            </div>

            <p className="text-[10px] text-[#475569] leading-relaxed bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">
              Streams a formatted .xlsx file containing <strong>GR_NO, STUDENT_NAME, STD, DIVISION, ROLL_NO, DOB, BLOOD_GROUP, CONTACT_NO, ADDRESS</strong>, and <strong>PHOTO_FILENAME</strong> with Deep Forest Green header formatting.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="flex flex-col">
                <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">
                  Select Standard
                </label>
                <select
                  value={idFilters.std}
                  onChange={(e) => setIdFilters((p) => ({ ...p, std: e.target.value }))}
                  className={selectClass}
                >
                  <option value="">All Standards (Jr. KG - 10th)</option>
                  {STANDARDS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">
                  Select Division
                </label>
                <select
                  value={idFilters.division}
                  onChange={(e) => setIdFilters((p) => ({ ...p, division: e.target.value }))}
                  className={selectClass}
                >
                  <option value="">All Divisions (A - D)</option>
                  {DIVISIONS.map((d) => (
                    <option key={d} value={d}>Division {d}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button
            onClick={handleIdCardsDownload}
            disabled={downloading.idCards}
            className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-[#044D3A] text-white font-medium text-xs sm:text-sm rounded-lg hover:bg-[#033c2d] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {downloading.idCards ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" /> Generating ID Cards Workbook...
              </>
            ) : (
              <>
                <Download className="w-3 h-3" /> Download ID Cards (.xlsx)
              </>
            )}
          </button>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] text-[#044D3A] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#0F172A]">Exam Results Tabulation</h3>
                  <p className="text-[10px] text-[#475569]">Grading sheets & percentage summaries</p>
                </div>
              </div>
              <span className="text-[10px] font-medium text-[#044D3A] bg-[#ECFDF5] px-2.5 py-1 rounded-full border border-[#044D3A]/20">
                Formula Tabulated
              </span>
            </div>

            <p className="text-[10px] text-[#475569] leading-relaxed bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">
              Streams dynamic columns per subject taught in the selected standard with calculated <strong>TOTAL, MAX_MARKS, PERCENTAGE</strong>, and <strong>GRADE (A1 - F)</strong> columns.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="flex flex-col">
                <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">
                  Standard
                </label>
                <select
                  value={resFilters.std}
                  onChange={(e) => setResFilters((p) => ({ ...p, std: e.target.value, exam_id: '' }))}
                  className={selectClass}
                >
                  <option value="">All Standards</option>
                  {STANDARDS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">
                  Division
                </label>
                <select
                  value={resFilters.division}
                  onChange={(e) => setResFilters((p) => ({ ...p, division: e.target.value }))}
                  className={selectClass}
                >
                  <option value="">All Divisions</option>
                  {DIVISIONS.map((d) => (
                    <option key={d} value={d}>Division {d}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">
                  Examination *
                </label>
                <select
                  value={resFilters.exam_id}
                  onChange={(e) => setResFilters((p) => ({ ...p, exam_id: e.target.value }))}
                  className={selectClass}
                >
                  <option value="">Select Exam</option>
                  {exams.map((ex) => (
                    <option key={ex.exam_id} value={ex.exam_id}>
                      {ex.exam_name} ({ex.std})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button
            onClick={handleResultsDownload}
            disabled={downloading.results}
            className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-[#0F172A] text-white font-medium text-xs sm:text-sm rounded-lg hover:bg-[#1E293B] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {downloading.results ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" /> Generating Result Tabulation...
              </>
            ) : (
              <>
                <Download className="w-3 h-3" /> Download Results (.xlsx)
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
