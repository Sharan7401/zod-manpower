import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Globe,
  Briefcase,
  Scale,
  Landmark,
  AlertCircle,
  GripVertical,
  MoreVertical,
  RotateCcw,
  Plus,
  TrendingUp,
  CalendarClock,
  Plane,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatCompactQAR, formatDateShort, formatQAR } from '../lib/api';
import { Modal, StatusBadge } from '../components/UI';

type WidgetKey =
  | 'pipeline'
  | 'incomeExpenses'
  | 'receivables'
  | 'activePlacements'
  | 'reservations'
  | 'arrivals'
  | 'leaderboard';

const ALL_WIDGETS: { key: WidgetKey; label: string }[] = [
  { key: 'pipeline', label: 'Candidate Pipeline' },
  { key: 'incomeExpenses', label: 'Income vs Expenses' },
  { key: 'receivables', label: 'Outstanding Receivables' },
  { key: 'activePlacements', label: 'Active Placements' },
  { key: 'reservations', label: 'Reservations' },
  { key: 'arrivals', label: 'Upcoming Arrivals' },
  { key: 'leaderboard', label: 'Sales Leaderboard' },
];

const MONTHLY_CHART = [
  { month: 'Jul', collections: 21000, expenses: 10200 },
  { month: 'Aug', collections: 19500, expenses: 12400 },
  { month: 'Sep', collections: 12200, expenses: 26200 },
  { month: 'Oct', collections: 0, expenses: 0 },
  { month: 'Nov', collections: 0, expenses: 0 },
  { month: 'Dec', collections: 0, expenses: 0 },
];

