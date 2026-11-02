import { useState, lazy, Suspense } from 'react';
import {
  GraduationCap,
  Users,
  Building2,
  CreditCard,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  Menu,
  X,
  Wallet,
  Receipt,
} from 'lucide-react';
const Dashboard = lazy(() => import('./components/Dashboard'));
const StudentDirectory = lazy(() => import('./components/StudentDirectory'));
const ExportHub = lazy(() => import('./components/ExportHub'));
const MarksEntry = lazy(() => import('./components/MarksEntry'));
const FeesManagement = lazy(() => import('./components/FeesManagement'));
const FeeCollectionsHistory = lazy(() => import('./components/FeeCollectionsHistory'));

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Building2, desc: 'School overview & metrics' },
  { id: 'students', label: 'Student Directory', icon: Users, desc: 'Master records & admission' },
  { id: 'fees', label: 'Fees & Collections', icon: Wallet, desc: 'Ledgers, installments & receipts' },
  { id: 'history', label: 'Sales / Fee Register', icon: Receipt, desc: 'Audit log, re-print & void' }, // Added
  { id: 'exports', label: 'ID Cards & Exports', icon: CreditCard, desc: 'Direct Excel downloads' },
  { id: 'marks', label: 'Marks Entry Grid', icon: GraduationCap, desc: 'Grading & subject results' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeDrawer = () => setMobileMenuOpen(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col antialiased w-full max-w-full overflow-x-hidden">

      {/* ── Mobile-only top bar ──────────────────────────────────────
          Hidden on md and above; desktop uses the sidebar header instead.
      ──────────────────────────────────────────────────────────────── */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between gap-2.5 px-3.5 sm:px-4 h-14">
          {/* Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 cursor-pointer"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* App title + academic year badge */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="w-7 h-7 rounded-lg bg-[#044D3A] flex items-center justify-center shrink-0 shadow-xs">
              <GraduationCap className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs sm:text-sm font-bold tracking-tight text-[#1E293B] truncate">
              H.M.Y. Matru English School
            </span>
            <span className="shrink-0 inline-block px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#EAF8F4] text-[#044D3A] border border-[#044D3A]/20">
              {academicYear}
            </span>
          </div>

          {/* Admin pill */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-full px-2.5 py-1 shadow-2xs shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
            </span>
            <span className="text-xs font-bold text-[#1E293B]">Admin</span>
          </div>
        </div>
      </header>

      {/* ── Body: sidebar + main ─────────────────────────────────────── */}
      <div className="flex-1 flex w-full max-w-[1700px] mx-auto">

        {/* ── Dark backdrop (mobile only) ──────────────────────────── */}
        {mobileMenuOpen && (
          <div
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            aria-hidden="true"
          />
        )}

        {/* ── Sidebar / slide-over drawer ──────────────────────────────
            Mobile: fixed slide-over (z-50, transform-based open/close).
            Desktop (md+): static in flow, always visible, no transform.
        ──────────────────────────────────────────────────────────────── */}
        <aside
          className={`
            fixed top-0 left-0 bottom-0 z-50 w-72
            bg-white border-r border-slate-200
            flex flex-col justify-between
            transition-transform duration-300 ease-in-out
            ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
            md:static md:translate-x-0 md:h-auto md:z-auto
          `}
        >
          {/* ── Drawer header (mobile: title + close button) ── */}
          <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#044D3A] flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-bold text-[#1E293B]">H.M.Y. Matru English School</span>
            </div>
            <button
              onClick={closeDrawer}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* ── Desktop sidebar brand ── */}
          <div className="hidden md:flex items-center gap-3 px-4 py-5 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-[#044D3A] flex items-center justify-center text-white shadow-md shadow-[#044D3A]/20 shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#1E293B] truncate">H.M.Y. Matru English School</div>
              <div className="text-[11px] text-slate-500 font-medium truncate">Bhiwandi • Govt. Recognised</div>
            </div>
          </div>

          {/* ── Academic year + nav ── */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {/* Academic year selector (sidebar, desktop) */}
            <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 shrink-0">
                Year:
              </span>
              <div className="relative flex-1">
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full bg-transparent text-xs font-bold text-[#044D3A] pr-5 focus:outline-none cursor-pointer appearance-none"
                >
                  <option value="2025-2026">2025–26</option>
                  <option value="2026-2027">2026–27</option>
                  <option value="2027-2028">2027–28</option>
                </select>
                <ChevronDown className="w-3 h-3 text-[#044D3A] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              {/* Admin pill (desktop, inside sidebar) */}
              <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 rounded-full px-2 py-1 shadow-2xs shrink-0">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                </span>
                <span className="text-[11px] font-bold text-[#1E293B]">Admin</span>
              </div>
            </div>

            {/* Navigation */}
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
                        closeDrawer();
                      }}
                      className={`
                        w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer font-medium text-sm
                        ${isActive
                          ? 'bg-[#EAF8F4] text-[#044D3A] font-semibold shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }
                      `}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${isActive
                          ? 'bg-[#044D3A] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600'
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

          {/* ── Aadhaar compliance card ── */}
          <div className="p-4 pt-0">
            <div className="bg-gradient-to-br from-[#EAF8F4] to-emerald-50/70 border border-[#044D3A]/20 rounded-2xl p-4 shadow-2xs relative overflow-hidden">
              <div className="absolute top-0 right-0 -mt-2 -mr-2 w-16 h-16 bg-[#044D3A]/5 rounded-full pointer-events-none" />
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-[#044D3A] text-white shadow-xs shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#044D3A] uppercase tracking-wide">
                    Aadhaar Compliance
                  </h4>
                  <p className="text-[11px] text-slate-600 font-medium mt-1 leading-snug">
                    Student identity records are AES-256 encrypted per UIDAI & DPDP standards.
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

        {/* ── Main content ──────────────────────────────────────────── */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 min-w-0 max-w-full overflow-x-hidden">
          <Suspense fallback={<div className="flex items-center justify-center h-64 text-slate-400 text-sm">Loading...</div>}>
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
            {activeTab === 'history' && (
              <FeeCollectionsHistory academicYear={academicYear} />
            )}
            {activeTab === 'exports' && (
              <ExportHub academicYear={academicYear} />
            )}
            {activeTab === 'marks' && (
              <MarksEntry academicYear={academicYear} />
            )}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
