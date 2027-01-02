import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { DatabaseState, PolicyDocument, PortalType, UserAccount } from '../shared/types';
import { portalForScreen } from '../shared/screens';
import { uploadMediaFile, type MediaFolder } from './mediaUpload';

const DEFAULT_REMOTE_API = 'https://16-113-200-110.sslip.io';
const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE = (
  ((import.meta as any).env?.VITE_API_URL as string | undefined) ||
  (isLocalHost ? '' : DEFAULT_REMOTE_API)
).replace(/\/+$/, '');

export const WS_URL =
  ((import.meta as any).env?.VITE_WS_URL as string | undefined) ||
  (isLocalHost
    ? `${typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${typeof window !== 'undefined' ? window.location.host : 'localhost:3000'}/ws`
    : 'wss://16-113-200-110.sslip.io/ws');

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export interface NavEntry {
  portal: PortalType;
  screenId: string;
  params: Record<string, any>;
}

interface PortalSession {
  token: string | null;
  userId: string | null;
}

interface JodContextValue {
  db: DatabaseState | null;
  loading: boolean;
  portal: PortalType;
  screenId: string;
  params: Record<string, any>;
  activeUser: UserAccount | null;
  maleUser: UserAccount | null;
  femaleUser: UserAccount | null;
  adminUser: UserAccount | null;
  onboardingUser: UserAccount | null;
  toasts: ToastItem[];
  activePolicy: PolicyDocument | null;
  setActivePolicy: (pol: PolicyDocument | null) => void;
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
  navigate: (screenId: string, params?: Record<string, any>, forcePortal?: PortalType) => void;
  goBack: () => void;
  switchPortal: (portal: PortalType, screenId?: string, params?: Record<string, any>) => void;
  setPortalAuth: (portal: PortalType, token: string | null, userId: string | null) => void;
  getPortalToken: (portalOverride?: PortalType) => string | null;
  promoteOnboardingAuth: (targetPortal: PortalType) => void;
  uploadMedia: (file: File, folder: MediaFolder, portalOverride?: PortalType) => Promise<string>;
  api: <T = any>(path: string, opts?: RequestInit & { portalOverride?: PortalType }) => Promise<T>;
  refreshState: () => Promise<void>;
  updateDb: (updater: (prev: DatabaseState) => DatabaseState) => void;
  downloadCsv: (dataset: string) => Promise<void>;
}

const JodContext = createContext<JodContextValue | null>(null);

const DEFAULT_SCREEN: Record<PortalType, string> = {
  onboarding: 'O01',
  male: 'M01',
  female: 'F01',
  admin: 'A00',
};

const PORTAL_PATHS: Record<PortalType, string> = {
  onboarding: '/onboarding',
  male: '/maleapp',
  female: '/femalecreator',
  admin: '/admin',
};

const buildScreenUrl = (portal: PortalType, screenId: string): string => {
  const base = PORTAL_PATHS[portal] || '/maleapp';
  if (screenId === DEFAULT_SCREEN[portal]) return base;
  return `${base}/${screenId}`;
};

const saveScreenParams = (screenId: string, params: Record<string, any>) => {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(`jod_nav_params:${screenId}`, JSON.stringify(params || {}));
    }
  } catch {
    // ignore storage errors
  }
};

const loadScreenParams = (screenId: string): Record<string, any> => {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(`jod_nav_params:${screenId}`);
      if (raw) return JSON.parse(raw);
    }
  } catch {
    // ignore storage errors
  }
  return {};
};

const getInitialEntryFromPath = (): NavEntry => {
  if (typeof window === 'undefined') {
    return { portal: 'male', screenId: 'M01', params: {} };
  }
  const st = window.history.state as Partial<NavEntry> | null;
  const p = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const parts = p.split('/').filter(Boolean);
  const seg0 = parts[0] || '';
  const seg1 = (parts[1] || '').toUpperCase();

  let portal: PortalType = 'male';
  if (seg0 === 'onboarding') portal = 'onboarding';
  else if (seg0 === 'femalecreator') portal = 'female';
  else if (seg0 === 'maleapp') portal = 'male';
  else if (seg0 === 'admin') portal = 'admin';

  const validScreen = /^[OMFA]\d{2}$/.test(seg1) ? seg1 : DEFAULT_SCREEN[portal];
  const resolvedPortal = validScreen !== DEFAULT_SCREEN[portal] ? portalForScreen(validScreen) : portal;

  if (st && st.screenId === validScreen && st.portal === resolvedPortal) {
    return { portal: resolvedPortal, screenId: validScreen, params: st.params || {} };
  }
  return {
    portal: resolvedPortal,
    screenId: validScreen,
    params: loadScreenParams(validScreen),
  };
};

