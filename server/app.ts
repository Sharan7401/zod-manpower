import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import path from 'path';
import fs from 'fs';
import { ROLE_PERSONAS } from './seed.js';
import { getDb, saveDb, resetDb, logAudit } from './store.js';
import {
  Candidate,
  CandidateStatus,
  Customer,
  Expense,
  JournalEntry,
  Placement,
  Receipt,
  RolePersona,
  TaskItem,
} from '../shared/types.js';

const JWT_SECRET = process.env.JWT_SECRET || 'zod-manpower-jwt-secret-2026';

interface AuthRequest extends Request {
  user?: RolePersona;
}

function signPersona(persona: RolePersona): string {
  return jwt.sign({ roleId: persona.id }, JWT_SECRET, { expiresIn: '7d' });
}

function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { roleId: string };
    const persona = ROLE_PERSONAS.find((r) => r.id === payload.roleId);
    if (!persona) {
      res.status(401).json({ error: 'Invalid session role' });
      return;
    }
    req.user = persona;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'zod-manpower', timestamp: new Date().toISOString() });
  });

  // Auth & Personas
  app.get('/api/auth/roles', (_req, res) => {
    res.json({ roles: ROLE_PERSONAS });
  });

  app.post('/api/auth/login', (req, res) => {
    const { roleId, email } = req.body as { roleId?: string; email?: string; password?: string };
    let persona: RolePersona | undefined;
    if (roleId) {
      persona = ROLE_PERSONAS.find((r) => r.id === roleId);
    } else if (email) {
      persona = ROLE_PERSONAS.find((r) => r.email.toLowerCase() === email.toLowerCase()) || ROLE_PERSONAS[0];
    } else {
      persona = ROLE_PERSONAS[0];
    }
    if (!persona) {
      res.status(400).json({ error: 'Unknown role selected' });
      return;
    }
    const token = signPersona(persona);
    res.json({ token, user: persona });
  });

  app.post('/api/auth/switch-role', authenticate, (req: AuthRequest, res) => {
    const { roleId } = req.body as { roleId: string };
    const persona = ROLE_PERSONAS.find((r) => r.id === roleId);
    if (!persona) {
      res.status(404).json({ error: 'Role not found' });
      return;
    }
    const token = signPersona(persona);
    res.json({ token, user: persona });
  });

  app.get('/api/auth/me', authenticate, (req: AuthRequest, res) => {
    res.json({ user: req.user });
  });

  // Protected API routes below
  app.use('/api', (req: AuthRequest, res, next) => {
    if (req.path.startsWith('/auth/') || req.path === '/health') {
      next();
      return;
    }
    authenticate(req, res, next);
  });

  // Full state / reset
  app.get('/api/bootstrap', (_req, res) => {
    res.json(getDb());
  });

  app.post('/api/reset', (_req, res) => {
    res.json(resetDb());
  });

  // Dashboard live metrics
  app.get('/api/dashboard', (_req, res) => {
    const db = getDb();
    const activeCandidates = db.candidates.filter((c) => !['Closed', 'Inactive', 'Booked Elsewhere'].includes(c.status)).length;
    const availableOverseas = db.candidates.filter((c) => c.status === 'Available').length;
    const openPlacements = db.placements.filter((p) => p.status !== 'Completed').length;
    const totalReceivables = db.placements.reduce((s, p) => s + Math.max(0, p.packageAmount - p.receivedAmount), 0);
    const totalBankCash = db.bankAccounts.reduce((s, a) => s + a.balance, 0);
    const overdueTasks = db.tasks.filter((t) => t.status === 'Open').length;

    res.json({
      kpis: {
        activeCandidates,
        availableOverseas,
        openPlacements,
        totalReceivables,
        totalBankCash,
        overdueTasks,
      },
      pipelineCounts: {
        available: db.candidates.filter((c) => c.status === 'Available').length,
        reserved: db.candidates.filter((c) => c.status === 'Reserved').length,
        processing: db.candidates.filter((c) => c.status === 'Processing').length,
        travelReady: db.candidates.filter((c) => c.status === 'Travel Ready').length,
        arrived: db.candidates.filter((c) => c.status === 'Arrived').length,
        employed: db.candidates.filter((c) => c.status === 'Employed').length,
      },
      serverTime: new Date().toISOString(),
    });
  });

  // Candidates CRUD
  app.get('/api/candidates', (req: AuthRequest, res) => {
    const db = getDb();
    let list = db.candidates;
    if (req.user?.agentId) {
      list = list.filter((c) => c.agentId === req.user!.agentId);
    }
    res.json(list);
  });

  app.post('/api/candidates', (req: AuthRequest, res) => {
    const db = getDb();
    const body = req.body as Partial<Candidate>;
    const nextNum = db.candidates.length + 1;
    const id = `${db.settings.candidatePrefix}-${String(nextNum).padStart(4, '0')}`;
    const agent = db.agents.find((a) => a.id === body.agentId) || db.agents[0];
    const created: Candidate = {
      id,
      name: body.name || 'New Candidate',
      nationality: body.nationality || 'Philippines',
      age: Number(body.age) || 28,
      dob: body.dob || '1998-01-01',
      maritalStatus: body.maritalStatus || 'Single',
      children: Number(body.children) || 0,
      heightCm: Number(body.heightCm) || 158,
      weightKg: Number(body.weightKg) || 54,
      mobile: body.mobile || '+63 917 000 0000',
      passportNo: body.passportNo || `P${Math.floor(1000000 + Math.random() * 8999999)}`,
      passportExpiry: body.passportExpiry || '2030-01-01',
      experienceYears: Number(body.experienceYears) || 2,
      previousCountries: body.previousCountries || [],
      gccExperience: Boolean(body.gccExperience),
      languages: body.languages || ['English'],
      expectedSalary: Number(body.expectedSalary) || 1500,
      availableFrom: body.availableFrom || new Date().toISOString().slice(0, 10),
      workType: body.workType || 'Live-in Housemaid',
      agentId: agent.id,
      agentName: agent.name,
      agentCost: Number(body.agentCost) || 3600,
      skills: body.skills || ['General Cleaning'],
      status: body.status || 'Available',
      photoColor: '#2563eb',
      notes: body.notes || '',
      documents: [{ name: 'Passport Copy', status: 'Verified', updatedAt: new Date().toISOString().slice(0, 10) }],
      history: [{ date: new Date().toISOString().slice(0, 10), action: 'Candidate created', by: req.user?.name || 'System' }],
    };
    db.candidates.unshift(created);
    logAudit(db, req.user, 'Candidate created', 'Candidate', id, '—', created.status);
    saveDb(db);
    res.status(201).json(created);
  });

  app.patch('/api/candidates/:id', (req: AuthRequest, res) => {
    const db = getDb();
    const idx = db.candidates.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Candidate not found' });
      return;
    }
    const prev = db.candidates[idx];
    const updates = req.body as Partial<Candidate>;
    const updated: Candidate = { ...prev, ...updates };
    if (updates.status && updates.status !== prev.status) {
      updated.history = [
        { date: new Date().toISOString().slice(0, 10), action: `Status changed to ${updates.status}`, by: req.user?.name || 'System' },
        ...prev.history,
      ];
      logAudit(db, req.user, 'Candidate status changed', 'Candidate', prev.id, prev.status, updates.status);
    } else {
      logAudit(db, req.user, 'Candidate updated', 'Candidate', prev.id, 'Profile', 'Updated');
    }
    db.candidates[idx] = updated;
    saveDb(db);
    res.json(updated);
  });

  // Customers CRUD
  app.get('/api/customers', (_req, res) => {
    res.json(getDb().customers);
  });

  app.post('/api/customers', (req: AuthRequest, res) => {
    const db = getDb();
    const body = req.body as Partial<Customer>;
    const id = `${db.settings.customerPrefix}-${String(db.customers.length + 1).padStart(4, '0')}`;
    const created: Customer = {
      id,
      name: body.name || 'New Customer',
      qatarId: body.qatarId || '28900000000',
      mobile: body.mobile || '+974 5500 0000',
      whatsapp: body.whatsapp || body.mobile || '+974 5500 0000',
      email: body.email || '',
      nationality: body.nationality || 'Qatari',
      address: body.address || 'Doha, Qatar',
      preferredNationality: body.preferredNationality || 'Philippines',
      budget: Number(body.budget) || 16000,
      source: body.source || 'Walk-In',
      salesperson: body.salesperson || req.user?.name || 'Ahmed Rahman',
      status: body.status || 'Lead',
      requirements: body.requirements || '',
      notes: body.notes || '',
      shortlistIds: [],
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.customers.unshift(created);
    logAudit(db, req.user, 'Customer created', 'Customer', id, '—', created.status);
    saveDb(db);
    res.status(201).json(created);
  });

  app.patch('/api/customers/:id', (req: AuthRequest, res) => {
    const db = getDb();
    const idx = db.customers.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    db.customers[idx] = { ...db.customers[idx], ...req.body };
    logAudit(db, req.user, 'Customer updated', 'Customer', String(req.params.id), 'Profile', 'Updated');
    saveDb(db);
    res.json(db.customers[idx]);
  });

  // Reservations & Locking
  app.get('/api/reservations', (_req, res) => {
    res.json(getDb().reservations);
  });

  app.post('/api/reservations', (req: AuthRequest, res) => {
    const db = getDb();
    const {
      candidateId,
      customerId,
      newCustomerName,
      newCustomerMobile,
      packageAmount,
      advanceReceived,
      paymentMethod,
      receivingAccount,
      reference,
      expiryDate,
      notes,
      openPlacementImmediately,
    } = req.body;

    const cand = db.candidates.find((c) => c.id === candidateId);
    if (!cand) {
      res.status(404).json({ error: 'Candidate not found' });
      return;
    }

    let cust = db.customers.find((c) => c.id === customerId);
    if (!cust && newCustomerName) {
      const cid = `${db.settings.customerPrefix}-${String(db.customers.length + 1).padStart(4, '0')}`;
      cust = {
        id: cid,
        name: newCustomerName,
        qatarId: '29000000000',
        mobile: newCustomerMobile || '+974 5500 9999',
        whatsapp: newCustomerMobile || '+974 5500 9999',
        email: '',
        nationality: 'Qatari',
        address: 'Doha, Qatar',
        preferredNationality: cand.nationality,
        budget: Number(packageAmount) || 16000,
        source: 'Walk-In',
        salesperson: req.user?.name || 'Ahmed Rahman',
        status: 'Reserved',
        requirements: '',
        notes: 'Created from walk-in reservation',
        shortlistIds: [cand.id],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      db.customers.unshift(cust);
    }
    if (!cust) {
      res.status(400).json({ error: 'Customer is required' });
      return;
    }

    const rsvId = `RSV-${String(db.reservations.length + 1).padStart(3, '0')}`;
    const today = new Date().toISOString().slice(0, 10);
    const rsv = {
      id: rsvId,
      date: today,
      candidateId: cand.id,
      candidateName: cand.name,
      customerId: cust.id,
      customerName: cust.name,
      salesperson: req.user?.name || 'Ahmed Rahman',
      packageAmount: Number(packageAmount) || 16000,
      advanceReceived: Number(advanceReceived) || 0,
      paymentMethod: paymentMethod || 'Card',
      receivingAccount: receivingAccount || 'QNB Main Account',
      reference: reference || rsvId,
      expiryDate: expiryDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
      status: openPlacementImmediately ? ('Converted' as const) : ('Active' as const),
      notes: notes || '',
    };
    db.reservations.unshift(rsv);
    cand.status = openPlacementImmediately ? 'Processing' : 'Reserved';
    cand.history.unshift({ date: today, action: `Reserved for ${cust.name} (${rsvId})`, by: req.user?.name || 'System' });
    cust.status = openPlacementImmediately ? 'Active' : 'Reserved';

    if (Number(advanceReceived) > 0) {
      const acct = db.bankAccounts.find((a) => a.name === rsv.receivingAccount) || db.bankAccounts[0];
      const rcId = `${db.settings.receiptPrefix}-${String(db.receipts.length + 18).padStart(4, '0')}`;
      db.receipts.unshift({
        id: rcId,
        date: today,
        customerId: cust.id,
        customerName: cust.name,
        placementOrRef: rsvId,
        method: rsv.paymentMethod as Receipt['method'],
        accountId: acct.id,
        accountName: acct.name,
        receivedBy: req.user?.name || 'Sara Khan',
        amount: Number(advanceReceived),
        status: 'Valid',
      });
      acct.balance += Number(advanceReceived);
      acct.deposits += Number(advanceReceived);
    }

    let placement: Placement | undefined;
    if (openPlacementImmediately) {
      const plId = `${db.settings.placementPrefix}-2026-${String(db.placements.length + 1).padStart(5, '0')}`;
      placement = {
        id: plId,
        openedDate: today,
        candidateId: cand.id,
        candidateName: cand.name,
        customerId: cust.id,
        customerName: cust.name,
        agentId: cand.agentId,
        agentName: cand.agentName,
        salesperson: req.user?.name || 'Ahmed Rahman',
        operationsStaff: 'Fatima Noor',
        stage: 'Documents Verification',
        status: 'Processing',
        packageAmount: rsv.packageAmount,
        receivedAmount: rsv.advanceReceived,
        agentCost: cand.agentCost,
        otherCosts: 0,
        notes: rsv.notes,
        checklist: [
          { step: 'Documents Verification', done: false },
          { step: 'Medical Clearance', done: false },
          { step: 'Visa Issuance', done: false },
          { step: 'Flight & Arrival', done: false },
          { step: 'Customer Handover', done: false },
        ],
      };
      db.placements.unshift(placement);
    }

    logAudit(db, req.user, 'Candidate reserved', 'Reservation', rsvId, 'Available', cand.status);
    saveDb(db);
    res.status(201).json({ reservation: rsv, placement });
  });

  app.post('/api/reservations/:id/action', (req: AuthRequest, res) => {
    const db = getDb();
    const rsv = db.reservations.find((r) => r.id === req.params.id);
    if (!rsv) {
      res.status(404).json({ error: 'Reservation not found' });
      return;
    }
    const { action } = req.body as { action: 'convert' | 'extend' | 'cancel' };
    const cand = db.candidates.find((c) => c.id === rsv.candidateId);
    const today = new Date().toISOString().slice(0, 10);

    if (action === 'extend') {
      const base = new Date(rsv.expiryDate);
      base.setDate(base.getDate() + 7);
      rsv.expiryDate = base.toISOString().slice(0, 10);
      rsv.status = 'Active';
      logAudit(db, req.user, 'Reservation extended', 'Reservation', rsv.id, 'Expired/Active', rsv.expiryDate);
    } else if (action === 'cancel') {
      rsv.status = 'Cancelled';
      if (cand) cand.status = 'Available';
      logAudit(db, req.user, 'Reservation cancelled', 'Reservation', rsv.id, 'Active', 'Cancelled');
    } else if (action === 'convert') {
      rsv.status = 'Converted';
      if (cand) cand.status = 'Processing';
      const plId = `${db.settings.placementPrefix}-2026-${String(db.placements.length + 1).padStart(5, '0')}`;
      const newPl: Placement = {
        id: plId,
        openedDate: today,
        candidateId: rsv.candidateId,
        candidateName: rsv.candidateName,
        customerId: rsv.customerId,
        customerName: rsv.customerName,
        agentId: cand?.agentId || 'AG-001',
        agentName: cand?.agentName || 'Ceylon Bridge Manpower',
        salesperson: rsv.salesperson,
        operationsStaff: 'Fatima Noor',
        stage: 'Documents Verification',
        status: 'Processing',
        packageAmount: rsv.packageAmount,
        receivedAmount: rsv.advanceReceived,
        agentCost: cand?.agentCost || 3800,
        otherCosts: 0,
        notes: rsv.notes,
        checklist: [
          { step: 'Documents Verification', done: false },
          { step: 'Medical Clearance', done: false },
          { step: 'Visa Issuance', done: false },
          { step: 'Flight & Arrival', done: false },
          { step: 'Customer Handover', done: false },
        ],
      };
      db.placements.unshift(newPl);
      logAudit(db, req.user, 'Reservation converted to placement', 'Reservation', rsv.id, 'Active', plId);
    }

    saveDb(db);
    res.json({ reservation: rsv });
  });

  // Placements CRUD
  app.get('/api/placements', (_req, res) => {
    res.json(getDb().placements);
  });

  app.patch('/api/placements/:id', (req: AuthRequest, res) => {
    const db = getDb();
    const idx = db.placements.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Placement not found' });
      return;
    }
    const prev = db.placements[idx];
    db.placements[idx] = { ...prev, ...req.body };
    logAudit(db, req.user, 'Placement updated', 'Placement', prev.id, prev.stage, db.placements[idx].stage);
    saveDb(db);
    res.json(db.placements[idx]);
  });

  // Operations (In-house & Warranty)
  app.get('/api/operations', (_req, res) => {
    const db = getDb();
    res.json({
      inHouse: db.inHouse,
      warrantyReturns: db.warrantyReturns,
      replacements: db.replacements,
    });
  });

  app.post('/api/warranty/returns', (req: AuthRequest, res) => {
    const db = getDb();
    const body = req.body;
    const pl = db.placements.find((p) => p.id === body.placementId);
    const id = `RT-${String(db.warrantyReturns.length + 1).padStart(3, '0')}`;
    const ret = {
      id,
      placementId: body.placementId,
      candidateName: pl?.candidateName || body.candidateName || 'Candidate',
      returnedDate: body.returnedDate || new Date().toISOString().slice(0, 10),
      daysWorked: Number(body.daysWorked) || 30,
      reason: body.reason || 'Family request',
      eligible: 'Approved' as const,
      nextStatus: 'Available for Reassignment',
    };
    db.warrantyReturns.unshift(ret);
    if (pl) {
      pl.status = 'Replacement';
    }
    logAudit(db, req.user, 'Warranty return logged', 'Warranty', id, 'Warranty', 'Returned');
    saveDb(db);
    res.status(201).json(ret);
  });

  // Finance: Receipts
  app.get('/api/finance/receipts', (_req, res) => {
    res.json(getDb().receipts);
  });

  app.post('/api/finance/receipts', (req: AuthRequest, res) => {
    const db = getDb();
    const body = req.body;
    const cust = db.customers.find((c) => c.id === body.customerId) || db.customers[0];
    const acct = db.bankAccounts.find((a) => a.id === body.accountId) || db.bankAccounts[0];
    const amount = Number(body.amount) || 0;
    const id = `${db.settings.receiptPrefix}-${String(db.receipts.length + 10).padStart(4, '0')}`;
    const rec: Receipt = {
      id,
      date: body.date || new Date().toISOString().slice(0, 10),
      customerId: cust.id,
      customerName: cust.name,
      placementOrRef: body.placementOrRef || 'General',
      method: body.method || 'Bank Transfer',
      accountId: acct.id,
      accountName: acct.name,
      receivedBy: req.user?.name || 'Sara Khan',
      amount,
      status: 'Valid',
      notes: body.notes,
    };
    db.receipts.unshift(rec);
    acct.balance += amount;
    acct.deposits += amount;
    const pl = db.placements.find((p) => p.id === rec.placementOrRef);
    if (pl) pl.receivedAmount += amount;
    logAudit(db, req.user, 'Receipt recorded', 'Finance', id, '—', `QAR ${amount}`);
    saveDb(db);
    res.status(201).json(rec);
  });

  app.post('/api/finance/receipts/:id/void', (req: AuthRequest, res) => {
    const db = getDb();
    const rec = db.receipts.find((r) => r.id === req.params.id);
    if (!rec) {
      res.status(404).json({ error: 'Receipt not found' });
      return;
    }
    if (rec.status === 'Valid') {
      rec.status = 'Void';
      const acct = db.bankAccounts.find((a) => a.id === rec.accountId);
      if (acct) acct.balance -= rec.amount;
      const pl = db.placements.find((p) => p.id === rec.placementOrRef);
      if (pl) pl.receivedAmount = Math.max(0, pl.receivedAmount - rec.amount);
      logAudit(db, req.user, 'Receipt voided', 'Finance', rec.id, 'Valid', 'Void');
      saveDb(db);
    }
    res.json(rec);
  });

  // Finance: Expenses
  app.get('/api/finance/expenses', (_req, res) => {
    res.json(getDb().expenses);
  });

  app.post('/api/finance/expenses', (req: AuthRequest, res) => {
    const db = getDb();
    const body = req.body;
    const acct = db.bankAccounts.find((a) => a.id === body.accountId) || db.bankAccounts[0];
    const amount = Number(body.amount) || 0;
    const id = `${db.settings.expensePrefix}-${String(db.expenses.length + 25).padStart(4, '0')}`;
    const exp: Expense = {
      id,
      date: body.date || new Date().toISOString().slice(0, 10),
      time: body.time || '12:00',
      category: body.category || 'Miscellaneous',
      subcategory: body.subcategory || 'General',
      description: body.description || 'Operational expense',
      payee: body.payee || 'Vendor',
      payeeType: body.payeeType || 'Supplier',
      placementId: body.placementId || 'Overhead',
      accountId: acct.id,
      accountName: acct.name,
      amount,
      currency: body.currency || 'QAR',
      method: body.method || 'Cash',
      approval: 'Pending',
      paymentStatus: 'Unpaid',
      submittedBy: req.user?.name || 'Sara Khan',
    };
    db.expenses.unshift(exp);
    logAudit(db, req.user, 'Expense submitted', 'Finance', id, '—', `QAR ${amount}`);
    saveDb(db);
    res.status(201).json(exp);
  });

  app.post('/api/finance/expenses/:id/decision', (req: AuthRequest, res) => {
    const db = getDb();
    const exp = db.expenses.find((e) => e.id === req.params.id);
    if (!exp) {
      res.status(404).json({ error: 'Expense not found' });
      return;
    }
    const { decision } = req.body as { decision: 'Paid' | 'Rejected' };
    const prev = exp.approval;
    exp.approval = decision;
    if (decision === 'Paid' && exp.paymentStatus !== 'Paid') {
      exp.paymentStatus = 'Paid';
      const acct = db.bankAccounts.find((a) => a.id === exp.accountId);
      if (acct) {
        acct.balance -= exp.amount;
        acct.withdrawals += exp.amount;
      }
    }
    logAudit(db, req.user, `Expense ${decision.toLowerCase()}`, 'Finance', exp.id, prev, decision);
    saveDb(db);
    res.json(exp);
  });

  // Finance: Transfers & Bank Accounts & Reconciliation
  app.post('/api/finance/transfers', (req: AuthRequest, res) => {
    const db = getDb();
    const { fromAccountId, toAccountId, amount, date, reference, notes } = req.body;
    const fromAcct = db.bankAccounts.find((a) => a.id === fromAccountId);
    const toAcct = db.bankAccounts.find((a) => a.id === toAccountId);
    const amt = Number(amount) || 0;
    if (!fromAcct || !toAcct || fromAcct.id === toAcct.id || amt <= 0) {
      res.status(400).json({ error: 'Valid source, destination, and amount required' });
      return;
    }
    fromAcct.balance -= amt;
    fromAcct.withdrawals += amt;
    toAcct.balance += amt;
    toAcct.deposits += amt;
    const trId = `TR-${String(db.transfers.length + 1).padStart(3, '0')}`;
    const tr = {
      id: trId,
      date: date || new Date().toISOString().slice(0, 10),
      fromAccountId: fromAcct.id,
      fromAccountName: fromAcct.name,
      toAccountId: toAcct.id,
      toAccountName: toAcct.name,
      reference: reference || trId,
      notes: notes || '',
      by: req.user?.name || 'Sara Khan',
      amount: amt,
    };
    db.transfers.unshift(tr);
    logAudit(db, req.user, 'Internal transfer recorded', 'Finance', trId, fromAcct.name, `${toAcct.name} (QAR ${amt})`);
    saveDb(db);
    res.status(201).json(tr);
  });

  app.post('/api/finance/reconciliation/toggle', (req: AuthRequest, res) => {
    const db = getDb();
    const { txId } = req.body as { txId: string };
    const idx = db.reconciledIds.indexOf(txId);
    if (idx === -1) db.reconciledIds.push(txId);
    else db.reconciledIds.splice(idx, 1);
    saveDb(db);
    res.json({ reconciledIds: db.reconciledIds });
  });

  // Finance: Journal Entries
  app.post('/api/finance/journals', (req: AuthRequest, res) => {
    const db = getDb();
    const body = req.body as Partial<JournalEntry>;
    const lines = body.lines || [];
    const totalDebit = lines.reduce((s, l) => s + Number(l.debit || 0), 0);
    const totalCredit = lines.reduce((s, l) => s + Number(l.credit || 0), 0);
    if (totalDebit <= 0 || totalDebit !== totalCredit) {
      res.status(400).json({ error: 'Total debits must equal total credits and be greater than zero' });
      return;
    }
    const id = `JE-${String(db.journals.length + 1).padStart(6, '0')}`;
    const je: JournalEntry = {
      id,
      date: body.date || new Date().toISOString().slice(0, 10),
      reference: body.reference || id,
      description: body.description || 'Manual journal entry',
      placementId: body.placementId,
      lines,
      totalDebit,
      totalCredit,
      status: 'Posted',
    };
    db.journals.unshift(je);
    logAudit(db, req.user, 'Journal entry posted', 'Finance', id, '—', `QAR ${totalDebit}`);
    saveDb(db);
    res.status(201).json(je);
  });

  // Payroll & WPS
  app.post('/api/payroll/runs', (req: AuthRequest, res) => {
    const db = getDb();
    const { month, year, periodStart, periodEnd, paymentDate, payingAccountId, notes } = req.body;
    const acct = db.bankAccounts.find((a) => a.id === payingAccountId) || db.bankAccounts[0];
    const activeEmps = db.employees.filter((e) => e.status === 'Active');
    const grossTotal = activeEmps.reduce((s, e) => s + e.basicSalary + e.allowances + e.overtime, 0);
    const deductionsTotal = activeEmps.reduce((s, e) => s + e.deductions, 0);
    const netTotal = grossTotal - deductionsTotal;
    const monthNum = String(new Date(`${month} 1, ${year}`).getMonth() + 1).padStart(2, '0');
    const id = `PR-${year}-${monthNum === 'NaN' ? '10' : monthNum}`;
    const run = {
      id,
      month: month || 'October',
      year: Number(year) || 2026,
      periodLabel: `${month || 'October'} ${year || 2026}`,
      periodStart: periodStart || `${year}-10-01`,
      periodEnd: periodEnd || `${year}-10-31`,
      paymentDate: paymentDate || `${year}-10-28`,
      payingAccountId: acct.id,
      payingAccountName: acct.name,
      employeeCount: activeEmps.length,
      grossTotal,
      deductionsTotal,
      netTotal,
      status: 'Under Review' as const,
      notes: notes || '',
    };
    db.payrollRuns.unshift(run);
    logAudit(db, req.user, 'Payroll run created', 'Payroll', id, '—', `QAR ${netTotal}`);
    saveDb(db);
    res.status(201).json(run);
  });

  // Agents
  app.post('/api/agents', (req: AuthRequest, res) => {
    const db = getDb();
    const body = req.body;
    const id = `AG-${String(db.agents.length + 1).padStart(3, '0')}`;
    const agent = {
      id,
      name: body.name || 'New Agency',
      contactPerson: body.contactPerson || '',
      country: body.country || 'Sri Lanka',
      city: body.city || '',
      phone: body.phone || '',
      whatsapp: body.whatsapp || '',
      email: body.email || '',
      agreementStart: body.agreementStart || new Date().toISOString().slice(0, 10),
      currency: body.currency || 'USD',
      paymentTerms: body.paymentTerms || 'Net 30',
      status: body.status || 'Active',
      address: body.address || '',
      bankDetails: body.bankDetails || '',
      notes: body.notes || '',
    };
    db.agents.push(agent);
    logAudit(db, req.user, 'Overseas agent added', 'Network', id, '—', agent.name);
    saveDb(db);
    res.status(201).json(agent);
  });

  // Employees
  app.post('/api/employees', (req: AuthRequest, res) => {
    const db = getDb();
    const body = req.body;
    const id = `EMP-${String(db.employees.length + 2).padStart(3, '0')}`;
    const basic = Number(body.basicSalary) || 6000;
    const allow = Number(body.allowances) || 2000;
    const ded = Number(body.deductions) || 0;
    const ot = Number(body.overtime) || 0;
    const emp = {
      id,
      name: body.name || 'New Employee',
      email: body.email || '',
      mobile: body.mobile || '',
      qid: body.qid || '',
      department: body.department || 'Operations',
      jobTitle: body.jobTitle || 'Coordinator',
      systemRole: body.systemRole || 'Operations Officer',
      reportsTo: body.reportsTo || 'Fahad Hassan',
      dateJoined: body.dateJoined || new Date().toISOString().slice(0, 10),
      attendance: body.attendance || 'Present',
      status: 'Active' as const,
      basicSalary: basic,
      allowances: allow,
      deductions: ded,
      overtime: ot,
      netSalary: basic + allow + ot - ded,
      wpsApplicable: body.wpsApplicable !== false,
      iban: body.iban || '',
      bankName: body.bankName || 'QNB',
    };
    db.employees.push(emp);
    logAudit(db, req.user, 'Employee created', 'Network', id, '—', emp.name);
    saveDb(db);
    res.status(201).json(emp);
  });

  app.patch('/api/employees/:id', (req: AuthRequest, res) => {
    const db = getDb();
    const idx = db.employees.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }
    const merged = { ...db.employees[idx], ...req.body };
    merged.netSalary = Number(merged.basicSalary) + Number(merged.allowances) + Number(merged.overtime || 0) - Number(merged.deductions || 0);
    db.employees[idx] = merged;
    logAudit(db, req.user, 'Employee updated', 'Network', merged.id, 'Profile', 'Updated');
    saveDb(db);
    res.json(merged);
  });

  // Tasks
  app.post('/api/tasks', (req: AuthRequest, res) => {
    const db = getDb();
    const body = req.body as Partial<TaskItem>;
    const id = `TK-${String(db.tasks.length + 1).padStart(3, '0')}`;
    const task: TaskItem = {
      id,
      title: body.title || 'Follow-up task',
      type: body.type || 'General',
      priority: body.priority || 'Medium',
      dueDate: body.dueDate || new Date().toISOString().slice(0, 10),
      dueTime: body.dueTime || '12:00',
      assignedTo: body.assignedTo || req.user?.name || 'Aisha Al-Mansoori',
      linkedRef: body.linkedRef,
      linkedType: body.linkedType,
      status: 'Open',
    };
    db.tasks.unshift(task);
    logAudit(db, req.user, 'Task created', 'Tasks', id, '—', task.title);
    saveDb(db);
    res.status(201).json(task);
  });

  app.post('/api/tasks/:id/toggle', (req: AuthRequest, res) => {
    const db = getDb();
    const task = db.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    const prev = task.status;
    task.status = task.status === 'Open' ? 'Completed' : 'Open';
    logAudit(db, req.user, task.status === 'Completed' ? 'Task completed' : 'Task reopened', 'Tasks', task.id, prev, task.status);
    saveDb(db);
    res.json(task);
  });

  // Settings
  app.patch('/api/settings', (req: AuthRequest, res) => {
    const db = getDb();
    db.settings = { ...db.settings, ...req.body };
    logAudit(db, req.user, 'Settings updated', 'Settings', 'SYSTEM', 'Config', 'Saved');
    saveDb(db);
    res.json(db.settings);
  });

  // Production static serving + SPA history fallback
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { dotfiles: 'allow' }));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'), { dotfiles: 'allow' });
    });
  }

  return app;
}
