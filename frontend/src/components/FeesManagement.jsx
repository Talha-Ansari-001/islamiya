import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Wallet,
  CreditCard,
  Search,
  Filter,
  Users,
  IndianRupee,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Receipt,
  RotateCcw,
  Edit,
  Save,
  Loader2,
  Table,
  Building2,
  ChevronDown,
  Sparkles,
  ArrowUpDown,
  Tag,
  FileSpreadsheet,
  Plus,
} from 'lucide-react';
import {
  getStudentFeeLedgers,
  getFeeStructures,
  updateFeeStructure,
} from '../api';
import EditStudentFeeModal from './EditStudentFeeModal';
import CollectFeeModal from './CollectFeeModal';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];

const DIVISIONS = ['Division A', 'Division B', 'Division C', 'Division D'];

const INSTALLMENT_HEADERS = [
  { key: 'june_july', label: 'June/July', sub: 'Term 1' },
  { key: 'august', label: 'Aug', sub: 'M1' },
  { key: 'september', label: 'Sept', sub: 'M2' },
  { key: 'october_november', label: 'Oct/Nov', sub: 'Term 2' },
  { key: 'december', label: 'Dec', sub: 'M3' },
  { key: 'january_activity', label: 'Jan+Act', sub: 'Activity' },
  { key: 'february', label: 'Feb', sub: 'M4' },
  { key: 'march_april', label: 'Mar/Apr', sub: 'Final' },
  { key: 'may', label: 'May', sub: 'Session' },
];

