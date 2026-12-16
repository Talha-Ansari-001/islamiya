import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
  Check,
} from 'lucide-react';
import { getReceiptHistory, voidReceipt } from '../api';
import { printReceipt } from './utils/printReceipt';

const PAYMENT_MODES = ['All Modes', 'Cash', 'UPI / Online', 'Cheque', 'Bank Transfer'];
const STANDARDS = ['All Standards', 'Jr. KG', 'Sr. KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
const DIVISIONS = ['All Divisions', 'Division A', 'Division B', 'Division C', 'Division D'];

export default function FeeCollectionsHistory({ academicYear = '2026-2027', currentUser = null }) {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  const [datePreset, setDatePreset] = useState('all_time');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentModeFilter, setPaymentModeFilter] = useState('All Modes');
  const [stdFilter, setStdFilter] = useState('All Standards');
  const [divFilter, setDivFilter] = useState('All Divisions');
  const [searchQuery, setSearchQuery] = useState('');

  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [receiptToVoid, setReceiptToVoid] = useState(null);
  const [voidReason, setVoidReason] = useState('');
  const [voiding, setVoiding] = useState(false);
  const requestIdRef = useRef(0);

  const fetchHistory = useCallback(async () => {
    const currentId = ++requestIdRef.current;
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
      if (currentId === requestIdRef.current) {
        setReceipts(Array.isArray(data) ? data : data.receipts || []);
      }
    } catch (err) {
      console.error('Failed to fetch fee collection history:', err);
      setError('Failed to load transaction sales log. Please retry.');
    } finally {
      if (currentId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [academicYear, datePreset, startDate, endDate, paymentModeFilter, stdFilter, divFilter, searchQuery]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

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
      setSuccessToast(`Receipt #${receiptToVoid.receipt_no} successfully voided`);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-lg border border-[#E2E8F0] shadow-sm">
        <div>
          <h3 className="text-base font-semibold text-[#0F172A] tracking-tight flex items-center gap-2">
            <Receipt className="w-3 h-3 text-[#044D3A]" />
            Fee Collections Register (Sales Audit Log)
          </h3>
          <p className="text-[10px] text-[#475569] font-medium mt-0.5">
            Real-time tracking, multi-faceted filtering, re-printing, and transaction auditing for H.M.Y. Matru English School
          </p>
        </div>

        <button
          type="button"
          onClick={fetchHistory}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] font-medium text-[10px] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          Refresh Log
        </button>
      </div>

      {successToast && (
        <div className="p-4 rounded-lg bg-[#ECFDF5] border border-[#044D3A]/20 text-[#044D3A] text-[10px] font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3 h-3 text-[#044D3A]" />
            <span>{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast('')} className="text-[#044D3A] hover:text-[#033c2d]">✕</button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[10px] font-medium flex items-center gap-2">
          <AlertCircle className="w-3 h-3 shrink-0 text-[#B91C1C]" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#044D3A] text-white p-4 rounded-lg shadow-sm">
          <div className="text-[10px] font-medium text-[#6EE7B7] uppercase tracking-tight">Total Collection (Filtered)</div>
          <div className="mt-1.5 text-lg font-semibold">₹{metrics.totalCollected.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-[#6EE7B7]/80 mt-1">{metrics.activeCount} active transaction(s)</div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Cash Collections</div>
          <div className="mt-1.5 text-lg font-semibold text-[#0F172A]">₹{metrics.cashTotal.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-[#475569] mt-1">Physical counter cash</div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Digital / UPI / Online</div>
          <div className="mt-1.5 text-lg font-semibold text-[#044D3A]">₹{metrics.upiTotal.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-[#475569] mt-1">Bank transfers & UPI refs</div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Voided / Cancelled</div>
          <div className="mt-1.5 text-lg font-semibold text-[#B91C1C]">{metrics.voidedCount}</div>
          <div className="text-[10px] text-[#475569] mt-1">Reversed transactions</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-[10px] font-medium text-[#475569] uppercase tracking-tight">
          <Filter className="w-3 h-3 text-[#044D3A]" />
          Filter & Search Audit Log
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-1">
            <Search className="w-3 h-3 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search receipt, student, GR no..."
              className="w-full pl-8 pr-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
            />
          </div>

          <div>
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
            >
              <option value="all_time">All Time / Academic Year</option>
              <option value="this_month">This Month</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="this_week">This Week</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          <div>
            <select
              value={paymentModeFilter}
              onChange={(e) => setPaymentModeFilter(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={stdFilter}
              onChange={(e) => setStdFilter(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
            >
              {STANDARDS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {datePreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
            <div>
              <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-sm">
        {loading ? (
          <>
            <div className="py-12 flex flex-col items-center justify-center text-[#475569] gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-[#044D3A]" />
              <span className="text-[10px] font-semibold">Loading sales & collection register...</span>
            </div>
            <div className="overflow-x-auto"></div>
          </>
        ) : receipts.length === 0 ? (
          <div className="py-12 text-center text-[#475569] text-[10px] font-medium">
            No fee collection records found matching your selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] shadow-sm m-3 sm:m-5 mt-0">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[10px] font-medium uppercase tracking-tight text-[#475569]">
                  <th className="py-3 px-4">Receipt No</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Student & GR</th>
                  <th className="py-3 px-4">Standard & Div</th>
                  <th className="py-3 px-4">Cleared Months</th>
                  <th className="py-3 px-4 text-center">Mode</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[10px] font-medium">
                {receipts.map((r) => {
                  const isVoided = r.status === 'VOIDED';
                  const months = Array.isArray(r.months_paid) ? r.months_paid : [];

                  return (
                    <tr key={r.receipt_id || r.id} className={`hover:bg-[#F8FAFC]/50 transition-colors ${isVoided ? 'bg-[#FEF2F2]/50 opacity-90' : ''}`}>
                      <td className="py-3 px-4 font-mono font-medium text-[#0F172A] whitespace-nowrap">
                        {r.receipt_no}
                      </td>
                      <td className="py-3 px-4 text-[#475569] font-medium whitespace-nowrap">
                        {r.payment_date}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#0F172A] truncate max-w-[140px] sm:max-w-xs" title={r.full_name}>{r.full_name}</div>
                        <div className="text-[10px] text-[#475569] font-mono">GR: {r.gr_no}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-[#475569] whitespace-nowrap">
                        {r.std} • {r.div_name || r.division}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {months.length > 0 ? (
                            months.map((m) => (
                              <span key={m} className="px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#044D3A] text-[10px] font-bold border border-[#044D3A]/20">
                                {m}
                              </span>
                            ))
                          ) : (
                            <span className="text-[#94A3B8] italic">General Fee</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-medium text-[#475569] whitespace-nowrap">
                        {r.payment_mode || 'Cash'}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#0F172A] whitespace-nowrap">
                        ₹{(parseFloat(r.amount_paid) || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isVoided ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]' : 'bg-[#ECFDF5] text-[#044D3A] border border-[#ECFDF5]'}`}>
                          {r.status || 'ACTIVE'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => printReceipt(r, { academicYear })}
                            title="Re-Print Receipt"
                            className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC] hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-colors cursor-pointer"
                          >
                            <Printer className="w-2.5 h-2.5" />
                          </button>
                          {!isVoided && currentUser?.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleOpenVoidModal(r)}
                              title="Void Transaction"
                              className="p-1.5 rounded-lg border border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20 transition-colors cursor-pointer"
                            >
                              <Ban className="w-2.5 h-2.5" />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#000000]/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-5 max-w-md w-full max-h-[90vh] overflow-y-auto border border-[#E2E8F0] space-y-4">
            <div className="flex items-center gap-3 text-[#B91C1C]">
              <div className="w-8 h-8 rounded-lg bg-[#FEF2F2] flex items-center justify-center border border-[#FECACA] shrink-0">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#0F172A]">Void Transaction #{receiptToVoid.receipt_no}?</h4>
                <p className="text-[10px] text-[#475569]">This will reverse the payment and restore the student's ledger balance.</p>
              </div>
            </div>

            <div className="bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0] text-[10px] space-y-1">
              <div><span className="font-medium text-[#475569]">Student:</span> {receiptToVoid.full_name}</div>
              <div><span className="font-medium text-[#475569]">Amount:</span> ₹{(parseFloat(receiptToVoid.amount_paid) || 0).toLocaleString('en-IN')}</div>
              <div><span className="font-medium text-[#475569]">Date:</span> {receiptToVoid.payment_date}</div>
            </div>

            <div>
              <label className="block text-[10px] font-medium text-[#475569] uppercase tracking-tight mb-1.5">
                Mandatory Void / Cancellation Reason <span className="text-[#B91C1C]">*</span>
              </label>
              <textarea
                rows={3}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g., Entered by mistake, cheque bounced, wrong amount recorded..."
                className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20 focus:border-[#B91C1C]"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setVoidModalOpen(false)}
                disabled={voiding}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-[#0F172A] font-medium text-[10px] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmVoid}
                disabled={voiding || !voidReason.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#B91C1C] text-white text-[10px] font-medium hover:bg-[#991B1B] transition-colors disabled:opacity-60 shadow-sm hover:shadow-md cursor-pointer"
              >
                {voiding && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
                Confirm Void & Reverse Ledger
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
