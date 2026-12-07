import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, Calendar, Globe, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatDateShort, formatQAR } from '../lib/api';
import { InitialsAvatar, Modal, PageHeader, SlideDrawer, StatusBadge } from '../components/UI';
import { Candidate } from '../../shared/types';

const NATIONALITIES = [
  'All',
  'Sri Lanka',
  'India',
  'Philippines',
  'Nepal',
  'Kenya',
  'Ethiopia',
  'Uganda',
  'Bangladesh',
  'Indonesia',
];

export const CataloguePage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [nationality, setNationality] = useState('All');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Drawer filters
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [minExp, setMinExp] = useState('');
  const [gccOnly, setGccOnly] = useState(false);
  const [skillFilter, setSkillFilter] = useState('All');
  const [maxSalary, setMaxSalary] = useState('');
  const [agentFilter, setAgentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('Available');

  // Reserve modal
  const [reserveTarget, setReserveTarget] = useState<Candidate | null>(null);
  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('existing');
  const [customerId, setCustomerId] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerMobile, setNewCustomerMobile] = useState('');
  const [packageAmount, setPackageAmount] = useState('16000');
  const [advanceReceived, setAdvanceReceived] = useState('5000');
  const [paymentMethod, setPaymentMethod] = useState('Card');
  const [receivingAccount, setReceivingAccount] = useState('QNB Main Account');
  const [reference, setReference] = useState('');
  const [expiryDate, setExpiryDate] = useState(new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [openPlacement, setOpenPlacement] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!db) return null;

  const filtered = db.candidates.filter((c) => {
    if (statusFilter !== 'All' && c.status !== statusFilter) return false;
    if (nationality !== 'All' && c.nationality !== nationality) return false;
    if (gccOnly && !c.gccExperience) return false;
    if (minAge && c.age < Number(minAge)) return false;
    if (maxAge && c.age > Number(maxAge)) return false;
    if (minExp && c.experienceYears < Number(minExp)) return false;
    if (maxSalary && c.expectedSalary > Number(maxSalary)) return false;
    if (skillFilter !== 'All' && !c.skills.includes(skillFilter)) return false;
    if (agentFilter !== 'All' && c.agentId !== agentFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hit =
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.skills.some((s) => s.toLowerCase().includes(q));
      if (!hit) return false;
    }
    return true;
  });

  const openReserveModal = (c: Candidate) => {
    setReserveTarget(c);
    setCustomerId(db.customers[0]?.id || '');
    setCustomerMode('existing');
    setNewCustomerName('');
    setNewCustomerMobile('');
    setPackageAmount('16000');
    setAdvanceReceived('5000');
    setNotes('');
    setOpenPlacement(false);
  };

  const handleReserveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reserveTarget) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ placement?: { id: string } }>('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          candidateId: reserveTarget.id,
          customerId: customerMode === 'existing' ? customerId : undefined,
          newCustomerName: customerMode === 'new' ? newCustomerName : undefined,
          newCustomerMobile: customerMode === 'new' ? newCustomerMobile : undefined,
          packageAmount: Number(packageAmount),
          advanceReceived: Number(advanceReceived),
          paymentMethod,
          receivingAccount,
          reference,
          expiryDate,
          notes,
          openPlacementImmediately: openPlacement,
        }),
      });
      await refreshDb();
      setReserveTarget(null);
      if (res.placement) navigate(`/placements/${res.placement.id}`);
    } finally {
      setSaving(false);
    }
  };

  const balanceAfter = Math.max(0, (Number(packageAmount) || 0) - (Number(advanceReceived) || 0));

  return (
    <div>
      <PageHeader
        eyebrow="Candidate catalogue"
        title="Find the right match"
        subtitle="Browse verified candidates available for placement. Only candidates free to reserve are shown by default."
      />

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, ID or skill…"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-card border rounded-xl outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <button
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border bg-card text-sm font-medium hover:bg-muted transition-colors"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
        </button>
      </div>

      {/* Nationality pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5">
        {NATIONALITIES.map((nat) => (
          <button
            key={nat}
            onClick={() => setNationality(nat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors ${
              nationality === nat
                ? 'bg-primary text-white border-primary'
                : 'bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            {nat}
          </button>
        ))}
      </div>

      <div className="text-xs font-medium text-muted-foreground mb-4">{filtered.length} candidates</div>

      {/* Candidate Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((c) => (
          <div key={c.id} className="bg-card border rounded-xl p-5 flex flex-col justify-between hover:shadow-sm transition-shadow">
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <InitialsAvatar name={c.name} color={c.photoColor} size="lg" />
                  <div>
                    <div className="text-[11px] font-mono text-muted-foreground">{c.id}</div>
                    <h3 className="text-base font-semibold text-foreground">{c.name}</h3>
                    <div className="text-xs text-muted-foreground">
                      {c.nationality} · {c.age} yrs · {c.experienceYears} yrs experience
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={c.status} />
                  {c.gccExperience && (
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-primary text-[10px] font-semibold border border-blue-200">
                      GCC exp.
                    </span>
                  )}
                </div>
              </div>

              {c.previousCountries.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
                  <Globe className="w-3.5 h-3.5" />
                  <span>Previous: {c.previousCountries.join(', ')}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 mb-4">
                {c.skills.slice(0, 4).map((s) => (
                  <span key={s} className="px-2.5 py-0.5 rounded-full bg-muted text-[11px] font-medium text-foreground">
                    {s}
                  </span>
                ))}
                {c.skills.length > 4 && (
                  <span className="px-2 py-0.5 rounded-full bg-muted text-[11px] text-muted-foreground">
                    +{c.skills.length - 4}
                  </span>
                )}
              </div>
            </div>

            <div className="pt-3 border-t flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="w-3.5 h-3.5" />
                <span>{formatDateShort(c.availableFrom)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/candidates/${c.id}`}
                  className="px-3 py-1.5 rounded-lg border text-xs font-medium hover:bg-muted transition-colors"
                >
                  Profile
                </Link>
                {c.status === 'Available' && (
                  <button
                    onClick={() => openReserveModal(c)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary/90 transition-colors"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Reserve
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Refine Candidates Slide Drawer */}
      <SlideDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Refine candidates">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Min age</label>
              <input type="number" value={minAge} onChange={(e) => setMinAge(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max age</label>
              <input type="number" value={maxAge} onChange={(e) => setMaxAge(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Minimum experience (years)</label>
            <input type="number" value={minExp} onChange={(e) => setMinExp(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <label className="flex items-center justify-between p-3 rounded-xl border cursor-pointer">
            <span className="text-sm font-medium">GCC experience only</span>
            <input type="checkbox" checked={gccOnly} onChange={(e) => setGccOnly(e.target.checked)} className="w-4 h-4 accent-primary" />
          </label>
          <div>
            <label className="block text-xs font-medium mb-1">Skill</label>
            <select value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
              <option value="All">All skills</option>
              {['Childcare', 'Baby Care', 'Cooking', 'Arabic Cooking', 'General Cleaning', 'Ironing', 'Laundry', 'Elderly Care', 'Driving'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Max expected salary (QAR)</label>
            <input type="number" value={maxSalary} onChange={(e) => setMaxSalary(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Agent</label>
            <select value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
              <option value="All">All agents</option>
              {db.agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Availability / status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
              <option value="Available">Available only</option>
              <option value="All">All statuses</option>
              <option value="Reserved">Reserved</option>
              <option value="In-House">In-House</option>
            </select>
          </div>
          <button
            onClick={() => {
              setMinAge('');
              setMaxAge('');
              setMinExp('');
              setGccOnly(false);
              setSkillFilter('All');
              setMaxSalary('');
              setAgentFilter('All');
              setStatusFilter('Available');
            }}
            className="w-full py-2.5 rounded-xl border text-sm font-medium hover:bg-muted"
          >
            Reset filters
          </button>
        </div>
      </SlideDrawer>

      {/* Reserve Candidate Modal */}
      <Modal
        open={reserveTarget !== null}
        onClose={() => setReserveTarget(null)}
        title="Reserve candidate"
        subtitle={reserveTarget ? `${reserveTarget.name} (${reserveTarget.id})` : ''}
      >
        <form onSubmit={handleReserveSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted">
            <button
              type="button"
              onClick={() => setCustomerMode('existing')}
              className={`py-1.5 rounded-lg text-xs font-medium ${customerMode === 'existing' ? 'bg-white shadow-sm' : 'text-muted-foreground'}`}
            >
              Existing customer
            </button>
            <button
              type="button"
              onClick={() => setCustomerMode('new')}
              className={`py-1.5 rounded-lg text-xs font-medium ${customerMode === 'new' ? 'bg-white shadow-sm' : 'text-muted-foreground'}`}
            >
              New walk-in customer
            </button>
          </div>

          {customerMode === 'existing' ? (
            <div>
              <label className="block text-xs font-medium mb-1">Customer *</label>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.customers.map((cu) => (
                  <option key={cu.id} value={cu.id}>{cu.name} ({cu.id})</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Full name *</label>
                <input required value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Mobile *</label>
                <input required value={newCustomerMobile} onChange={(e) => setNewCustomerMobile(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Package amount (QAR)</label>
              <input type="number" value={packageAmount} onChange={(e) => setPackageAmount(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Advance received (QAR)</label>
              <input type="number" value={advanceReceived} onChange={(e) => setAdvanceReceived(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Payment method</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                <option>Card</option>
                <option>Bank Transfer</option>
                <option>Cash</option>
                <option>Cheque</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Receiving account</label>
              <select value={receivingAccount} onChange={(e) => setReceivingAccount(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.bankAccounts.map((a) => (
                  <option key={a.id} value={a.name}>{a.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Transaction reference</label>
              <input value={reference} onChange={(e) => setReference(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Optional" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reservation expiry</label>
              <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-muted/50 border cursor-pointer">
            <span className="text-xs font-medium">Open the placement file immediately</span>
            <input type="checkbox" checked={openPlacement} onChange={(e) => setOpenPlacement(e.target.checked)} className="w-4 h-4 accent-primary" />
          </label>

          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-blue-50 text-xs">
            <span className="text-muted-foreground">Balance after advance</span>
            <span className="font-bold text-primary">{formatQAR(balanceAfter)}</span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReserveTarget(null)} className="px-4 py-2 text-sm border rounded-lg hover:bg-muted">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
              {saving ? 'Confirming…' : 'Confirm reservation & lock candidate'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
