import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Crown,
  Users,
  Briefcase,
  Workflow,
  Calculator,
  Phone,
  Globe,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  shield: Shield,
  crown: Crown,
  users: Users,
  briefcase: Briefcase,
  workflow: Workflow,
  calculator: Calculator,
  phone: Phone,
  globe: Globe,
};

export const LoginPage: React.FC = () => {
  const { roles, loginWithRole } = useAuth();
  const navigate = useNavigate();
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = async (roleId: string) => {
    setError(null);
    setSubmittingId(roleId);
    try {
      await loginWithRole(roleId);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top-left brand */}
      <header className="px-6 py-5">
        <div className="inline-flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center font-extrabold text-lg shadow-sm">
            Z
          </div>
          <span className="font-bold tracking-[0.2em] text-sm text-foreground">ZOD</span>
        </div>
      </header>

      {/* Centered role grid */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-16 pt-4">
        <div className="w-full max-w-[580px]">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center gap-2 mb-2">
              <Sparkles className="w-6 h-6 text-primary" />
              <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-foreground">
                Choose your role
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">Select a role to explore the Zod platform</p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 text-center">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {roles.map((role) => {
              const Icon = ICON_MAP[role.icon] || Shield;
              const isBusy = submittingId === role.id;
              return (
                <button
                  key={role.id}
                  onClick={() => handleSelect(role.id)}
                  disabled={submittingId !== null}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-white px-4 py-3.5 text-left transition-all hover:border-primary/40 hover:shadow-sm disabled:opacity-60"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#eef4ff] text-primary flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wide text-foreground leading-snug">
                        {role.roleTitle}
                      </div>
                      <div className="text-xs text-muted-foreground truncate mt-0.5">
                        {isBusy ? 'Signing in…' : role.name}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground/70 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })}
          </div>

          <p className="text-center text-xs text-muted-foreground mt-7">
            Demo accounts use fictional data for prototype demonstration only.
          </p>
        </div>
      </main>
    </div>
  );
};
