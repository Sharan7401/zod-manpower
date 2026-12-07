import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Users,
  UserCheck,
  CalendarClock,
  Briefcase,
  GitBranch,
  ShieldCheck,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ArrowDownLeft,
  Scale,
  ArrowUpRight,
  Receipt,
  ListTree,
  FileSpreadsheet,
  FolderKanban,
  ArrowLeftRight,
  Landmark,
  CheckSquare,
  BarChart3,
  Wallet,
  UserCog,
  PlayCircle,
  FileCheck2,
  FolderArchive,
  CreditCard,
  ShieldAlert,
  Globe,
  Building2,
  ListChecks,
  PieChart,
  History,
  Settings,
  Sparkles,
  ChevronsLeft,
  ChevronsRight,
  Menu,
  Search,
  Plus,
  Bell,
  LogOut,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatQAR } from '../lib/api';
import { Modal } from './UI';

interface NavLinkItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  matchExact?: boolean;
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, roles, db, logout, switchRole, refreshDb, liveStreaming, setLiveStreaming, lastSyncTime } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [booksOpen, setBooksOpen] = useState(location.pathname.startsWith('/finance'));
  const [createOpen, setCreateOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Quick-create modal states
  const [quickModal, setQuickModal] = useState<'customer' | 'candidate' | 'task' | 'receipt' | 'expense' | null>(null);
  const [quickForm, setQuickForm] = useState<Record<string, string>>({});
  const [quickSaving, setQuickSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setCreateOpen(false);
    setBellOpen(false);
    setProfileOpen(false);
  }, [location.pathname, location.search]);

  if (!user || !db) return null;

  const isAgentOnly = Boolean(user.agentId);

  const isActive = (to: string, exact = false) => {
    const [pathPart, queryPart] = to.split('?');
    if (queryPart) {
      return location.pathname === pathPart && location.search === `?${queryPart}`;
    }
    if (exact) return location.pathname === pathPart && !location.search;
    return location.pathname === pathPart;
  };

  const renderNavLink = (item: NavLinkItem) => {
    const active = isActive(item.to, item.matchExact);
    const Icon = item.icon;
    return (
      <Link
        key={item.to}
        to={item.to}
        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
          active
            ? 'bg-sidebar-primary text-sidebar-primary-foreground font-semibold'
            : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  const openQuickCreate = (type: 'customer' | 'candidate' | 'task' | 'receipt' | 'expense') => {
    setCreateOpen(false);
    setQuickForm({});
    setQuickModal(type);
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickSaving(true);
    try {
      if (quickModal === 'customer') {
        await apiFetch('/api/customers', { method: 'POST', body: JSON.stringify(quickForm) });
      } else if (quickModal === 'candidate') {
        await apiFetch('/api/candidates', { method: 'POST', body: JSON.stringify(quickForm) });
      } else if (quickModal === 'task') {
        await apiFetch('/api/tasks', { method: 'POST', body: JSON.stringify(quickForm) });
      } else if (quickModal === 'receipt') {
        await apiFetch('/api/finance/receipts', { method: 'POST', body: JSON.stringify(quickForm) });
      } else if (quickModal === 'expense') {
        await apiFetch('/api/finance/expenses', { method: 'POST', body: JSON.stringify(quickForm) });
      }
      await refreshDb();
      setQuickModal(null);
    } finally {
      setQuickSaving(false);
    }
  };

  const openTasks = db.tasks.filter((t) => t.status === 'Open');
  const q = searchQuery.trim().toLowerCase();
  const searchResults = q
    ? [
        ...db.candidates
          .filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
          .slice(0, 4)
          .map((c) => ({ label: c.name, sub: `${c.id} · ${c.nationality} · ${c.status}`, to: `/candidates/${c.id}` })),
        ...db.customers
          .filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
          .slice(0, 4)
          .map((c) => ({ label: c.name, sub: `${c.id} · Customer · ${c.status}`, to: `/customers/${c.id}` })),
        ...db.placements
          .filter((p) => p.id.toLowerCase().includes(q) || p.candidateName.toLowerCase().includes(q) || p.customerName.toLowerCase().includes(q))
          .slice(0, 4)
          .map((p) => ({ label: p.id, sub: `${p.candidateName} → ${p.customerName}`, to: `/placements/${p.id}` })),
      ]
    : [];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border select-none">
      {/* Logo */}
      <div className="h-[76px] px-4 flex items-center shrink-0">
        <Link to="/" className="w-full flex items-center gap-2.5 bg-primary text-white rounded-xl px-3.5 py-2.5 shadow-sm">
          <span className="font-bold text-base leading-none">زود</span>
          {!collapsed && (
            <span className="font-bold text-[11px] tracking-[0.14em] uppercase truncate">ZOD MANPOWER</span>
          )}
        </Link>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        {!isAgentOnly && (
          <div>
            {!collapsed && (
              <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                OVERVIEW
              </div>
            )}
            <div className="space-y-0.5">
              {renderNavLink({ label: 'Dashboard', to: '/', icon: LayoutGrid, matchExact: true })}
            </div>
          </div>
        )}

        <div>
          {!collapsed && (
            <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              SALES
            </div>
          )}
          <div className="space-y-0.5">
            {!isAgentOnly && renderNavLink({ label: 'Catalogue', to: '/catalogue', icon: LayoutGrid })}
            {renderNavLink({ label: 'Candidates', to: '/candidates', icon: UserCheck })}
            {!isAgentOnly && renderNavLink({ label: 'Customers', to: '/customers', icon: Users })}
            {!isAgentOnly && renderNavLink({ label: 'Reservations', to: '/reservations', icon: CalendarClock })}
          </div>
        </div>

        {!isAgentOnly && (
          <>
            <div>
              {!collapsed && (
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  OPERATIONS
                </div>
              )}
              <div className="space-y-0.5">
                {renderNavLink({ label: 'Placements', to: '/placements', icon: Briefcase })}
                {renderNavLink({ label: 'Pipeline', to: '/operations', icon: GitBranch })}
                {renderNavLink({ label: 'Warranty & Returns', to: '/warranty', icon: ShieldCheck })}
              </div>
            </div>

            {/* Books & Accounts Accordion */}
            <div>
              <button
                onClick={() => setBooksOpen((v) => !v)}
                className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5" />
                  {!collapsed && 'BOOKS & ACCOUNTS'}
                </span>
                {!collapsed && (booksOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />)}
              </button>

              {booksOpen && !collapsed && (
                <div className="mt-1.5 space-y-3 pl-1">
                  <div>
                    <div className="px-3 mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                      FINANCIAL OVERVIEW
                    </div>
                    {renderNavLink({ label: 'Overview', to: '/finance', icon: LayoutGrid, matchExact: true })}
                  </div>
                  <div>
                    <div className="px-3 mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                      SALES & INCOME
                    </div>
                    {renderNavLink({ label: 'Customer Payments', to: '/finance?tab=receipts', icon: ArrowDownLeft })}
                    {renderNavLink({ label: 'Receivables', to: '/finance/receivables', icon: Scale })}
                  </div>
                  <div>
                    <div className="px-3 mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                      PURCHASES & EXPENSES
                    </div>
                    {renderNavLink({ label: 'Expenses', to: '/finance?tab=expenses', icon: ArrowUpRight })}
                    {renderNavLink({ label: 'Payables', to: '/finance/payables', icon: Receipt })}
                  </div>
                  <div>
                    <div className="px-3 mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                      ACCOUNTING
                    </div>
                    {renderNavLink({ label: 'Chart of Accounts', to: '/finance/chart-of-accounts', icon: ListTree })}
                    {renderNavLink({ label: 'Journal Entries', to: '/finance/journal', icon: FileSpreadsheet })}
                    {renderNavLink({ label: 'Placement Ledger', to: '/finance/placement-ledger', icon: FolderKanban })}
                    {renderNavLink({ label: 'Transactions', to: '/finance/transactions', icon: ArrowLeftRight })}
                  </div>
                  <div>
                    <div className="px-3 mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                      BANKING
                    </div>
                    {renderNavLink({ label: 'Bank & Cash', to: '/finance/bank-accounts', icon: Landmark })}
                    {renderNavLink({ label: 'Transfers', to: '/finance?tab=transfers', icon: ArrowLeftRight })}
                    {renderNavLink({ label: 'Reconciliation', to: '/finance/reconciliation', icon: CheckSquare })}
                  </div>
                  <div>
                    <div className="px-3 mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                      REPORTS
                    </div>
                    {renderNavLink({ label: 'Financial Reports', to: '/finance/reports', icon: BarChart3 })}
                  </div>
                </div>
              )}
            </div>

            <div>
              {!collapsed && (
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  PAYROLL & WPS
                </div>
              )}
              <div className="space-y-0.5">
                {renderNavLink({ label: 'Dashboard', to: '/payroll', icon: Wallet, matchExact: true })}
                {renderNavLink({ label: 'Employee Payroll', to: '/payroll/employees', icon: UserCog })}
                {renderNavLink({ label: 'Payroll Runs', to: '/payroll/runs', icon: PlayCircle })}
                {renderNavLink({ label: 'WPS Processing', to: '/payroll/wps', icon: FileCheck2 })}
                {renderNavLink({ label: 'WPS Files', to: '/payroll/wps-files', icon: FolderArchive })}
                {renderNavLink({ label: 'Salary Payments', to: '/payroll/payments', icon: CreditCard })}
                {renderNavLink({ label: 'Payroll Reports', to: '/payroll/reports', icon: BarChart3 })}
                {renderNavLink({ label: 'WPS Compliance', to: '/payroll/compliance', icon: ShieldAlert })}
              </div>
            </div>

            <div>
              {!collapsed && (
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  NETWORK
                </div>
              )}
              <div className="space-y-0.5">
                {renderNavLink({ label: 'Agents', to: '/agents', icon: Globe })}
                {renderNavLink({ label: 'Employees', to: '/employees', icon: Building2 })}
              </div>
            </div>

            <div>
              {!collapsed && (
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  WORKSPACE
                </div>
              )}
              <div className="space-y-0.5">
                {renderNavLink({ label: 'Tasks', to: '/tasks', icon: ListChecks })}
                {renderNavLink({ label: 'Reports', to: '/reports', icon: PieChart })}
              </div>
            </div>

            <div>
              {!collapsed && (
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  ADMINISTRATION
                </div>
              )}
              <div className="space-y-0.5">
                {renderNavLink({ label: 'Audit Logs', to: '/audit', icon: History })}
                {renderNavLink({ label: 'Settings', to: '/settings', icon: Settings })}
                {renderNavLink({ label: 'Users & Roles', to: '/demo-roles', icon: Sparkles })}
              </div>
            </div>
          </>
        )}
      </nav>

      {/* Collapse button */}
      <div className="p-3 border-t border-sidebar-border shrink-0">
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors"
        >
          {collapsed ? <ChevronsRight className="w-4 h-4 mx-auto" /> : <><ChevronsLeft className="w-4 h-4" /> <span>Collapse</span></>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${collapsed ? 'w-[76px]' : 'w-[264px]'}`}>
        <div className="fixed top-0 bottom-0 left-0 z-30" style={{ width: collapsed ? 76 : 264 }}>
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[264px] h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/35" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 h-[76px] bg-card/95 backdrop-blur border-b px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border hover:bg-muted"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-primary text-[11px] font-semibold border border-blue-200">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              DEMO
            </span>
            <Link to="/" className="text-sm font-medium text-muted-foreground hover:text-foreground hidden sm:inline">
              Zod
            </Link>
            {/* Live Telemetry Pill with Pause/Resume */}
            <button
              onClick={() => setLiveStreaming((v) => !v)}
              title="Toggle live sync updates"
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${liveStreaming ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <span>{liveStreaming ? 'Live' : 'Paused'}</span>
              <span className="font-mono text-[10px]">{lastSyncTime.toLocaleTimeString()}</span>
              {liveStreaming ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
          </div>

          {/* Search Bar */}
          <button
            onClick={() => setSearchOpen(true)}
            className="flex-1 max-w-md flex items-center justify-between gap-2 px-4 py-2 rounded-full border bg-background/70 hover:bg-muted/60 text-sm text-muted-foreground transition-colors"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-4 h-4 shrink-0" />
              <span className="truncate">Search candidates, customers, placements…</span>
            </span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-muted rounded border">⌘K</kbd>
          </button>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            {/* + Create */}
            <div className="relative">
              <button
                onClick={() => setCreateOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-primary text-white text-sm font-medium hover:bg-primary/90 shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Create</span>
              </button>
              {createOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-popover border rounded-xl shadow-lg py-1.5 z-40">
                  <button onClick={() => openQuickCreate('customer')} className="w-full px-4 py-2 text-left text-sm hover:bg-muted">
                    New customer
                  </button>
                  <button onClick={() => { setCreateOpen(false); navigate('/catalogue'); }} className="w-full px-4 py-2 text-left text-sm hover:bg-muted">
                    Walk-in sale
                  </button>
                  <button onClick={() => openQuickCreate('candidate')} className="w-full px-4 py-2 text-left text-sm hover:bg-muted">
                    Add candidate
                  </button>
                  <button onClick={() => openQuickCreate('receipt')} className="w-full px-4 py-2 text-left text-sm hover:bg-muted">
                    Record receipt
                  </button>
                  <button onClick={() => openQuickCreate('expense')} className="w-full px-4 py-2 text-left text-sm hover:bg-muted">
                    Add expense
                  </button>
                  <button onClick={() => openQuickCreate('task')} className="w-full px-4 py-2 text-left text-sm hover:bg-muted">
                    New task
                  </button>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setBellOpen((v) => !v)}
                className="relative p-2.5 rounded-[10px] border bg-card hover:bg-muted transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {openTasks.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-popover border rounded-xl shadow-xl p-3 z-40">
                  <div className="flex items-center justify-between pb-2 border-b mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Notifications ({openTasks.length})
                    </span>
                    <Link to="/tasks" className="text-xs text-primary font-medium hover:underline">
                      View all
                    </Link>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {openTasks.slice(0, 5).map((t) => (
                      <Link
                        key={t.id}
                        to="/tasks"
                        className="block p-2 rounded-lg hover:bg-muted transition-colors"
                      >
                        <div className="text-xs font-medium text-foreground">{t.title}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          {t.type} · {t.assignedTo} · Due {t.dueDate}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-xl hover:bg-muted transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#eef4ff] text-primary font-semibold text-xs flex items-center justify-center">
                  {user.initials}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <div className="text-xs font-semibold text-foreground">{user.name}</div>
                  <div className="text-[11px] text-muted-foreground">{user.roleTitle}</div>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-popover border rounded-xl shadow-xl py-2 z-40">
                  <div className="px-4 py-2 border-b">
                    <div className="text-[11px] text-muted-foreground">Signed in as</div>
                    <div className="text-sm font-semibold">{user.name}</div>
                    <div className="text-xs text-muted-foreground">{user.roleTitle}</div>
                  </div>
                  <button
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-medium text-primary hover:bg-muted"
                  >
                    Return to Demo Login
                  </button>
                  <div className="px-4 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    View the app as
                  </div>
                  <div className="max-h-56 overflow-y-auto">
                    {roles.map((r) => (
                      <button
                        key={r.id}
                        onClick={async () => {
                          await switchRole(r.id);
                          setProfileOpen(false);
                        }}
                        className={`w-full px-4 py-1.5 text-left text-xs flex items-center justify-between hover:bg-muted ${
                          r.id === user.id ? 'bg-blue-50/70 text-primary font-semibold' : ''
                        }`}
                      >
                        <span>{r.name}</span>
                        <span className="text-[10px] text-muted-foreground">{r.roleTitle}</span>
                      </button>
                    ))}
                  </div>
                  <div className="border-t mt-1 pt-1">
                    <button
                      onClick={() => {
                        logout();
                        navigate('/login');
                      }}
                      className="w-full px-4 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Global Command Palette Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-20 p-4" onClick={() => setSearchOpen(false)}>
          <div className="bg-card border rounded-xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 px-4 py-3 border-b">
              <Search className="w-4 h-4 text-muted-foreground" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search candidates, customers, placements…"
                className="flex-1 text-sm bg-transparent outline-none"
              />
              <button onClick={() => setSearchOpen(false)} className="p-1 text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {!q ? (
                <div className="p-4 text-xs text-muted-foreground text-center">
                  Type a name or ID (e.g. <span className="font-mono">ZN-CD-0019</span>, <span className="font-mono">Maryam</span>, <span className="font-mono">ZN-PL-2026</span>)
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-4 text-xs text-muted-foreground text-center">No matching records found.</div>
              ) : (
                searchResults.map((res) => (
                  <button
                    key={res.to}
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      navigate(res.to);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-muted flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-medium">{res.label}</div>
                      <div className="text-xs text-muted-foreground">{res.sub}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Create Modal */}
      <Modal
        open={quickModal !== null}
        onClose={() => setQuickModal(null)}
        title={
          quickModal === 'customer'
            ? 'New customer'
            : quickModal === 'candidate'
            ? 'New candidate profile'
            : quickModal === 'task'
            ? 'New task'
            : quickModal === 'receipt'
            ? 'Record customer receipt'
            : 'Add expense'
        }
      >
        <form onSubmit={handleQuickSubmit} className="space-y-4">
          {quickModal === 'customer' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Full name *</label>
                <input
                  required
                  value={quickForm.name || ''}
                  onChange={(e) => setQuickForm({ ...quickForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                  placeholder="e.g. Rashid Al-Thani"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Mobile *</label>
                  <input
                    required
                    value={quickForm.mobile || ''}
                    onChange={(e) => setQuickForm({ ...quickForm, mobile: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg"
                    placeholder="+974 5500 1234"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Budget (QAR)</label>
                  <input
                    type="number"
                    value={quickForm.budget || '16000'}
                    onChange={(e) => setQuickForm({ ...quickForm, budget: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          {quickModal === 'candidate' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Full name *</label>
                <input
                  required
                  value={quickForm.name || ''}
                  onChange={(e) => setQuickForm({ ...quickForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Nationality</label>
                  <select
                    value={quickForm.nationality || 'Philippines'}
                    onChange={(e) => setQuickForm({ ...quickForm, nationality: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                  >
                    <option>Philippines</option>
                    <option>Sri Lanka</option>
                    <option>India</option>
                    <option>Nepal</option>
                    <option>Kenya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Expected salary (QAR)</label>
                  <input
                    type="number"
                    value={quickForm.expectedSalary || '1600'}
                    onChange={(e) => setQuickForm({ ...quickForm, expectedSalary: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          {quickModal === 'task' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Task title *</label>
                <input
                  required
                  value={quickForm.title || ''}
                  onChange={(e) => setQuickForm({ ...quickForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Priority</label>
                  <select
                    value={quickForm.priority || 'Medium'}
                    onChange={(e) => setQuickForm({ ...quickForm, priority: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Due date</label>
                  <input
                    type="date"
                    value={quickForm.dueDate || new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setQuickForm({ ...quickForm, dueDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          {quickModal === 'receipt' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Customer</label>
                <select
                  value={quickForm.customerId || db.customers[0]?.id}
                  onChange={(e) => setQuickForm({ ...quickForm, customerId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                >
                  {db.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Amount (QAR) *</label>
                  <input
                    required
                    type="number"
                    value={quickForm.amount || ''}
                    onChange={(e) => setQuickForm({ ...quickForm, amount: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Receiving account</label>
                  <select
                    value={quickForm.accountId || db.bankAccounts[0]?.id}
                    onChange={(e) => setQuickForm({ ...quickForm, accountId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                  >
                    {db.bankAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({formatQAR(a.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {quickModal === 'expense' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Description / purpose *</label>
                <input
                  required
                  value={quickForm.description || ''}
                  onChange={(e) => setQuickForm({ ...quickForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Category</label>
                  <select
                    value={quickForm.category || 'Miscellaneous'}
                    onChange={(e) => setQuickForm({ ...quickForm, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg bg-white"
                  >
                    <option>Visa</option>
                    <option>Medical</option>
                    <option>Flight Ticket</option>
                    <option>Documentation</option>
                    <option>Transportation</option>
                    <option>Marketing</option>
                    <option>Miscellaneous</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Amount (QAR) *</label>
                  <input
                    required
                    type="number"
                    value={quickForm.amount || ''}
                    onChange={(e) => setQuickForm({ ...quickForm, amount: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setQuickModal(null)} className="px-4 py-2 text-sm border rounded-lg hover:bg-muted">
              Cancel
            </button>
            <button
              type="submit"
              disabled={quickSaving}
              className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
            >
              {quickSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
