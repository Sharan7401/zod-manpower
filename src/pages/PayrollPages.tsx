import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, downloadCsv, formatCompactQAR, formatDateShort, formatQAR } from '../lib/api';
import { Modal, PageHeader, StatusBadge } from '../components/UI';
import { Employee } from '../../shared/types';

export const PayrollDashboardPage: React.FC = () => {
  const { db } = useAuth();
  if (!db) return null;

  const totalPayroll = db.employees.reduce((s, e) => s + e.netSalary, 0);
  const wpsReady = db.employees.filter((e) => e.wpsApplicable && e.iban && e.qid).length;
  const wpsIssues = db.employees.filter((e) => e.wpsApplicable && (!e.iban || !e.qid));

  const depts = ['Management', 'Sales', 'Operations', 'Accounts', 'Reception'] as const;

  return (
    <div>
      <PageHeader
        eyebrow="Payroll & WPS"
        title="Payroll Dashboard"
        subtitle="Monthly payroll, WPS compliance and salary payments — fully integrated with banking and accounting."
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Payroll', val: formatCompactQAR(totalPayroll), sub: 'QAR/mo' },
          { label: 'Employees', val: db.employees.length, sub: 'active' },
          { label: 'Processed', val: db.payrollRuns.filter((r) => ['Reconciled', 'Paid'].includes(r.status)).length, sub: 'runs' },
          { label: 'Pending', val: db.payrollRuns.filter((r) => r.status === 'Under Review').length, sub: 'runs' },
          { label: 'WPS Ready', val: wpsReady, sub: 'employees' },
          { label: 'WPS Submitted', val: 0, sub: 'total' },
          { label: 'WPS Accepted', val: db.employees.length, sub: 'total' },
          { label: 'WPS Issues', val: wpsIssues.length, sub: 'need attention' },
        ].map((k) => (
          <div key={k.label} className="bg-card border rounded-xl p-4">
            <div className="text-xs text-muted-foreground">{k.label}</div>
            <div className="text-2xl font-bold mt-1">{k.val}</div>
            <div className="text-[11px] text-muted-foreground">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <div className="bg-card border rounded-xl p-5">
          <h3 className="text-sm font-semibold mb-4">Salary by Department</h3>
          <div className="space-y-3">
            {depts.map((d) => {
              const sum = db.employees.filter((e) => e.department === d).reduce((s, e) => s + e.netSalary, 0);
              const pct = Math.round((sum / totalPayroll) * 100);
              return (
                <div key={d}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium">{d}</span>
                    <span className="text-muted-foreground">{formatQAR(sum)} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-card border rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Recent Payroll Runs</h3>
            <Link to="/payroll/runs" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="divide-y">
            {db.payrollRuns.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <div className="font-mono text-xs font-semibold">{r.id}</div>
                  <div className="text-xs text-muted-foreground">{r.employeeCount} employees · {formatQAR(r.netTotal)}</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>

          {wpsIssues.length > 0 && (
            <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> WPS Exceptions
              </div>
              {wpsIssues.map((e) => (
                <div key={e.id} className="text-xs text-amber-700 mt-1">
                  {e.name} ({e.id}) — Missing Bank Account / IBAN
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const PayrollEmployeesPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [search, setSearch] = useState('');
  const [editEmp, setEditEmp] = useState<Employee | null>(null);
  const [form, setForm] = useState({ basicSalary: '', allowances: '', deductions: '', iban: '' });

  if (!db) return null;

  const filtered = db.employees.filter((e) =>
    !search.trim() || e.name.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase())
  );

  const openEdit = (e: Employee) => {
    setEditEmp(e);
    setForm({
      basicSalary: String(e.basicSalary),
      allowances: String(e.allowances),
      deductions: String(e.deductions),
      iban: e.iban,
    });
  };

  const saveEdit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!editEmp) return;
    await apiFetch(`/api/employees/${editEmp.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        basicSalary: Number(form.basicSalary),
        allowances: Number(form.allowances),
        deductions: Number(form.deductions),
        iban: form.iban,
      }),
    });
    await refreshDb();
    setEditEmp(null);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Payroll & WPS"
        title="Employee Payroll Profiles"
        subtitle="Salary structure, allowances, deductions and WPS settings for each internal employee."
      />

      <div className="mb-4 max-w-xs relative">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employees…" className="w-full pl-9 pr-3 py-2 text-sm bg-card border rounded-xl" />
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b text-xs font-semibold text-muted-foreground">Payroll Profiles ({filtered.length})</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Employee</th>
                <th className="text-left font-medium px-4 py-3">Department</th>
                <th className="text-left font-medium px-4 py-3">Designation</th>
                <th className="text-left font-medium px-4 py-3">Basic</th>
                <th className="text-left font-medium px-4 py-3">Allowances</th>
                <th className="text-left font-medium px-4 py-3">Net Salary</th>
                <th className="text-left font-medium px-4 py-3">WPS</th>
                <th className="text-right font-medium px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{e.name}</div>
                    <div className="text-[11px] font-mono text-muted-foreground">{e.id} · QID: {e.qid || '—'}</div>
                  </td>
                  <td className="px-4 py-3">{e.department}</td>
                  <td className="px-4 py-3 text-muted-foreground">{e.jobTitle}</td>
                  <td className="px-4 py-3">{formatQAR(e.basicSalary)}</td>
                  <td className="px-4 py-3">{formatQAR(e.allowances)}</td>
                  <td className="px-4 py-3 font-bold">{formatQAR(e.netSalary)}</td>
                  <td className="px-4 py-3">{e.wpsApplicable ? '✓ Yes' : 'No'}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(e)} className="px-2.5 py-1 rounded-lg border text-xs hover:bg-muted">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={editEmp !== null} onClose={() => setEditEmp(null)} title={`Edit Payroll · ${editEmp?.name || ''}`}>
        <form onSubmit={saveEdit} className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div><label className="block text-xs font-medium mb-1">Basic</label><input type="number" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Allowances</label><input type="number" value={form.allowances} onChange={(e) => setForm({ ...form, allowances: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Deductions</label><input type="number" value={form.deductions} onChange={(e) => setForm({ ...form, deductions: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">IBAN</label>
            <input value={form.iban} onChange={(e) => setForm({ ...form, iban: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono" placeholder="QA58QNBA..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditEmp(null)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const PayrollRunsPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ month: 'October', year: '2026', periodStart: '2026-10-01', periodEnd: '2026-10-31', paymentDate: '2026-10-28', payingAccountId: 'ACC-QNB', notes: '' });

  if (!db) return null;

  const createRun = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/payroll/runs', { method: 'POST', body: JSON.stringify(form) });
    await refreshDb();
    setOpen(false);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Payroll & WPS"
        title="Payroll Runs"
        subtitle="Monthly payroll runs with automatic calculation from employee profiles."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-primary text-white text-sm font-medium">
            <Plus className="w-4 h-4" /> New Payroll Run
          </button>
        }
      />

      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b text-xs font-semibold text-muted-foreground">Payroll Runs ({db.payrollRuns.length})</div>
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Run #</th>
              <th className="text-left font-medium px-4 py-3">Period</th>
              <th className="text-left font-medium px-4 py-3">Payment Date</th>
              <th className="text-left font-medium px-4 py-3">Employees</th>
              <th className="text-left font-medium px-4 py-3">Gross</th>
              <th className="text-left font-medium px-4 py-3">Net</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {db.payrollRuns.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{r.id}</td>
                <td className="px-4 py-3 font-medium">{r.periodLabel}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDateShort(r.paymentDate)}</td>
                <td className="px-4 py-3">{r.employeeCount}</td>
                <td className="px-4 py-3">{formatQAR(r.grossTotal)}</td>
                <td className="px-4 py-3 font-bold">{formatQAR(r.netTotal)}</td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New Payroll Run">
        <form onSubmit={createRun} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-medium mb-1">Payroll Month</label><input value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Payroll Year</label><input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="block text-xs font-medium mb-1">Payment Date</label><input type="date" value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div>
              <label className="block text-xs font-medium mb-1">Paying Bank Account</label>
              <select value={form.payingAccountId} onChange={(e) => setForm({ ...form, payingAccountId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg bg-white">
                {db.bankAccounts.filter((a) => a.type === 'Bank').map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm border rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-primary text-white rounded-lg">Create & Calculate</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const WpsProcessingPage: React.FC = () => {
  const { db } = useAuth();
  const [runId, setRunId] = useState('PR-2026-09');
  if (!db) return null;

  const wpsEmps = db.employees.filter((e) => e.wpsApplicable);
  const ready = wpsEmps.filter((e) => e.iban && e.qid);
  const issues = wpsEmps.filter((e) => !e.iban || !e.qid);
  const run = db.payrollRuns.find((r) => r.id === runId) || db.payrollRuns[0];

  return (
    <div>
      <PageHeader
        eyebrow="Payroll & WPS"
        title="WPS Processing"
        subtitle="Validate employee payroll data and generate WPS submissions for bank processing."
      />

      <div className="mb-5 max-w-sm">
        <select value={runId} onChange={(e) => setRunId(e.target.value)} className="w-full px-3.5 py-2 text-sm bg-card border rounded-xl">
          {db.payrollRuns.map((r) => <option key={r.id} value={r.id}>{r.id} — {r.periodLabel}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">WPS Ready</div><div className="text-2xl font-bold text-emerald-600 mt-1">{ready.length}</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Require Attention</div><div className="text-2xl font-bold text-amber-600 mt-1">{issues.length}</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Total Payroll</div><div className="text-2xl font-bold mt-1">{formatQAR(run?.netTotal || 0)}</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">WPS Employees</div><div className="text-2xl font-bold mt-1">{wpsEmps.length}</div></div>
      </div>

      {issues.length > 0 && (
        <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
          <strong>Validation Issues:</strong>{' '}
          {issues.map((e) => `${e.name} — Missing Bank Account / IBAN (${e.id})`).join(', ')}
        </div>
      )}

      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Employee</th>
              <th className="text-left font-medium px-4 py-3">Department</th>
              <th className="text-left font-medium px-4 py-3">Net Salary</th>
              <th className="text-left font-medium px-4 py-3">WPS Status</th>
              <th className="text-left font-medium px-4 py-3">Issues</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {wpsEmps.map((e) => {
              const ok = Boolean(e.iban && e.qid);
              return (
                <tr key={e.id}>
                  <td className="px-4 py-3 font-medium">{e.name} <span className="font-mono text-xs text-muted-foreground">{e.id}</span></td>
                  <td className="px-4 py-3">{e.department}</td>
                  <td className="px-4 py-3 font-semibold">{formatQAR(e.netSalary)}</td>
                  <td className="px-4 py-3"><StatusBadge status={ok ? 'Ready' : 'Pending'} /></td>
                  <td className="px-4 py-3 text-xs text-rose-600">{ok ? '—' : 'Missing Bank Account / IBAN'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const WpsFilesPage: React.FC = () => {
  const { db } = useAuth();
  if (!db) return null;
  return (
    <div>
      <PageHeader
        eyebrow="Payroll & WPS"
        title="WPS Files"
        subtitle="WPS batch files generated for bank submission — export tracking, submission references and bank responses."
      />
      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Batch ID</th>
              <th className="text-left font-medium px-4 py-3">Period</th>
              <th className="text-left font-medium px-4 py-3">Created</th>
              <th className="text-left font-medium px-4 py-3">Employees</th>
              <th className="text-left font-medium px-4 py-3">Total Amount</th>
              <th className="text-left font-medium px-4 py-3">Paying Bank</th>
              <th className="text-left font-medium px-4 py-3">Submission Ref</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {db.wpsBatches.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{b.id}</td>
                <td className="px-4 py-3">{b.period}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDateShort(b.createdDate)}</td>
                <td className="px-4 py-3">{b.employeeCount}</td>
                <td className="px-4 py-3 font-semibold">{formatQAR(b.totalAmount)}</td>
                <td className="px-4 py-3">{b.payingBank}</td>
                <td className="px-4 py-3 font-mono text-xs">{b.submissionRef}</td>
                <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SalaryPaymentsPage: React.FC = () => {
  const { db } = useAuth();
  if (!db) return null;
  return (
    <div>
      <PageHeader
        eyebrow="Payroll & WPS"
        title="Salary Payments"
        subtitle="Salary payment transactions linked to payroll runs, bank accounts and accounting entries."
      />
      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Payment #</th>
              <th className="text-left font-medium px-4 py-3">Employee</th>
              <th className="text-left font-medium px-4 py-3">Payroll Run</th>
              <th className="text-left font-medium px-4 py-3">Amount</th>
              <th className="text-left font-medium px-4 py-3">Bank Account</th>
              <th className="text-left font-medium px-4 py-3">Payment Date</th>
              <th className="text-left font-medium px-4 py-3">Reference</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {db.salaryPayments.map((sp) => (
              <tr key={sp.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{sp.id}</td>
                <td className="px-4 py-3 font-medium">{sp.employeeName} ({sp.employeeId})</td>
                <td className="px-4 py-3 font-mono text-xs">{sp.runId}</td>
                <td className="px-4 py-3 font-semibold">{formatQAR(sp.amount)}</td>
                <td className="px-4 py-3">{sp.bankAccount}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDateShort(sp.paymentDate)}</td>
                <td className="px-4 py-3 font-mono text-xs">{sp.reference}</td>
                <td className="px-4 py-3"><StatusBadge status={sp.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const PayrollReportsPage: React.FC = () => {
  const { db } = useAuth();
  const [tab, setTab] = useState('Monthly Payroll');
  if (!db) return null;

  const tabs = ['Monthly Payroll', 'Employee Salary', 'Department', 'Allowances', 'Overtime', 'Deductions', 'Salary Payments', 'WPS Status', 'Bank-wise', 'Cost Trend'];

  return (
    <div>
      <PageHeader
        eyebrow="Payroll & WPS"
        title="Payroll Reports"
        subtitle="Comprehensive payroll analytics — monthly, departmental, allowance, overtime, deduction and WPS reports."
        actions={
          <button
            onClick={() =>
              downloadCsv(
                'payroll-report.csv',
                ['Run', 'Period', 'Employees', 'Gross', 'Deductions', 'Net', 'Status'],
                db.payrollRuns.map((r) => [r.id, r.periodLabel, r.employeeCount, r.grossTotal, r.deductionsTotal, r.netTotal, r.status])
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border bg-card text-xs font-medium hover:bg-muted"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        }
      />

      <div className="flex gap-1.5 overflow-x-auto border-b pb-2 mb-5">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              tab === t ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b text-xs font-semibold text-muted-foreground">{tab} Report</div>
        <table className="w-full text-sm">
          <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Run</th>
              <th className="text-left font-medium px-4 py-3">Period</th>
              <th className="text-left font-medium px-4 py-3">Employees</th>
              <th className="text-left font-medium px-4 py-3">Gross</th>
              <th className="text-left font-medium px-4 py-3">Deductions</th>
              <th className="text-left font-medium px-4 py-3">Net</th>
              <th className="text-left font-medium px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {db.payrollRuns.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{r.id}</td>
                <td className="px-4 py-3">{r.periodLabel}</td>
                <td className="px-4 py-3">{r.employeeCount}</td>
                <td className="px-4 py-3">{formatQAR(r.grossTotal)}</td>
                <td className="px-4 py-3">{formatQAR(r.deductionsTotal)}</td>
                <td className="px-4 py-3 font-bold">{formatQAR(r.netTotal)}</td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const WpsCompliancePage: React.FC = () => {
  const { db } = useAuth();
  if (!db) return null;

  const wpsEmps = db.employees.filter((e) => e.wpsApplicable);
  const ready = wpsEmps.filter((e) => e.iban && e.qid).length;
  const issues = wpsEmps.filter((e) => !e.iban || !e.qid);
  const rate = Math.round((ready / Math.max(1, wpsEmps.length)) * 100);

  return (
    <div>
      <PageHeader
        eyebrow="Payroll & WPS"
        title="WPS Compliance"
        subtitle="Wage Protection System compliance monitoring — validation, submission tracking and exception management."
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Current Period</div><div className="text-xl font-bold mt-1">September 2026</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">WPS Applicable</div><div className="text-2xl font-bold mt-1">{wpsEmps.length}</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Compliance Rate</div><div className="text-2xl font-bold text-emerald-600 mt-1">{rate}%</div></div>
        <div className="bg-card border rounded-xl p-4"><div className="text-xs text-muted-foreground">Open Issues</div><div className="text-2xl font-bold text-amber-600 mt-1">{issues.length}</div></div>
      </div>

      <div className="bg-card border rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold">Compliance Alerts</h3>
        {issues.map((e) => (
          <div key={e.id} className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span><strong>{e.name}</strong> ({e.id}) — Missing Bank Account / IBAN</span>
          </div>
        ))}
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Correct — {ready} employees WPS ready for September 2026</span>
        </div>
      </div>
    </div>
  );
};
