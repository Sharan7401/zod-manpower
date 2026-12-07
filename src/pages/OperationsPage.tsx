import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatDateShort } from '../lib/api';
import { Modal, PageHeader, StatusBadge } from '../components/UI';

export const OperationsPage: React.FC = () => {
  const { db } = useAuth();
  const [tab, setTab] = useState<'pipeline' | 'arrivals' | 'inhouse'>('pipeline');

  if (!db) return null;

  const columns = [
    {
      title: 'Documents & visa',
      items: db.placements.filter((p) => ['Documents Verification', 'Medical', 'Visa Processing'].includes(p.stage)),
    },
    {
      title: 'Settlement & ticket',
      items: db.placements.filter((p) => ['Visa Approved', 'Ticket Pending'].includes(p.stage)),
    },
    {
      title: 'Travel',
      items: db.placements.filter((p) => p.stage === 'Flight Confirmed'),
    },
    {
      title: 'Arrived & in-house',
      items: db.placements.filter((p) => p.stage === 'Arrived & In-House'),
    },
    {
      title: 'Handover',
      items: db.placements.filter((p) => p.stage === 'Handover Complete'),
    },
  ];

  const arrivals = db.placements.filter((p) => p.flight);

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Pipeline, arrivals & in-house"
        subtitle="Track every file through processing, flights into Doha and candidates under Zone's care."
      />

      <div className="flex gap-2 border-b pb-2 mb-6">
        {[
          { key: 'pipeline', label: 'Pipeline' },
          { key: 'arrivals', label: 'Upcoming arrivals' },
          { key: 'inhouse', label: 'In-house' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium ${
              tab === t.key ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'pipeline' && (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {columns.map((col) => (
            <div key={col.title} className="bg-muted/40 border rounded-xl p-3.5 min-h-[340px]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-foreground">{col.title}</span>
                <span className="px-2 py-0.5 rounded-full bg-card border text-[11px] font-bold">{col.items.length}</span>
              </div>
              <div className="space-y-2.5">
                {col.items.map((p) => (
                  <Link
                    key={p.id}
                    to={`/placements/${p.id}`}
                    className="block bg-card border rounded-xl p-3 hover:border-primary/40 transition-colors"
                  >
                    <div className="text-xs font-semibold text-foreground">{p.candidateName}</div>
                    <div className="text-[11px] font-mono text-primary mt-0.5">{p.id}</div>
                    <div className="text-[11px] text-muted-foreground mt-1">{p.customerName}</div>
                    <div className="mt-2">
                      <StatusBadge status={p.stage} className="text-[10px]" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'arrivals' && (
        <div className="bg-card border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Candidate</th>
                  <th className="text-left font-medium px-4 py-3">Flight</th>
                  <th className="text-left font-medium px-4 py-3">Route</th>
                  <th className="text-left font-medium px-4 py-3">Arrival</th>
                  <th className="text-left font-medium px-4 py-3">Ticket / ref</th>
                  <th className="text-left font-medium px-4 py-3">Customer</th>
                  <th className="text-left font-medium px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {arrivals.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link to={`/placements/${p.id}`} className="font-semibold hover:text-primary">{p.candidateName}</Link>
                      <div className="text-[11px] font-mono text-muted-foreground">{p.id}</div>
                    </td>
                    <td className="px-4 py-3">{p.flight?.airline} {p.flight?.flightNo}</td>
                    <td className="px-4 py-3">{p.flight?.route}</td>
                    <td className="px-4 py-3">{p.flight?.arrivalDate} {p.flight?.arrivalTime}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.flight?.ticketNo} / {p.flight?.bookingRef}</td>
                    <td className="px-4 py-3">{p.customerName}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.flight?.status || 'Scheduled'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'inhouse' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Landed today', val: 0 },
              { label: 'Currently in-house', val: db.inHouse.length },
              { label: 'Awaiting handover', val: db.inHouse.filter((i) => i.status === 'Awaiting Handover').length },
              { label: 'Returned', val: db.warrantyReturns.length },
              { label: 'Available for reassignment', val: db.inHouse.filter((i) => i.status === 'Available for Reassignment').length },
            ].map((k) => (
              <div key={k.label} className="bg-card border rounded-xl p-4">
                <div className="text-xs text-muted-foreground">{k.label}</div>
                <div className="text-2xl font-bold mt-1">{k.val}</div>
              </div>
            ))}
          </div>

          <div className="bg-card border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Candidate</th>
                    <th className="text-left font-medium px-4 py-3">Arrived / returned</th>
                    <th className="text-left font-medium px-4 py-3">Days in-house</th>
                    <th className="text-left font-medium px-4 py-3">Original placement</th>
                    <th className="text-left font-medium px-4 py-3">Status</th>
                    <th className="text-left font-medium px-4 py-3">Assigned staff</th>
                    <th className="text-left font-medium px-4 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {db.inHouse.map((row) => (
                    <tr key={row.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-semibold">{row.candidateName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDateShort(row.arrivedDate)}</td>
                      <td className="px-4 py-3">{row.daysInHouse}d</td>
                      <td className="px-4 py-3">
                        <Link to={`/placements/${row.originalPlacementId}`} className="font-mono text-xs text-primary hover:underline">
                          {row.originalPlacementId}
                        </Link>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                      <td className="px-4 py-3">{row.assignedStaff}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{row.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const WarrantyPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [tab, setTab] = useState<'warranty' | 'returns' | 'replacements'>('warranty');
  const [search, setSearch] = useState('');
  const [logOpen, setLogOpen] = useState(false);
  const [form, setForm] = useState({ placementId: 'ZN-PL-2026-00002', daysWorked: '35', reason: '' });

  if (!db) return null;

  const warrantyPlacements = db.placements.filter((p) => ['Warranty', 'Replacement'].includes(p.status));

  const handleLogReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/warranty/returns', { method: 'POST', body: JSON.stringify(form) });
    await refreshDb();
    setLogOpen(false);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Warranty & returns"
        subtitle="Track placements under the replacement warranty, returns and ongoing replacement cases."
        actions={
          <button onClick={() => setLogOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
            <Plus className="w-4 h-4" /> Log return
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Under warranty</div><div className="text-2xl font-bold mt-1">{warrantyPlacements.length}</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Expiring ≤15 days</div><div className="text-2xl font-bold mt-1">0</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Returns logged</div><div className="text-2xl font-bold mt-1">{db.warrantyReturns.length}</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Replacements open</div><div className="text-2xl font-bold mt-1">{db.replacements.length}</div></div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex gap-2">
          {[
            { key: 'warranty', label: 'Under warranty' },
            { key: 'returns', label: 'Returns' },
            { key: 'replacements', label: 'Replacements' },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border ${
                tab === t.key ? 'bg-primary text-white border-primary' : 'bg-card text-muted-foreground'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative w-64">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="w-full pl-9 pr-3 py-1.5 text-sm bg-card border rounded-xl" />
        </div>
      </div>

      {tab === 'warranty' && (
        <div className="bg-card border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Placement</th>
                <th className="text-left font-medium px-4 py-3">Candidate</th>
                <th className="text-left font-medium px-4 py-3">Customer</th>
                <th className="text-left font-medium px-4 py-3">Handover</th>
                <th className="text-left font-medium px-4 py-3">Warranty end</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {warrantyPlacements.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono text-xs text-primary"><Link to={`/placements/${p.id}`}>{p.id}</Link></td>
                  <td className="px-4 py-3 font-medium">{p.candidateName}</td>
                  <td className="px-4 py-3">{p.customerName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDateShort(p.handoverDate || '')}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDateShort(p.warrantyEndDate || '')}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status === 'Replacement' ? 'Replacement Requested' : 'Expired'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'returns' && (
        <div className="bg-card border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Return</th>
                <th className="text-left font-medium px-4 py-3">Placement</th>
                <th className="text-left font-medium px-4 py-3">Candidate</th>
                <th className="text-left font-medium px-4 py-3">Returned</th>
                <th className="text-left font-medium px-4 py-3">Days worked</th>
                <th className="text-left font-medium px-4 py-3">Reason</th>
                <th className="text-left font-medium px-4 py-3">Eligible</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {db.warrantyReturns.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{r.id}</td>
                  <td className="px-4 py-3 font-mono text-xs text-primary">{r.placementId}</td>
                  <td className="px-4 py-3 font-medium">{r.candidateName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDateShort(r.returnedDate)}</td>
                  <td className="px-4 py-3">{r.daysWorked}</td>
                  <td className="px-4 py-3 text-xs">{r.reason}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.eligible} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'replacements' && (
        <div className="bg-card border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Case</th>
                <th className="text-left font-medium px-4 py-3">Placement</th>
                <th className="text-left font-medium px-4 py-3">Original</th>
                <th className="text-left font-medium px-4 py-3">Replacement</th>
                <th className="text-left font-medium px-4 py-3">Requested</th>
                <th className="text-left font-medium px-4 py-3">Reason</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {db.replacements.map((rp) => (
                <tr key={rp.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{rp.id}</td>
                  <td className="px-4 py-3 font-mono text-xs text-primary">{rp.placementId}</td>
                  <td className="px-4 py-3">{rp.originalCandidate}</td>
                  <td className="px-4 py-3 font-medium">{rp.replacementCandidate}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDateShort(rp.requestedDate)}</td>
                  <td className="px-4 py-3 text-xs">{rp.reason}</td>
                  <td className="px-4 py-3"><StatusBadge status={rp.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Log warranty return">
        <form onSubmit={handleLogReturn} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Placement</label>
            <select value={form.placementId} onChange={(e) => setForm({ ...form, placementId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
              {db.placements.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.candidateName}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Days worked</label>
            <input type="number" value={form.daysWorked} onChange={(e) => setForm({ ...form, daysWorked: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Reason *</label>
            <textarea required rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLogOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Log return</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
