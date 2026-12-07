import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CataloguePage } from './pages/CataloguePage';
import { CandidateCvPage, CandidateDetailPage, CandidatesPage } from './pages/CandidatesPage';
import { CustomerDetailPage, CustomersPage } from './pages/CustomersPage';
import { ReservationsPage } from './pages/ReservationsPage';
import { PlacementDetailPage, PlacementsPage } from './pages/PlacementsPage';
import { OperationsPage, WarrantyPage } from './pages/OperationsPage';
import { FinanceOverviewPage } from './pages/FinanceOverviewPage';
import {
  BankAccountsPage,
  ChartOfAccountsPage,
  FinanceReportsPage,
  JournalEntriesPage,
  PayablesPage,
  PlacementLedgerPage,
  ReceivablesPage,
  ReconciliationPage,
  TransactionsPage,
} from './pages/FinanceSubPages';
import {
  PayrollDashboardPage,
  PayrollEmployeesPage,
  PayrollReportsPage,
  PayrollRunsPage,
  SalaryPaymentsPage,
  WpsCompliancePage,
  WpsFilesPage,
  WpsProcessingPage,
} from './pages/PayrollPages';
import {
  AgentsPage,
  AuditLogPage,
  DemoRolesPage,
  EmployeesPage,
  ReportsAnalyticsPage,
  SettingsPage,
  TasksPage,
} from './pages/NetworkAdminPages';

const ProtectedRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={user.agentId ? <Navigate to="/candidates" replace /> : <DashboardPage />} />
        <Route path="/catalogue" element={<CataloguePage />} />
        <Route path="/candidates" element={<CandidatesPage />} />
        <Route path="/candidates/:id" element={<CandidateDetailPage />} />
        <Route path="/cv/:id" element={<CandidateCvPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/customers/:id" element={<CustomerDetailPage />} />
        <Route path="/reservations" element={<ReservationsPage />} />
        <Route path="/placements" element={<PlacementsPage />} />
        <Route path="/placements/:id" element={<PlacementDetailPage />} />
        <Route path="/operations" element={<OperationsPage />} />
        <Route path="/warranty" element={<WarrantyPage />} />

        {/* Books & Accounts */}
        <Route path="/finance" element={<FinanceOverviewPage />} />
        <Route path="/finance/receivables" element={<ReceivablesPage />} />
        <Route path="/finance/payables" element={<PayablesPage />} />
        <Route path="/finance/chart-of-accounts" element={<ChartOfAccountsPage />} />
        <Route path="/finance/journal" element={<JournalEntriesPage />} />
        <Route path="/finance/placement-ledger" element={<PlacementLedgerPage />} />
        <Route path="/finance/transactions" element={<TransactionsPage />} />
        <Route path="/finance/bank-accounts" element={<BankAccountsPage />} />
        <Route path="/finance/reconciliation" element={<ReconciliationPage />} />
        <Route path="/finance/reports" element={<FinanceReportsPage />} />

        {/* Payroll & WPS */}
        <Route path="/payroll" element={<PayrollDashboardPage />} />
        <Route path="/payroll/employees" element={<PayrollEmployeesPage />} />
        <Route path="/payroll/runs" element={<PayrollRunsPage />} />
        <Route path="/payroll/wps" element={<WpsProcessingPage />} />
        <Route path="/payroll/wps-files" element={<WpsFilesPage />} />
        <Route path="/payroll/payments" element={<SalaryPaymentsPage />} />
        <Route path="/payroll/reports" element={<PayrollReportsPage />} />
        <Route path="/payroll/compliance" element={<WpsCompliancePage />} />

        {/* Network, Workspace, Admin */}
        <Route path="/agents" element={<AgentsPage />} />
        <Route path="/employees" element={<EmployeesPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/reports" element={<ReportsAnalyticsPage />} />
        <Route path="/audit" element={<AuditLogPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/demo-roles" element={<DemoRolesPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={<ProtectedRoutes />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
