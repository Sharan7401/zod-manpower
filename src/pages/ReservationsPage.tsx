import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatDateShort, formatQAR } from '../lib/api';
import { PageHeader, StatusBadge } from '../components/UI';

export const ReservationsPage: React.FC = () => {
  const { db, refreshDb } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  if (!db) return null;

  const filtered = db.reservations.filter((r) => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (
        !r.id.toLowerCase().includes(q) &&
        !r.candidateName.toLowerCase().includes(q) &&
        !r.customerName.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const handleAction = async (id: string, action: 'convert' | 'extend' | 'cancel') => {
    await apiFetch(`/api/reservations/${id}/action`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    await refreshDb();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Candidate locking"
        title="Reservations"
        subtitle="An active reservation locks the candidate — no other customer can reserve them until it is cancelled or overridden."
      />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-card border rounded-xl outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {['Active', 'Converted', 'Cancelled', 'All'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                statusFilter === st ? 'bg-primary text-white border-primary' : 'bg-card text-muted-foreground'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="text-xs text-muted-foreground mb-3">{filtered.length} records</div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b text-xs text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3">Reservation</th>
                <th className="text-left font-medium px-4 py-3">Candidate</th>
                <th className="text-left font-medium px-4 py-3">Customer</th>
                <th className="text-left font-medium px-4 py-3">Sales</th>
                <th className="text-left font-medium px-4 py-3">Package</th>
                <th className="text-left font-medium px-4 py-3">Advance</th>
                <th className="text-left font-medium px-4 py-3">Expiry</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
                <th className="text-right font-medium px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-xs">{r.id}</div>
                    <div className="text-[11px] text-muted-foreground">{formatDateShort(r.date)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/candidates/${r.candidateId}`} className="font-medium hover:text-primary">{r.candidateName}</Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/customers/${r.customerId}`} className="font-medium hover:text-primary">{r.customerName}</Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{r.salesperson}</td>
                  <td className="px-4 py-3 font-medium">{formatQAR(r.packageAmount)}</td>
                  <td className="px-4 py-3 text-emerald-600 font-medium">{formatQAR(r.advanceReceived)}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateShort(r.expiryDate)}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {r.status === 'Active' && (
                      <div className="inline-flex gap-1.5">
                        <button onClick={() => handleAction(r.id, 'convert')} className="px-2.5 py-1 rounded-lg bg-primary text-white text-xs font-medium">
                          Convert
                        </button>
                        <button onClick={() => handleAction(r.id, 'extend')} className="px-2.5 py-1 rounded-lg border text-xs font-medium hover:bg-muted">
                          Extend
                        </button>
                        <button onClick={() => handleAction(r.id, 'cancel')} className="px-2.5 py-1 rounded-lg border text-xs text-rose-600 hover:bg-rose-50">
                          Cancel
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
  );
};
