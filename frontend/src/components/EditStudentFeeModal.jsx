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
  { key: 'june', label: 'June', subtext: 'M1 – Academic year start' },
  { key: 'july', label: 'July', subtext: 'M2 – Monthly installment' },
  { key: 'august', label: 'August', subtext: 'M3 – Monthly installment' },
  { key: 'september', label: 'September', subtext: 'M4 – Monthly installment' },
  { key: 'october', label: 'October', subtext: 'M5 – Monthly installment' },
  { key: 'november', label: 'November', subtext: 'M6 – Monthly installment' },
  { key: 'december', label: 'December', subtext: 'M7 – Monthly installment' },
  { key: 'january', label: 'January', subtext: 'M8 – Monthly installment' },
  { key: 'february', label: 'February', subtext: 'M9 – Monthly installment' },
  { key: 'march', label: 'March', subtext: 'M10 – Monthly installment' },
  { key: 'april', label: 'April', subtext: 'M11 – Monthly installment' },
  { key: 'may', label: 'May', subtext: 'M12 – Term end session' },
];

export default function EditStudentFeeModal({
  student,
  academicYear = '2026-2027',
  classFeeStructure,
  onClose,
  onSuccess,
}) {
  const [installments, setInstallments] = useState({
    june: student?.june ?? 0,
    july: student?.july ?? 0,
    august: student?.august ?? 0,
    september: student?.september ?? 0,
    october: student?.october ?? 0,
    november: student?.november ?? 0,
    december: student?.december ?? 0,
    january: student?.january ?? 0,
    february: student?.february ?? 0,
    march: student?.march ?? 0,
    april: student?.april ?? 0,
    may: student?.may ?? 0,
  });

  const [compensation, setCompensation] = useState(student?.compensation ?? 0);
  const [paidAmount, setPaidAmount] = useState(student?.paid_amount ?? 0);
  const [remarks, setRemarks] = useState(student?.remarks || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [resetNotice, setResetNotice] = useState(false);

  const parseVal = (val) => {
    const num = parseFloat(val);
    return Number.isNaN(num) ? 0 : Math.max(0, num);
  };

  const liveTotals = useMemo(() => {
    const total_fee = INSTALLMENT_CONFIG.reduce((acc, { key }) => acc + parseVal(installments[key]), 0);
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
    setInstallments((prev) => ({ ...prev, [key]: value === '' ? '' : value }));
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
      if (onSuccess) onSuccess(res.ledger || res);
      onClose();
    } catch (err) {
      console.error('Failed to update student fee ledger:', err);
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to update fee ledger.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-[#000000]/40 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-white rounded-lg shadow-lg border border-[#E2E8F0] overflow-hidden my-3 sm:my-4 flex flex-col max-h-[90vh]">
        <div className="sticky top-0 z-20 px-4 sm:px-5 py-3 sm:py-4 bg-[#044D3A] text-white flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4 text-[#ECFDF5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-semibold tracking-tight truncate">Edit / Collect Student Fee</h3>
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-tight px-2 py-0.5 rounded-lg bg-white/20 text-white">
                  {academicYear}
                </span>
              </div>
              <p className="text-[10px] text-[#ECFDF5] font-medium truncate sm:whitespace-normal">
                Adjust installment breakdown, concessions, and record payments
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50 transition-colors cursor-pointer shrink-0" aria-label="Close modal">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#F8FAFC] border-b border-[#E2E8F0] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-[10px]">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-[#94A3B8] font-semibold uppercase tracking-tight">Student Name:</span>
              <span className="font-medium text-[#0F172A] flex items-center gap-1.5">
                <User className="w-3 h-3 text-[#94A3B8]" />
                {student.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#94A3B8] font-semibold uppercase tracking-tight">GR No:</span>
              <span className="font-medium font-mono text-[#475569] bg-white border border-[#E2E8F0] px-2 py-0.5 rounded">
                {student.gr_no}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#94A3B8] font-semibold uppercase tracking-tight">Class:</span>
              <span className="font-medium text-[#475569] flex items-center gap-1">
                <GraduationCap className="w-3 h-3 text-[#044D3A]" />
                {student.std} • {student.div_name || `Division ${student.division || 'A'}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[#94A3B8] text-[10px] font-semibold uppercase">Status:</span>
            {liveTotals.balance_amount === 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/30">
                <CheckCircle2 className="w-2.5 h-2.5 text-[#044D3A]" />
                Fully Paid
              </span>
            ) : liveTotals.balance_amount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#FEF2F2] text-[#B91C1C] border border-[#B91C1C]/30">
                <AlertCircle className="w-2.5 h-2.5 text-[#B91C1C]" />
                ₹{liveTotals.balance_amount.toLocaleString('en-IN')} Due
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#F1F5F9] text-[#475569] border border-[#475569]/30">
                <Sparkles className="w-2.5 h-2.5 text-[#475569]" />
                ₹{Math.abs(liveTotals.balance_amount).toLocaleString('en-IN')} Advance
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[10px] font-medium flex items-center gap-2">
              <AlertCircle className="w-3 h-3 shrink-0 text-[#B91C1C]" />
              <span>{error}</span>
            </div>
          )}

          {resetNotice && (
            <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#044D3A]/20 text-[#044D3A] text-[10px] font-medium flex items-center gap-2">
              <CheckCircle2 className="w-3 h-3 text-[#044D3A]" />
              <span>Installments repopulated from Standard {student.std} base fee schedule</span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-[10px] font-medium text-[#0F172A] uppercase tracking-tight flex items-center gap-2">
                  <CreditCard className="w-3 h-3 text-[#044D3A]" />
                  12-Month Installment Schedule
                </h4>
                <p className="text-[10px] text-[#475569]">
                  Custom amounts per individual month. Base standard fee sum: ₹{liveTotals.total_fee.toLocaleString('en-IN')}
                </p>
              </div>
              {classFeeStructure && (
                <button type="button" onClick={handleResetToStandard} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-medium text-[#044D3A] bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#044D3A]/20 transition-colors cursor-pointer" title="Reset installment fields to default class rates">
                  <RotateCcw className="w-3 h-3" />
                  Reset to Standard Class Fee
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {INSTALLMENT_CONFIG.map(({ key, label, subtext }) => (
                <div key={key} className="bg-white border border-[#E2E8F0] rounded-lg p-3 shadow-sm hover:border-[#044D3A]/20 transition-colors">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor={key} className="text-[10px] font-medium text-[#475569]">{label}</label>
                    <span className="text-[10px] text-[#475569] font-medium truncate max-w-[120px]">{subtext}</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] font-medium text-[10px]">₹</span>
                    <input id={key} type="number" min="0" step="50" value={installments[key]} onChange={(e) => handleInstallmentChange(key, e.target.value)} className="w-full pl-7 pr-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]" placeholder="0.00" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="space-y-3 bg-[#F8FAFC]/50 border border-[#E2E8F0] rounded-lg p-3">
              <h4 className="text-[10px] font-medium text-[#0F172A] uppercase tracking-tight flex items-center gap-1.5">
                <Tag className="w-3 h-3 text-[#94A3B8]" />
                Concession / Compensation
              </h4>
              <div>
                <label className="block text-[10px] font-medium text-[#475569] mb-1">Concession / Discount Amount</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] font-medium text-[10px]">₹</span>
                  <input type="number" min="0" step="50" value={compensation} onChange={(e) => setCompensation(e.target.value === '' ? '' : e.target.value)} className="w-full pl-7 pr-3 py-1.5 bg-white border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus-ring-[#044D3A]/20 focus:border-[#044D3A]" placeholder="0.00" />
                </div>
                <p className="text-[10px] text-[#475569] mt-1">Subtracted directly from Total Fee to determine Net Payable.</p>
              </div>
              <div>
                <label className="block text-[10px] font-medium text-[#475569] mb-1">Concession Reason / Remarks</label>
                <textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} className="w-full px-3 py-1.5 bg-white border border-[#E2E8F0] rounded-lg text-[10px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]" placeholder="e.g. Sibling discount, Staff child concession..." />
              </div>
            </div>

            <div className="space-y-3 bg-[#ECFDF5]/40 border border-[#044D3A]/20 rounded-lg p-3">
              <h4 className="text-[10px] font-medium text-[#0F172A] uppercase tracking-tight flex items-center gap-1.5">
                <IndianRupee className="w-3 h-3 text-[#044D3A]" />
                Fee Collection Received
              </h4>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] font-medium text-[#044D3A]">Total Paid Amount Collected to Date</label>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#ECFDF5]/80 text-[#044D3A] border border-[#044D3A]/30">Read-Only (Managed via Receipts)</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#044D3A] font-medium text-[10px]">₹</span>
                  <input type="number" readOnly value={paidAmount} className="w-full pl-7 pr-3 py-1.5 bg-[#ECFDF5]/60 border border-[#044D3A]/20 rounded-lg text-[10px] font-medium text-[#044D3A] cursor-not-allowed select-none focus:outline-none" placeholder="0.00" />
                </div>
                <p className="text-[10px] text-[#044D3A] mt-1">Cumulative payments are recorded exclusively through fee collection receipts.</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-[#044D3A]/20 shadow-sm space-y-2 text-[10px]">
                <div className="flex items-center justify-between text-[#475569]">
                  <span>Gross 12-Month Installments:</span>
                  <span className="font-medium text-[#0F172A]">₹{liveTotals.total_fee.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between text-[#92400e]">
                  <span>Less Concession:</span>
                  <span className="font-medium">- ₹{liveTotals.compensation.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between font-medium text-[#0F172A] border-t border-[#E2E8F0] pt-1.5">
                  <span>Net Payable Amount:</span>
                  <span className="text-sm">₹{liveTotals.net_payable.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between text-[#B91C1C]">
                  <span>Less Amount Paid:</span>
                  <span className="font-medium">- ₹{liveTotals.paid_amount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between font-bold text-sm border-t border-[#E2E8F0] pt-2">
                  <span className="text-[#475569]">Balance Outstanding:</span>
                  <span className={liveTotals.balance_amount === 0 ? 'text-[#044D3A]' : liveTotals.balance_amount > 0 ? 'text-[#B91C1C]' : 'text-[#475569]'}>₹{liveTotals.balance_amount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 shrink-0">
            <div className="text-[10px] text-[#475569]">
              * Changes recalculate balances in real-time and commit to MySQL student fee ledger upon save.
            </div>
            <div className="flex items-center justify-end gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
              <button type="button" onClick={onClose} disabled={saving} className="flex-1 sm:flex-none px-4 py-2 rounded-lg border border-[#E2E8F0] text-[#0F172A] font-medium text-[10px] sm:text-xs hover:bg-[#F8FAFC] transition-colors cursor-pointer text-center">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2 rounded-lg bg-[#044D3A] text-white font-medium text-[10px] sm:text-xs hover:bg-[#033c2d] transition-colors shadow-sm disabled:opacity-60 cursor-pointer text-center">
                {saving ? (
                  <>
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                    Saving Ledger...
                  </>
                ) : (
                  <>
                    <Save className="w-3 h-3" />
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
