import { useState, lazy, Suspense, useEffect, useMemo } from 'react';
import {
  GraduationCap,
  Users,
  Building2,
  CreditCard,
  Wallet,
  Receipt,
  Award,
  Shield,
  FileSpreadsheet,
  LogOut,
  Menu,
  X,
  Loader2,
} from 'lucide-react';
import Login from './components/Login';

const Dashboard = lazy(() => import('./components/Dashboard'));
const StudentDirectory = lazy(() => import('./components/StudentDirectory'));
const ExportHub = lazy(() => import('./components/ExportHub'));
const MarksEntry = lazy(() => import('./components/MarksEntry'));
const FeesManagement = lazy(() => import('./components/FeesManagement'));
const FeeCollectionsHistory = lazy(() => import('./components/FeeCollectionsHistory'));
const CertificateHub = lazy(() => import('./components/CertificateHub'));
const UserManagement = lazy(() => import('./components/UserManagement')); // Admin only
const AuditLogViewer = lazy(() => import('./components/AuditLogViewer')); // Admin only

const ALL_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Building2, desc: 'School overview & metrics', roles: ['admin', 'staff', 'accountant'] },
  { id: 'students', label: 'Student Directory', icon: Users, desc: 'Master records & admission', roles: ['admin', 'staff'] },
  { id: 'fees', label: 'Fees & Collections', icon: Wallet, desc: 'Ledgers, installments & receipts', roles: ['admin', 'accountant'] },
  { id: 'history', label: 'Sales / Fee Register', icon: Receipt, desc: 'Audit log, re-print & void', roles: ['admin', 'accountant'] },
  { id: 'certificates', label: 'Certificates', icon: Award, desc: 'Bonafide & character issuance', roles: ['admin', 'accountant', 'staff'] }, // Added staff per latest prompt review
  { id: 'exports', label: 'ID Cards & Exports', icon: CreditCard, desc: 'Direct Excel downloads', roles: ['admin', 'staff'] },
  { id: 'marks', label: 'Marks Entry Grid', icon: GraduationCap, desc: 'Grading & subject results', roles: ['admin', 'staff'] },
  { id: 'users', label: 'User Management', icon: Shield, desc: 'Manage ERP accounts & roles', roles: ['admin'] },
  { id: 'audit', label: 'Audit Logs', icon: FileSpreadsheet, desc: 'Activity & login tracking', roles: ['admin'] },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [academicYear, setAcademicYear] = useState(() => {
    const d = new Date();
    const start = d.getMonth() >= 5 ? d.getFullYear() : d.getFullYear() - 1;
    return `${start}-${start + 1}`;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const academicYearOptions = useMemo(() => {
    const d = new Date();
    const currentStart = d.getMonth() >= 5 ? d.getFullYear() : d.getFullYear() - 1;
    const years = [];
    for (let offset = 1; offset >= -2; offset--) {
      const y = currentStart + offset;
      years.push(`${y}-${y + 1}`);
    }
    return years;
  }, []);

  // Check existing session on mount & enforce 8-hour expiry
  useEffect(() => {
    const token = localStorage.getItem('hmy_token');
    const storedUser = localStorage.getItem('hmy_user');
    const expiry = localStorage.getItem('hmy_session_expiry');

    if (token && storedUser && expiry) {
      if (Date.now() > parseInt(expiry, 10)) {
        // Session expired
        handleLogout();
      } else {
        setUser(JSON.parse(storedUser));
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('hmy_token');
    localStorage.removeItem('hmy_user');
    localStorage.removeItem('hmy_session_expiry');
    setUser(null);
    setActiveTab('dashboard');
  };

  if (!user) {
    return <Login onLoginSuccess={(u) => { setUser(u); setActiveTab('dashboard'); }} />;
  }

  // Filter navigation items based on logged-in user role
  const permittedNavItems = ALL_NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const closeDrawer = () => setMobileMenuOpen(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col antialiased w-full max-w-full overflow-x-hidden">
      {/* Mobile top bar */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#044D3A] text-white flex items-center justify-center font-black text-sm">
            H
          </div>
          <div>
            <h1 className="text-xs font-bold text-slate-800 leading-tight">H.M.Y. Matru English</h1>
            <p className="text-[10px] text-slate-400 capitalize">{user.role} Portal</p>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <div className="flex-1 flex w-full">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 bg-white border-r border-slate-200/90 flex flex-col transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
            }`}
        >
          {/* Logo header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#044D3A] text-white flex items-center justify-center font-black text-lg shadow-md">
                H
              </div>
              <div>
                <h1 className="text-xs font-bold tracking-tight text-slate-800">H.M.Y. MATRU ENGLISH</h1>
                <p className="text-[10px] font-semibold text-[#044D3A] uppercase tracking-wider mt-0.5">
                  {user.role} Portal
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 mb-2">
              Modules ({user.role})
            </div>
            {permittedNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    closeDrawer();
                  }}
                  className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-2xl text-left transition-all duration-200 cursor-pointer ${isActive
                      ? 'bg-[#044D3A] text-white shadow-md shadow-[#044D3A]/20 font-bold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold'
                    }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                  <div>
                    <div className="text-xs">{item.label}</div>
                    <div className={`text-[10px] mt-0.5 line-clamp-1 ${isActive ? 'text-emerald-100' : 'text-slate-400'}`}>
                      {item.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* User profile & Logout footer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center justify-between mb-3 px-2">
              <div>
                <div className="text-xs font-bold text-slate-800">{user.full_name}</div>
                <div className="text-[10px] text-slate-400 font-medium capitalize">Role: {user.role}</div>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="p-2 rounded-xl bg-white border border-slate-200 text-red-600 hover:bg-red-50 transition cursor-pointer shadow-xs"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 flex flex-col bg-[#F8FAFC]">
          {/* Top header bar */}
          <header className="hidden lg:flex bg-white border-b border-slate-200/90 h-18 px-8 items-center justify-between sticky top-0 z-20 shadow-xs">
            <div className="flex items-center gap-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                {permittedNavItems.find((i) => i.id === activeTab)?.label || 'Dashboard'}
              </h2>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700">
                <span>Academic Year:</span>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="bg-transparent text-[#044D3A] focus:outline-none cursor-pointer"
                >
                  {academicYearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr.replace('-', '–')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="h-6 w-[1px] bg-slate-200" />

              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#044D3A]/10 text-[#044D3A] font-bold text-xs flex items-center justify-center uppercase">
                  {user.username.slice(0, 2)}
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-slate-800">{user.full_name}</div>
                  <div className="text-[10px] text-slate-400 capitalize">{user.role}</div>
                </div>
              </div>
            </div>
          </header>

          {/* Active Tab View */}
          <div className="p-4 sm:p-8 max-w-7xl w-full mx-auto flex-1">
            <Suspense
              fallback={
                <div className="py-24 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#044D3A]" />
                  <span className="text-xs text-slate-400 mt-2 block font-medium">Loading module...</span>
                </div>
              }
            >
              {activeTab === 'dashboard' && <Dashboard academicYear={academicYear} onNavigate={setActiveTab} />}
              {activeTab === 'students' && <StudentDirectory academicYear={academicYear} currentUser={user} />}
              {activeTab === 'fees' && <FeesManagement academicYear={academicYear} currentUser={user} />}
              {activeTab === 'history' && <FeeCollectionsHistory academicYear={academicYear} />}
              {activeTab === 'certificates' && <CertificateHub academicYear={academicYear} />}
              {activeTab === 'exports' && <ExportHub academicYear={academicYear} />}
              {activeTab === 'marks' && <MarksEntry academicYear={academicYear} />}
              {activeTab === 'users' && user.role === 'admin' && <UserManagement />}
              {activeTab === 'audit' && user.role === 'admin' && <AuditLogViewer />}
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}