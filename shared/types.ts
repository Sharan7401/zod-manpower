export type CandidateStatus =
  | 'Draft'
  | 'Available'
  | 'Reserved'
  | 'Processing'
  | 'Documents Pending'
  | 'Visa Processing'
  | 'Medical Pending'
  | 'Visa Approved'
  | 'Ticket Pending'
  | 'Travel Ready'
  | 'Arrived'
  | 'In-House'
  | 'Handover Pending'
  | 'Employed'
  | 'Warranty'
  | 'Returned'
  | 'Replacement'
  | 'Booked Elsewhere'
  | 'Inactive'
  | 'Closed';

export interface RolePersona {
  id: string;
  name: string;
  initials: string;
  roleTitle: string;
  department: string;
  email: string;
  icon: string;
  modules: string[];
  permissionCount: number;
  agentId?: string;
  description: string;
}

export interface Candidate {
  id: string;
  name: string;
  nationality: string;
  age: number;
  dob: string;
  maritalStatus: string;
  children: number;
  heightCm: number;
  weightKg: number;
  mobile: string;
  passportNo: string;
  passportExpiry: string;
  experienceYears: number;
  previousCountries: string[];
  gccExperience: boolean;
  languages: string[];
  expectedSalary: number;
  availableFrom: string;
  workType: string;
  agentId: string;
  agentName: string;
  agentCost: number;
  skills: string[];
  status: CandidateStatus;
  photoColor: string;
  notes: string;
  documents: { name: string; status: 'Verified' | 'Pending' | 'Missing'; updatedAt: string }[];
  history: { date: string; action: string; by: string; note?: string }[];
}

export interface Customer {
  id: string;
  name: string;
  qatarId: string;
  mobile: string;
  whatsapp: string;
  email: string;
  nationality: string;
  address: string;
  preferredNationality: string;
  budget: number;
  source: string;
  salesperson: string;
  status: 'Lead' | 'Reserved' | 'Active' | 'Placed' | 'Inactive';
  requirements: string;
  notes: string;
  shortlistIds: string[];
  createdAt: string;
}

export interface Reservation {
  id: string;
  date: string;
  candidateId: string;
  candidateName: string;
  customerId: string;
  customerName: string;
  salesperson: string;
  packageAmount: number;
  advanceReceived: number;
  paymentMethod: string;
  receivingAccount: string;
  reference: string;
  expiryDate: string;
  status: 'Active' | 'Expired' | 'Converted' | 'Cancelled';
  notes: string;
}

export interface Placement {
  id: string;
  openedDate: string;
  candidateId: string;
  candidateName: string;
  customerId: string;
  customerName: string;
  agentId: string;
  agentName: string;
  salesperson: string;
  operationsStaff: string;
  stage:
    | 'Documents Verification'
    | 'Medical'
    | 'Visa Processing'
    | 'Visa Approved'
    | 'Ticket Pending'
    | 'Flight Confirmed'
    | 'Arrived & In-House'
    | 'Handover Complete'
    | 'Warranty'
    | 'Completed';
  status: 'Processing' | 'In-house' | 'Warranty' | 'Replacement' | 'Completed';
  packageAmount: number;
  receivedAmount: number;
  agentCost: number;
  otherCosts: number;
  flight?: {
    airline: string;
    flightNo: string;
    route: string;
    arrivalDate: string;
    arrivalTime: string;
    ticketNo: string;
    bookingRef: string;
    status: 'Scheduled' | 'Landed' | 'Delayed';
  };
  handoverDate?: string;
  warrantyEndDate?: string;
  notes: string;
  checklist: { step: string; done: boolean; date?: string }[];
}

export interface InHouseRecord {
  id: string;
  candidateId: string;
  candidateName: string;
  arrivedDate: string;
  daysInHouse: number;
  originalPlacementId: string;
  status: 'Awaiting Handover' | 'Newly Arrived' | 'Available for Reassignment' | 'Returned';
  assignedStaff: string;
  notes: string;
}

export interface WarrantyReturn {
  id: string;
  placementId: string;
  candidateName: string;
  returnedDate: string;
  daysWorked: number;
  reason: string;
  eligible: 'Approved' | 'Pending' | 'Rejected';
  nextStatus: string;
}

export interface ReplacementCase {
  id: string;
  placementId: string;
  originalCandidate: string;
  replacementCandidate: string;
  requestedDate: string;
  reason: string;
  status: 'Processing' | 'Completed' | 'Cancelled';
}

export interface Receipt {
  id: string;
  date: string;
  customerId: string;
  customerName: string;
  placementOrRef: string;
  method: 'Cash' | 'Bank Transfer' | 'Card' | 'Cheque';
  accountId: string;
  accountName: string;
  receivedBy: string;
  amount: number;
  status: 'Valid' | 'Void';
  notes?: string;
}

export interface Expense {
  id: string;
  date: string;
  time: string;
  category: string;
  subcategory: string;
  description: string;
  payee: string;
  payeeType: string;
  placementId: string;
  accountId: string;
  accountName: string;
  amount: number;
  currency: string;
  method: string;
  approval: 'Pending' | 'Approved' | 'Paid' | 'Rejected';
  paymentStatus: 'Paid' | 'Unpaid' | 'Partially Paid';
  submittedBy: string;
}

