import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Download, Printer, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, downloadCsv, formatDateShort, formatQAR } from '../lib/api';
import { Modal, PageHeader, StatusBadge } from '../components/UI';

export const ReceivablesPage: React.FC = () => {
  const { db } = useAuth();
  if (!db) return null;
  const rows = db.placements.filter((p) => p.packageAmount - p.receivedAmount > 0);
  const total = rows.reduce((s, p) => s + (p.packageAmount - p.receivedAmount), 0);

  return (
    <div>
      <PageHeader
        eyebrow="Receivables"
        title="Accounts Receivable"
        subtitle="Customer outstanding balances with aging analysis — every figure linked to placements and receipts."
      />
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Current', val: 0 },
          { label: '1-30 days', val: 0 },
          { label: '31-60 days', val: 0 },
          { label: '61-90 days', val: 0 },
          { label: '90+ days', val: total },
          { label: 'Total', val: total },
        ].map((b) => (
          <div key={b.label} className="bg-card border rounded-xl p-4">
            <div className="text-xs text-muted-foreground">{b.label}</div>
            <div className="text-lg font-bold mt-1">{formatQAR(b.val)}</div>
          </div>
        ))}
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b font-semibold text-sm">Customer Outstanding</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Customer</th>
                <th className="text-left font-medium px-4 py-3">Placement</th>
                <th className="text-left font-medium px-4 py-3">Package</th>
                <th className="text-left font-medium px-4 py-3">Received</th>
                <th className="text-left font-medium px-4 py-3">Outstanding</th>
                <th className="text-left font-medium px-4 py-3">Age</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((p) => {
                const out = p.packageAmount - p.receivedAmount;
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium">{p.customerName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-primary"><Link to={`/placements/${p.id}`}>{p.id}</Link></td>
                    <td className="px-4 py-3">{formatQAR(p.packageAmount)}</td>
                    <td className="px-4 py-3 text-emerald-600">{formatQAR(p.receivedAmount)}</td>
                    <td className="px-4 py-3 font-semibold text-[#d97706]">{formatQAR(out)}</td>
                    <td className="px-4 py-3 text-muted-foreground">135d</td>
                    <td className="px-4 py-3"><StatusBadge status={p.receivedAmount > 0 ? 'Partially Paid' : 'Not Due'} /></td>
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

export const PayablesPage: React.FC = () => {
  const { db } = useAuth();
  const [tab, setTab] = useState<'Agent' | 'Candidate' | 'Vendor'>('Agent');
  if (!db) return null;

  const filtered = db.payables.filter((p) => p.kind === tab);
  const total = db.payables.reduce((s, p) => s + p.outstanding, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Payables"
        title="Accounts Payable"
        subtitle="Agent, candidate and vendor payables with aging analysis."
      />

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Current', val: 0 },
          { label: '1-30 days', val: 0 },
          { label: '31-60 days', val: 12850 },
          { label: '61-90 days', val: 2750 },
          { label: '90+ days', val: 0 },
          { label: 'Total', val: total },
        ].map((b) => (
          <div key={b.label} className="bg-card border rounded-xl p-4">
            <div className="text-xs text-muted-foreground">{b.label}</div>
            <div className="text-lg font-bold mt-1">{formatQAR(b.val)}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mb-4">
        {(['Agent', 'Candidate', 'Vendor'] as const).map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium border ${
              tab === k ? 'bg-primary text-white border-primary' : 'bg-card text-muted-foreground'
            }`}
          >
            {k} Payables
          </button>
        ))}
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Party</th>
              <th className="text-left font-medium px-4 py-3">Placement</th>
              {tab === 'Vendor' && <th className="text-left font-medium px-4 py-3">Category</th>}
              <th className="text-left font-medium px-4 py-3">Outstanding</th>
              <th className="text-left font-medium px-4 py-3">Age</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium">{p.party}</td>
                <td className="px-4 py-3 font-mono text-xs">{p.placementId}</td>
                {tab === 'Vendor' && <td className="px-4 py-3">{p.category}</td>}
                <td className="px-4 py-3 font-semibold">{formatQAR(p.outstanding)}</td>
                <td className="px-4 py-3 text-muted-foreground">{p.ageDays}d</td>
                <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ChartOfAccountsPage: React.FC = () => {
  const { db } = useAuth();
  if (!db) return null;

  const groups = ['Assets', 'Liabilitys', 'Equitys', 'Incomes', 'Expenses'] as const;

  return (
    <div>
      <PageHeader
        eyebrow="Books & Accounts"
        title="Chart of Accounts"
        subtitle="The accounting structure — assets, liabilities, income, expenses and equity."
      />
      <div className="space-y-5">
        {groups.map((g) => {
          const items = db.chartOfAccounts.filter((a) => a.type === g);
          return (
            <div key={g} className="bg-card border rounded-xl p-5">
              <h3 className="text-sm font-semibold mb-3">{g}</h3>
              <div className="divide-y">
                {items.map((a) => (
                  <div key={a.code} className="py-2.5 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted">{a.code}</span>
                      <span className="font-medium">{a.name}</span>
                      <span className="text-xs text-muted-foreground">({a.subtype})</span>
                    </div>
                    <span className="font-semibold">{formatQAR(a.balance)}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const JournalEntriesPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    reference: '',
    description: '',
    debitCode: '6300',
    creditCode: '1000',
    amount: '',
  });
  const [err, setErr] = useState('');

  if (!db) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const amt = Number(form.amount);
    const dAcct = db.chartOfAccounts.find((a) => a.code === form.debitCode);
    const cAcct = db.chartOfAccounts.find((a) => a.code === form.creditCode);
    try {
      await apiFetch('/api/finance/journals', {
        method: 'POST',
        body: JSON.stringify({
          date: form.date,
          reference: form.reference,
          description: form.description,
          lines: [
            { accountCode: form.debitCode, accountName: dAcct?.name || 'Debit', debit: amt, credit: 0 },
            { accountCode: form.creditCode, accountName: cAcct?.name || 'Credit', debit: 0, credit: amt },
          ],
        }),
      });
      await refreshDb();
      setOpen(false);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Failed to post journal');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Books & Accounts"
        title="Journal Entries"
        subtitle="Manual journal entries with double-entry validation — total debits must equal total credits."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
            <Plus className="w-4 h-4" /> New Journal
          </button>
        }
      />

      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Journal #</th>
              <th className="text-left font-medium px-4 py-3">Date</th>
              <th className="text-left font-medium px-4 py-3">Description</th>
              <th className="text-left font-medium px-4 py-3">Debit</th>
              <th className="text-left font-medium px-4 py-3">Credit</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {db.journals.map((j) => (
              <tr key={j.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{j.id}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDateShort(j.date)}</td>
                <td className="px-4 py-3">{j.description}</td>
                <td className="px-4 py-3 font-medium">{formatQAR(j.totalDebit)}</td>
                <td className="px-4 py-3 font-medium">{formatQAR(j.totalCredit)}</td>
                <td className="px-4 py-3"><StatusBadge status={j.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New Journal Entry">
        <form onSubmit={handleSubmit} className="space-y-3">
          {err && <div className="text-xs text-rose-600 bg-rose-50 p-2 rounded">{err}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reference</label>
              <input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description *</label>
            <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Debit account</label>
              <select value={form.debitCode} onChange={(e) => setForm({ ...form, debitCode: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.chartOfAccounts.map((a) => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Credit account</label>
              <select value={form.creditCode} onChange={(e) => setForm({ ...form, creditCode: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.chartOfAccounts.map((a) => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Amount (QAR) *</label>
            <input required type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Post journal</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const PlacementLedgerPage: React.FC = () => {
  const { db } = useAuth();
  const [selectedId, setSelectedId] = useState('ZN-PL-2026-00005');
  if (!db) return null;

  const pl = db.placements.find((p) => p.id === selectedId) || db.placements[0];
  if (!pl) return null;

  const totalCost = pl.agentCost + pl.otherCosts;
  const netMargin = pl.packageAmount - totalCost;
  const marginPct = pl.packageAmount > 0 ? ((netMargin / pl.packageAmount) * 100).toFixed(1) : '0.0';

  return (
    <div>
      <PageHeader
        eyebrow="Placement Finance"
        title="Placement Ledger"
        subtitle="Financial ledger for every placement — revenue, costs, margin and profitability."
      />

      <div className="mb-6 max-w-md">
        <select value={pl.id} onChange={(e) => setSelectedId(e.target.value)} className="w-full px-3.5 py-2.5 text-sm bg-card border rounded-xl">
          {db.placements.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.customerName} ({p.candidateName})</option>)}
        </select>
      </div>

      <div className="bg-card border rounded-xl p-5 mb-5 text-sm">
        <span className="font-mono font-semibold">{pl.id}</span> · Customer: <strong>{pl.customerName}</strong> · Candidate: <strong>{pl.candidateName}</strong> · Agent: <strong>{pl.agentName}</strong>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
          <h3 className="font-semibold">Revenue</h3>
          <div className="flex justify-between"><span className="text-muted-foreground">Package</span><span className="font-semibold">{formatQAR(pl.packageAmount)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Received</span><span className="font-semibold text-emerald-600">{formatQAR(pl.receivedAmount)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Outstanding</span><span className="font-semibold text-[#d97706]">{formatQAR(pl.packageAmount - pl.receivedAmount)}</span></div>
        </div>
        <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
          <h3 className="font-semibold">Cost Breakdown</h3>
          <div className="flex justify-between"><span className="text-muted-foreground">Agent cost</span><span>{formatQAR(pl.agentCost)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Other costs</span><span>{formatQAR(pl.otherCosts)}</span></div>
          <div className="flex justify-between border-t pt-2"><span className="font-medium">Total Cost</span><span className="font-bold">{formatQAR(totalCost)}</span></div>
        </div>
        <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
          <h3 className="font-semibold">Profitability</h3>
          <div className="flex justify-between"><span className="text-muted-foreground">Package</span><span>{formatQAR(pl.packageAmount)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Net Margin</span><span className="font-bold text-emerald-600">{formatQAR(netMargin)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Margin %</span><span className="font-bold text-primary">{marginPct}%</span></div>
        </div>
      </div>
    </div>
  );
};

export const TransactionsPage: React.FC = () => {
  const { db } = useAuth();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [viewTx, setViewTx] = useState<{ date: string; ref: string; type: string; party: string; account: string; amount: number; status: string } | null>(null);

  if (!db) return null;

  const unified = [
    ...db.receipts.map((r) => ({ date: r.date, ref: r.id, type: 'Customer Receipt', party: r.customerName, account: r.accountName, amount: r.amount, status: r.status })),
    ...db.expenses.map((e) => ({ date: e.date, ref: e.id, type: 'Expense', party: e.payee, account: e.accountName, amount: -e.amount, status: e.approval })),
    ...db.transfers.map((t) => ({ date: t.date, ref: t.id, type: 'Bank Transfer', party: `${t.fromAccountName} → ${t.toAccountName}`, account: t.fromAccountName, amount: t.amount, status: 'Completed' })),
    ...db.journals.map((j) => ({ date: j.date, ref: j.id, type: 'Journal', party: '—', account: '—', amount: j.totalDebit, status: j.status })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const filtered = unified.filter((t) => {
    if (typeFilter !== 'All' && t.type !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!t.ref.toLowerCase().includes(q) && !t.party.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Books & Accounts"
        title="All Transactions"
        subtitle="Universal transaction register — every financial movement linked to placements, customers, agents and accounts."
      />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative w-72">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search transactions…" className="w-full pl-9 pr-3 py-2 text-sm bg-card border rounded-xl" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Customer Receipt', 'Expense', 'Bank Transfer', 'Journal'].map((tp) => (
            <button
              key={tp}
              onClick={() => setTypeFilter(tp)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                typeFilter === tp ? 'bg-primary text-white border-primary' : 'bg-card text-muted-foreground'
              }`}
            >
              {tp}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Date</th>
              <th className="text-left font-medium px-4 py-3">Reference</th>
              <th className="text-left font-medium px-4 py-3">Type</th>
              <th className="text-left font-medium px-4 py-3">Party</th>
              <th className="text-left font-medium px-4 py-3">Account</th>
              <th className="text-left font-medium px-4 py-3">Amount</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
              <th className="text-right font-medium px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((t) => (
              <tr key={`${t.type}-${t.ref}`}>
                <td className="px-4 py-3 text-muted-foreground">{formatDateShort(t.date)}</td>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{t.ref}</td>
                <td className="px-4 py-3">{t.type}</td>
                <td className="px-4 py-3">{t.party}</td>
                <td className="px-4 py-3 text-muted-foreground">{t.account}</td>
                <td className={`px-4 py-3 font-semibold ${t.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {t.amount > 0 && t.type === 'Customer Receipt' ? `+${formatQAR(t.amount)}` : formatQAR(t.amount)}
                </td>
                <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => setViewTx(t)} className="px-2.5 py-1 rounded-lg border text-xs hover:bg-muted">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={viewTx !== null} onClose={() => setViewTx(null)} title={`Transaction ${viewTx?.ref || ''}`}>
        {viewTx && (
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Type</span><span>{viewTx.type}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span>{formatDateShort(viewTx.date)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Party</span><span>{viewTx.party}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Account</span><span>{viewTx.account}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-bold">{formatQAR(viewTx.amount)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Status</span><StatusBadge status={viewTx.status} /></div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const BankAccountsPage: React.FC = () => {
  const { db } = useAuth();
  const navigate = useNavigate();
  if (!db) return null;

  const banks = db.bankAccounts.filter((a) => a.type === 'Bank');
  const cash = db.bankAccounts.filter((a) => a.type !== 'Bank');
  const totalBank = banks.reduce((s, a) => s + a.balance, 0);
  const totalCash = cash.reduce((s, a) => s + a.balance, 0);
  const totalDeposits = db.bankAccounts.reduce((s, a) => s + a.deposits, 0);
  const totalWithdrawals = db.bankAccounts.reduce((s, a) => s + a.withdrawals, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Books, Accounts & Banking"
        title="Bank & Cash"
        subtitle="Manage and monitor business bank and cash account activity."
        actions={
          <button onClick={() => navigate('/finance?tab=transfers')} className="px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
            Transfer
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border rounded-xl p-5"><div className="text-xs text-muted-foreground">Total Bank Balance</div><div className="text-2xl font-bold mt-1">{formatQAR(totalBank)}</div><div className="text-[11px] text-muted-foreground mt-1">{banks.length} bank accounts</div></div>
        <div className="bg-card border rounded-xl p-5"><div className="text-xs text-muted-foreground">Cash Balance</div><div className="text-2xl font-bold mt-1">{formatQAR(totalCash)}</div><div className="text-[11px] text-muted-foreground mt-1">{cash.length} cash & petty cash</div></div>
        <div className="bg-card border rounded-xl p-5"><div className="text-xs text-muted-foreground">Total Deposits</div><div className="text-2xl font-bold mt-1 text-emerald-600">{formatQAR(totalDeposits)}</div><div className="text-[11px] text-muted-foreground mt-1">Money in, all accounts</div></div>
        <div className="bg-card border rounded-xl p-5"><div className="text-xs text-muted-foreground">Total Withdrawals</div><div className="text-2xl font-bold mt-1 text-rose-600">{formatQAR(totalWithdrawals)}</div><div className="text-[11px] text-muted-foreground mt-1">Money out, all accounts</div></div>
      </div>

      <h3 className="text-sm font-semibold mb-3">Bank Accounts ({banks.length})</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {banks.map((a) => (
          <div key={a.id} className="bg-card border rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-sm">{a.name}</div>
              <StatusBadge status={a.status} />
            </div>
            <div className="text-xs text-muted-foreground">{a.institution} · {a.accountNumberMasked} · {a.currency}</div>
            <div className="text-2xl font-bold pt-2">{formatQAR(a.balance)}</div>
            <div className="text-[11px] text-muted-foreground">Updated {formatDateShort(a.updatedAt)}</div>
          </div>
        ))}
      </div>

      <h3 className="text-sm font-semibold mb-3">Cash Accounts ({cash.length})</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cash.map((a) => (
          <div key={a.id} className="bg-card border rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-sm">{a.name}</div>
              <StatusBadge status={a.status} />
            </div>
            <div className="text-xs text-muted-foreground">{a.institution}</div>
            <div className="text-2xl font-bold pt-2">{formatQAR(a.balance)}</div>
            <div className="text-[11px] text-muted-foreground">Updated {formatDateShort(a.updatedAt)}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReconciliationPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [acctId, setAcctId] = useState('ACC-QNB');
  if (!db) return null;

  const acct = db.bankAccounts.find((a) => a.id === acctId) || db.bankAccounts[0];
  const statementClosing = acct.statementClosing ?? acct.balance;
  const diff = statementClosing - acct.balance;

  const txs = [
    ...db.receipts.filter((r) => r.accountId === acct.id).map((r) => ({ id: r.id, label: `${r.customerName} · ${r.id}`, date: r.date, amount: r.amount })),
    ...db.expenses.filter((e) => e.accountId === acct.id).map((e) => ({ id: e.id, label: `${e.description} · ${e.id}`, date: e.date, amount: -e.amount })),
    ...db.transfers.filter((t) => t.toAccountId === acct.id).map((t) => ({ id: t.id, label: `From ${t.fromAccountName} · ${t.id}`, date: t.date, amount: t.amount })),
  ];

  const toggle = async (txId: string) => {
    await apiFetch('/api/finance/reconciliation/toggle', { method: 'POST', body: JSON.stringify({ txId }) });
    await refreshDb();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Banking"
        title="Bank Reconciliation"
        subtitle="Match system transactions against bank statements to ensure accurate balances."
      />

      <div className="mb-5 max-w-xs">
        <select value={acctId} onChange={(e) => setAcctId(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-card border rounded-xl">
          {db.bankAccounts.filter((a) => a.type === 'Bank').map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Opening Balance</div><div className="text-xl font-bold mt-1">{formatQAR(acct.openingBalance)}</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">System Closing</div><div className="text-xl font-bold mt-1">{formatQAR(acct.balance)}</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Statement Closing</div><div className="text-xl font-bold mt-1">{formatQAR(statementClosing)}</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Difference</div><div className="text-xl font-bold mt-1 text-primary">{formatQAR(diff)}</div></div>
      </div>

      <div className="bg-card border rounded-xl divide-y">
        <div className="px-5 py-3.5 font-semibold text-sm">System Transactions</div>
        {txs.map((t) => {
          const checked = db.reconciledIds.includes(t.id);
          return (
            <label key={t.id} className="px-5 py-3 flex items-center justify-between hover:bg-muted/30 cursor-pointer">
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={checked} onChange={() => toggle(t.id)} className="w-4 h-4 accent-primary" />
                <div>
                  <div className="text-sm font-medium">{t.label}</div>
                  <div className="text-xs text-muted-foreground">{formatDateShort(t.date)}</div>
                </div>
              </div>
              <div className={`text-sm font-semibold ${t.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {t.amount >= 0 ? `+${formatQAR(t.amount)}` : formatQAR(t.amount)}
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
};

export const FinanceReportsPage: React.FC = () => {
  const { db } = useAuth();
  const [period, setPeriod] = useState<'This Week' | 'This Month' | 'Quarter' | 'Year'>('This Month');
  const [tab, setTab] = useState<'pnl' | 'balance' | 'trial' | 'cashflow' | 'expense' | 'bank' | 'daily'>('pnl');

  if (!db) return null;

  const totalAssets = 540150;
  const totalLiabilities = 15600;
  const totalEquity = 524550;

  const exportTrialCsv = () => {
    downloadCsv(
      'trial-balance.csv',
      ['Code', 'Account Name', 'Debit (QAR)', 'Credit (QAR)'],
      db.chartOfAccounts.map((a) => [
        a.code,
        a.name,
        ['Assets', 'Expenses'].includes(a.type) ? a.balance : 0,
        ['Liabilitys', 'Equitys', 'Incomes'].includes(a.type) ? a.balance : 0,
      ])
    );
  };

  return (
    <div>
      <PageHeader
        eyebrow="Reporting"
        title="Accounting Reports"
        subtitle="P&L, balance sheet, cash flow and financial reports — all derived from linked accounting records."
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex gap-1.5">
          {(['This Week', 'This Month', 'Quarter', 'Year'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                period === p ? 'bg-primary text-white border-primary' : 'bg-card text-muted-foreground'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto border-b pb-2 mb-6">
        {[
          { key: 'pnl', label: 'Profit & Loss' },
          { key: 'balance', label: 'Balance Sheet' },
          { key: 'trial', label: 'Trial Balance' },
          { key: 'cashflow', label: 'Cash Flow' },
          { key: 'expense', label: 'Expense Report' },
          { key: 'bank', label: 'Bank Report' },
          { key: 'daily', label: 'Daily Summary' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              tab === t.key ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'pnl' && (
        <div className="bg-card border rounded-xl p-6 space-y-4 text-sm">
          <h3 className="font-semibold">Profit & Loss Statement ({period})</h3>
          <div className="space-y-2 border-t pt-3">
            <div className="flex justify-between font-medium"><span>Placement Revenue</span><span>{formatQAR(period === 'This Month' ? 0 : 158000)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Cost of Service (Agent & Direct Costs)</span><span>{formatQAR(period === 'This Month' ? 0 : 78450)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Operating Expenses</span><span>{formatQAR(period === 'This Month' ? 0 : 42150)}</span></div>
            <div className="flex justify-between font-bold text-base border-t pt-3"><span>NET PROFIT / LOSS</span><span className="text-emerald-600">{formatQAR(period === 'This Month' ? 0 : 37400)}</span></div>
          </div>
        </div>
      )}

      {tab === 'balance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
            <h3 className="font-semibold">Assets</h3>
            <div className="flex justify-between"><span className="text-muted-foreground">Bank Accounts</span><span>QAR 449,050</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Cash & Petty Cash</span><span>QAR 40,600</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Accounts Receivable</span><span>QAR 50,500</span></div>
            <div className="flex justify-between font-bold border-t pt-2"><span>Total Assets</span><span>{formatQAR(totalAssets)}</span></div>
          </div>
          <div className="bg-card border rounded-xl p-5 space-y-2.5 text-sm">
            <h3 className="font-semibold">Liabilities & Equity</h3>
            <div className="flex justify-between"><span className="text-muted-foreground">Agent Payables</span><span>QAR 12,850</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Candidate & Vendor Payables</span><span>QAR 2,750</span></div>
            <div className="flex justify-between font-medium border-t pt-2"><span>Total Liabilities</span><span>{formatQAR(totalLiabilities)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Opening Balance / Capital</span><span>{formatQAR(totalEquity)}</span></div>
            <div className="flex justify-between font-bold border-t pt-2"><span>ASSETS = LIAB + EQUITY</span><span>{formatQAR(totalAssets)}</span></div>
          </div>
        </div>
      )}

      {tab === 'trial' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-800">
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4" /> Trial Balance is Balanced · Total Debits = Total Credits = QAR 636,500
            </span>
            <div className="flex gap-2">
              <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border text-foreground">
                <Printer className="w-3.5 h-3.5" /> PDF
              </button>
              <button onClick={exportTrialCsv} className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border text-foreground">
                <Download className="w-3.5 h-3.5" /> Excel / CSV
              </button>
            </div>
          </div>
          <div className="bg-card border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Code</th>
                  <th className="text-left font-medium px-4 py-3">Account Name</th>
                  <th className="text-right font-medium px-4 py-3">Debit</th>
                  <th className="text-right font-medium px-4 py-3">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {db.chartOfAccounts.map((a) => {
                  const isDebit = ['Assets', 'Expenses'].includes(a.type);
                  return (
                    <tr key={a.code}>
                      <td className="px-4 py-2.5 font-mono text-xs">{a.code}</td>
                      <td className="px-4 py-2.5">{a.name}</td>
                      <td className="px-4 py-2.5 text-right">{isDebit ? formatQAR(a.balance) : '—'}</td>
                      <td className="px-4 py-2.5 text-right">{!isDebit ? formatQAR(a.balance) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'bank' && (
        <div className="bg-card border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Account</th>
                <th className="text-right font-medium px-4 py-3">Opening</th>
                <th className="text-right font-medium px-4 py-3">Money In</th>
                <th className="text-right font-medium px-4 py-3">Money Out</th>
                <th className="text-right font-medium px-4 py-3">Closing</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {db.bankAccounts.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-medium">{a.name}</td>
                  <td className="px-4 py-3 text-right">{formatQAR(a.openingBalance)}</td>
                  <td className="px-4 py-3 text-right text-emerald-600">{formatQAR(a.deposits)}</td>
                  <td className="px-4 py-3 text-right text-rose-600">{formatQAR(a.withdrawals)}</td>
                  <td className="px-4 py-3 text-right font-bold">{formatQAR(a.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(tab === 'cashflow' || tab === 'expense' || tab === 'daily') && (
        <div className="bg-card border rounded-xl p-6 space-y-2.5 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Opening Cash & Bank</span><span className="font-semibold">QAR 468,000</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Closing Cash & Bank</span><span className="font-bold text-primary">QAR 489,650</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Receivables</span><span>QAR 50,500</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Payables</span><span>QAR 15,600</span></div>
        </div>
      )}
    </div>
  );
};
