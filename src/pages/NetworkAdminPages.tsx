import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, CheckCircle2, Circle, Download, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, downloadCsv, formatDateShort, formatQAR } from '../lib/api';
import { Modal, PageHeader, StatusBadge } from '../components/UI';

export const AgentsPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', contactPerson: '', country: 'Sri Lanka', city: '', phone: '', email: '', currency: 'USD', paymentTerms: 'Net 30' });

  if (!db) return null;

  const filtered = db.agents.filter((a) => !search.trim() || a.name.toLowerCase().includes(search.toLowerCase()) || a.country.toLowerCase().includes(search.toLowerCase()));

  const createAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/agents', { method: 'POST', body: JSON.stringify(form) });
    await refreshDb();
    setOpen(false);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Network"
        title="Overseas agents"
        subtitle="Recruitment partners who source and submit candidates to Zone."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
            <Plus className="w-4 h-4" /> New agent
          </button>
        }
      />

      <div className="mb-4 max-w-xs relative">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="w-full pl-9 pr-3 py-2 text-sm bg-card border rounded-xl" />
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Agency</th>
              <th className="text-left font-medium px-4 py-3">Contact</th>
              <th className="text-left font-medium px-4 py-3">Phone</th>
              <th className="text-left font-medium px-4 py-3">Cands</th>
              <th className="text-left font-medium px-4 py-3">Payable</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((a) => {
              const cands = db.candidates.filter((c) => c.agentId === a.id).length;
              const payable = db.payables.filter((p) => p.party === a.name).reduce((s, p) => s + p.outstanding, 0);
              return (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{a.name}</div>
                    <div className="text-[11px] text-muted-foreground">{a.id} · {a.country}</div>
                  </td>
                  <td className="px-4 py-3">{a.contactPerson}</td>
                  <td className="px-4 py-3 text-muted-foreground">{a.phone}</td>
                  <td className="px-4 py-3 font-medium">{cands}</td>
                  <td className="px-4 py-3 font-semibold">{formatQAR(payable)}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New overseas agent">
        <form onSubmit={createAgent} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-medium mb-1">Agency name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Contact person *</label><input required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Country</label><input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Create agent</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const EmployeesPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', mobile: '', department: 'Operations', jobTitle: '', systemRole: 'Operations Officer' });

  if (!db) return null;

  const filtered = db.employees.filter((e) => !search.trim() || e.name.toLowerCase().includes(search.toLowerCase()) || e.department.toLowerCase().includes(search.toLowerCase()));

  const createEmp = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/employees', { method: 'POST', body: JSON.stringify(form) });
    await refreshDb();
    setOpen(false);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Network"
        title="Employees"
        subtitle="Internal staff across management, sales, operations, accounts and administration."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
            <Plus className="w-4 h-4" /> New employee
          </button>
        }
      />

      <div className="mb-4 max-w-xs relative">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="w-full pl-9 pr-3 py-2 text-sm bg-card border rounded-xl" />
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Employee</th>
              <th className="text-left font-medium px-4 py-3">Department</th>
              <th className="text-left font-medium px-4 py-3">Title</th>
              <th className="text-left font-medium px-4 py-3">System role</th>
              <th className="text-left font-medium px-4 py-3">Today</th>
              <th className="text-left font-medium px-4 py-3">Joined</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((e) => (
              <tr key={e.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold">{e.name}</div>
                  <div className="text-[11px] font-mono text-muted-foreground">{e.id}</div>
                </td>
                <td className="px-4 py-3">{e.department}</td>
                <td className="px-4 py-3 text-muted-foreground">{e.jobTitle}</td>
                <td className="px-4 py-3">{e.systemRole}</td>
                <td className="px-4 py-3">{e.attendance}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDateShort(e.dateJoined)}</td>
                <td className="px-4 py-3"><StatusBadge status={e.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New employee">
        <form onSubmit={createEmp} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-medium mb-1">Full name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Department</label><select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white"><option>Management</option><option>Sales</option><option>Operations</option><option>Accounts</option><option>Reception</option></select></div>
            <div><label className="block text-xs font-medium mb-1">Job title *</label><input required value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Mobile</label><input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Create employee</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const TasksPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [filter, setFilter] = useState<'open' | 'completed'>('open');
  const [assignee, setAssignee] = useState('All');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'General', priority: 'Medium', dueDate: new Date().toISOString().slice(0, 10), dueTime: '12:00', assignedTo: 'Aisha Al-Mansoori' });

  if (!db) return null;

  const openList = db.tasks.filter((t) => t.status === 'Open');
  const completedList = db.tasks.filter((t) => t.status === 'Completed');
  const displayed = (filter === 'open' ? openList : completedList).filter((t) => assignee === 'All' || t.assignedTo === assignee);

  const toggleTask = async (id: string) => {
    await apiFetch(`/api/tasks/${id}/toggle`, { method: 'POST' });
    await refreshDb();
  };

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/tasks', { method: 'POST', body: JSON.stringify(form) });
    await refreshDb();
    setOpen(false);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Follow-ups"
        title="Team tasks"
        subtitle="Customer, payment, visa, document, agent, arrival and warranty follow-ups."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
            <Plus className="w-4 h-4" /> New task
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex gap-2">
          <button onClick={() => setFilter('open')} className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${filter === 'open' ? 'bg-primary text-white border-primary' : 'bg-card text-muted-foreground'}`}>
            All open · {openList.length}
          </button>
          <button onClick={() => setFilter('completed')} className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${filter === 'completed' ? 'bg-primary text-white border-primary' : 'bg-card text-muted-foreground'}`}>
            Completed · {completedList.length}
          </button>
        </div>
        <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="px-3 py-1.5 text-xs bg-card border rounded-xl">
          <option value="All">Whole team</option>
          {db.employees.map((e) => <option key={e.id} value={e.name}>{e.name}</option>)}
        </select>
      </div>

      <div className="space-y-2.5">
        {displayed.map((t) => (
          <div key={t.id} className="bg-card border rounded-xl px-5 py-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <button onClick={() => toggleTask(t.id)} className="mt-0.5 text-muted-foreground hover:text-primary">
                {t.status === 'Completed' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Circle className="w-5 h-5" />}
              </button>
              <div>
                <div className={`text-sm font-semibold ${t.status === 'Completed' ? 'line-through text-muted-foreground' : ''}`}>{t.title}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {t.type} · {t.dueDate} {t.dueTime} · {t.assignedTo}
                  {t.linkedRef && (
                    <>
                      {' · '}
                      <Link to={t.linkedType === 'Customer' ? `/customers/${t.linkedRef}` : `/placements/${t.linkedRef}`} className="text-primary font-mono hover:underline">
                        {t.linkedRef}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
            <StatusBadge status={t.priority} />
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New task">
        <form onSubmit={createTask} className="space-y-3">
          <div><label className="block text-xs font-medium mb-1">Title *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-medium mb-1">Type</label><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white"><option>General</option><option>Customer Follow-Up</option><option>Payment Follow-Up</option><option>Visa Follow-Up</option><option>Document Follow-Up</option><option>Arrival</option><option>Warranty</option></select></div>
            <div><label className="block text-xs font-medium mb-1">Priority</label><select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white"><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></div>
            <div><label className="block text-xs font-medium mb-1">Due date</label><input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Assigned to</label><select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">{db.employees.map((e) => <option key={e.id} value={e.name}>{e.name}</option>)}</select></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Create task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const ReportsAnalyticsPage: React.FC = () => {
  const { db } = useAuth();
  if (!db) return null;

  const totalPkg = db.placements.reduce((s, p) => s + p.packageAmount, 0);
  const totalCollected = db.placements.reduce((s, p) => s + p.receivedAmount, 0);
  const totalMargin = db.placements.reduce((s, p) => s + (p.packageAmount - p.agentCost - p.otherCosts), 0);

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Reports & analytics"
        subtitle="Collections vs. spend, sales pipeline, sourcing mix and placement profitability."
        actions={
          <button
            onClick={() =>
              downloadCsv(
                'placements-export.csv',
                ['ID', 'Candidate', 'Customer', 'Stage', 'Package', 'Received', 'Status'],
                db.placements.map((p) => [p.id, p.candidateName, p.customerName, p.stage, p.packageAmount, p.receivedAmount, p.status])
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border bg-card text-sm font-medium hover:bg-muted"
          >
            <Download className="w-4 h-4" /> Export placements
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-card border rounded-xl p-5"><div className="text-xs text-muted-foreground">Total package value</div><div className="text-2xl font-bold mt-1">{formatQAR(totalPkg)}</div></div>
        <div className="bg-card border rounded-xl p-5"><div className="text-xs text-muted-foreground">Total collected</div><div className="text-2xl font-bold text-emerald-600 mt-1">{formatQAR(totalCollected)}</div></div>
        <div className="bg-card border rounded-xl p-5"><div className="text-xs text-muted-foreground">Total margin</div><div className="text-2xl font-bold text-primary mt-1">{formatQAR(totalMargin)}</div></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-card border rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-3">Candidates by nationality</h3>
          <div className="space-y-2.5 text-sm">
            {['Sri Lanka', 'India', 'Philippines'].map((nat) => {
              const count = db.candidates.filter((c) => c.nationality === nat).length;
              return (
                <div key={nat} className="flex justify-between items-center">
                  <span>{nat}</span>
                  <span className="font-bold">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="bg-card border rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-3">Customers by source</h3>
          <div className="space-y-2 text-sm">
            {['Walk-In', 'WhatsApp', 'Phone', 'Referral', 'Website', 'Social Media', 'Existing Customer'].map((src) => {
              const count = db.customers.filter((c) => c.source === src).length;
              return (
                <div key={src} className="flex justify-between items-center">
                  <span className="text-muted-foreground">{src}</span>
                  <span className="font-semibold">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AuditLogPage: React.FC = () => {
  const { db } = useAuth();
  const [userFilter, setUserFilter] = useState('All');
  const [modFilter, setModFilter] = useState('All');
  if (!db) return null;

  const filtered = db.auditLogs.filter((a) => {
    if (userFilter !== 'All' && a.userName !== userFilter) return false;
    if (modFilter !== 'All' && a.module !== modFilter) return false;
    return true;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Audit log"
        subtitle="Every create, update, status change and financial action across the system, attributed by user."
      />

      <div className="flex gap-3 mb-4">
        <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="px-3 py-2 text-xs bg-card border rounded-xl">
          <option value="All">All users</option>
          {Array.from(new Set(db.auditLogs.map((a) => a.userName))).map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <select value={modFilter} onChange={(e) => setModFilter(e.target.value)} className="px-3 py-2 text-xs bg-card border rounded-xl">
          <option value="All">All modules</option>
          {Array.from(new Set(db.auditLogs.map((a) => a.module))).map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">When</th>
              <th className="text-left font-medium px-4 py-3">User</th>
              <th className="text-left font-medium px-4 py-3">Action</th>
              <th className="text-left font-medium px-4 py-3">Module</th>
              <th className="text-left font-medium px-4 py-3">Record</th>
              <th className="text-left font-medium px-4 py-3">Old</th>
              <th className="text-left font-medium px-4 py-3">New</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 text-xs text-muted-foreground">{l.timestamp}</td>
                <td className="px-4 py-3 font-medium">{l.userName} <span className="text-xs text-muted-foreground">({l.userRole})</span></td>
                <td className="px-4 py-3">{l.action}</td>
                <td className="px-4 py-3">{l.module}</td>
                <td className="px-4 py-3 font-mono text-xs">{l.recordId}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{l.oldValue}</td>
                <td className="px-4 py-3 text-xs font-medium">{l.newValue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [tab, setTab] = useState<'company' | 'picklists' | 'permissions'>('company');
  const [form, setForm] = useState(db?.settings || null);
  const [savedMsg, setSavedMsg] = useState(false);

  if (!db || !form) return null;

  const handleSave = async () => {
    await apiFetch('/api/settings', { method: 'PATCH', body: JSON.stringify(form) });
    await refreshDb();
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Settings"
        subtitle="Company profile, code prefixes, picklists, warranty rules and role permissions."
        actions={
          <button onClick={handleSave} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
            <Save className="w-4 h-4" /> {savedMsg ? 'Saved!' : 'Save changes'}
          </button>
        }
      />

      <div className="flex gap-2 border-b pb-2 mb-6">
        {(['company', 'picklists', 'permissions'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-1.5 rounded-lg text-xs font-medium capitalize ${tab === t ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'company' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-card border rounded-xl p-5 space-y-3">
            <h3 className="font-semibold text-sm">Company profile</h3>
            <div><label className="block text-xs font-medium mb-1">Company name</label><input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Email</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Address</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
          </div>
          <div className="bg-card border rounded-xl p-5 space-y-3">
            <h3 className="font-semibold text-sm">Business rules & prefixes</h3>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs font-medium mb-1">Warranty days</label><input type="number" value={form.warrantyDays} onChange={(e) => setForm({ ...form, warrantyDays: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
              <div><label className="block text-xs font-medium mb-1">Reservation expiry (days)</label><input type="number" value={form.reservationExpiryDays} onChange={(e) => setForm({ ...form, reservationExpiryDays: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
              <div><label className="block text-xs font-medium mb-1">Candidate prefix</label><input value={form.candidatePrefix} onChange={(e) => setForm({ ...form, candidatePrefix: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono" /></div>
              <div><label className="block text-xs font-medium mb-1">Placement prefix</label><input value={form.placementPrefix} onChange={(e) => setForm({ ...form, placementPrefix: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono" /></div>
            </div>
          </div>
        </div>
      )}

      {tab === 'picklists' && (
        <div className="bg-card border rounded-xl p-5 text-sm space-y-2">
          <div className="font-semibold">Configured Nationalities</div>
          <p className="text-muted-foreground">Sri Lanka, India, Philippines, Nepal, Kenya, Ethiopia, Uganda, Bangladesh, Indonesia</p>
        </div>
      )}

      {tab === 'permissions' && (
        <div className="bg-card border rounded-xl p-5 text-sm text-muted-foreground">
          Role-based permissions are active across all 10 personas. Manage active persona in <Link to="/demo-roles" className="text-primary hover:underline">Users & Roles</Link>.
        </div>
      )}
    </div>
  );
};

export const DemoRolesPage: React.FC = () => {
  const { roles, user, switchRole } = useAuth();
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Demo roles"
        subtitle="Switch between personas to see how the ERP adapts — each role sees different modules, data and permissions."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((r) => {
          const active = r.id === user?.id;
          return (
            <button
              key={r.id}
              onClick={async () => {
                await switchRole(r.id);
                navigate(r.agentId ? '/candidates' : '/');
              }}
              className={`text-left bg-card border rounded-xl p-5 transition-all hover:border-primary/40 ${
                active ? 'ring-2 ring-primary border-primary' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#eef4ff] text-primary font-bold text-xs flex items-center justify-center">
                    {r.initials}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{r.name}</div>
                    <div className="text-xs text-muted-foreground">{r.roleTitle}</div>
                  </div>
                </div>
                {active && <StatusBadge status="Active" />}
              </div>
              <p className="text-xs text-muted-foreground mb-3">{r.description}</p>
              <div className="text-[11px] font-medium text-primary">
                {r.modules.length} modules · {r.permissionCount} perms
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
