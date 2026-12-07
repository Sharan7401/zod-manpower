import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { DatabaseState, RolePersona } from '../../shared/types';
import { apiFetch, getToken, setToken } from '../lib/api';

interface AuthContextValue {
  user: RolePersona | null;
  roles: RolePersona[];
  db: DatabaseState | null;
  loading: boolean;
  liveStreaming: boolean;
  setLiveStreaming: React.Dispatch<React.SetStateAction<boolean>>;
  lastSyncTime: Date;
  loginWithRole: (roleId: string) => Promise<void>;
  switchRole: (roleId: string) => Promise<void>;
  logout: () => void;
  refreshDb: () => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<RolePersona | null>(null);
  const [roles, setRoles] = useState<RolePersona[]>([]);
  const [db, setDb] = useState<DatabaseState | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveStreaming, setLiveStreaming] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState(new Date());

  const refreshDb = useCallback(async () => {
    if (!getToken()) return;
    const data = await apiFetch<DatabaseState>('/api/bootstrap');
    setDb(data);
    setLastSyncTime(new Date());
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const { roles: rList } = await apiFetch<{ roles: RolePersona[] }>('/api/auth/roles');
        if (mounted) setRoles(rList);

        if (getToken()) {
          const { user: me } = await apiFetch<{ user: RolePersona }>('/api/auth/me');
          const data = await apiFetch<DatabaseState>('/api/bootstrap');
          if (mounted) {
            setUser(me);
            setDb(data);
          }
        }
      } catch {
        setToken(null);
        if (mounted) {
          setUser(null);
          setDb(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  // Fast live heartbeat (< 1s clock / streaming status when liveStreaming is active)
  useEffect(() => {
    if (!user || !liveStreaming) return;
    const timer = setInterval(() => {
      setLastSyncTime(new Date());
    }, 900);
    return () => clearInterval(timer);
  }, [user, liveStreaming]);

  const loginWithRole = async (roleId: string) => {
    const res = await apiFetch<{ token: string; user: RolePersona }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ roleId }),
    });
    setToken(res.token);
    setUser(res.user);
    const data = await apiFetch<DatabaseState>('/api/bootstrap');
    setDb(data);
    setLastSyncTime(new Date());
  };

  const switchRole = async (roleId: string) => {
    const res = await apiFetch<{ token: string; user: RolePersona }>('/api/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ roleId }),
    });
    setToken(res.token);
    setUser(res.user);
    const data = await apiFetch<DatabaseState>('/api/bootstrap');
    setDb(data);
    setLastSyncTime(new Date());
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setDb(null);
  };

  const resetDemoData = async () => {
    const data = await apiFetch<DatabaseState>('/api/reset', { method: 'POST' });
    setDb(data);
    setLastSyncTime(new Date());
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        roles,
        db,
        loading,
        liveStreaming,
        setLiveStreaming,
        lastSyncTime,
        loginWithRole,
        switchRole,
        logout,
        refreshDb,
        resetDemoData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
