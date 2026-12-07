import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Search, Printer, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatDateShort, formatQAR } from '../lib/api';
import { InitialsAvatar, Modal, PageHeader, StatusBadge } from '../components/UI';
import { CandidateStatus } from '../../shared/types';

const ALL_SKILLS = [
  'Childcare',
  'Baby Care',
  'Cooking',
  'Arabic Cooking',
  'General Cleaning',
  'Ironing',
  'Laundry',
  'Elderly Care',
  'Driving',
  'Pet Care',
  'English Tutoring',
];

const ALL_STATUSES: CandidateStatus[] = [
  'Draft',
  'Available',
  'Reserved',
  'Processing',
  'Documents Pending',
  'Visa Processing',
  'Medical Pending',
  'Visa Approved',
  'Ticket Pending',
  'Travel Ready',
  'Arrived',
  'In-House',
  'Handover Pending',
  'Employed',
  'Warranty',
  'Returned',
  'Replacement',
  'Booked Elsewhere',
  'Inactive',
  'Closed',
];

export const CandidatesPage: React.FC = () => {
  const { db, user, refreshDb } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [natFilter, setNatFilter] = useState('All');
  const [agentFilter, setAgentFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    nationality: 'Philippines',
    dob: '1995-05-10',
    maritalStatus: 'Single',
    children: '0',
    heightCm: '158',
    weightKg: '54',
    mobile: '',
    passportNo: '',
    passportExpiry: '2030-05-10',
    experienceYears: '4',
    previousCountries: '',
    gccExperience: true,
    languages: 'English, Tagalog',
    expectedSalary: '1650',
    availableFrom: '2026-10-01',
    workType: 'Live-in Housemaid',
    agentId: 'AG-003',
    agentCost: '3800',
    skills: ['Childcare', 'General Cleaning'],
    notes: '',
  });

  if (!db) return null;

  const isAgent = Boolean(user?.agentId);
  const visible = db.candidates.filter((c) => {
    if (isAgent && c.agentId !== user?.agentId) return false;
    if (statusFilter !== 'All' && c.status !== statusFilter) return false;
    if (natFilter !== 'All' && c.nationality !== natFilter) return false;
    if (agentFilter !== 'All' && c.agentId !== agentFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!c.name.toLowerCase().includes(q) && !c.id.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(visible.length / perPage));
  const paged = visible.slice((page - 1) * perPage, page * perPage);

  const toggleSkill = (s: string) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.includes(s) ? prev.skills.filter((k) => k !== s) : [...prev.skills, s],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/candidates', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          age: Math.max(21, 2026 - Number(form.dob.slice(0, 4))),
          children: Number(form.children),
          heightCm: Number(form.heightCm),
          weightKg: Number(form.weightKg),
          experienceYears: Number(form.experienceYears),
          previousCountries: form.previousCountries.split(',').map((s) => s.trim()).filter(Boolean),
          languages: form.languages.split(',').map((s) => s.trim()).filter(Boolean),
          expectedSalary: Number(form.expectedSalary),
          agentCost: Number(form.agentCost),
        }),
      });
      await refreshDb();
      setAddOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: CandidateStatus) => {
    await apiFetch(`/api/candidates/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await refreshDb();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Candidates"
        title="Candidate register"
        subtitle="Every candidate submitted by overseas agents, with live status."
        actions={
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium hover:bg-primary/90 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add candidate
          </button>
        }
      />

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-card border rounded-xl outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 text-sm bg-card border rounded-xl"
        >
          <option value="All">All statuses</option>
          {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={natFilter}
          onChange={(e) => { setNatFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 text-sm bg-card border rounded-xl"
        >
          <option value="All">All nationalities</option>
          <option>Sri Lanka</option>
          <option>India</option>
          <option>Philippines</option>
        </select>
        {!isAgent && (
          <select
            value={agentFilter}
            onChange={(e) => { setAgentFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm bg-card border rounded-xl"
          >
            <option value="All">All agents</option>
            {db.agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        )}
      </div>

      <div className="text-xs text-muted-foreground mb-3">{visible.length} records</div>

      {/* Table */}
      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Candidate</th>
                <th className="text-left font-medium px-4 py-3">Nationality</th>
                <th className="text-left font-medium px-4 py-3">Age</th>
                <th className="text-left font-medium px-4 py-3">Experience</th>
                <th className="text-left font-medium px-4 py-3">Agent</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
                <th className="text-left font-medium px-4 py-3">Available</th>
                <th className="text-right font-medium px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {paged.map((c) => (
                <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <Link to={`/candidates/${c.id}`} className="flex items-center gap-3 group">
                      <InitialsAvatar name={c.name} color={c.photoColor} size="sm" />
                      <div>
                        <div className="font-semibold text-foreground group-hover:text-primary">{c.name}</div>
                        <div className="text-[11px] font-mono text-muted-foreground">{c.id}</div>
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.nationality}</td>
                  <td className="px-4 py-3">{c.age}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {c.experienceYears} yrs{c.gccExperience ? ' · GCC' : ''}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.agentName}</td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDateShort(c.availableFrom)}</td>
                  <td className="px-4 py-3 text-right">
                    <select
                      value={c.status}
                      onChange={(e) => updateStatus(c.id, e.target.value as CandidateStatus)}
                      className="px-2 py-1 text-xs border rounded-lg bg-white"
                      aria-label={`Change status for ${c.name}`}
                    >
                      {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t text-xs text-muted-foreground">
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1 border rounded-lg disabled:opacity-40">
                Previous
              </button>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 border rounded-lg disabled:opacity-40">
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Candidate Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New candidate profile" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Full name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Nationality</label>
              <select value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                <option>Philippines</option>
                <option>Sri Lanka</option>
                <option>India</option>
                <option>Nepal</option>
                <option>Kenya</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date of birth</label>
              <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Passport no.</label>
              <input value={form.passportNo} onChange={(e) => setForm({ ...form, passportNo: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Experience (years)</label>
              <input type="number" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Expected salary (QAR)</label>
              <input type="number" value={form.expectedSalary} onChange={(e) => setForm({ ...form, expectedSalary: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Sourcing agent</label>
              <select value={form.agentId} onChange={(e) => setForm({ ...form, agentId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Agent cost (QAR) · confidential</label>
              <input type="number" value={form.agentCost} onChange={(e) => setForm({ ...form, agentCost: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Skills</label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_SKILLS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSkill(s)}
                  className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                    form.skills.includes(s) ? 'bg-primary text-white border-primary' : 'bg-muted/50 text-foreground'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-sm bg-primary text-white rounded-lg">
              {saving ? 'Creating…' : 'Create candidate'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const CandidateDetailPage: React.FC = () => {
  const { id } = useParams();
  const { db, refreshDb } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'profile' | 'documents' | 'history' | 'placements' | 'cost'>('profile');

  if (!db) return null;
  const candidate = db.candidates.find((c) => c.id === id);
  if (!candidate) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-muted-foreground mb-4">Candidate not found.</p>
        <Link to="/candidates" className="text-sm text-primary hover:underline">Back to register</Link>
      </div>
    );
  }

  const relatedPlacements = db.placements.filter((p) => p.candidateId === candidate.id);

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>

      {/* Header card */}
      <div className="bg-card border rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <InitialsAvatar name={candidate.name} color={candidate.photoColor} size="lg" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-muted-foreground">{candidate.id}</span>
              <StatusBadge status={candidate.status} />
            </div>
            <h1 className="text-2xl font-bold mt-1">{candidate.name}</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {candidate.nationality} · {candidate.age} yrs · {candidate.workType} · {candidate.agentName}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/cv/${candidate.id}`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium hover:bg-muted">
            <Printer className="w-3.5 h-3.5" /> CV
          </Link>
          <select
            value={candidate.status}
            onChange={async (e) => {
              await apiFetch(`/api/candidates/${candidate.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ status: e.target.value }),
              });
              await refreshDb();
            }}
            className="px-3 py-2 rounded-lg border text-xs font-medium bg-white"
          >
            {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {candidate.status === 'Available' && (
            <Link to="/catalogue" className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary/90">
              Reserve
            </Link>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-2 overflow-x-auto">
        {(['profile', 'documents', 'history', 'placements', 'cost'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize ${
              tab === t ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            {t === 'cost' ? 'Sourcing cost' : t}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
            <h3 className="font-semibold mb-2">Personal details</h3>
            <div className="flex justify-between"><span className="text-muted-foreground">Date of birth</span><span>{candidate.dob}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Marital status</span><span>{candidate.maritalStatus}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Children</span><span>{candidate.children}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Height / Weight</span><span>{candidate.heightCm} cm / {candidate.weightKg} kg</span></div>
          </div>
          <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
            <h3 className="font-semibold mb-2">Experience & preferences</h3>
            <div className="flex justify-between"><span className="text-muted-foreground">Total experience</span><span>{candidate.experienceYears} years</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Previous countries</span><span>{candidate.previousCountries.join(', ') || '—'}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Expected salary</span><span>{formatQAR(candidate.expectedSalary)}/mo</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Languages</span><span>{candidate.languages.join(', ')}</span></div>
          </div>
          <div className="bg-card border rounded-xl p-5">
            <h3 className="font-semibold mb-3 text-sm">Skills</h3>
            <div className="flex flex-wrap gap-2">
              {candidate.skills.map((s) => (
                <span key={s} className="px-3 py-1 rounded-full bg-muted text-xs font-medium">{s}</span>
              ))}
            </div>
          </div>
          <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
            <h3 className="font-semibold mb-2">Passport & contact</h3>
            <div className="flex justify-between"><span className="text-muted-foreground">Passport no.</span><span className="font-mono">{candidate.passportNo}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Passport expiry</span><span>{candidate.passportExpiry}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Mobile</span><span>{candidate.mobile}</span></div>
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <div className="bg-card border rounded-xl divide-y">
          {candidate.documents.map((d) => (
            <div key={d.name} className="px-5 py-3.5 flex items-center justify-between text-sm">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="font-medium">{d.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">Updated {d.updatedAt}</span>
                <StatusBadge status={d.status} />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-card border rounded-xl divide-y">
          {candidate.history.map((h, i) => (
            <div key={i} className="px-5 py-3.5 flex items-center justify-between text-sm">
              <div>
                <div className="font-medium">{h.action}</div>
                <div className="text-xs text-muted-foreground">By {h.by}</div>
              </div>
              <span className="text-xs text-muted-foreground">{h.date}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'placements' && (
        <div className="bg-card border rounded-xl divide-y">
          {relatedPlacements.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">No placements linked yet.</div>
          ) : (
            relatedPlacements.map((p) => (
              <Link key={p.id} to={`/placements/${p.id}`} className="px-5 py-3.5 flex items-center justify-between hover:bg-muted/30">
                <div>
                  <div className="text-sm font-semibold">{p.id} · {p.customerName}</div>
                  <div className="text-xs text-muted-foreground">{p.stage}</div>
                </div>
                <StatusBadge status={p.status} />
              </Link>
            ))
          )}
        </div>
      )}

      {tab === 'cost' && (
        <div className="bg-card border rounded-xl p-6 max-w-md space-y-3 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Sourcing agent</span><span className="font-medium">{candidate.agentName}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Agreed agent fee</span><span className="font-bold text-primary">{formatQAR(candidate.agentCost)}</span></div>
        </div>
      )}
    </div>
  );
};

export const CandidateCvPage: React.FC = () => {
  const { id } = useParams();
  const { db } = useAuth();
  if (!db) return null;
  const c = db.candidates.find((x) => x.id === id);
  if (!c) return <div className="p-8">Candidate not found.</div>;

  return (
    <div className="max-w-3xl mx-auto bg-white border rounded-xl p-8 space-y-6">
      <div className="flex items-center justify-between border-b pb-5 print:hidden">
        <Link to={`/candidates/${c.id}`} className="text-xs text-primary hover:underline">← Back to profile</Link>
        <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-white text-xs font-medium">
          <Printer className="w-3.5 h-3.5" /> Print CV
        </button>
      </div>
      <div className="flex items-center gap-5">
        <InitialsAvatar name={c.name} color={c.photoColor} size="lg" />
        <div>
          <div className="text-xs font-mono text-muted-foreground">{c.id} · ZOD MANPOWER W.L.L</div>
          <h1 className="text-2xl font-bold">{c.name}</h1>
          <p className="text-sm text-muted-foreground">{c.nationality} · {c.age} Years · {c.workType}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 text-sm border-y py-4">
        <div><span className="text-muted-foreground">Experience:</span> <strong>{c.experienceYears} years</strong></div>
        <div><span className="text-muted-foreground">Expected Salary:</span> <strong>{formatQAR(c.expectedSalary)}/mo</strong></div>
        <div><span className="text-muted-foreground">Languages:</span> <strong>{c.languages.join(', ')}</strong></div>
        <div><span className="text-muted-foreground">Previous Countries:</span> <strong>{c.previousCountries.join(', ') || 'None'}</strong></div>
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-2">Verified Skills</h3>
        <div className="flex flex-wrap gap-2">
          {c.skills.map((s) => <span key={s} className="px-3 py-1 rounded-full bg-slate-100 text-xs font-medium">{s}</span>)}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{c.notes}</p>
    </div>
  );
};
