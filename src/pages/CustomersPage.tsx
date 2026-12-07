import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Plus, Search, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatQAR } from '../lib/api';
import { InitialsAvatar, Modal, PageHeader, StatusBadge } from '../components/UI';

export const CustomersPage: React.FC = () => {
  const { db, user, refreshDb } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [mineOnly, setMineOnly] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    qatarId: '',
    mobile: '',
    whatsapp: '',
    email: '',
    nationality: 'Qatari',
    address: '',
    preferredNationality: 'Philippines',
    budget: '16000',
    source: 'Walk-In',
    salesperson: 'Ahmed Rahman',
    requirements: '',
    notes: '',
  });

  if (!db) return null;

  const filtered = db.customers.filter((c) => {
    if (statusFilter !== 'All' && c.status !== statusFilter) return false;
    if (mineOnly && c.salesperson !== user?.name) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!c.name.toLowerCase().includes(q) && !c.id.toLowerCase().includes(q) && !c.mobile.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/customers', { method: 'POST', body: JSON.stringify(form) });
      await refreshDb();
      setAddOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="CRM"
        title="Customers"
        subtitle="Enquiries, walk-ins and families served by Zone."
        actions={
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium hover:bg-primary/90 shadow-sm"
          >
            <Plus className="w-4 h-4" /> New customer
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-card border rounded-xl outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {['All', 'Lead', 'Reserved', 'Active', 'Placed', 'Inactive'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                statusFilter === st ? 'bg-primary text-white border-primary' : 'bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-xl border bg-card cursor-pointer">
          <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} className="accent-primary" />
          Mine only
        </label>
      </div>

      <div className="text-xs text-muted-foreground mb-3">{filtered.length} records</div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Customer</th>
                <th className="text-left font-medium px-4 py-3">Mobile</th>
                <th className="text-left font-medium px-4 py-3">Prefers</th>
                <th className="text-left font-medium px-4 py-3">Salesperson</th>
                <th className="text-left font-medium px-4 py-3">Active Pl.</th>
                <th className="text-left font-medium px-4 py-3">Outstanding</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((c) => {
                const pls = db.placements.filter((p) => p.customerId === c.id);
                const activeCount = pls.filter((p) => p.status !== 'Completed').length;
                const outstanding = pls.reduce((s, p) => s + Math.max(0, p.packageAmount - p.receivedAmount), 0);
                return (
                  <tr key={c.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link to={`/customers/${c.id}`} className="flex items-center gap-3 group">
                        <InitialsAvatar name={c.name} size="sm" />
                        <div>
                          <div className="font-semibold group-hover:text-primary">{c.name}</div>
                          <div className="text-[11px] text-muted-foreground">{c.id} · {c.source}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{c.mobile}</td>
                    <td className="px-4 py-3">{c.preferredNationality}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.salesperson}</td>
                    <td className="px-4 py-3 font-medium">{activeCount}</td>
                    <td className="px-4 py-3 font-medium">{formatQAR(outstanding)}</td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New customer" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Full name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Qatar ID</label>
              <input value={form.qatarId} onChange={(e) => setForm({ ...form, qatarId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Mobile *</label>
              <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Preferred nationality</label>
              <select value={form.preferredNationality} onChange={(e) => setForm({ ...form, preferredNationality: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                <option>Philippines</option>
                <option>Sri Lanka</option>
                <option>India</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Budget (QAR)</label>
              <input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Source</label>
              <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                <option>Walk-In</option>
                <option>WhatsApp</option>
                <option>Phone</option>
                <option>Referral</option>
                <option>Website</option>
                <option>Social Media</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Requirements</label>
            <textarea rows={2} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-sm bg-primary text-white rounded-lg">
              {saving ? 'Creating…' : 'Create customer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const CustomerDetailPage: React.FC = () => {
  const { id } = useParams();
  const { db } = useAuth();
  const [tab, setTab] = useState<'overview' | 'shortlist' | 'placements' | 'payments' | 'replacements' | 'activity'>('overview');

  if (!db) return null;
  const cust = db.customers.find((c) => c.id === id);
  if (!cust) return <div className="p-8 text-center">Customer not found.</div>;

  const pls = db.placements.filter((p) => p.customerId === cust.id);
  const recs = db.receipts.filter((r) => r.customerId === cust.id && r.status === 'Valid');
  const paid = recs.reduce((s, r) => s + r.amount, 0);
  const outstanding = pls.reduce((s, p) => s + Math.max(0, p.packageAmount - p.receivedAmount), 0);
  const shortlist = db.candidates.filter((c) => cust.shortlistIds.includes(c.id));

  return (
    <div className="space-y-6">
      <Link to="/customers" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-3.5 h-3.5" /> Customers
      </Link>

      <div className="bg-card border rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <InitialsAvatar name={cust.name} size="lg" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-muted-foreground">{cust.id}</span>
              <StatusBadge status={cust.status} />
            </div>
            <h1 className="text-2xl font-bold mt-1">{cust.name}</h1>
            <p className="text-xs text-muted-foreground">{cust.address} · {cust.source}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <div className="text-[11px] text-muted-foreground">Placements</div>
            <div className="text-lg font-bold">{pls.length}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-muted-foreground">Paid</div>
            <div className="text-lg font-bold text-emerald-600">{formatQAR(paid)}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-muted-foreground">Outstanding</div>
            <div className="text-lg font-bold text-[#d97706]">{formatQAR(outstanding)}</div>
          </div>
          <Link to="/catalogue" className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-medium">
            Browse candidates
          </Link>
        </div>
      </div>

      <div className="flex gap-2 border-b pb-2 overflow-x-auto">
        {(['overview', 'shortlist', 'placements', 'payments', 'replacements', 'activity'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize ${
              tab === t ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            {t === 'shortlist' ? `shortlist (${shortlist.length})` : t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
            <h3 className="font-semibold mb-2">Contact</h3>
            <div className="flex justify-between"><span className="text-muted-foreground">Mobile</span><span>{cust.mobile}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">WhatsApp</span><span>{cust.whatsapp}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span>{cust.email || '—'}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Qatar ID</span><span className="font-mono">{cust.qatarId}</span></div>
          </div>
          <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
            <h3 className="font-semibold mb-2">Requirements</h3>
            <div className="flex justify-between"><span className="text-muted-foreground">Preferred nationality</span><span>{cust.preferredNationality}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Budget</span><span>{formatQAR(cust.budget)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Salesperson</span><span>{cust.salesperson}</span></div>
            <p className="text-xs text-muted-foreground pt-2 border-t">{cust.requirements || cust.notes}</p>
          </div>
        </div>
      )}

      {tab === 'shortlist' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {shortlist.map((c) => (
            <Link key={c.id} to={`/candidates/${c.id}`} className="bg-card border rounded-xl p-4 flex items-center justify-between hover:bg-muted/30">
              <div>
                <div className="font-semibold">{c.name}</div>
                <div className="text-xs text-muted-foreground">{c.id} · {c.nationality} · {c.experienceYears} yrs</div>
              </div>
              <StatusBadge status={c.status} />
            </Link>
          ))}
        </div>
      )}

      {tab === 'placements' && (
        <div className="bg-card border rounded-xl divide-y">
          {pls.map((p) => (
            <Link key={p.id} to={`/placements/${p.id}`} className="px-5 py-3.5 flex items-center justify-between hover:bg-muted/30">
              <div>
                <div className="font-semibold text-sm">{p.id} · {p.candidateName}</div>
                <div className="text-xs text-muted-foreground">{p.stage}</div>
              </div>
              <StatusBadge status={p.status} />
            </Link>
          ))}
        </div>
      )}

      {tab === 'payments' && (
        <div className="bg-card border rounded-xl divide-y">
          {recs.map((r) => (
            <div key={r.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
              <div>
                <div className="font-semibold">{r.id}</div>
                <div className="text-xs text-muted-foreground">{r.date} · {r.method} · {r.accountName}</div>
              </div>
              <div className="font-bold text-emerald-600">{formatQAR(r.amount)}</div>
            </div>
          ))}
        </div>
      )}

      {(tab === 'replacements' || tab === 'activity') && (
        <div className="bg-card border rounded-xl p-6 text-sm text-muted-foreground">
          {cust.notes || 'No additional records.'}
        </div>
      )}
    </div>
  );
};