export default function FeesManagement({ academicYear = '2026-2027' }) {
  // Navigation tab: 'ledgers' | 'matrix'
  const [activeTab, setActiveTab] = useState('ledgers');

  // Filters
  const [std, setStd] = useState('1st');
  const [divName, setDivName] = useState('Division A');
  const [search, setSearch] = useState('');

  // Ledgers State
  const [students, setStudents] = useState([]);
  const [loadingLedgers, setLoadingLedgers] = useState(false);
  const [ledgerError, setLedgerError] = useState('');
  const [selectedStudentForEdit, setSelectedStudentForEdit] = useState(null);
  const [isCollectFeeModalOpen, setIsCollectFeeModalOpen] = useState(false);
  const [collectFeeInitialStudent, setCollectFeeInitialStudent] = useState(null);
  const [successBanner, setSuccessBanner] = useState(null);

  // Structures Matrix State
  const [structures, setStructures] = useState([]);
  const [loadingStructures, setLoadingStructures] = useState(false);
  const [editingStructureId, setEditingStructureId] = useState(null);
  const [editedMatrixRow, setEditedMatrixRow] = useState({});
  const [savingStructure, setSavingStructure] = useState(false);
  const [matrixNotification, setMatrixNotification] = useState(null);

  // ── Fetch Student Fee Ledgers ─────────────────────────────────────────────
  const fetchLedgers = useCallback(async () => {
    setLoadingLedgers(true);
    setLedgerError('');
    try {
      const data = await getStudentFeeLedgers({
        std,
        div_name: divName,
        academic_year: academicYear,
      });
      setStudents(data || []);
    } catch (err) {
      console.error('Failed to fetch fee ledgers:', err);
      setLedgerError('Failed to load student fee records. Please try again.');
    } finally {
      setLoadingLedgers(false);
    }
  }, [std, divName, academicYear]);

  // ── Fetch Class Fee Structures ────────────────────────────────────────────
  const fetchStructures = useCallback(async () => {
    setLoadingStructures(true);
    try {
      const data = await getFeeStructures({ academic_year: academicYear });
      setStructures(data || []);
    } catch (err) {
      console.error('Failed to load class fee structures:', err);
    } finally {
      setLoadingStructures(false);
    }
  }, [academicYear]);

  useEffect(() => {
    fetchLedgers();
  }, [fetchLedgers]);

  useEffect(() => {
    fetchStructures();
  }, [fetchStructures]);

  // Find structure matching current selected standard for modal fallback
  const currentClassStructure = useMemo(() => {
    return (
      structures.find((s) => s.std === std) ||
      structures.find((s) => s.std === selectedStudentForEdit?.std) ||
      null
    );
  }, [structures, std, selectedStudentForEdit]);

  // Filter students by search term
  const filteredStudents = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.toLowerCase().trim();
    return students.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.gr_no?.toLowerCase().includes(q)
    );
  }, [students, search]);

  // Aggregate statistics for the current class division
  const stats = useMemo(() => {
    const count = students.length;
    const totalExpected = students.reduce((sum, s) => sum + (parseFloat(s.net_payable) || 0), 0);
    const totalCollected = students.reduce((sum, s) => sum + (parseFloat(s.paid_amount) || 0), 0);
    const totalBalance = students.reduce((sum, s) => sum + (parseFloat(s.balance_amount) || 0), 0);
    const totalConcession = students.reduce((sum, s) => sum + (parseFloat(s.compensation) || 0), 0);

    const collectionRate = totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 100;
    const fullyPaidCount = students.filter((s) => (parseFloat(s.balance_amount) || 0) <= 0).length;

    return {
      count,
      totalExpected,
      totalCollected,
      totalBalance,
      totalConcession,
      collectionRate,
      fullyPaidCount,
    };
  }, [students]);

  // ── Matrix Row Edit Handlers ──────────────────────────────────────────────
  const handleStartEditStructure = (struct) => {
    setEditingStructureId(struct.id);
    const rowValues = { ...struct };
    setEditedMatrixRow(rowValues);
  };

  const handleCancelEditStructure = () => {
    setEditingStructureId(null);
    setEditedMatrixRow({});
  };

  const handleMatrixCellChange = (key, val) => {
    const num = parseFloat(val);
    const cleanNum = Number.isNaN(num) ? 0 : Math.max(0, num);

    setEditedMatrixRow((prev) => {
      const updated = { ...prev, [key]: val === '' ? '' : cleanNum };
      // Recalculate total_base_fee live
      const total = INSTALLMENT_HEADERS.reduce((sum, { key: k }) => {
        const itemVal = k === key ? cleanNum : parseFloat(updated[k]) || 0;
        return sum + itemVal;
      }, 0);
      updated.total_base_fee = Math.round(total * 100) / 100;
      return updated;
    });
  };

  const handleSaveStructure = async (structureId) => {
    setSavingStructure(true);
    try {
      const payload = {};
      INSTALLMENT_HEADERS.forEach(({ key }) => {
        payload[key] = parseFloat(editedMatrixRow[key]) || 0;
      });

      await updateFeeStructure(structureId, payload);
      setEditingStructureId(null);
      setEditedMatrixRow({});
      setMatrixNotification('Class fee structure updated successfully.');
      setTimeout(() => setMatrixNotification(null), 3500);
      await fetchStructures();
      // Also refresh ledgers to sync
      await fetchLedgers();
    } catch (err) {
      console.error('Failed to save structure:', err);
      alert('Failed to save fee structure. Please verify amounts.');
    } finally {
      setSavingStructure(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* ── Top Page Header & Tabs ────────────────────────────────────────── */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#044D3A] to-[#06634b] text-white flex items-center justify-center shadow-md shadow-[#044D3A]/20 shrink-0">
              <Wallet className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold tracking-tight text-slate-800">
                  Fees & Collections Management
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20">
                  {academicYear}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Track installment receipts, student balances, concessions, and class matrix schedules
              </p>
            </div>
          </div>

          {/* Actions: Prominent + Collect Fee Button & Tab Switcher */}
          <div className="flex flex-wrap items-center gap-3 shrink-0 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => {
                setCollectFeeInitialStudent(null);
                setIsCollectFeeModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#044D3A] to-[#06634b] hover:from-[#033c2d] hover:to-[#044D3A] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#044D3A]/25 hover:shadow-lg transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>+ Collect Fee</span>
            </button>

            {/* Tab Switcher */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setActiveTab('ledgers')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === 'ledgers'
                    ? 'bg-white text-[#044D3A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-4 h-4" />
                <span className="hidden xs:inline sm:inline">Student Fee Ledgers</span>
                <span className="xs:hidden sm:hidden">Ledgers</span>
              </button>
              <button
                onClick={() => setActiveTab('matrix')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === 'matrix'
                    ? 'bg-white text-[#044D3A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table className="w-4 h-4" />
                <span className="hidden xs:inline sm:inline">Class Default Matrix</span>
                <span className="xs:hidden sm:hidden">Matrix</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter Controls (Standard, Division, Search) */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Standard Selector */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Standard:
              </span>
              <div className="relative">
                <select
                  value={std}
                  onChange={(e) => setStd(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 pr-5 pl-1 py-0.5 focus:outline-none cursor-pointer appearance-none"
                >
                  {STANDARDS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Division Selector */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Division:
              </span>
              <div className="relative">
                <select
                  value={divName}
                  onChange={(e) => setDivName(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 pr-5 pl-1 py-0.5 focus:outline-none cursor-pointer appearance-none"
                >
                  {DIVISIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Refresh Button */}
            <button
              onClick={() => {
                fetchLedgers();
                fetchStructures();
              }}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition shadow-2xs cursor-pointer"
              title="Refresh ledger data"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Student Search */}
          {activeTab === 'ledgers' && (
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by student or GR No..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Summary Metrics Bar ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Net Expected */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Net Class Dues
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-xl font-extrabold text-slate-900">
            ₹{stats.totalExpected.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Expected from {stats.count} students (after ₹{stats.totalConcession.toLocaleString('en-IN')} concessions)
          </p>
        </div>

        {/* Collected to Date */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Collected
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-xl font-extrabold text-emerald-700">
            ₹{stats.totalCollected.toLocaleString('en-IN')}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold mt-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{stats.collectionRate}% Collection Rate</span>
          </div>
        </div>

        {/* Balance Outstanding */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Balance Outstanding
            </span>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-700 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-xl font-extrabold text-red-600">
            ₹{stats.totalBalance.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Total pending dues for {std} • {divName}
          </p>
        </div>

        {/* Fully Paid Students */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Clearance Status
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#EAF8F4] text-[#044D3A] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-xl font-extrabold text-slate-900">
            {stats.fullyPaidCount} / {stats.count}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Students with zero outstanding balance
          </p>
        </div>
      </div>

      {/* ── TAB 1: STUDENT FEE LEDGERS ─────────────────────────────────────── */}
      {activeTab === 'ledgers' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          {successBanner && (
            <div className="p-4 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-2 animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccessBanner(null)}
                className="text-emerald-700 hover:text-emerald-950 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {ledgerError && (
            <div className="p-4 bg-red-50 border-b border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{ledgerError}</span>
            </div>
          )}

          {loadingLedgers ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#044D3A]" />
              <p className="text-sm font-semibold">Loading student fee records...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-16 text-center text-slate-500">
              <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold">No students found for this class and division.</p>
              <p className="text-xs text-slate-400 mt-1">
                Try selecting another Standard or Division in the filter above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">GR No</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Class</th>
                    <th className="py-3 px-4 text-right">Total Fee</th>
                    <th className="py-3 px-4 text-right">Concession</th>
                    <th className="py-3 px-4 text-right">Net Payable</th>
                    <th className="py-3 px-4 text-right">Paid Amount</th>
                    <th className="py-3 px-4 text-center">Balance Due</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((st) => {
                    const balance = parseFloat(st.balance_amount) || 0;
                    const paid = parseFloat(st.paid_amount) || 0;
                    const net = parseFloat(st.net_payable) || 0;
                    const comp = parseFloat(st.compensation) || 0;
                    const total = parseFloat(st.total_fee) || 0;

                    return (
                      <tr
                        key={st.student_id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        {/* GR No */}
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-700 whitespace-nowrap">
                          {st.gr_no}
                        </td>

                        {/* Student Name */}
                        <td className="py-3.5 px-4 font-bold text-slate-800 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span>{st.name}</span>
                            {st.remarks && (
                              <span
                                className="inline-block w-2 h-2 rounded-full bg-amber-500"
                                title={`Remarks: ${st.remarks}`}
                              />
                            )}
                          </div>
                        </td>

                        {/* Standard & Division */}
                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                          <span className="font-semibold text-slate-700">{st.std}</span>
                          <span className="text-slate-400 mx-1">•</span>
                          <span className="text-slate-500">{st.div_name}</span>
                        </td>

                        {/* Total Fee */}
                        <td className="py-3.5 px-4 text-right font-medium text-slate-600 whitespace-nowrap">
                          ₹{total.toLocaleString('en-IN')}
                        </td>

                        {/* Compensation / Concession */}
                        <td className="py-3.5 px-4 text-right font-medium whitespace-nowrap">
                          {comp > 0 ? (
                            <span className="text-amber-700 font-semibold">
                              - ₹{comp.toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        {/* Net Payable */}
                        <td className="py-3.5 px-4 text-right font-bold text-slate-800 whitespace-nowrap">
                          ₹{net.toLocaleString('en-IN')}
                        </td>

                        {/* Paid Amount */}
                        <td className="py-3.5 px-4 text-right font-bold text-emerald-700 whitespace-nowrap">
                          ₹{paid.toLocaleString('en-IN')}
                        </td>

                        {/* Balance Amount with Highlight Badges */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {balance === 0 ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Paid
                            </span>
                          ) : balance > 0 ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-red-100 text-red-800 border border-red-300 shadow-2xs">
                              <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                              ₹{balance.toLocaleString('en-IN')} Due
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300">
                              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                              ₹{Math.abs(balance).toLocaleString('en-IN')} Adv.
                            </span>
                          )}
                        </td>

                        {/* Action: Collect Fee & Edit */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCollectFeeInitialStudent(st);
                                setIsCollectFeeModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#044D3A] bg-[#EAF8F4] hover:bg-[#d6f2ea] border border-[#044D3A]/20 transition shadow-2xs cursor-pointer"
                              title="Collect fee payment"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              Collect Fee
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedStudentForEdit(st)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
                              title="Edit installments & concession"
                            >
                              <Edit className="w-3 h-3" />
                              Edit
                            </button>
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
      )}

      {/* ── TAB 2: CLASS DEFAULT INSTALLMENT MATRIX ─────────────────────────── */}
      {activeTab === 'matrix' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#044D3A]" />
                Class Default Fee Matrix (Jr. KG – 10th)
              </h3>
              <p className="text-xs text-slate-500">
                Official standard 9-installment schedules. Base fees are automatically assigned when enrolling or initializing student ledgers.
              </p>
            </div>

            {matrixNotification && (
              <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{matrixNotification}</span>
              </div>
            )}
          </div>

          {loadingStructures ? (
            <div className="py-16 flex items-center justify-center text-slate-500 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#044D3A]" />
              <span className="text-xs font-semibold">Loading fee structure matrix...</span>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-3 px-3.5">Standard</th>
                    {INSTALLMENT_HEADERS.map(({ key, label, sub }) => (
                      <th key={key} className="py-3 px-2.5 text-right whitespace-nowrap">
                        <div>{label}</div>
                        <div className="text-[9px] text-slate-400 font-normal lowercase">{sub}</div>
                      </th>
                    ))}
                    <th className="py-3 px-3.5 text-right font-extrabold text-slate-800 whitespace-nowrap">
                      Total Base Fee
                    </th>
                    <th className="py-3 px-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {structures.map((struct) => {
                    const isEditing = editingStructureId === struct.id;

                    return (
                      <tr
                        key={struct.id}
                        className={
                          isEditing
                            ? 'bg-emerald-50/50'
                            : 'hover:bg-slate-50/60 transition-colors'
                        }
                      >
                        {/* Standard Name */}
                        <td className="py-3 px-3.5 font-bold text-slate-800 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
                            {struct.std}
                          </span>
                        </td>

                        {/* Nine Installment Fields */}
                        {INSTALLMENT_HEADERS.map(({ key }) => (
                          <td key={key} className="py-2.5 px-2 text-right whitespace-nowrap">
                            {isEditing ? (
                              <input
                                type="number"
                                min="0"
                                step="50"
                                value={editedMatrixRow[key] ?? ''}
                                onChange={(e) => handleMatrixCellChange(key, e.target.value)}
                                className="w-20 px-1.5 py-1 text-right text-xs font-bold text-slate-800 bg-white border border-[#044D3A] rounded focus:outline-none focus:ring-1 focus:ring-[#044D3A]"
                              />
                            ) : (
                              <span className="font-medium text-slate-700">
                                ₹{(parseFloat(struct[key]) || 0).toLocaleString('en-IN')}
                              </span>
                            )}
                          </td>
                        ))}

                        {/* Total Base Fee */}
                        <td className="py-3 px-3.5 text-right font-black text-slate-900 whitespace-nowrap">
                          ₹
                          {(isEditing
                            ? editedMatrixRow.total_base_fee || 0
                            : parseFloat(struct.total_base_fee) || 0
                          ).toLocaleString('en-IN')}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3.5 text-center whitespace-nowrap">
                          {isEditing ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                disabled={savingStructure}
                                onClick={() => handleSaveStructure(struct.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold text-white bg-[#044D3A] hover:bg-[#033c2d] transition shadow-xs cursor-pointer"
                              >
                                {savingStructure ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Save className="w-3 h-3" />
                                )}
                                Save
                              </button>
                              <button
                                type="button"
                                disabled={savingStructure}
                                onClick={handleCancelEditStructure}
                                className="px-2 py-1 rounded-md text-[11px] font-bold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStartEditStructure(struct)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-700 hover:text-[#044D3A] hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
                            >
                              <Edit className="w-3 h-3" />
                              Edit
                            </button>
                          )}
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

      {/* ── EDIT / COLLECT STUDENT FEE MODAL ──────────────────────────────── */}
      {selectedStudentForEdit && (
        <EditStudentFeeModal
          student={selectedStudentForEdit}
          academicYear={academicYear}
          classFeeStructure={currentClassStructure}
          onClose={() => setSelectedStudentForEdit(null)}
          onSuccess={() => {
            fetchLedgers();
          }}
        />
      )}

      {/* ── COLLECT FEE / ADD PAYMENT MODAL ────────────────────────────────── */}
      {isCollectFeeModalOpen && (
        <CollectFeeModal
          isOpen={isCollectFeeModalOpen}
          onClose={() => {
            setIsCollectFeeModalOpen(false);
            setCollectFeeInitialStudent(null);
          }}
          onSuccess={(receipt) => {
            fetchLedgers();
            fetchStructures();
            if (receipt) {
              setSuccessBanner(
                `Payment of ₹${(parseFloat(receipt.amount_paid) || 0).toLocaleString('en-IN')} recorded successfully for ${receipt.full_name} (Receipt: ${receipt.receipt_no})`
              );
              setTimeout(() => setSuccessBanner(null), 6000);
            }
          }}
          academicYear={academicYear}
          initialStd={std}
          initialDiv={divName}
          initialStudent={collectFeeInitialStudent}
        />
      )}
    </div>
  );
}