export interface BankAccount {
  id: string;
  name: string;
  institution: string;
  type: 'Bank' | 'Cash' | 'Petty Cash';
  accountNumberMasked: string;
  currency: string;
  openingBalance: number;
  balance: number;
  deposits: number;
  withdrawals: number;
  statementClosing?: number;
  status: 'Active' | 'Inactive';
  updatedAt: string;
}

export interface BankTransfer {
  id: string;
  date: string;
  fromAccountId: string;
  fromAccountName: string;
  toAccountId: string;
  toAccountName: string;
  reference: string;
  notes: string;
  by: string;
  amount: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  reference: string;
  description: string;
  placementId?: string;
  lines: { accountCode: string; accountName: string; debit: number; credit: number }[];
  totalDebit: number;
  totalCredit: number;
  status: 'Posted' | 'Pending';
}

export interface ChartAccount {
  code: string;
  name: string;
  type: 'Assets' | 'Liabilitys' | 'Equitys' | 'Incomes' | 'Expenses';
  subtype: string;
  balance: number;
}

export interface PayableItem {
  id: string;
  kind: 'Agent' | 'Candidate' | 'Vendor';
  party: string;
  placementId: string;
  category?: string;
  totalAmount: number;
  paidAmount: number;
  outstanding: number;
  ageDays: number;
  status: 'Pending' | 'Partially Paid' | 'Unpaid' | 'Paid';
}

export interface Agent {
  id: string;
  name: string;
  contactPerson: string;
  country: string;
  city: string;
  phone: string;
  whatsapp: string;
  email: string;
  agreementStart: string;
  currency: string;
  paymentTerms: string;
  status: 'Active' | 'Inactive' | 'Suspended';
  address: string;
  bankDetails: string;
  notes: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  mobile: string;
  qid: string;
  department: 'Management' | 'Sales' | 'Operations' | 'Accounts' | 'Administration' | 'Reception';
  jobTitle: string;
  systemRole: string;
  reportsTo: string;
  dateJoined: string;
  attendance: 'Present' | 'Absent' | 'Leave' | 'Off Day';
  status: 'Active' | 'Inactive';
  basicSalary: number;
  allowances: number;
  deductions: number;
  overtime: number;
  netSalary: number;
  wpsApplicable: boolean;
  iban: string;
  bankName: string;
}

export interface PayrollRun {
  id: string;
  month: string;
  year: number;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  paymentDate: string;
  payingAccountId: string;
  payingAccountName: string;
  employeeCount: number;
  grossTotal: number;
  deductionsTotal: number;
  netTotal: number;
  status: 'Draft' | 'Under Review' | 'Approved' | 'Reconciled' | 'Paid';
  notes: string;
}

export interface WpsBatch {
  id: string;
  runId: string;
  period: string;
  createdDate: string;
  employeeCount: number;
  totalAmount: number;
  payingBank: string;
  fileVersion: string;
  submissionRef: string;
  status: 'Generated' | 'Submitted' | 'Reconciled' | 'Paid';
}

export interface SalaryPayment {
  id: string;
  employeeId: string;
  employeeName: string;
  runId: string;
  amount: number;
  bankAccount: string;
  paymentDate: string;
  reference: string;
  status: 'Paid' | 'Pending';
}

export interface TaskItem {
  id: string;
  title: string;
  type:
    | 'Customer Follow-Up'
    | 'Payment Follow-Up'
    | 'Visa Follow-Up'
    | 'Document Follow-Up'
    | 'Agent Follow-Up'
    | 'Arrival'
    | 'Warranty'
    | 'General';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  dueDate: string;
  dueTime: string;
  assignedTo: string;
  linkedRef?: string;
  linkedType?: 'Placement' | 'Customer' | 'Candidate';
  status: 'Open' | 'Completed';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userName: string;
  userRole: string;
  action: string;
  module: string;
  recordId: string;
  oldValue: string;
  newValue: string;
}

export interface AppSettings {
  companyName: string;
  logoUrl: string;
  phone: string;
  email: string;
  address: string;
  defaultCurrency: string;
  warrantyDays: number;
  reservationExpiryDays: number;
  candidatePrefix: string;
  customerPrefix: string;
  placementPrefix: string;
  receiptPrefix: string;
  expensePrefix: string;
}

export interface DatabaseState {
  candidates: Candidate[];
  customers: Customer[];
  reservations: Reservation[];
  placements: Placement[];
  inHouse: InHouseRecord[];
  warrantyReturns: WarrantyReturn[];
  replacements: ReplacementCase[];
  receipts: Receipt[];
  expenses: Expense[];
  bankAccounts: BankAccount[];
  transfers: BankTransfer[];
  journals: JournalEntry[];
  chartOfAccounts: ChartAccount[];
  payables: PayableItem[];
  reconciledIds: string[];
  agents: Agent[];
  employees: Employee[];
  payrollRuns: PayrollRun[];
  wpsBatches: WpsBatch[];
  salaryPayments: SalaryPayment[];
  tasks: TaskItem[];
  auditLogs: AuditLog[];
  settings: AppSettings;
}
