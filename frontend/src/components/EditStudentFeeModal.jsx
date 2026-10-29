import { useState, useMemo } from 'react';
import {
  X,
  Loader2,
  RotateCcw,
  Save,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  User,
  GraduationCap,
  Sparkles,
  Receipt,
  Tag,
  CreditCard,
} from 'lucide-react';
import { updateStudentFeeLedger } from '../api';

const INSTALLMENT_CONFIG = [
  { key: 'june',      label: 'June',      subtext: 'M1 – Academic year start' },
  { key: 'july',      label: 'July',      subtext: 'M2 – Monthly installment' },
  { key: 'august',    label: 'August',    subtext: 'M3 – Monthly installment' },
  { key: 'september', label: 'September', subtext: 'M4 – Monthly installment' },
  { key: 'october',   label: 'October',   subtext: 'M5 – Monthly installment' },
  { key: 'november',  label: 'November',  subtext: 'M6 – Monthly installment' },
  { key: 'december',  label: 'December',  subtext: 'M7 – Monthly installment' },
  { key: 'january',   label: 'January',   subtext: 'M8 – Monthly installment' },
  { key: 'february',  label: 'February',  subtext: 'M9 – Monthly installment' },
  { key: 'march',     label: 'March',     subtext: 'M10 – Monthly installment' },
  { key: 'april',     label: 'April',     subtext: 'M11 – Monthly installment' },
  { key: 'may',       label: 'May',       subtext: 'M12 – Term end session' },
];

