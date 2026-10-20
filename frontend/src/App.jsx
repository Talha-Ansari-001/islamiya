import { useState } from 'react';
import {
  GraduationCap,
  Users,
  Building2,
  CreditCard,
  ShieldCheck,
  ClipboardList,
  Sparkles,
  ChevronDown,
  Menu,
  X,
  Wallet,
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import StudentDirectory from './components/StudentDirectory';
import ExportHub from './components/ExportHub';
import MarksEntry from './components/MarksEntry';
import FeesManagement from './components/FeesManagement';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Building2, desc: 'School overview & metrics' },
  { id: 'students', label: 'Student Directory', icon: Users, desc: 'Master records & admission' },
  { id: 'fees', label: 'Fees & Collections', icon: Wallet, desc: 'Ledgers, installments & receipts' },
  { id: 'exports', label: 'ID Cards & Exports', icon: CreditCard, desc: 'Direct Excel downloads' },
  { id: 'marks', label: 'Marks Entry Grid', icon: GraduationCap, desc: 'Grading & subject results' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col antialiased">
      {/* ─────────────────────────────────────────────────────────────
          TOP HEADER
      ─────────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-xs backdrop-blur-md">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          {/* Mobile menu trigger & School brand */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#044D3A] flex items-center justify-center text-white shadow-md shadow-[#044D3A]/20">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#1E293B]">
                    Islamiya English School
                  </h1>
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20">
                    Jr. KG – 10th
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium hidden sm:block">
                  Recognized by Govt. of Maharashtra • Bhiwandi Division
                </p>
              </div>
            </div>
          </div>

          {/* Right Header Controls: Academic Year Selector & Admin Pill */}
          <div className="flex items-center gap-3">
            {/* Academic Year Selector */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 hidden md:inline">
                Academic Year:
              </span>
              <div className="relative">
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-bold text-[#044D3A] pr-6 pl-1 py-0.5 focus:outline-none cursor-pointer appearance-none"
                >
                  <option value="2025-2026">2025–2026</option>
                  <option value="2026-2027">2026–2027 (Current)</option>
                  <option value="2027-2028">2027–2028</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#044D3A] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Admin Pill */}
            <div className="flex items-center gap-2.5 bg-white border border-slate-200/90 rounded-full pl-2 pr-3.5 py-1.5 shadow-2xs">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
              </span>
              <div className="text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#1E293B]">Admin Portal</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                    Staff
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          BODY: LEFT SIDEBAR + MAIN CONTENT
      ─────────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex w-full max-w-[1700px] mx-auto">
        {/* Left Sidebar */}
        <aside
          className={`
            fixed lg:sticky top-18 z-30 h-[calc(100vh-4.5rem)] w-72 bg-white border-r border-slate-200 flex flex-col justify-between p-4 transition-transform duration-200 ease-in-out
            ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          {/* Navigation Links */}
          <div className="space-y-6">
            <div className="space-y-1">
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                School Modules
              </p>
              <nav className="space-y-1.5 pt-1">
                {NAV_ITEMS.map(({ id, label, icon: Icon, desc }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        setActiveTab(id);
                        setMobileMenuOpen(false);
                      }}
                      className={`
                        w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer font-medium text-sm
                        ${
                          isActive
                            ? 'bg-[#EAF8F4] text-[#044D3A] font-semibold shadow-2xs'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }
                      `}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                          isActive
                            ? 'bg-[#044D3A] text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 group-hover:text-slate-900'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="truncate">{label}</div>
                        <div className="text-[11px] text-slate-400 font-normal truncate">{desc}</div>
                      </div>
                      {isActive && (
                        <div className="w-1.5 h-6 rounded-full bg-[#044D3A]" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Dedicated Aadhaar Security Compliance Notice Card */}
          <div className="mt-auto pt-4">
            <div className="bg-gradient-to-br from-[#EAF8F4] to-emerald-50/70 border border-[#044D3A]/20 rounded-2xl p-4 shadow-2xs relative overflow-hidden">
              <div className="absolute top-0 right-0 -mt-2 -mr-2 w-16 h-16 bg-[#044D3A]/5 rounded-full pointer-events-none" />
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-[#044D3A] text-white shadow-xs shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-[#044D3A] uppercase tracking-wide">
                      Aadhaar Compliance
                    </h4>
                    <span className="flex h-2 w-2 relative">
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#044D3A]"></span>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 font-medium mt-1 leading-snug">
                    All student identity records are stored as AES-256 binary ciphertexts. Identity values are masked on presentation per UIDAI & DPDP standards.
                  </p>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#044D3A]/10 flex items-center justify-between text-[10px] text-[#044D3A] font-semibold">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> AES-256-CBC Encrypted
                </span>
                <span className="bg-white/80 px-2 py-0.5 rounded-full border border-[#044D3A]/20">
                  Protected
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/30 backdrop-blur-2xs z-20 lg:hidden"
          />
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0 max-w-full">
          {activeTab === 'dashboard' && (
            <Dashboard
              academicYear={academicYear}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}
          {activeTab === 'students' && (
            <StudentDirectory academicYear={academicYear} />
          )}
          {activeTab === 'fees' && (
            <FeesManagement academicYear={academicYear} />
          )}
          {activeTab === 'exports' && (
            <ExportHub academicYear={academicYear} />
          )}
          {activeTab === 'marks' && (
            <MarksEntry academicYear={academicYear} />
          )}
        </main>
      </div>
    </div>
  );
}
