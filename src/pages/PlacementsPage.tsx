import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, ArrowLeft, Plane, CheckCircle2, Circle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatDateShort, formatQAR } from '../lib/api';
import { InitialsAvatar, Modal, PageHeader, StatusBadge } from '../components/UI';

const STAGE_OPTIONS = [
  'All placements',
  'Active',
  'Documents Verification',
  'Medical',
  'Visa Processing',
  'Visa Approved',
  'Flight Confirmed',
  'Arrived & In-House',
  'Warranty',
  'Completed',
];

export const PlacementsPage: React.FC = () => {
  const { db, user } = useAuth();
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All placements');
  const [ownership, setOwnership] = useState<'everyone' | 'mine'>('everyone');

  if (!db) return null;

  const filtered = db.placements.filter((p) => {
    if (ownership === 'mine' && p.salesperson !== user?.name && p.operationsStaff !== user?.name) return false;
    if (stageFilter === 'Active' && p.status === 'Completed') return false;
    if (!['All placements', 'Active'].includes(stageFilter) && p.stage !== stageFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (
        !p.id.toLowerCase().includes(q) &&
        !p.candidateName.toLowerCase().includes(q) &&
        !p.customerName.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Central transaction"
        title="Placement files"
        subtitle="Each file links the customer, candidate, agent, staff, processing, finance, travel, handover and warranty."
      />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-card border rounded-xl outline-none"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-card border rounded-xl"
        >
          {STAGE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={ownership}
          onChange={(e) => setOwnership(e.target.value as 'everyone' | 'mine')}
          className="px-3 py-2 text-sm bg-card border rounded-xl"
        >
          <option value="everyone">Everyone</option>
          <option value="mine">Assigned to me</option>
        </select>
      </div>

      <div className="text-xs text-muted-foreground mb-3">{filtered.length} records</div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Placement</th>
                <th className="text-left font-medium px-4 py-3">Candidate</th>
                <th className="text-left font-medium px-4 py-3">Customer</th>
                <th className="text-left font-medium px-4 py-3">Stage</th>
                <th className="text-left font-medium px-4 py-3">Staff</th>
                <th className="text-left font-medium px-4 py-3">Package</th>
                <th className="text-left font-medium px-4 py-3">Outstanding</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((p) => {
                const outstanding = Math.max(0, p.packageAmount - p.receivedAmount);
                return (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link to={`/placements/${p.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                        {p.id}
                      </Link>
                      <div className="text-[11px] text-muted-foreground">{formatDateShort(p.openedDate)}</div>
                    </td>
                    <td className="px-4 py-3 font-medium">{p.candidateName}</td>
                    <td className="px-4 py-3 font-medium">{p.customerName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.stage}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {p.salesperson} / {p.operationsStaff}
                    </td>
                    <td className="px-4 py-3 font-medium">{formatQAR(p.packageAmount)}</td>
                    <td className="px-4 py-3 font-medium text-[#d97706]">{formatQAR(outstanding)}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const PlacementDetailPage: React.FC = () => {
  const { id } = useParams();
  const { db, refreshDb } = useAuth();
  const [tab, setTab] = useState<'overview' | 'process' | 'finance' | 'tasks' | 'timeline' | 'warranty'>('overview');
  const [flightOpen, setFlightOpen] = useState(false);
  const [flightForm, setFlightForm] = useState({
    airline: 'Qatar Airways',
    flightNo: 'QR-642',
    route: 'MNL → DOH',
    arrivalDate: '2026-10-08',
    arrivalTime: '21:15',
    ticketNo: 'TKT-9950',
    bookingRef: 'REF-8821',
  });

  if (!db) return null;
  const pl = db.placements.find((p) => p.id === id);
  if (!pl) return <div className="p-8 text-center">Placement not found.</div>;

  const outstanding = Math.max(0, pl.packageAmount - pl.receivedAmount);
  const margin = pl.packageAmount - pl.agentCost - pl.otherCosts;
  const relatedReceipts = db.receipts.filter((r) => r.placementOrRef === pl.id);
  const relatedExpenses = db.expenses.filter((e) => e.placementId === pl.id);
  const relatedTasks = db.tasks.filter((t) => t.linkedRef === pl.id);

  const toggleChecklistStep = async (idx: number) => {
    const next = pl.checklist.map((item, i) =>
      i === idx ? { ...item, done: !item.done, date: !item.done ? new Date().toISOString().slice(0, 10) : undefined } : item
    );
    await apiFetch(`/api/placements/${pl.id}`, { method: 'PATCH', body: JSON.stringify({ checklist: next }) });
    await refreshDb();
  };

  const saveFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/api/placements/${pl.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        stage: 'Flight Confirmed',
        flight: { ...flightForm, status: 'Scheduled' },
      }),
    });
    await refreshDb();
    setFlightOpen(false);
  };

  return (
    <div className="space-y-6">
      <Link to="/placements" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-3.5 h-3.5" /> Placements
      </Link>

      {/* Header */}
      <div className="bg-card border rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex -space-x-3">
            <InitialsAvatar name={pl.candidateName} size="lg" />
            <InitialsAvatar name={pl.customerName} color="#0d9488" size="lg" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Placement file ·</span>
              <StatusBadge status={pl.status} />
            </div>
            <h1 className="text-2xl font-bold mt-0.5 font-mono">{pl.id}</h1>
            <p className="text-xs text-muted-foreground">
              {pl.candidateName} for {pl.customerName} · {formatQAR(pl.packageAmount)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-muted/50 border">
            <div className="text-[10px] uppercase text-muted-foreground">Stage</div>
            <div className="text-xs font-semibold">{pl.stage}</div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-muted/50 border">
            <div className="text-[10px] uppercase text-muted-foreground">Outstanding</div>
            <div className="text-xs font-bold text-[#d97706]">{formatQAR(outstanding)}</div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-muted/50 border">
            <div className="text-[10px] uppercase text-muted-foreground">Margin</div>
            <div className="text-xs font-bold text-emerald-600">{formatQAR(margin)}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-2 overflow-x-auto">
        {(['overview', 'process', 'finance', 'tasks', 'timeline', 'warranty'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize ${
              tab === t ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            {t === 'warranty' ? 'Warranty & Replacements' : t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-card border rounded-xl p-5 space-y-3 text-sm">
            <h3 className="font-semibold">Linked entities</h3>
            <div className="flex justify-between"><span className="text-muted-foreground">Customer</span><Link to={`/customers/${pl.customerId}`} className="text-primary font-medium hover:underline">{pl.customerName}</Link></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Candidate</span><Link to={`/candidates/${pl.candidateId}`} className="text-primary font-medium hover:underline">{pl.candidateName}</Link></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Sourcing agent</span><span>{pl.agentName}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Salesperson</span><span>{pl.salesperson}</span></div>
          </div>

          <div className="bg-card border rounded-xl p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Travel & flight</h3>
              <button onClick={() => setFlightOpen(true)} className="inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline">
                <Plane className="w-3.5 h-3.5" /> {pl.flight ? 'Update flight' : 'Add flight'}
              </button>
            </div>
            {pl.flight ? (
              <div className="space-y-2">
                <div className="flex justify-between"><span className="text-muted-foreground">Flight</span><span>{pl.flight.airline} {pl.flight.flightNo}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Route</span><span>{pl.flight.route}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Arrival</span><span>{pl.flight.arrivalDate} {pl.flight.arrivalTime}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Ticket / Ref</span><span className="font-mono text-xs">{pl.flight.ticketNo} / {pl.flight.bookingRef}</span></div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No flight scheduled yet.</p>
            )}
          </div>

          <div className="bg-card border rounded-xl p-5 space-y-3 text-sm">
            <h3 className="font-semibold">File details</h3>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Operations employee</span>
              <select
                value={pl.operationsStaff}
                onChange={async (e) => {
                  await apiFetch(`/api/placements/${pl.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ operationsStaff: e.target.value }),
                  });
                  await refreshDb();
                }}
                className="px-2.5 py-1 border rounded-lg text-xs bg-white"
              >
                <option>Fatima Noor</option>
                <option>Joseph Mathew</option>
                <option>Ahmed Farouk</option>
              </select>
            </div>
            <div className="flex justify-between"><span className="text-muted-foreground">Opened date</span><span>{formatDateShort(pl.openedDate)}</span></div>
            <p className="text-xs text-muted-foreground pt-2 border-t">{pl.notes}</p>
          </div>
        </div>
      )}

      {tab === 'process' && (
        <div className="bg-card border rounded-xl divide-y">
          {pl.checklist.map((step, i) => (
            <button
              key={step.step}
              onClick={() => toggleChecklistStep(i)}
              className="w-full px-5 py-4 flex items-center justify-between hover:bg-muted/30 text-left"
            >
              <div className="flex items-center gap-3">
                {step.done ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Circle className="w-5 h-5 text-muted-foreground" />}
                <span className={`text-sm font-medium ${step.done ? 'line-through text-muted-foreground' : ''}`}>{step.step}</span>
              </div>
              <span className="text-xs text-muted-foreground">{step.date || 'Pending'}</span>
            </button>
          ))}
        </div>
      )}

      {tab === 'finance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-card border rounded-xl p-5">
            <h3 className="font-semibold text-sm mb-3">Receipts ({relatedReceipts.length})</h3>
            <div className="divide-y">
              {relatedReceipts.map((r) => (
                <div key={r.id} className="py-2.5 flex justify-between text-sm">
                  <div>
                    <div className="font-mono text-xs">{r.id}</div>
                    <div className="text-xs text-muted-foreground">{r.date} · {r.method}</div>
                  </div>
                  <div className="font-semibold text-emerald-600">{formatQAR(r.amount)}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-card border rounded-xl p-5">
            <h3 className="font-semibold text-sm mb-3">Expenses ({relatedExpenses.length})</h3>
            <div className="divide-y">
              {relatedExpenses.map((e) => (
                <div key={e.id} className="py-2.5 flex justify-between text-sm">
                  <div>
                    <div className="font-medium text-xs">{e.description}</div>
                    <div className="text-xs text-muted-foreground">{e.category} · {e.date}</div>
                  </div>
                  <div className="font-semibold text-rose-600">{formatQAR(-e.amount)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="bg-card border rounded-xl divide-y">
          {relatedTasks.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">No tasks linked to this placement.</div>
          ) : (
            relatedTasks.map((t) => (
              <div key={t.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium">{t.title}</div>
                  <div className="text-xs text-muted-foreground">{t.assignedTo} · Due {t.dueDate}</div>
                </div>
                <StatusBadge status={t.priority} />
              </div>
            ))
          )}
        </div>
      )}

      {(tab === 'timeline' || tab === 'warranty') && (
        <div className="bg-card border rounded-xl p-6 text-sm text-muted-foreground">
          {pl.handoverDate ? `Handover Date: ${pl.handoverDate} · Warranty End: ${pl.warrantyEndDate}` : 'Handover not completed yet.'}
        </div>
      )}

      <Modal open={flightOpen} onClose={() => setFlightOpen(false)} title="Schedule flight">
        <form onSubmit={saveFlight} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Airline</label>
              <input value={flightForm.airline} onChange={(e) => setFlightForm({ ...flightForm, airline: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Flight no.</label>
              <input value={flightForm.flightNo} onChange={(e) => setFlightForm({ ...flightForm, flightNo: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Route</label>
              <input value={flightForm.route} onChange={(e) => setFlightForm({ ...flightForm, route: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Arrival date</label>
              <input type="date" value={flightForm.arrivalDate} onChange={(e) => setFlightForm({ ...flightForm, arrivalDate: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFlightOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Save flight</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