export default function EditStudentFeeModal({
  student,
  academicYear = '2026-2027',
  classFeeStructure,
  onClose,
  onSuccess,
}) {
  const [installments, setInstallments] = useState({
    june:      student?.june      ?? 0,
    july:      student?.july      ?? 0,
    august:    student?.august    ?? 0,
    september: student?.september ?? 0,
    october:   student?.october   ?? 0,
    november:  student?.november  ?? 0,
    december:  student?.december  ?? 0,
    january:   student?.january   ?? 0,
    february:  student?.february  ?? 0,
    march:     student?.march     ?? 0,
    april:     student?.april     ?? 0,
    may:       student?.may       ?? 0,
  });

  const [compensation, setCompensation] = useState(student?.compensation ?? 0);
  const [paidAmount, setPaidAmount] = useState(student?.paid_amount ?? 0);
  const [remarks, setRemarks] = useState(student?.remarks || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [resetNotice, setResetNotice] = useState(false);

  // Helper to parse numbers safely
  const parseVal = (val) => {
    const num = parseFloat(val);
    return Number.isNaN(num) ? 0 : Math.max(0, num);
  };

  // Live recalculation of totals
  const liveTotals = useMemo(() => {
    const total_fee = INSTALLMENT_CONFIG.reduce((acc, { key }) => {
      return acc + parseVal(installments[key]);
    }, 0);

    const comp = parseVal(compensation);
    const paid = parseVal(paidAmount);
    const net_payable = Math.max(0, total_fee - comp);
    const balance_amount = net_payable - paid;

    return {
      total_fee: Math.round(total_fee * 100) / 100,
      compensation: Math.round(comp * 100) / 100,
      net_payable: Math.round(net_payable * 100) / 100,
      paid_amount: Math.round(paid * 100) / 100,
      balance_amount: Math.round(balance_amount * 100) / 100,
    };
  }, [installments, compensation, paidAmount]);

  const handleInstallmentChange = (key, value) => {
    setResetNotice(false);
    setInstallments((prev) => ({
      ...prev,
      [key]: value === '' ? '' : value,
    }));
  };

  const handleResetToStandard = () => {
    if (!classFeeStructure) return;
    const resetValues = {};
    INSTALLMENT_CONFIG.forEach(({ key }) => {
      resetValues[key] = classFeeStructure[key] ?? 0;
    });
    setInstallments(resetValues);
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const payload = {
        academic_year: academicYear,
        compensation: parseVal(compensation),
        remarks: remarks.trim() || null,
      };

      INSTALLMENT_CONFIG.forEach(({ key }) => {
        payload[key] = parseVal(installments[key]);
      });

      const res = await updateStudentFeeLedger(student.student_id, payload);
      if (onSuccess) {
        onSuccess(res.ledger || res);
      }
      onClose();
    } catch (err) {
      console.error('Failed to update student fee ledger:', err);
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          'Failed to update fee ledger. Please check input values and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-4 sm:my-6 animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Top Header - Sticky */}
        <div className="sticky top-0 z-20 px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-[#044D3A] to-[#06634b] text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-xs border border-white/20 shrink-0">
              <Receipt className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold tracking-tight truncate">Edit / Collect Student Fee</h3>
                <span className="shrink-0 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20 text-white">
                  {academicYear}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-emerald-100 font-medium truncate sm:whitespace-normal">
                Adjust installment breakdown, concessions, and record payments
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all duration-200 cursor-pointer shrink-0 ml-2"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Student Context Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                Student Name:
              </span>
              <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                <User className="w-4 h-4 text-slate-400" />
                {student.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                GR No:
              </span>
              <span className="font-mono font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded">
                {student.gr_no}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                Class:
              </span>
              <span className="font-semibold text-slate-700 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-[#044D3A]" />
                {student.std} • {student.div_name || `Division ${student.division || 'A'}`}
              </span>
            </div>
          </div>

          {/* Quick Balance Status Pill */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-[11px] font-semibold uppercase">Status:</span>
            {liveTotals.balance_amount === 0 ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Fully Paid
              </span>
            ) : liveTotals.balance_amount > 0 ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-300">
                <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                ₹{liveTotals.balance_amount.toLocaleString('en-IN')} Due
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                ₹{Math.abs(liveTotals.balance_amount).toLocaleString('en-IN')} Advance
              </span>
            )}
          </div>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 sm:space-y-6 overflow-y-auto flex-1">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {resetNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Installments successfully repopulated from Standard {student.std} base fee schedule!</span>
            </div>
          )}

          {/* Section: Nine Installments */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#044D3A]" />
                  12-Month Installment Schedule
                </h4>
                <p className="text-xs text-slate-500">
                  Custom amounts per individual month. Base standard fee sum: ₹{liveTotals.total_fee.toLocaleString('en-IN')}
                </p>
              </div>

              {classFeeStructure && (
                <button
                  type="button"
                  onClick={handleResetToStandard}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#044D3A] bg-[#EAF8F4] hover:bg-[#d6f2ea] border border-[#044D3A]/20 transition cursor-pointer"
                  title="Reset installment fields to default class rates"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset to Standard Class Fee
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {INSTALLMENT_CONFIG.map(({ key, label, subtext }) => (
                <div
                  key={key}
                  className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs hover:border-slate-300 transition"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor={key} className="text-xs font-bold text-slate-700">
                      {label}
                    </label>
                    <span className="text-[10px] text-slate-400 font-medium truncate max-w-[120px]">
                      {subtext}
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-xs">
                      ₹
                    </span>
                    <input
                      id={key}
                      type="number"
                      min="0"
                      step="50"
                      value={installments[key]}
                      onChange={(e) => handleInstallmentChange(key, e.target.value)}
                      className="w-full pl-7 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                      placeholder="0.00"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Concessions & Payments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Left: Concession & Remarks */}
            <div className="space-y-4 bg-slate-50/70 border border-slate-200 rounded-2xl p-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-amber-600" />
                Concession / Compensation
              </h4>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Concession / Discount Amount
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={compensation}
                    onChange={(e) => setCompensation(e.target.value === '' ? '' : e.target.value)}
                    className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                    placeholder="0.00"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Subtracted directly from Total Fee to determine Net Payable.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Concession Reason / Remarks
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                  placeholder="e.g. Sibling discount, Staff child concession, Financial assistance..."
                />
              </div>
            </div>

            {/* Right: Payment Collected to Date */}
            <div className="space-y-4 bg-emerald-50/50 border border-emerald-200/80 rounded-2xl p-4">
              <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wide flex items-center gap-1.5">
                <IndianRupee className="w-3.5 h-3.5 text-emerald-700" />
                Fee Collection Received
              </h4>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-emerald-950">
                    Total Paid Amount Collected to Date
                  </label>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-300">
                    Read-Only (Managed via Receipts)
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700 font-bold text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    readOnly
                    value={paidAmount}
                    className="w-full pl-7 pr-3 py-2 bg-emerald-50/70 border border-emerald-200 rounded-xl text-sm font-bold text-emerald-800 cursor-not-allowed select-none focus:outline-none"
                    placeholder="0.00"
                  />
                </div>
                <p className="text-[11px] text-emerald-700 mt-1">
                  Cumulative payments are recorded exclusively through fee collection receipts.
                </p>
              </div>

              {/* Quick Summary Breakdown Box */}
              <div className="bg-white rounded-xl p-3 border border-emerald-200/80 shadow-2xs space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Gross 12-Month Installments:</span>
                  <span className="font-semibold text-slate-800">
                    ₹{liveTotals.total_fee.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-amber-700">
                  <span>Less Concession:</span>
                  <span className="font-semibold">
                    - ₹{liveTotals.compensation.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between font-bold text-slate-800 border-t border-slate-100 pt-1.5">
                  <span>Net Payable Amount:</span>
                  <span className="text-sm">
                    ₹{liveTotals.net_payable.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-emerald-700">
                  <span>Less Amount Paid:</span>
                  <span className="font-semibold">
                    - ₹{liveTotals.paid_amount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between font-extrabold text-sm border-t-2 border-slate-200 pt-2">
                  <span className="text-slate-800">Balance Outstanding:</span>
                  <span
                    className={
                      liveTotals.balance_amount === 0
                        ? 'text-emerald-600'
                        : liveTotals.balance_amount > 0
                        ? 'text-red-600'
                        : 'text-blue-600'
                    }
                  >
                    ₹{liveTotals.balance_amount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer Controls */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 shrink-0">
            <div className="text-[11px] text-slate-500">
              * Changes recalculate balances in real-time and commit to MySQL student fee ledger upon save.
            </div>

            <div className="flex items-center justify-end gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 cursor-pointer text-center"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 rounded-xl bg-[#044D3A] text-white text-xs font-bold hover:bg-[#033c2d] shadow-md shadow-[#044D3A]/20 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 cursor-pointer disabled:opacity-50 text-center"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving Ledger...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Fee Ledger
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