export const DashboardPage: React.FC = () => {
  const { user, db } = useAuth();
  const [viewMode, setViewMode] = useState<'my' | 'overview'>('my');
  const [visibleWidgets, setVisibleWidgets] = useState<WidgetKey[]>([
    'pipeline',
    'incomeExpenses',
    'receivables',
    'activePlacements',
    'reservations',
    'arrivals',
    'leaderboard',
  ]);
  const [addWidgetOpen, setAddWidgetOpen] = useState(false);

  if (!user || !db) return null;

  const firstName = user.name.split(' ')[0];
  const activeCandidates = db.candidates.filter(
    (c) => !['Closed', 'Inactive', 'Booked Elsewhere'].includes(c.status)
  ).length;
  const availableOverseas = db.candidates.filter((c) => c.status === 'Available').length;
  const openPlacements = db.placements.filter((p) => p.status !== 'Completed');
  const receivablePlacements = db.placements.filter((p) => p.packageAmount - p.receivedAmount > 0);
  const totalReceivables = receivablePlacements.reduce((s, p) => s + (p.packageAmount - p.receivedAmount), 0);
  const totalBankCash = db.bankAccounts.reduce((s, a) => s + a.balance, 0);
  const openTasksCount = db.tasks.filter((t) => t.status === 'Open').length;

  const pipelineCounts = [
    { label: 'Available', count: db.candidates.filter((c) => c.status === 'Available').length, color: 'text-emerald-600' },
    { label: 'Reserved', count: db.candidates.filter((c) => c.status === 'Reserved').length, color: 'text-foreground' },
    { label: 'Processing', count: db.candidates.filter((c) => c.status === 'Processing').length, color: 'text-foreground' },
    { label: 'Travel ready', count: db.candidates.filter((c) => c.status === 'Travel Ready').length, color: 'text-foreground' },
    { label: 'Arrived', count: db.candidates.filter((c) => c.status === 'Arrived').length, color: 'text-foreground' },
    { label: 'Employed', count: db.candidates.filter((c) => c.status === 'Employed').length, color: 'text-foreground' },
  ];

  const kpis = [
    { label: 'Active candidates', value: activeCandidates, to: '/candidates', icon: Users },
    { label: 'Available overseas', value: availableOverseas, to: '/catalogue', icon: Globe },
    { label: 'Open placements', value: openPlacements.length, to: '/placements', icon: Briefcase },
    { label: 'Receivables', value: formatCompactQAR(totalReceivables), to: '/finance/receivables', icon: Scale },
    { label: 'Bank & cash', value: formatCompactQAR(totalBankCash), to: '/finance/bank-accounts', icon: Landmark },
    { label: 'Overdue tasks', value: openTasksCount, to: '/tasks', icon: AlertCircle },
  ];

  const toggleWidget = (key: WidgetKey) => {
    setVisibleWidgets((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const resetWidgets = () => {
    setVisibleWidgets(ALL_WIDGETS.map((w) => w.key));
  };

  const has = (key: WidgetKey) => visibleWidgets.includes(key);

  const upcomingFlights = db.placements.filter((p) => p.flight && p.flight.status === 'Scheduled');

  return (
    <div className="space-y-6">
      {/* Greeting & Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground">Monday, 7 December 2026</p>
          <h1 className="mt-1">Good day, {firstName}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Customize your workspace — pin modules from the directory and arrange them to suit your role.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-card border rounded-full p-1">
            <button
              onClick={() => setViewMode('my')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                viewMode === 'my' ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              My Dashboard
            </button>
            <button
              onClick={() => setViewMode('overview')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                viewMode === 'overview' ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Overview
            </button>
          </div>
          <button
            onClick={resetWidgets}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border bg-card text-xs font-medium hover:bg-muted transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            onClick={() => setAddWidgetOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-white text-xs font-medium hover:bg-primary/90 shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add widgets
          </button>
        </div>
      </div>

      {/* 6-item KPI Strip */}
      <div className="bg-card border rounded-xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x overflow-hidden">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="flex items-center gap-3.5 px-5 py-4 hover:bg-muted/40 transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-[#eef4ff] text-primary flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-muted-foreground truncate">{item.label}</div>
                <div className="text-xl font-bold text-foreground leading-tight mt-0.5">{item.value}</div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Top 2-column widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {has('pipeline') && (
          <div className="bg-card border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                <Users className="w-4 h-4 text-primary" />
                <span>Candidate Pipeline</span>
              </div>
              <Link to="/candidates" className="p-1 text-muted-foreground hover:text-foreground">
                <MoreVertical className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {pipelineCounts.map((p) => (
                <Link
                  key={p.label}
                  to="/candidates"
                  className="rounded-xl bg-muted/40 hover:bg-muted/70 border border-transparent hover:border-border px-4 py-3.5 transition-colors"
                >
                  <div className="text-xs text-muted-foreground">{p.label}</div>
                  <div className={`text-2xl font-bold mt-1 ${p.color}`}>{p.count}</div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {has('incomeExpenses') && (
          <div className="bg-card border rounded-xl p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                <TrendingUp className="w-4 h-4 text-primary" />
                <span>Income vs Expenses</span>
              </div>
              <Link to="/finance/reports" className="p-1 text-muted-foreground hover:text-foreground">
                <MoreVertical className="w-4 h-4" />
              </Link>
            </div>
            <div className="flex-1 flex flex-col justify-end min-h-[190px]">
              <div className="grid grid-cols-6 gap-3 items-end h-40 border-b border-dashed pb-2 px-2">
                {MONTHLY_CHART.map((m) => {
                  const maxVal = 28000;
                  const colH = Math.round((m.collections / maxVal) * 100);
                  const expH = Math.round((m.expenses / maxVal) * 100);
                  return (
                    <div key={m.month} className="flex flex-col items-center gap-1 h-full justify-end">
                      <div className="flex items-end gap-1 h-full w-full justify-center">
                        <div
                          className="w-3.5 sm:w-4 rounded-t-md bg-primary transition-all"
                          style={{ height: `${Math.max(colH, m.collections ? 6 : 0)}%` }}
                          title={`Collections: ${formatQAR(m.collections)}`}
                        />
                        <div
                          className="w-3.5 sm:w-4 rounded-t-md bg-[#d97706] transition-all"
                          style={{ height: `${Math.max(expH, m.expenses ? 6 : 0)}%` }}
                          title={`Expenses: ${formatQAR(m.expenses)}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-6 gap-3 text-center pt-1.5 text-[11px] text-muted-foreground">
                {MONTHLY_CHART.map((m) => (
                  <span key={m.month}>{m.month}</span>
                ))}
              </div>
              <div className="flex items-center justify-center gap-5 mt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Collections
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#d97706]" /> Expenses
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lower 3-column widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {has('receivables') && (
          <div className="bg-card border rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                <Scale className="w-4 h-4 text-primary" />
                <span>Outstanding Receivables</span>
              </div>
              <Link to="/finance/receivables" className="p-1 text-muted-foreground hover:text-foreground">
                <MoreVertical className="w-4 h-4" />
              </Link>
            </div>
            <div className="rounded-xl bg-muted/40 p-3.5 mb-3">
              <div className="text-xs text-muted-foreground">Outstanding receivables</div>
              <div className="text-2xl font-bold text-[#d97706] mt-0.5">{formatQAR(totalReceivables)}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                {receivablePlacements.length} placements with a balance
              </div>
            </div>
            <div className="divide-y">
              {receivablePlacements.slice(0, 5).map((p) => (
                <Link
                  key={p.id}
                  to={`/placements/${p.id}`}
                  className="flex items-center justify-between py-2.5 hover:bg-muted/30 rounded-lg px-1 transition-colors"
                >
                  <div>
                    <div className="text-xs font-semibold text-foreground">{p.customerName}</div>
                    <div className="text-[11px] font-mono text-muted-foreground">{p.id}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold">{formatQAR(p.packageAmount - p.receivedAmount)}</div>
                    <StatusBadge status="Not Due" className="mt-0.5 text-[10px] px-2 py-0" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {has('activePlacements') && (
          <div className="bg-card border rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                  <Briefcase className="w-4 h-4 text-primary" />
                  <span>Active Placements</span>
                </div>
                <Link to="/placements" className="p-1 text-muted-foreground hover:text-foreground">
                  <MoreVertical className="w-4 h-4" />
                </Link>
              </div>
              <div className="rounded-xl bg-muted/40 p-4 mb-4">
                <div className="text-xs text-muted-foreground">Open placement files</div>
                <div className="text-3xl font-bold text-primary mt-1">{openPlacements.length}</div>
                <div className="text-[11px] text-muted-foreground mt-1">Processing through warranty</div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: 'Processing', count: db.placements.filter((p) => p.status === 'Processing').length },
                { label: 'In-house', count: db.placements.filter((p) => p.status === 'In-house').length },
                { label: 'Warranty', count: db.placements.filter((p) => p.status === 'Warranty').length },
                { label: 'Replacement', count: db.placements.filter((p) => p.status === 'Replacement').length },
              ].map((s) => (
                <Link
                  key={s.label}
                  to="/placements"
                  className="rounded-lg bg-muted/40 hover:bg-muted p-2.5 transition-colors"
                >
                  <div className="text-[11px] text-muted-foreground truncate">{s.label}</div>
                  <div className="text-lg font-bold mt-0.5">{s.count}</div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {has('reservations') && (
          <div className="bg-card border rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                <CalendarClock className="w-4 h-4 text-primary" />
                <span>Reservations</span>
              </div>
              <Link to="/reservations" className="p-1 text-muted-foreground hover:text-foreground">
                <MoreVertical className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="rounded-xl bg-muted/40 p-3">
                <div className="text-[11px] text-muted-foreground">Reservations this month</div>
                <div className="text-2xl font-bold text-primary mt-1">0</div>
              </div>
              <div className="rounded-xl bg-muted/40 p-3">
                <div className="text-[11px] text-muted-foreground">Active holds</div>
                <div className="text-2xl font-bold mt-1">
                  {db.reservations.filter((r) => r.status === 'Active').length}
                </div>
              </div>
            </div>
            <div className="divide-y">
              {db.reservations.slice(0, 3).map((r) => (
                <Link
                  key={r.id}
                  to="/reservations"
                  className="flex items-center justify-between py-2.5 hover:bg-muted/30 rounded-lg px-1"
                >
                  <div>
                    <div className="text-xs font-semibold">{r.customerName}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {r.candidateName} · {formatDateShort(r.date)}
                    </div>
                  </div>
                  <div className="text-xs font-semibold">{formatQAR(r.packageAmount)}</div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom 2-column widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {has('arrivals') && (
          <div className="bg-card border rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                <Plane className="w-4 h-4 text-primary" />
                <span>Upcoming Arrivals</span>
              </div>
              <Link to="/operations" className="text-xs text-primary hover:underline">
                View pipeline
              </Link>
            </div>
            {upcomingFlights.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">No arrivals in the next 14 days</div>
            ) : (
              <div className="divide-y">
                {upcomingFlights.map((p) => (
                  <Link key={p.id} to={`/placements/${p.id}`} className="flex items-center justify-between py-2.5 hover:bg-muted/30 rounded-lg px-1">
                    <div>
                      <div className="text-xs font-semibold">{p.candidateName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {p.flight?.airline} {p.flight?.flightNo} · {p.flight?.route}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-medium">{p.flight?.arrivalDate} {p.flight?.arrivalTime}</div>
                      <StatusBadge status={p.flight?.status || 'Scheduled'} className="mt-0.5 text-[10px]" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {has('leaderboard') && (
          <div className="bg-card border rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                <Trophy className="w-4 h-4 text-primary" />
                <span>Sales Leaderboard</span>
              </div>
              <span className="text-xs text-muted-foreground">2026 YTD</span>
            </div>
            <div className="space-y-2.5">
              {[
                { name: 'Ahmed Rahman', count: 4, value: 63000 },
                { name: 'Mohammed Al-Ansari', count: 3, value: 45000 },
                { name: 'Priya Menon', count: 2, value: 33000 },
              ].map((s, idx) => (
                <div key={s.name} className="flex items-center justify-between rounded-lg bg-muted/40 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-xs font-semibold">{s.name}</div>
                      <div className="text-[11px] text-muted-foreground">{s.count} placements</div>
                    </div>
                  </div>
                  <div className="text-xs font-bold">{formatQAR(s.value)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Widgets Modal */}
      <Modal open={addWidgetOpen} onClose={() => setAddWidgetOpen(false)} title="Customize Dashboard Widgets">
        <div className="space-y-2.5">
          {ALL_WIDGETS.map((w) => (
            <label key={w.key} className="flex items-center justify-between p-3 rounded-xl border hover:bg-muted/40 cursor-pointer">
              <span className="text-sm font-medium">{w.label}</span>
              <input
                type="checkbox"
                checked={has(w.key)}
                onChange={() => toggleWidget(w.key)}
                className="w-4 h-4 accent-primary"
              />
            </label>
          ))}
        </div>
      </Modal>
    </div>
  );
};
