//src\components\auth\AuthProvider.tsx

import {createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode} from 'react';
import {Navigate, useLocation} from 'react-router-dom';
import {getAuthApi, mockTools, isMockAuth} from './authApi';
import type {AuthApi, AuthUser} from './authTypes';

type AuthContextValue = {
  user: AuthUser | null;
  /** True until the first session check finishes. */
  loading: boolean;
  api: AuthApi;
  setUser: (user: AuthUser | null) => void;
  /** Re-reads the session, e.g. after turning two-factor on or off. */
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const api = getAuthApi();

export function AuthProvider({children}: {children: ReactNode}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api.getSession().then(session => { if (alive) setUser(session); }).catch(() => undefined).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  // Demo backend only: keep tabs in sync when someone signs in or out elsewhere.
  useEffect(() => {
    if (!isMockAuth) return;
    return mockTools.subscribe(() => { api.getSession().then(setUser).catch(() => undefined); });
  }, []);

  const refresh = useCallback(async () => { setUser(await api.getSession().catch(() => null)); }, []);
  const signOut = useCallback(async () => { await api.signOut().catch(() => undefined); setUser(null); }, []);

  const value = useMemo(() => ({user, loading, api, setUser, refresh, signOut}), [user, loading, refresh, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}

/** Wrap pages that need a signed-in user. Visitors are sent to /login and returned afterwards. */
export function RequireAuth({children}: {children: ReactNode}) {
  const {user, loading} = useAuth();
  const location = useLocation();
  if (loading) return <div className="grid min-h-[50vh] place-items-center text-sm text-slate-500" role="status">Checking your session…</div>;
  if (!user) return <Navigate to="/login" replace state={{from: location.pathname + location.search}}/>;
  return <>{children}</>;
}