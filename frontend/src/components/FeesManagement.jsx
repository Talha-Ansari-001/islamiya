import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Wallet,
  CreditCard,
  Search,
  Users,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Receipt,
  RotateCcw,
  Edit,
  Loader2,
  Table,
  Plus,
} from 'lucide-react';
import {
  getStudentFeeLedgers,
  getFeeStructures,
} from '../api';
import EditStudentFeeModal from './EditStudentFeeModal';
import CollectFeeModal from './CollectFeeModal';
import FeeMatrix from './FeeMatrix';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];

const DIVISIONS = ['Division A', 'Division B', 'Division C', 'Division D'];

export default function FeesManagement({ academicYear = '2026-2027' }) {
  const [activeTab, setActiveTab] = useState('ledgers');

  const [std, setStd] = useState('Jr. KG');
  const [divName, setDivName] = useState('Division A');
  const [search, setSearch] = useState('');

  const [students, setStudents] = useState([]);
  const [loadingLedgers, setLoadingLedgers] = useState(false);
  const [ledgerError, setLedgerError] = useState('');
  const [selectedStudentForEdit, setSelectedStudentForEdit] = useState(null);
  const [isCollectFeeModalOpen, setIsCollectFeeModalOpen] = useState(false);
  const [collectFeeInitialStudent, setCollectFeeInitialStudent] = useState(null);
  const [successBanner, setSuccessBanner] = useState(null);

  const [structures, setStructures] = useState([]);
  const [loadingStructures, setLoadingStructures] = useState(false);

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

  const currentClassStructure = useMemo(() => {
    return (
      structures.find((s) => s.std === std) ||
      structures.find((s) => s.std === selectedStudentForEdit?.std) ||
      null
    );
  }, [structures, std, selectedStudentForEdit]);

  const filteredStudents = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.toLowerCase().trim();
    return students.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.gr_no?.toLowerCase().includes(q)
    );
  }, [students, search]);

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

  const handleRefreshAll = useCallback(() => {
    fetchLedgers();
    fetchStructures();
  }, [fetchLedgers, fetchStructures]);

  return (
    <div className="space-y-6">
      {/* Top Page Header & Tabs */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#044D3A] text-white flex items-center justify-center shadow-sm shrink-0">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-[#0F172A] tracking-tight">
                  Fees & Collections Management
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20">
                  {academicYear}
                </span>
              </div>
              <p className="text-[10px] text-[#475569] font-medium mt-0.5">
                Track installment receipts, student balances, concessions, and class matrix schedules
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => {
                setCollectFeeInitialStudent(null);
                setIsCollectFeeModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg bg-[#044D3A] hover:bg-[#033c2d] text-white text-xs sm:text-sm font-medium shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Collect Fee</span>
            </button>

            <div className="flex items-center bg-[#F1F5F9] p-1 rounded-lg border border-[#E2E8F0]">
              <button
                onClick={() => setActiveTab('ledgers')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${
                  activeTab === 'ledgers'
                    ? 'bg-white text-[#044D3A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Users className="w-3 h-3" />
                <span className="hidden xs:inline sm:inline">Student Fee Ledgers</span>
                <span className="xs:hidden sm:hidden">Ledgers</span>
              </button>
              <button
                onClick={() => setActiveTab('matrix')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${
                  activeTab === 'matrix'
                    ? 'bg-white text-[#044D3A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Table className="w-3 h-3" />
                <span className="hidden xs:inline sm:inline">Class Default Matrix</span>
                <span className="xs:hidden sm:hidden">Matrix</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar (Matches Student Directory) */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-sm flex flex-wrap gap-3 items-end">
        <div className="flex flex-col min-w-[150px] flex-1 sm:flex-initial">
          <label className="text-[11px] font-semibold text-[#475569] mb-1 uppercase tracking-wide">
            Standard Filter
          </label>
          <select
            value={std}
            onChange={(e) => setStd(e.target.value)}
            className="h-10 border border-[#CBD5E1] rounded-lg px-3 text-xs sm:text-sm font-medium bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] transition-colors cursor-pointer"
          >
            {STANDARDS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col min-w-[145px] flex-1 sm:flex-initial">
          <label className="text-[11px] font-semibold text-[#475569] mb-1 uppercase tracking-wide">
            Division Filter
          </label>
          <select
            value={divName}
            onChange={(e) => setDivName(e.target.value)}
            className="h-10 border border-[#CBD5E1] rounded-lg px-3 text-xs sm:text-sm font-medium bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] transition-colors cursor-pointer"
          >
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {activeTab === 'ledgers' && (
          <div className="flex flex-col w-full sm:flex-1 sm:min-w-[220px]">
            <label className="text-[11px] font-semibold text-[#475569] mb-1 uppercase tracking-wide">
              Search Student
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                placeholder="Search by student name, GR No, or surname..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 border border-[#CBD5E1] rounded-lg pl-9 pr-3 text-xs sm:text-sm w-full bg-white font-medium text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] transition-colors"
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-2.5 py-2 text-xs text-[#475569] font-medium whitespace-nowrap ml-auto sm:ml-0">
          {activeTab === 'ledgers' && (
            <span>
              Showing <strong className="text-[#044D3A] font-bold">{filteredStudents.length}</strong> enrolled records
            </span>
          )}
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={loadingLedgers || loadingStructures}
            title="Refresh ledger data"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loadingLedgers || loadingStructures ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Net Class Dues</span>
            <div className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#475569] flex items-center justify-center shadow-sm">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-lg font-semibold text-[#0F172A]">
            ₹{stats.totalExpected.toLocaleString('en-IN')}
          </div>
          <p className="text-[10px] text-[#475569] mt-1">
            Expected from {stats.count} students (after ₹{stats.totalConcession.toLocaleString('en-IN')} concessions)
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Total Collected</span>
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#044D3A] flex items-center justify-center shadow-sm">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-lg font-semibold text-[#044D3A]">
            ₹{stats.totalCollected.toLocaleString('en-IN')}
          </div>
          <div className="flex items-center gap-1 text-[10px] text-[#044D3A] font-medium mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>{stats.collectionRate}% Collection Rate</span>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Balance Outstanding</span>
            <div className="w-8 h-8 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center shadow-sm">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-lg font-semibold text-[#B91C1C]">
            ₹{stats.totalBalance.toLocaleString('en-IN')}
          </div>
          <p className="text-[10px] text-[#475569] mt-1">
            Total pending dues for {std} • {divName}
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-[#475569] uppercase tracking-tight">Clearance Status</span>
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#044D3A] flex items-center justify-center shadow-sm">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-lg font-semibold text-[#0F172A]">
            {stats.fullyPaidCount} / {stats.count}
          </div>
          <p className="text-[10px] text-[#475569] mt-1">
            Students with zero outstanding balance
          </p>
        </div>
      </div>

      {/* TAB 1: Student Fee Ledgers */}
      {activeTab === 'ledgers' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-sm overflow-hidden">
          {successBanner && (
            <div className="p-4 bg-[#ECFDF5] border-b border-[#044D3A]/20 text-[#044D3A] text-[10px] font-medium flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3 text-[#044D3A]" />
                <span>{successBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccessBanner(null)}
                className="text-[#044D3A] hover:text-[#033c2d] font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {ledgerError && (
            <div className="p-4 bg-[#FEF2F2] border-b border-[#FECACA] text-[#B91C1C] text-[10px] font-medium flex items-center gap-2">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>{ledgerError}</span>
            </div>
          )}

          {loadingLedgers ? (
            <div className="py-16 flex flex-col items-center justify-center text-[#475569] gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-[#044D3A]" />
              <p className="text-[10px] font-semibold">Loading student fee records...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-12 text-center text-[#475569]">
              <Users className="w-6 h-6 mx-auto text-[#94A3B8] mb-2" />
              <p className="text-sm font-medium">No students found for this class and division.</p>
              <p className="text-[10px] text-[#475569] mt-1">
                Try selecting another Standard or Division in the filter above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] shadow-sm m-3 sm:m-5 mt-0">
              <table className="w-full text-left text-[10px] border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC]/50 text-[#475569] font-medium border-b border-[#E2E8F0] text-[10px] uppercase tracking-tight">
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
                <tbody className="divide-y divide-[#E2E8F0] font-medium">
                  {filteredStudents.map((st) => {
                    const balance = parseFloat(st.balance_amount) || 0;
                    const paid = parseFloat(st.paid_amount) || 0;
                    const net = parseFloat(st.net_payable) || 0;
                    const comp = parseFloat(st.compensation) || 0;
                    const total = parseFloat(st.total_fee) || 0;

                    return (
                      <tr key={st.student_id} className="hover:bg-[#F8FAFC]/50 transition-colors">
                        <td className="py-3 px-4 font-mono font-medium text-[#475569] whitespace-nowrap">
                          {st.gr_no}
                        </td>

                        <td className="py-3 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="truncate max-w-[150px] sm:max-w-xs block" title={st.name}>{st.name}</span>
                            {st.remarks && (
                              <span className="inline-block w-2 h-2 rounded-full bg-[#F59E0B] shrink-0" title={`Remarks: ${st.remarks}`} />
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                          <span className="font-medium text-[#0F172A]">{st.std}</span>
                          <span className="text-[#94A3B8] mx-1">•</span>
                          <span className="text-[#475569]">{st.div_name}</span>
                        </td>

                        <td className="py-3 px-4 text-right font-medium text-[#475569] whitespace-nowrap">
                          ₹{total.toLocaleString('en-IN')}
                        </td>

                        <td className="py-3 px-4 text-right font-medium whitespace-nowrap">
                          {comp > 0 ? (
                            <span className="text-[#92400e] font-semibold">- ₹{comp.toLocaleString('en-IN')}</span>
                          ) : (
                            <span className="text-[#94A3B8]">-</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right font-bold text-[#0F172A] whitespace-nowrap">
                          ₹{net.toLocaleString('en-IN')}
                        </td>

                        <td className="py-3 px-4 text-right font-bold text-[#044D3A] whitespace-nowrap">
                          ₹{paid.toLocaleString('en-IN')}
                        </td>

                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {balance === 0 ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/30">
                              <CheckCircle2 className="w-2.5 h-2.5 text-[#044D3A]" />
                              Paid
                            </span>
                          ) : balance > 0 ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold bg-[#FEF2F2] text-[#B91C1C] border border-[#B91C1C]/30 shadow-sm">
                              <AlertCircle className="w-2.5 h-2.5 text-[#B91C1C]" />
                              ₹{balance.toLocaleString('en-IN')} Due
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold bg-[#F1F5F9] text-[#475569] border border-[#475569]/30">
                              ₹{Math.abs(balance).toLocaleString('en-IN')} Adv.
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCollectFeeInitialStudent(st);
                                setIsCollectFeeModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold text-[#044D3A] bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#044D3A]/20 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-colors cursor-pointer"
                              title="Collect fee payment"
                            >
                              <Receipt className="w-2.5 h-2.5" />
                              Collect Fee
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedStudentForEdit(st)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-medium text-[#0F172A] hover:text-[#044D3A] bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#94A3B8]/20 transition-colors cursor-pointer"
                              title="Edit installments & concession"
                            >
                              <Edit className="w-2 h-2" />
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

      {/* TAB 2: Class Default Installment Matrix */}
      {activeTab === 'matrix' && (
        <FeeMatrix
          structures={structures}
          loading={loadingStructures}
          onRefresh={async () => {
            await fetchStructures();
            await fetchLedgers();
          }}
        />
      )}

      {/* Edit / Collect Student Fee Modal */}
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

      {/* Collect Fee / Add Payment Modal */}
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
                `Payment of ₹${(parseFloat(receipt.amount_paid) || 0).toLocaleString('en-IN')} recorded for ${receipt.full_name} (Receipt: ${receipt.receipt_no})`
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