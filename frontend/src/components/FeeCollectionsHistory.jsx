import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Receipt,
  Search,
  Calendar,
  Filter,
  Printer,
  Ban,
  Loader2,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  RefreshCw,
  Building2,
  User,
  ShieldAlert,
  Check
} from 'lucide-react';
import { getReceiptHistory, voidReceipt } from '../api';

const PAYMENT_MODES = ['All Modes', 'Cash', 'UPI / Online', 'Cheque', 'Bank Transfer'];
const STANDARDS = ['All Standards', 'Jr. KG', 'Sr. KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
const DIVISIONS = ['All Divisions', 'Division A', 'Division B', 'Division C', 'Division D'];

/**
 * Isolated iframe print helper (zero blank-page issues)
 */
const triggerReceiptPrint = (receipt) => {
  if (!receipt) return;

  const monthsList = Array.isArray(receipt.months_paid) ? receipt.months_paid : [];
  const monthsHtml = monthsList
    .map(
      (m) =>
        `<span style="display:inline-block; background:#f0fdf4; color:#166534; border:1px solid #bbf7d0; padding:2px 8px; border-radius:4px; font-size:11px; font-weight:bold; margin-right:4px; margin-bottom:4px;">${m}</span>`
    )
    .join('');

  const printWindow = document.createElement('iframe');
  printWindow.style.position = 'fixed';
  printWindow.style.right = '0';
  printWindow.style.bottom = '0';
  printWindow.style.width = '0';
  printWindow.style.height = '0';
  printWindow.style.border = '0';

  document.body.appendChild(printWindow);

  const doc = printWindow.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Receipt - ${receipt.receipt_no}</title>
        <style>
          @page { size: A5 portrait; margin: 10mm; }
          body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 10px; }
          .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 12px; }
          .title { font-size: 18px; font-weight: 900; letter-spacing: 1px; color: #044D3A; margin: 0; text-transform: uppercase; }
          .sub { font-size: 11px; font-weight: 600; color: #475569; margin-top: 2px; }
          .tag { display: inline-block; background: #0f172a; color: #fff; padding: 2px 12px; border-radius: 999px; font-size: 10px; font-weight: 800; text-transform: uppercase; margin-top: 6px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 11px; margin-bottom: 12px; }
          .field { font-size: 10px; color: #64748b; font-weight: bold; text-transform: uppercase; }
          .val { font-size: 12px; font-weight: bold; color: #0f172a; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11px; }
          .table th { background: #f1f5f9; text-align: left; padding: 6px 8px; border-bottom: 1px solid #cbd5e1; font-size: 10px; text-transform: uppercase; }
          .table td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
          .summary { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; text-align: center; background: #f1f5f9; padding: 8px; border-radius: 6px; font-size: 11px; margin-bottom: 20px; }
          .footer { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; text-align: center; margin-top: 30px; font-size: 11px; }
          .sig { border-top: 1px solid #94a3b8; padding-top: 4px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">H.M.Y. Matru English School</h1>
          <div class="sub">Fee Collection & Sales Audit Log</div>
          <div class="tag">Fee Payment Receipt</div>
        </div>

        <div class="grid">
          <div>
            <div class="field">Receipt No:</div>
            <div class="val" style="font-family: monospace;">${receipt.receipt_no}</div>
            <div class="field" style="margin-top: 6px;">Student Name:</div>
            <div class="val">${receipt.full_name}</div>
            <div class="field" style="margin-top: 6px;">Standard & Division:</div>
            <div class="val">${receipt.std} • ${receipt.div_name || receipt.division}</div>
          </div>
          <div style="text-align: right;">
            <div class="field">Payment Date:</div>
            <div class="val">${receipt.payment_date}</div>
            <div class="field" style="margin-top: 6px;">GR No / Roll No:</div>
            <div class="val">GR: ${receipt.gr_no} | Roll: ${receipt.roll_no || 'N/A'}</div>
          </div>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th>Description / Cleared Months</th>
              <th style="text-align: center;">Mode</th>
              <th style="text-align: right;">Amount Paid</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div style="font-weight: bold;">Tuition & Term Fees</div>
                <div style="margin-top: 4px;">${monthsHtml}</div>
              </td>
              <td style="text-align: center; font-weight: bold;">${receipt.payment_mode || 'Cash'}</td>
              <td style="text-align: right; font-weight: bold; font-size: 13px;">₹${(parseFloat(receipt.amount_paid) || 0).toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>

        <div class="summary">
          <div>
            <div class="field">Previous Balance</div>
            <div style="font-weight: bold;">₹${(parseFloat(receipt.previous_balance) || 0).toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div class="field" style="color: #15803d;">Amount Paid</div>
            <div style="font-weight: bold; color: #15803d;">₹${(parseFloat(receipt.amount_paid) || 0).toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div class="field">Remaining Balance</div>
            <div style="font-weight: bold;">₹${(parseFloat(receipt.remaining_balance) || 0).toLocaleString('en-IN')}</div>
          </div>
        </div>

        <div class="footer">
          <div class="sig">Parent / Guardian Signature</div>
          <div class="sig">Authorized Signatory</div>
        </div>
      </body>
    </html>
  `);
  doc.close();

  setTimeout(() => {
    printWindow.contentWindow.focus();
    printWindow.contentWindow.print();
    setTimeout(() => {
      document.body.removeChild(printWindow);
    }, 1000);
  }, 250);
};

export default function FeeCollectionsHistory({ academicYear = '2026-2027' }) {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  // Filters State
  const [datePreset, setDatePreset] = useState('this_month'); // today, yesterday, this_week, this_month, custom
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentModeFilter, setPaymentModeFilter] = useState('All Modes');
  const [stdFilter, setStdFilter] = useState('All Standards');
  const [divFilter, setDivFilter] = useState('All Divisions');
  const [searchQuery, setSearchQuery] = useState('');

  // Void Modal State
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [receiptToVoid, setReceiptToVoid] = useState(null);
  const [voidReason, setVoidReason] = useState('');
  const [voiding, setVoiding] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        academic_year: academicYear,
        preset: datePreset,
        start_date: datePreset === 'custom' ? startDate : undefined,
        end_date: datePreset === 'custom' ? endDate : undefined,
        payment_mode: paymentModeFilter !== 'All Modes' ? paymentModeFilter : undefined,
        std: stdFilter !== 'All Standards' ? stdFilter : undefined,
        div_name: divFilter !== 'All Divisions' ? divFilter : undefined,
        search: searchQuery.trim() || undefined,
      };

      const data = await getReceiptHistory(params);
      setReceipts(Array.isArray(data) ? data : data.receipts || []);
    } catch (err) {
      console.error('Failed to fetch fee collection history:', err);
      setError('Failed to load transaction sales log. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, datePreset, startDate, endDate, paymentModeFilter, stdFilter, divFilter, searchQuery]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Metrics Calculations
  const metrics = useMemo(() => {
    let totalCollected = 0;
    let cashTotal = 0;
    let upiTotal = 0;
    let activeCount = 0;
    let voidedCount = 0;

    receipts.forEach((r) => {
      const amt = parseFloat(r.amount_paid) || 0;
      if (r.status === 'VOIDED') {
        voidedCount++;
        return;
      }
      activeCount++;
      totalCollected += amt;
      if (String(r.payment_mode).toLowerCase().includes('cash')) {
        cashTotal += amt;
      } else {
        upiTotal += amt;
      }
    });

    return { totalCollected, cashTotal, upiTotal, activeCount, voidedCount };
  }, [receipts]);

  const handleOpenVoidModal = (receipt) => {
    setReceiptToVoid(receipt);
    setVoidReason('');
    setVoidModalOpen(true);
  };

  const handleConfirmVoid = async () => {
    if (!receiptToVoid || !voidReason.trim()) return;

    setVoiding(true);
    setError('');
    try {
      await voidReceipt(receiptToVoid.receipt_id || receiptToVoid.id, {
        void_reason: voidReason.trim(),
      });
      setSuccessToast(`Receipt #${receiptToVoid.receipt_no} successfully voided and ledger restored.`);
      setVoidModalOpen(false);
      setReceiptToVoid(null);
      fetchHistory();
    } catch (err) {
      console.error('Failed to void receipt:', err);
      setError(err.response?.data?.error || 'Failed to void receipt. Please try again.');
    } finally {
      setVoiding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
        <div>
          <h3 className="text-base font-black tracking-tight text-slate-800 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#044D3A]" />
            Fee Collections Register (Sales Audit Log)
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Real-time tracking, multi-faceted filtering, re-printing, and transaction auditing for H.M.Y. Matru English School
          </p>
        </div>

        <button
          type="button"
          onClick={fetchHistory}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Log
        </button>
      </div>

      {/* Success Toast */}
      {successToast && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast('')} className="text-emerald-600 hover:text-emerald-900">✕</button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[#044D3A] to-[#06634b] text-white p-4.5 rounded-2xl shadow-md">
          <div className="text-[10px] font-bold text-emerald-200 uppercase tracking-wider">Total Collection (Filtered)</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-black">₹{metrics.totalCollected.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-emerald-100/80 mt-1">{metrics.activeCount} active transaction(s)</div>
        </div>

        <div className="bg-white border border-slate-200/90 p-4.5 rounded-2xl shadow-2xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cash Collections</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-black text-slate-800">₹{metrics.cashTotal.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-slate-500 mt-1">Physical counter cash</div>
        </div>

        <div className="bg-white border border-slate-200/90 p-4.5 rounded-2xl shadow-2xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Digital / UPI / Online</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-black text-emerald-700">₹{metrics.upiTotal.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-slate-500 mt-1">Bank transfers & UPI refs</div>
        </div>

        <div className="bg-white border border-slate-200/90 p-4.5 rounded-2xl shadow-2xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Voided / Cancelled</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-black text-red-600">{metrics.voidedCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Reversed transactions</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
          <Filter className="w-4 h-4 text-[#044D3A]" />
          Filter &amp; Search Audit Log
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative lg:col-span-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search receipt, student, GR no..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
            />
          </div>

          {/* Date Preset */}
          <div>
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="this_week">This Week</option>
              <option value="this_month">This Month</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          {/* Payment Mode */}
          <div>
            <select
              value={paymentModeFilter}
              onChange={(e) => setPaymentModeFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* Standard Filter */}
          <div>
            <select
              value={stdFilter}
              onChange={(e) => setStdFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
            >
              {STANDARDS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {datePreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              />
            </div>
          </div>
        )}
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs">
        {loading ? (
          <>
            <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#044D3A]" />
              <span className="text-xs font-semibold">Loading sales &amp; collection register...</span>
            </div>
            <div className="overflow-x-auto"></div>
          </>
        ) : receipts.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs font-medium">
            No fee collection records found matching your selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">Receipt No</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Student &amp; GR</th>
                  <th className="py-3 px-4">Standard &amp; Div</th>
                  <th className="py-3 px-4">Cleared Months</th>
                  <th className="py-3 px-4 text-center">Mode</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {receipts.map((r) => {
                  const isVoided = r.status === 'VOIDED';
                  const months = Array.isArray(r.months_paid) ? r.months_paid : [];

                  return (
                    <tr key={r.receipt_id || r.id} className={`hover:bg-slate-50/80 transition ${isVoided ? 'bg-red-50/40 opacity-70' : ''}`}>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                        {r.receipt_no}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium whitespace-nowrap">
                        {r.payment_date}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{r.full_name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">GR: {r.gr_no}</div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700 whitespace-nowrap">
                        {r.std} • {r.div_name || r.division}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {months.length > 0 ? (
                            months.map((m) => (
                              <span key={m} className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                                {m}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 italic">General Fee</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-700 whitespace-nowrap">
                        {r.payment_mode || 'Cash'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-slate-900 whitespace-nowrap">
                        ₹{(parseFloat(r.amount_paid) || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${isVoided ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'}`}>
                          {r.status || 'ACTIVE'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => triggerReceiptPrint(r)}
                            title="Re-Print Receipt"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          {!isVoided && (
                            <button
                              type="button"
                              onClick={() => handleOpenVoidModal(r)}
                              title="Void Transaction"
                              className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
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

      {/* Void Reason Modal */}
      {voidModalOpen && receiptToVoid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-2xl bg-red-50 flex items-center justify-center border border-red-200">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">Void Transaction #{receiptToVoid.receipt_no}?</h4>
                <p className="text-xs text-slate-500">This will reverse the payment and restore the student's ledger balance.</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs space-y-1">
              <div><span className="font-bold text-slate-500">Student:</span> {receiptToVoid.full_name}</div>
              <div><span className="font-bold text-slate-500">Amount:</span> ₹{(parseFloat(receiptToVoid.amount_paid) || 0).toLocaleString('en-IN')}</div>
              <div><span className="font-bold text-slate-500">Date:</span> {receiptToVoid.payment_date}</div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Mandatory Void / Cancellation Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g., Entered by mistake, cheque bounced, wrong amount recorded..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setVoidModalOpen(false)}
                disabled={voiding}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmVoid}
                disabled={voiding || !voidReason.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
              >
                {voiding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Void &amp; Reverse Ledger
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}