import { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  Loader2,
  CreditCard,
  GraduationCap,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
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
  const [message, setMessage] = useState('');

  // ID Cards export filters
  const [idFilters, setIdFilters] = useState({ std: '', division: '' });
  // Results export filters
  const [resFilters, setResFilters] = useState({ std: '', division: '', exam_id: '' });

  useEffect(() => {
    getExams({ academic_year: academicYear, std: resFilters.std || undefined })
      .then(setExams)
      .catch(console.error);
  }, [academicYear, resFilters.std]);

  const handleIdCardsDownload = async () => {
    setDownloading((p) => ({ ...p, idCards: true }));
    setMessage('');
    try {
      await downloadIdCards({
        academic_year: academicYear,
        std: idFilters.std || undefined,
        division: idFilters.division || undefined,
      });
      setMessage('ID Cards Excel workbook generated and downloaded successfully!');
      setTimeout(() => setMessage(''), 5000);
    } catch {
      setMessage('Failed to generate ID Cards Excel.');
    } finally {
      setDownloading((p) => ({ ...p, idCards: false }));
    }
  };

  const handleResultsDownload = async () => {
    if (!resFilters.exam_id) {
      setMessage('Please select an examination to export results.');
      return;
    }
    setDownloading((p) => ({ ...p, results: true }));
    setMessage('');
    try {
      await downloadResults({
        academic_year: academicYear,
        exam_id: resFilters.exam_id,
        std: resFilters.std || undefined,
        division: resFilters.division || undefined,
      });
      setMessage('Examination Results spreadsheet generated and downloaded successfully!');
      setTimeout(() => setMessage(''), 5000);
    } catch {
      setMessage('Failed to generate Examination Results spreadsheet.');
    } finally {
      setDownloading((p) => ({ ...p, results: false }));
    }
  };

  const selectClass =
    'border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer';

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-[#1E293B] tracking-tight flex items-center gap-2.5">
          <CreditCard className="w-6 h-6 text-[#044D3A]" /> Export Hub & Data Center
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Stream production-ready, styled Microsoft Excel (.xlsx) workbooks for student identity cards and examination tabulations.
        </p>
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

      {/* ─────────────────────────────────────────────────────────────
          EXPORT CARDS: ID CARDS & RESULTS TABULATION
      ─────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Student Identity Cards Export Card */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF8F4] text-[#044D3A] flex items-center justify-center shrink-0">
                  <CreditCard className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#1E293B]">Student ID Cards Master</h3>
                  <p className="text-xs text-slate-500">Official identity card tabulation</p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#044D3A] bg-[#EAF8F4] px-2.5 py-1 rounded-full border border-[#044D3A]/20">
                ExcelJS Styled
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
              Streams a formatted .xlsx file containing <strong>GR_NO, STUDENT_NAME, STD, DIVISION, ROLL_NO, DOB, BLOOD_GROUP, CONTACT_NO, ADDRESS</strong>, and <strong>PHOTO_FILENAME</strong> with Deep Forest Green header formatting.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="flex flex-col">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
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
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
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
            className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-[#044D3A] text-white font-bold rounded-2xl hover:bg-[#06634c] transition shadow-xs disabled:opacity-60 cursor-pointer text-xs sm:text-sm"
          >
            {downloading.idCards ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Generating ID Cards Workbook...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" /> Download ID Cards (.xlsx)
              </>
            )}
          </button>
        </div>

        {/* 2. Examination Results Export Card */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#1E293B]">Exam Results Tabulation</h3>
                  <p className="text-xs text-slate-500">Grading sheets & percentage summaries</p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                Formula Tabulated
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
              Streams dynamic columns per subject taught in the selected standard with calculated <strong>TOTAL, MAX_MARKS, PERCENTAGE</strong>, and <strong>GRADE (A1 - F)</strong> columns.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="flex flex-col">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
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
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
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
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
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
            className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-[#1E293B] text-white font-bold rounded-2xl hover:bg-slate-800 transition shadow-xs disabled:opacity-60 cursor-pointer text-xs sm:text-sm"
          >
            {downloading.results ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Generating Result Tabulation...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" /> Download Results (.xlsx)
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
