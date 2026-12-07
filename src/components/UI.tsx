import React from 'react';
import { X } from 'lucide-react';

export const PageHeader: React.FC<{
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
    <div>
      {eyebrow && (
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">{eyebrow}</p>
      )}
      <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-foreground">{title}</h1>
      {subtitle && <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

const STATUS_STYLES: Record<string, string> = {
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Valid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Reconciled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Posted: 'bg-blue-50 text-blue-700 border-blue-200',
  Reserved: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Processing: 'bg-blue-50 text-blue-700 border-blue-200',
  Scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  'Travel Ready': 'bg-sky-50 text-sky-700 border-sky-200',
  'Visa Approved': 'bg-teal-50 text-teal-700 border-teal-200',
  'In-House': 'bg-amber-50 text-amber-700 border-amber-200',
  'In-house': 'bg-amber-50 text-amber-700 border-amber-200',
  'Awaiting Handover': 'bg-amber-50 text-amber-700 border-amber-200',
  'Newly Arrived': 'bg-sky-50 text-sky-700 border-sky-200',
  'Available for Reassignment': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Under Review': 'bg-amber-50 text-amber-700 border-amber-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'Partially Paid': 'bg-amber-50 text-amber-700 border-amber-200',
  'Documents Pending': 'bg-amber-50 text-amber-700 border-amber-200',
  Warranty: 'bg-violet-50 text-violet-700 border-violet-200',
  Replacement: 'bg-orange-50 text-orange-700 border-orange-200',
  'Replacement Requested': 'bg-orange-50 text-orange-700 border-orange-200',
  Employed: 'bg-slate-100 text-slate-700 border-slate-200',
  Placed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Lead: 'bg-sky-50 text-sky-700 border-sky-200',
  'Not Due': 'bg-slate-100 text-slate-600 border-slate-200',
  Expired: 'bg-rose-50 text-rose-700 border-rose-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Void: 'bg-rose-50 text-rose-700 border-rose-200',
  Unpaid: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  'Booked Elsewhere': 'bg-slate-100 text-slate-600 border-slate-200',
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({ status, className = '' }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75" />
      {status}
    </span>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-xl', children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] p-4" onClick={onClose}>
      <div
        className={`bg-card text-card-foreground border rounded-xl shadow-xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const SlideDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35" onClick={onClose}>
      <div
        className="bg-card w-full max-w-md h-full border-l shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const InitialsAvatar: React.FC<{ name: string; color?: string; size?: 'sm' | 'md' | 'lg' }> = ({
  name,
  color = '#2563eb',
  size = 'md',
}) => {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  const sizeClass =
    size === 'lg' ? 'w-14 h-14 text-lg' : size === 'sm' ? 'w-7 h-7 text-[11px]' : 'w-9 h-9 text-xs';
  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center font-semibold text-white shrink-0`}
      style={{ backgroundColor: color }}
    >
      {initials || 'ZM'}
    </div>
  );
};
