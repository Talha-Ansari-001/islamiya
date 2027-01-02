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
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import Login from './components/Login';
import { logout, setUnauthorizedHandler } from './api';

const Dashboard = lazy(() => import('./components/Dashboard'));
const StudentDirectory = lazy(() => import('./components/StudentDirectory'));
const ExportHub = lazy(() => import('./components/ExportHub'));
const MarksEntry = lazy(() => import('./components/MarksEntry'));
const FeesManagement = lazy(() => import('./components/FeesManagement'));
const FeeCollectionsHistory = lazy(() => import('./components/FeeCollectionsHistory'));
const CertificateHub = lazy(() => import('./components/CertificateHub'));
const UserManagement = lazy(() => import('./components/UserManagement'));
const AuditLogViewer = lazy(() => import('./components/AuditLogViewer'));

const ALL_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Building2, desc: 'School overview & metrics', roles: ['admin', 'staff', 'accountant'] },
  { id: 'students', label: 'Student Directory', icon: Users, desc: 'Master records & admission', roles: ['admin', 'staff'] },
  { id: 'fees', label: 'Fees & Collections', icon: Wallet, desc: 'Ledgers, installments & receipts', roles: ['admin', 'accountant'] },
  { id: 'history', label: 'Sales / Fee Register', icon: Receipt, desc: 'Audit log, re-print & void', roles: ['admin', 'accountant'] },
  { id: 'certificates', label: 'Bonafide Certificates', icon: Award, desc: 'Bonafide & character issuance', roles: ['admin', 'accountant', 'staff'] },
  { id: 'exports', label: 'ID Cards & Exports', icon: CreditCard, desc: 'Direct Excel downloads', roles: ['admin', 'staff'] },
  { id: 'marks', label: 'Marks Entry Grid', icon: GraduationCap, desc: 'Grading & subject results', roles: ['admin', 'staff'] },
  { id: 'users', label: 'User Management', icon: Shield, desc: 'Manage ERP accounts & roles', roles: ['admin'] },
  { id: 'audit', label: 'Audit Logs', icon: FileSpreadsheet, desc: 'Activity & login tracking', roles: ['admin'] },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sessionMessage, setSessionMessage] = useState('');
  const [academicYear, setAcademicYear] = useState(() => {
    const d = new Date();
    const start = d.getMonth() >= 5 ? d.getFullYear() : d.getFullYear() - 1;
    return `${start}-${start + 1}`;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Icon-only sidebar (desktop only), remembered between visits
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('hmy_sidebar_collapsed') === '1';
    } catch (_) {
      return false;
    }
  });
  const toggleSidebar = () => {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem('hmy_sidebar_collapsed', collapsed ? '0' : '1');
    } catch (_) {
      // Storage blocked: the choice just won't be remembered
    }
  };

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

  useEffect(() => {
    setUnauthorizedHandler(() => {
      localStorage.removeItem('hmy_user');
      localStorage.removeItem('hmy_session_expiry');
      setUser(null);
      setActiveTab('dashboard');
      setSessionMessage('Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem('hmy_user');
    const expiry = localStorage.getItem('hmy_session_expiry');

    if (storedUser && expiry) {
      if (Date.now() > parseInt(expiry, 10)) {
        handleLogout();
      } else {
        try {
          setUser(JSON.parse(storedUser));
        } catch (_) {
          localStorage.removeItem('hmy_user');
          localStorage.removeItem('hmy_session_expiry');
        }
      }
    }
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (_) {
      // Ignore logout API errors; always clear local state
    }
    localStorage.removeItem('hmy_user');
    localStorage.removeItem('hmy_session_expiry');
    setSessionMessage('');
    setUser(null);
    setActiveTab('dashboard');
  };

  const permittedNavItems = useMemo(
    () => (user ? ALL_NAV_ITEMS.filter((item) => item.roles.includes(user.role)) : []),
    [user?.role]
  );

  if (!user) {
    return (
      <Login
        sessionMessage={sessionMessage}
        onLoginSuccess={(u) => {
          setSessionMessage('');
          setUser(u);
          setActiveTab('dashboard');
        }}
      />
    );
  }

  const canAccess = (tabId) => permittedNavItems.some((item) => item.id === tabId);
  const handleNavigate = (tabId) => {
    if (canAccess(tabId)) {
      setActiveTab(tabId);
    }
  };
  const closeDrawer = () => setMobileMenuOpen(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col antialiased w-full max-w-full overflow-x-clip">
      {/* Mobile top bar */}
      <div className="lg:hidden bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#044D3A] text-white flex items-center justify-center font-semibold text-sm">
            H
          </div>
          <div>
            <h1 className="text-xs font-semibold text-[#0F172A] leading-tight">H.M.Y. Matru English</h1>
            <p className="text-[10px] text-[#475569]">{user.role === 'staff' ? 'Principal' : user.role} Portal</p>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] transition-colors"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex-1 flex w-full">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 bg-white border-r border-[#E2E8F0] flex flex-col transition-all duration-300 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${collapsed ? 'lg:w-[76px]' : ''} ${mobileMenuOpen ? 'translate-x-0 shadow-lg' : '-translate-x-full'}`}
        >
          {/* Logo header */}
          <div className={`p-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2 ${collapsed ? 'lg:flex-col' : ''}`}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#044D3A] text-white flex items-center justify-center font-semibold text-sm shadow-sm">
                H
              </div>
              <div className={collapsed ? 'lg:hidden' : ''}>
                <h1 className="text-xs font-semibold text-[#0F172A] tracking-tight">H.M.Y. MATRU ENGLISH</h1>
                <p className="text-[10px] text-[#044D3A] font-medium mt-0.5">{user.role === 'staff' ? 'Principal' : user.role} Portal</p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-[#475569] hover:text-[#0F172A] p-1"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:block p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#044D3A] transition-colors cursor-pointer"
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Links */}
          <div className={`flex-1 overflow-y-auto px-4 py-5 space-y-1 ${collapsed ? 'lg:px-3 lg:[@media(min-height:640px)]:overflow-visible' : ''}`}>
            <div className={`text-[10px] font-medium text-[#94A3B8] px-3 mb-3 uppercase tracking-tight ${collapsed ? 'lg:hidden' : ''}`}>
              Modules ({user.role === 'staff' ? 'Principal' : user.role})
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
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative ${collapsed ? 'lg:justify-center lg:px-0' : ''} w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${isActive
                    ? 'bg-[#044D3A]/10 text-[#044D3A] font-medium'
                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] font-medium'
                    }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#044D3A]' : 'text-[#94A3B8]'}`} />
                  <div className={collapsed ? 'lg:hidden' : ''}>
                    <div className="text-xs font-medium">{item.label}</div>
                    <div className={`text-[10px] mt-0.5 line-clamp-1 ${isActive ? 'text-[#044D3A]' : 'text-[#94A3B8]'}`}>
                      {item.desc}
                    </div>
                  </div>
                  {collapsed && (
                    <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden whitespace-nowrap rounded-md bg-[#334155] px-2.5 py-1 text-[11px] font-medium text-white shadow-md lg:group-hover:block lg:group-focus-visible:block">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* User profile & Logout footer */}
          <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC]/50">
            <div className={`flex items-center justify-between gap-2 mb-3 px-2 ${collapsed ? 'lg:flex-col lg:px-0 lg:mb-0' : ''}`}>
              {collapsed && (
                <div title={user.full_name} className="hidden lg:flex w-8 h-8 rounded-full bg-[#044D3A]/10 text-[#044D3A] text-[10px] font-semibold items-center justify-center">
                  {user.username.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className={collapsed ? 'lg:hidden' : ''}>
                <div className="text-xs font-medium text-[#0F172A]">{user.full_name}</div>
                <div className="text-[10px] text-[#475569] font-medium">Role: {user.role === 'staff' ? 'Principal' : user.role}</div>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="p-2 rounded-lg border border-[#E2E8F0] text-[#044D3A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 flex flex-col bg-[#F8FAFC]">
          {/* Top header bar */}
          <header className="hidden lg:flex bg-white border-b border-[#E2E8F0]/90 h-16 px-6 items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-4">
              <h2 className="text-xs font-semibold text-[#0F172A] uppercase tracking-tight">
                {permittedNavItems.find((i) => i.id === activeTab)?.label || 'Dashboard'}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-[#F1F5F9] border border-[#E2E8F0] px-3 py-1.5 rounded-lg text-[10px] font-medium text-[#475569]">
                <span>Academic Year:</span>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="bg-transparent text-[#044D3A] focus:outline-none cursor-pointer font-medium"
                >
                  {academicYearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr.replace('-', '–')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="h-5 w-[1px] bg-[#E2E8F0]" />

              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#044D3A]/10 text-[#044D3A] font-medium text-[10px] flex items-center justify-center">
                  {user.username.slice(0, 2).toUpperCase()}
                </div>
                <div className="text-left">
                  <div className="text-xs font-medium text-[#0F172A]">{user.full_name}</div>
                  <div className="text-[10px] text-[#475569]">{user.role === 'staff' ? 'Principal' : user.role}</div>
                </div>
              </div>
            </div>
          </header>

          {/* Active Tab View */}
          <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto flex-1">
            <Suspense
              fallback={
                <div className="py-20 text-center">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#044D3A]" />
                  <span className="text-[10px] text-[#475569] mt-2 block font-medium">Loading module...</span>
                </div>
              }
            >
              {(activeTab === 'dashboard' || !canAccess(activeTab)) && (
                <Dashboard academicYear={academicYear} onNavigate={handleNavigate} currentUser={user} />
              )}
              {activeTab === 'students' && canAccess('students') && (
                <StudentDirectory academicYear={academicYear} currentUser={user} />
              )}
              {activeTab === 'fees' && canAccess('fees') && (
                <FeesManagement academicYear={academicYear} currentUser={user} />
              )}
              {activeTab === 'history' && canAccess('history') && (
                <FeeCollectionsHistory academicYear={academicYear} currentUser={user} />
              )}
              {activeTab === 'certificates' && canAccess('certificates') && (
                <CertificateHub academicYear={academicYear} currentUser={user} />
              )}
              {activeTab === 'exports' && canAccess('exports') && (
                <ExportHub academicYear={academicYear} />
              )}
              {activeTab === 'marks' && canAccess('marks') && (
                <MarksEntry academicYear={academicYear} />
              )}
              {activeTab === 'users' && user.role === 'admin' && <UserManagement />}
              {activeTab === 'audit' && user.role === 'admin' && <AuditLogViewer />}
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}