export const JodProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState | null>(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<NavEntry[]>(() => [getInitialEntryFromPath()]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activePolicy, setActivePolicy] = useState<PolicyDocument | null>(null);

  const [sessions, setSessions] = useState<Record<PortalType, PortalSession>>(() => {
    const empty: Record<PortalType, PortalSession> = {
      onboarding: { token: null, userId: null },
      male: { token: null, userId: null },
      female: { token: null, userId: null },
      admin: { token: null, userId: null },
    };
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem('jod_portal_sessions');
        if (raw) {
          const parsed = JSON.parse(raw);
          return { ...empty, ...parsed };
        }
      }
    } catch {
      // ignore storage errors
    }
    return empty;
  });

  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;

  const currentNav = history[history.length - 1];
  const portal = currentNav.portal;
  const screenId = currentNav.screenId;
  const params = currentNav.params;

  const notify = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const activeToken = sessionsRef.current[portal]?.token;
      const res = await fetch(`${API_BASE}/api/state`, {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {},
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as DatabaseState;
        setDb(data);
      }
    } catch (err) {
      console.error('Failed to sync state:', err);
    } finally {
      setLoading(false);
    }
  }, [portal]);

  useEffect(() => {
    void refreshState();
  }, [refreshState, sessions.male.token, sessions.female.token, sessions.admin.token, sessions.onboarding.token]);

  // Live WebSocket connection for instant cross-portal sync & per-second billing ticks
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let alive = true;

    const connect = () => {
      if (!alive) return;
      try {
        ws = new WebSocket(WS_URL);
        ws.onmessage = (ev) => {
          try {
            const parsed = JSON.parse(ev.data);
            if (parsed.event && parsed.event !== 'connected') {
              void refreshState();
            }
          } catch {
            // ignore
          }
        };
        ws.onclose = () => {
          if (alive) {
            reconnectTimer = setTimeout(connect, 2500);
          }
        };
        ws.onerror = () => {
          ws?.close();
        };
      } catch {
        if (alive) reconnectTimer = setTimeout(connect, 3000);
      }
    };

    connect();
    return () => {
      alive = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [refreshState]);

  const setPortalAuth = useCallback((p: PortalType, token: string | null, userId: string | null) => {
    setSessions((prev) => {
      const next = { ...prev, [p]: { token, userId } };
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem('jod_portal_sessions', JSON.stringify(next));
        }
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const getPortalToken = useCallback(
    (portalOverride?: PortalType) => sessionsRef.current[portalOverride || portal]?.token || null,
    [portal]
  );

  const promoteOnboardingAuth = useCallback((targetPortal: PortalType) => {
    setSessions((prev) => {
      const next = { ...prev, [targetPortal]: { ...prev.onboarding } };
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem('jod_portal_sessions', JSON.stringify(next));
        }
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const navigate = useCallback(
    (nextScreen: string, nextParams: Record<string, any> = {}, forcePortal?: PortalType) => {
      const nextPortal = forcePortal || portalForScreen(nextScreen);
      const entry: NavEntry = { portal: nextPortal, screenId: nextScreen, params: nextParams };
      saveScreenParams(nextScreen, nextParams);
      if (typeof window !== 'undefined') {
        const targetUrl = buildScreenUrl(nextPortal, nextScreen);
        window.history.pushState(entry, '', targetUrl);
      }
      setHistory((prev) => [...prev.slice(-40), entry]);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    []
  );

  const goBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
      return;
    }
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const switchPortal = useCallback(
    (nextPortal: PortalType, nextScreen?: string, nextParams: Record<string, any> = {}) => {
      const targetScreen = nextScreen || DEFAULT_SCREEN[nextPortal];
      const entry: NavEntry = { portal: nextPortal, screenId: targetScreen, params: nextParams };
      saveScreenParams(targetScreen, nextParams);
      if (typeof window !== 'undefined') {
        const targetUrl = buildScreenUrl(nextPortal, targetScreen);
        window.history.pushState(entry, '', targetUrl);
      }
      setHistory((prev) => [...prev.slice(-40), entry]);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    []
  );

  useEffect(() => {
    const initial = getInitialEntryFromPath();
    if (!window.history.state?.screenId) {
      window.history.replaceState(initial, '', window.location.pathname || buildScreenUrl(initial.portal, initial.screenId));
    }
    const onPopState = (ev: PopStateEvent) => {
      const st = ev.state as Partial<NavEntry> | null;
      if (st && st.screenId && st.portal) {
        setHistory([{ portal: st.portal, screenId: st.screenId, params: st.params || {} }]);
      } else {
        setHistory([getInitialEntryFromPath()]);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const api = useCallback(
    async <T = any,>(path: string, opts: RequestInit & { portalOverride?: PortalType } = {}): Promise<T> => {
      const p = opts.portalOverride || portal;
      const token = sessionsRef.current[p]?.token;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(opts.headers as Record<string, string>),
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
      let res: Response;
      try {
        res = await fetch(url, { ...opts, headers });
      } catch {
        throw new Error('Network error — please check your internet connection and try again.');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || `Request failed (${res.status})`;
        throw Object.assign(new Error(msg), { status: res.status, data });
      }
      void refreshState();
      return data as T;
    },
    [portal, refreshState]
  );

  const uploadMedia = useCallback(
    async (file: File, folder: MediaFolder, portalOverride?: PortalType): Promise<string> => {
      const p = portalOverride || portal;
      const token = sessionsRef.current[p]?.token;
      const { assetUrl } = await uploadMediaFile(file, folder, token);
      return assetUrl;
    },
    [portal]
  );

  const downloadCsv = useCallback(
    async (dataset: string) => {
      try {
        const token = sessionsRef.current.admin?.token;
        const res = await fetch(`${API_BASE}/api/admin/export/${dataset}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Unable to export CSV');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `jod-${dataset}-export.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        notify(`Exported jod-${dataset}-export.csv`, 'success');
      } catch (err: any) {
        notify(err.message || 'CSV export failed', 'error');
      }
    },
    [notify]
  );

  const maleUser = useMemo(
    () => (sessions.male.userId ? db?.users.find((u) => u.id === sessions.male.userId) || null : null),
    [db, sessions.male.userId]
  );
  const femaleUser = useMemo(
    () => (sessions.female.userId ? db?.users.find((u) => u.id === sessions.female.userId) || null : null),
    [db, sessions.female.userId]
  );
  const adminUser = useMemo(
    () => (sessions.admin.userId ? db?.users.find((u) => u.id === sessions.admin.userId) || null : null),
    [db, sessions.admin.userId]
  );
  const onboardingUser = useMemo(
    () => (sessions.onboarding.userId ? db?.users.find((u) => u.id === sessions.onboarding.userId) || null : null),
    [db, sessions.onboarding.userId]
  );

  const activeUser =
    portal === 'male'
      ? maleUser
      : portal === 'female'
      ? femaleUser
      : portal === 'admin'
      ? adminUser
      : onboardingUser;

  const updateDb = useCallback((updater: (prev: DatabaseState) => DatabaseState) => {
    setDb((prev) => (prev ? updater(prev) : prev));
  }, []);

  const value: JodContextValue = {
    db,
    loading,
    portal,
    screenId,
    params,
    activeUser,
    maleUser,
    femaleUser,
    adminUser,
    onboardingUser,
    toasts,
    activePolicy,
    setActivePolicy,
    notify,
    navigate,
    goBack,
    switchPortal,
    setPortalAuth,
    getPortalToken,
    promoteOnboardingAuth,
    uploadMedia,
    api,
    refreshState,
    updateDb,
    downloadCsv,
  };

  return <JodContext.Provider value={value}>{children}</JodContext.Provider>;
};

export function useJod() {
  const ctx = useContext(JodContext);
  if (!ctx) throw new Error('useJod must be used within JodProvider');
  return ctx;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
