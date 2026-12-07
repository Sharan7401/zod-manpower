import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatCompactQAR, formatDateShort, formatQAR } from '../lib/api';
import { Modal, PageHeader, StatusBadge } from '../components/UI';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'receipts', label: 'Customer receipts' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'bank', label: 'Bank & cash' },
  { key: 'transfers', label: 'Transfers' },
  { key: 'receivables', label: 'Receivables' },
  { key: 'agent-payments', label: 'Agent payments' },
  { key: 'candidate-payments', label: 'Candidate payments' },
  { key: 'profitability', label: 'Profitability' },
] as const;

export const FinanceOverviewPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') || 'overview';
  const [period, setPeriod] = useState<'This Month' | 'This Quarter' | 'This Year'>('This Year');
  const [search, setSearch] = useState('');
  const [expFilter, setExpFilter] = useState<'all' | 'pending' | 'placement' | 'overhead'>('all');
  const [expCat, setExpCat] = useState('All');

  // Modals
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [recForm, setRecForm] = useState({ customerId: '', placementOrRef: '', amount: '', method: 'Bank Transfer', accountId: 'ACC-QNB', notes: '' });
  const [expForm, setExpForm] = useState({ category: 'Documentation', subcategory: 'General', description: '', payee: '', placementId: 'Overhead', accountId: 'ACC-PETTY', amount: '', method: 'Cash' });
  const [trForm, setTrForm] = useState({ fromAccountId: 'ACC-CBQ', toAccountId: 'ACC-QNB', amount: '', date: new Date().toISOString().slice(0, 10), reference: '', notes: '' });

  useEffect(() => {
    if (db && !recForm.customerId && db.customers.length > 0) {
      setRecForm((f) => ({ ...f, customerId: db.customers[0].id }));
    }
  }, [db, recForm.customerId]);

  if (!db) return null;

  const setTab = (key: string) => {
    if (key === 'overview') setSearchParams({});
    else setSearchParams({ tab: key });
  };

  const validReceipts = db.receipts.filter((r) => r.status === 'Valid');
  const totalRevenue = period === 'This Month' ? 0 : validReceipts.reduce((s, r) => s + r.amount, 0);
  const totalExpenses = period === 'This Month' ? 0 : db.expenses.filter((e) => e.approval !== 'Rejected').reduce((s, e) => s + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;
  const totalReceivables = db.placements.reduce((s, p) => s + Math.max(0, p.packageAmount - p.receivedAmount), 0);
  const totalPayables = db.payables.reduce((s, p) => s + p.outstanding, 0);
  const totalBankCash = db.bankAccounts.reduce((s, a) => s + a.balance, 0);
  const portfolioMargin = db.placements.reduce((s, p) => s + (p.packageAmount - p.agentCost - p.otherCosts), 0);

  const handleReceiptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/finance/receipts', { method: 'POST', body: JSON.stringify(recForm) });
    await refreshDb();
    setReceiptOpen(false);
  };

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/finance/expenses', { method: 'POST', body: JSON.stringify(expForm) });
    await refreshDb();
    setExpenseOpen(false);
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/finance/transfers', { method: 'POST', body: JSON.stringify(trForm) });
    await refreshDb();
    setTransferOpen(false);
  };

  const voidReceipt = async (id: string) => {
    await apiFetch(`/api/finance/receipts/${id}/void`, { method: 'POST' });
    await refreshDb();
  };

  const decideExpense = async (id: string, decision: 'Paid' | 'Rejected') => {
    await apiFetch(`/api/finance/expenses/${id}/decision`, { method: 'POST', body: JSON.stringify({ decision }) });
    await refreshDb();
  };

  const filteredReceipts = db.receipts.filter((r) =>
    !search.trim() ||
    r.id.toLowerCase().includes(search.toLowerCase()) ||
    r.customerName.toLowerCase().includes(search.toLowerCase())
  );

  const filteredExpenses = db.expenses.filter((e) => {
    if (expFilter === 'pending' && e.approval !== 'Pending') return false;
    if (expFilter === 'placement' && e.placementId === 'Overhead') return false;
    if (expFilter === 'overhead' && e.placementId !== 'Overhead') return false;
    if (expCat !== 'All' && e.category !== expCat) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!e.id.toLowerCase().includes(q) && !e.description.toLowerCase().includes(q) && !e.payee.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Books, Accounts & Banking"
        title="Books & Accounts"
        subtitle="Financial overview across revenue, expenses, banking and reporting."
      />

      {/* 9 top tabs */}
      <div className="flex gap-1.5 overflow-x-auto border-b pb-2 mb-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              tabParam === t.key ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tabParam === 'overview' && (
        <div className="space-y-6">
          <div className="flex gap-2">
            {(['This Month', 'This Quarter', 'This Year'] as const).map((p) => (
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card border rounded-xl p-5">
              <div className="text-xs text-muted-foreground">Total Revenue</div>
              <div className="text-2xl font-bold mt-1">{formatQAR(totalRevenue)}</div>
              <div className="text-[11px] text-muted-foreground mt-1">{period === 'This Month' ? '0' : validReceipts.length} customer payments received</div>
            </div>
            <div className="bg-card border rounded-xl p-5">
              <div className="text-xs text-muted-foreground">Total Expenses</div>
              <div className="text-2xl font-bold mt-1">{formatQAR(totalExpenses)}</div>
              <div className="text-[11px] text-muted-foreground mt-1">Includes agent & candidate costs</div>
            </div>
            <div className="bg-card border rounded-xl p-5">
              <div className="text-xs text-muted-foreground">Net Profit</div>
              <div className="text-2xl font-bold mt-1 text-emerald-600">{formatQAR(netProfit)}</div>
              <div className="text-[11px] text-muted-foreground mt-1">
                {totalRevenue > 0 ? `${((netProfit / totalRevenue) * 100).toFixed(1)}% of revenue` : '0.0% of revenue'}
              </div>
            </div>
            <div className="bg-card border rounded-xl p-5">
              <div className="text-xs text-muted-foreground">Outstanding Receivables</div>
              <div className="text-2xl font-bold mt-1 text-[#d97706]">{formatQAR(totalReceivables)}</div>
              <div className="text-[11px] text-muted-foreground mt-1">Across all active placements</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link to="/finance/payables" className="bg-card border rounded-xl p-5 hover:border-primary/40">
              <div className="text-xs text-muted-foreground">Payables</div>
              <div className="text-2xl font-bold mt-1">{formatCompactQAR(totalPayables)}</div>
              <div className="text-[11px] text-muted-foreground mt-1">Agents 13k · Cand. 250 · Vendors 2,500</div>
            </Link>
            <Link to="/finance/bank-accounts" className="bg-card border rounded-xl p-5 hover:border-primary/40">
              <div className="text-xs text-muted-foreground">Bank & cash</div>
              <div className="text-2xl font-bold mt-1">{formatCompactQAR(totalBankCash)}</div>
              <div className="text-[11px] text-muted-foreground mt-1">QAR across all accounts</div>
            </Link>
            <Link to="/finance/placement-ledger" className="bg-card border rounded-xl p-5 hover:border-primary/40">
              <div className="text-xs text-muted-foreground">Portfolio margin</div>
              <div className="text-2xl font-bold mt-1">{formatCompactQAR(portfolioMargin)}</div>
              <div className="text-[11px] text-muted-foreground mt-1">QAR · all placements</div>
            </Link>
          </div>

          {/* Recent Transactions */}
          <div className="bg-card border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold">Recent Transactions</h3>
                <p className="text-xs text-muted-foreground">Latest movements</p>
              </div>
              <Link to="/finance/transactions" className="text-xs font-medium text-primary hover:underline">
                View all →
              </Link>
            </div>
            <div className="divide-y">
              {db.receipts.slice(0, 3).map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{r.customerName} · <span className="font-mono text-xs">{r.id}</span></div>
                    <div className="text-xs text-muted-foreground">{formatDateShort(r.date)} · Customer Receipt · {r.accountName}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-emerald-600">+{formatQAR(r.amount)}</div>
                    <StatusBadge status={r.status} className="text-[10px]" />
                  </div>
                </div>
              ))}
              {db.expenses.slice(0, 3).map((e) => (
                <div key={e.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{e.payee} · <span className="font-mono text-xs">{e.id}</span></div>
                    <div className="text-xs text-muted-foreground">{formatDateShort(e.date)} · Expense · {e.category}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-rose-600">{formatQAR(-e.amount)}</div>
                    <StatusBadge status={e.approval} className="text-[10px]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tabParam === 'receipts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="w-full pl-9 pr-3 py-2 text-sm bg-card border rounded-xl" />
            </div>
            <button onClick={() => setReceiptOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
              <Plus className="w-4 h-4" /> Record receipt
            </button>
          </div>
          <div className="bg-card border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Receipt</th>
                    <th className="text-left font-medium px-4 py-3">Customer</th>
                    <th className="text-left font-medium px-4 py-3">Placement</th>
                    <th className="text-left font-medium px-4 py-3">Method</th>
                    <th className="text-left font-medium px-4 py-3">Account</th>
                    <th className="text-left font-medium px-4 py-3">Received by</th>
                    <th className="text-left font-medium px-4 py-3">Amount</th>
                    <th className="text-left font-medium px-4 py-3">Status</th>
                    <th className="text-right font-medium px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredReceipts.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold">{r.id}</div>
                        <div className="text-[11px] text-muted-foreground">{formatDateShort(r.date)}</div>
                      </td>
                      <td className="px-4 py-3 font-medium">{r.customerName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-primary">{r.placementOrRef}</td>
                      <td className="px-4 py-3">{r.method}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.accountName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{r.receivedBy}</td>
                      <td className="px-4 py-3 font-semibold">{formatQAR(r.amount)}</td>
                      <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                      <td className="px-4 py-3 text-right">
                        {r.status === 'Valid' && (
                          <button onClick={() => voidReceipt(r.id)} className="px-2.5 py-1 rounded-lg border text-xs text-rose-600 hover:bg-rose-50">
                            Void
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tabParam === 'expenses' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'all', label: `All expenses · ${db.expenses.length}` },
                { key: 'pending', label: `Pending approval · ${db.expenses.filter((e) => e.approval === 'Pending').length}` },
                { key: 'placement', label: `Placement expenses · ${db.expenses.filter((e) => e.placementId !== 'Overhead').length}` },
                { key: 'overhead', label: `Overheads · ${db.expenses.filter((e) => e.placementId === 'Overhead').length}` },
              ].map((f) => (
                <button
                  key={f.key}
                  onClick={() => setExpFilter(f.key as typeof expFilter)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                    expFilter === f.key ? 'bg-primary text-white border-primary' : 'bg-card text-muted-foreground'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="px-3 py-1.5 text-xs bg-card border rounded-xl">
                <option value="All">All categories</option>
                {['Transportation', 'Documentation', 'Food', 'Accommodation', 'Marketing', 'Flight Ticket', 'Office Rent', 'Visa', 'Medical'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <button onClick={() => setExpenseOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
                <Plus className="w-4 h-4" /> Add expense
              </button>
            </div>
          </div>

          <div className="bg-card border rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Expense</th>
                    <th className="text-left font-medium px-4 py-3">Category</th>
                    <th className="text-left font-medium px-4 py-3">Payee</th>
                    <th className="text-left font-medium px-4 py-3">Placement</th>
                    <th className="text-left font-medium px-4 py-3">Account</th>
                    <th className="text-left font-medium px-4 py-3">Amount</th>
                    <th className="text-left font-medium px-4 py-3">Approval</th>
                    <th className="text-right font-medium px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredExpenses.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold">{e.id}</div>
                        <div className="text-[11px] text-muted-foreground">{formatDateShort(e.date)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{e.category}</div>
                        <div className="text-xs text-muted-foreground">{e.description}</div>
                      </td>
                      <td className="px-4 py-3">{e.payee}</td>
                      <td className="px-4 py-3 font-mono text-xs">{e.placementId}</td>
                      <td className="px-4 py-3 text-muted-foreground">{e.accountName}</td>
                      <td className="px-4 py-3 font-semibold">{formatQAR(e.amount)}</td>
                      <td className="px-4 py-3"><StatusBadge status={e.approval} /></td>
                      <td className="px-4 py-3 text-right">
                        {e.approval === 'Pending' && (
                          <div className="inline-flex gap-1">
                            <button onClick={() => decideExpense(e.id, 'Paid')} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100" title="Approve & Pay">
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => decideExpense(e.id, 'Rejected')} className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100" title="Reject">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tabParam === 'transfers' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setTransferOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
              <Plus className="w-4 h-4" /> New transfer
            </button>
          </div>
          <div className="bg-card border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Transfer</th>
                  <th className="text-left font-medium px-4 py-3">Route</th>
                  <th className="text-left font-medium px-4 py-3">Reference</th>
                  <th className="text-left font-medium px-4 py-3">Notes</th>
                  <th className="text-left font-medium px-4 py-3">By</th>
                  <th className="text-right font-medium px-4 py-3">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {db.transfers.map((tr) => (
                  <tr key={tr.id}>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold">{tr.id}</div>
                      <div className="text-[11px] text-muted-foreground">{formatDateShort(tr.date)}</div>
                    </td>
                    <td className="px-4 py-3 font-medium">{tr.fromAccountName} → {tr.toAccountName}</td>
                    <td className="px-4 py-3 font-mono text-xs">{tr.reference}</td>
                    <td className="px-4 py-3 text-muted-foreground">{tr.notes}</td>
                    <td className="px-4 py-3">{tr.by}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatQAR(tr.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {['bank', 'receivables', 'agent-payments', 'candidate-payments', 'profitability'].includes(tabParam) && (
        <div className="bg-card border rounded-xl p-6 space-y-3">
          <p className="text-sm text-muted-foreground">
            {tabParam === 'bank' && `Total bank & cash balance across ${db.bankAccounts.length} accounts is ${formatQAR(totalBankCash)}.`}
            {tabParam === 'receivables' && `Total outstanding customer receivables: ${formatQAR(totalReceivables)}.`}
            {tabParam === 'agent-payments' && `Total agent payables outstanding: ${formatQAR(db.payables.filter((p) => p.kind === 'Agent').reduce((s, p) => s + p.outstanding, 0))}.`}
            {tabParam === 'candidate-payments' && `Total candidate payables outstanding: ${formatQAR(db.payables.filter((p) => p.kind === 'Candidate').reduce((s, p) => s + p.outstanding, 0))}.`}
            {tabParam === 'profitability' && `Portfolio net margin across ${db.placements.length} placements: ${formatQAR(portfolioMargin)}.`}
          </p>
          <div className="flex gap-3">
            <Link to="/finance/bank-accounts" className="text-xs font-medium text-primary hover:underline">Open Bank & Cash →</Link>
            <Link to="/finance/receivables" className="text-xs font-medium text-primary hover:underline">Open Receivables →</Link>
            <Link to="/finance/payables" className="text-xs font-medium text-primary hover:underline">Open Payables →</Link>
            <Link to="/finance/placement-ledger" className="text-xs font-medium text-primary hover:underline">Open Placement Ledger →</Link>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal open={receiptOpen} onClose={() => setReceiptOpen(false)} title="Record customer receipt">
        <form onSubmit={handleReceiptSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Customer</label>
            <select value={recForm.customerId} onChange={(e) => setRecForm({ ...recForm, customerId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
              {db.customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Related placement</label>
              <select value={recForm.placementOrRef} onChange={(e) => setRecForm({ ...recForm, placementOrRef: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                <option value="General">General</option>
                {db.placements.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Amount (QAR) *</label>
              <input required type="number" value={recForm.amount} onChange={(e) => setRecForm({ ...recForm, amount: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Method</label>
              <select value={recForm.method} onChange={(e) => setRecForm({ ...recForm, method: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                <option>Bank Transfer</option>
                <option>Card</option>
                <option>Cash</option>
                <option>Cheque</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Receiving account</label>
              <select value={recForm.accountId} onChange={(e) => setRecForm({ ...recForm, accountId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.bankAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReceiptOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Record receipt</button>
          </div>
        </form>
      </Modal>

      <Modal open={expenseOpen} onClose={() => setExpenseOpen(false)} title="Add expense">
        <form onSubmit={handleExpenseSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {['Documentation', 'Transportation', 'Food', 'Accommodation', 'Marketing', 'Flight Ticket', 'Visa', 'Medical', 'Office Rent', 'Miscellaneous'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Amount (QAR) *</label>
              <input required type="number" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description / purpose *</label>
            <input required value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Payee</label>
              <input value={expForm.payee} onChange={(e) => setExpForm({ ...expForm, payee: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Account</label>
              <select value={expForm.accountId} onChange={(e) => setExpForm({ ...expForm, accountId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.bankAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setExpenseOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Submit expense</button>
          </div>
        </form>
      </Modal>

      <Modal open={transferOpen} onClose={() => setTransferOpen(false)} title="Internal transfer">
        <form onSubmit={handleTransferSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">From account</label>
              <select value={trForm.fromAccountId} onChange={(e) => setTrForm({ ...trForm, fromAccountId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.bankAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatQAR(a.balance)})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">To account</label>
              <select value={trForm.toAccountId} onChange={(e) => setTrForm({ ...trForm, toAccountId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.bankAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Amount (QAR) *</label>
              <input required type="number" value={trForm.amount} onChange={(e) => setTrForm({ ...trForm, amount: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reference</label>
              <input value={trForm.reference} onChange={(e) => setTrForm({ ...trForm, reference: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Notes</label>
            <input value={trForm.notes} onChange={(e) => setTrForm({ ...trForm, notes: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTransferOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Record transfer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
