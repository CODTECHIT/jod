import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { DatabaseState, PolicyDocument, PortalType, UserAccount } from '../shared/types';
import { portalForScreen } from '../shared/screens';
import { createSeedState } from '../shared/seedState';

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
  switchDemoUser: (portal: PortalType, userId: string) => Promise<void>;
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
  const [db, setDb] = useState<DatabaseState | null>(() => createSeedState());
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<NavEntry[]>(() => [getInitialEntryFromPath()]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activePolicy, setActivePolicy] = useState<PolicyDocument | null>(null);

  // Tokens live strictly in React memory (never persisted to localStorage)
  const [sessions, setSessions] = useState<Record<PortalType, PortalSession>>({
    onboarding: { token: null, userId: null },
    male: { token: null, userId: 'u-m1042' },
    female: { token: null, userId: 'u-f1042' },
    admin: { token: null, userId: 'u-a01' },
  });

  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;
  const isStaticHost =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';
  const staticModeRef = useRef(isStaticHost);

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
    if (staticModeRef.current) {
      setDb((prev) => prev ?? createSeedState());
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/state');
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as DatabaseState;
        staticModeRef.current = false;
        setDb(data);
        return;
      }
      staticModeRef.current = true;
      setDb((prev) => prev ?? createSeedState());
    } catch {
      staticModeRef.current = true;
      setDb((prev) => prev ?? createSeedState());
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDemoToken = useCallback(async (targetPortal: PortalType, userId: string) => {
    if (staticModeRef.current) return;
    try {
      const res = await fetch('/api/auth/demo-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        setSessions((prev) => ({
          ...prev,
          [targetPortal]: { token: data.token, userId: data.user.id },
        }));
      }
    } catch {
      // ignore
    }
  }, []);

  // Hydrate initial state + demo tokens for immediate working portals
  useEffect(() => {
    void refreshState();
    void fetchDemoToken('male', 'u-m1042');
    void fetchDemoToken('female', 'u-f1042');
    void fetchDemoToken('admin', 'u-a01');
    void fetchDemoToken('onboarding', 'u-f1102');
  }, [refreshState, fetchDemoToken]);

  // Live WebSocket connection for instant cross-portal sync & per-second billing ticks
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let alive = true;

    const connect = () => {
      if (!alive || staticModeRef.current) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      try {
        ws = new WebSocket(`${proto}//${window.location.host}/ws`);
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
          if (alive && !staticModeRef.current) {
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
    setSessions((prev) => ({
      ...prev,
      [p]: { token, userId },
    }));
  }, []);

  const switchDemoUser = useCallback(
    async (p: PortalType, userId: string) => {
      await fetchDemoToken(p, userId);
      await refreshState();
    },
    [fetchDemoToken, refreshState]
  );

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
      if (staticModeRef.current) {
        const body = opts.body && typeof opts.body === 'string' ? JSON.parse(opts.body) : {};
        if (path === '/api/auth/login') {
          const role = body.role === 'admin' ? 'admin' : body.role === 'female' ? 'female' : 'male';
          const fallbackId = role === 'admin' ? 'u-a01' : role === 'female' ? 'u-f1042' : 'u-m1042';
          const matched =
            db?.users.find(
              (u) =>
                u.role === role &&
                (u.email.toLowerCase() === String(body.identifier || '').toLowerCase() ||
                  u.mobile === body.identifier)
            ) || db?.users.find((u) => u.id === fallbackId) || db?.users.find((u) => u.role === role);
          return { token: 'demo-static-token', userId: matched?.id || fallbackId, user: matched, previewOtp: '123456' } as T;
        }
        if (path === '/api/auth/admin-2fa') {
          const matched = db?.users.find((u) => u.id === body.userId) || db?.users.find((u) => u.role === 'admin');
          return { token: 'demo-static-token', user: matched } as T;
        }
        if (path === '/api/auth/register') {
          const role = body.role === 'female' ? 'female' : 'male';
          const baseUser = db?.users.find((u) => u.role === role);
          const num = Math.floor(1200 + Math.random() * 800);
          const newUser: UserAccount = {
            ...(baseUser as UserAccount),
            id: `u-${role[0]}${num}`,
            jodId: `JOD-${role === 'female' ? 'F' : 'M'}${num}`,
            role,
            name: body.name || baseUser?.name || (role === 'female' ? 'Kavya Reddy' : 'Siddharth Rao'),
            displayName: (body.name || (role === 'female' ? 'Kavya' : 'Siddharth')).split(' ')[0],
            mobile: body.mobile || baseUser?.mobile || '+91 98480 00000',
            email: body.email || `${role}${num}@jod.example`,
            dob: body.dob || baseUser?.dob || '1999-05-14',
            age: Number(body.age) || baseUser?.age || 25,
            city: body.city || 'Hyderabad',
            languages: Array.isArray(body.languages) && body.languages.length ? body.languages : ['English', 'Hindi'],
            interests: Array.isArray(body.interests) ? body.interests : (baseUser?.interests || []),
            bio: body.bio || baseUser?.bio || '',
            avatarUrl: body.avatarUrl || baseUser?.avatarUrl || '',
            purchasedCoins: role === 'male' ? 100 : 0,
            bonusCoins: role === 'male' ? 50 : 0,
            availableEarnings: 0,
            lifetimeEarnings: 0,
            todayEarnings: 0,
            pendingEarnings: 0,
            totalPaid: 0,
            verificationStatus: role === 'female' ? 'Pending' : 'Approved',
            identityStatus: role === 'female' ? 'Pending' : 'Verified',
            selfieStatus: role === 'female' ? 'Pending' : 'Verified',
            status: 'Active',
            createdAt: 'Today',
          };
          setDb((prev) => (prev ? { ...prev, users: [newUser, ...prev.users] } : prev));
          return {
            token: 'demo-static-token',
            user: newUser,
            previewMobileOtp: '123456',
            previewEmailOtp: '123456',
          } as T;
        }
        if (path === '/api/users/profile' && opts.method === 'PATCH') {
          const activeId = sessionsRef.current[opts.portalOverride || portal]?.userId;
          if (activeId) {
            setDb((prev) =>
              prev
                ? {
                    ...prev,
                    users: prev.users.map((u) => (u.id === activeId ? { ...u, ...body } : u)),
                  }
                : prev
            );
          }
        }
        if (path === '/api/creator/bank-accounts' && opts.method === 'POST') {
          const activeId = sessionsRef.current[opts.portalOverride || portal]?.userId || 'u-f1042';
          const numStr = String(body.accountNumber || '4821');
          const masked = `•••• ${numStr.slice(-4)}`;
          const bankName = String(body.ifsc || '').toUpperCase().startsWith('HDFC')
            ? 'HDFC Bank'
            : String(body.ifsc || '').toUpperCase().startsWith('ICIC')
              ? 'ICICI Bank'
              : String(body.ifsc || '').toUpperCase().startsWith('SBIN')
                ? 'State Bank of India'
                : 'Verified Bank';
          const newBank = {
            id: `ba-${Date.now()}`,
            userId: activeId,
            accountHolder: String(body.accountHolder || 'Creator'),
            bankName,
            accountNumberMasked: masked,
            ifsc: String(body.ifsc || '').toUpperCase(),
            upiId: body.upiId ? String(body.upiId) : undefined,
            verified: true,
            isPrimary: true,
            createdAt: 'Today',
          };
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  bankAccounts: [
                    newBank,
                    ...prev.bankAccounts.map((b) => (b.userId === activeId ? { ...b, isPrimary: false } : b)),
                  ],
                }
              : prev
          );
          return { ok: true, bankAccount: newBank } as T;
        }
        if (path === '/api/creator/withdrawals' && opts.method === 'POST') {
          const activeId = sessionsRef.current[opts.portalOverride || portal]?.userId || 'u-f1042';
          const creator = db?.users.find((u) => u.id === activeId);
          const bank = db?.bankAccounts.find((b) => b.id === body.bankAccountId) || db?.bankAccounts.find((b) => b.userId === activeId);
          const amt = Number(body.amountInr) || 0;
          const newWd = {
            id: `wd-${Date.now()}`,
            code: `JOD-WD-${Math.floor(1100 + Math.random() * 899)}`,
            creatorId: activeId,
            creatorName: creator?.displayName || 'Creator',
            amountInr: amt,
            bankAccountId: bank?.id || 'ba-1',
            bankLabel: bank ? `${bank.bankName} ${bank.accountNumberMasked}` : 'Verified Bank',
            bankVerified: true,
            status: 'Under review' as const,
            requestedAt: 'Just now',
          };
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  withdrawals: [newWd, ...prev.withdrawals],
                  users: prev.users.map((u) =>
                    u.id === activeId
                      ? { ...u, availableEarnings: Math.max(0, u.availableEarnings - amt), pendingEarnings: u.pendingEarnings + amt }
                      : u
                  ),
                }
              : prev
          );
          return { ok: true, withdrawal: newWd } as T;
        }
        if (path === '/api/male/recharge' && opts.method === 'POST') {
          const activeId = sessionsRef.current[opts.portalOverride || portal]?.userId || 'u-m1042';
          const male = db?.users.find((u) => u.id === activeId);
          const pkg = db?.coinPackages.find((p) => p.id === body.packageId);
          if (pkg && male) {
            const totalCredited = pkg.coins + pkg.bonusCoins;
            const nextBal = Math.floor(male.purchasedCoins + male.bonusCoins + totalCredited);
            setDb((prev) =>
              prev
                ? {
                    ...prev,
                    users: prev.users.map((u) =>
                      u.id === activeId ? { ...u, purchasedCoins: u.purchasedCoins + totalCredited } : u
                    ),
                    payments: [
                      {
                        id: `pay-${Date.now()}`,
                        code: `JOD-RC-${Math.floor(1100 + Math.random() * 899)}`,
                        userId: activeId,
                        userName: male.displayName,
                        packageName: pkg.name,
                        amountInr: pkg.priceInr,
                        coinsCredited: pkg.coins,
                        bonusCoins: pkg.bonusCoins,
                        reference: `PAY-${Date.now().toString().slice(-6)}`,
                        status: 'Success',
                        createdAt: 'Today',
                      },
                      ...prev.payments,
                    ],
                    coinLedger: [
                      {
                        id: `cl-${Date.now()}`,
                        code: `CL-${Math.floor(1100 + Math.random() * 899)}`,
                        userId: activeId,
                        userName: male.displayName,
                        type: 'Recharge',
                        delta: totalCredited,
                        balanceAfter: nextBal,
                        description: `${pkg.name} pack (${pkg.coins} + ${pkg.bonusCoins} bonus)`,
                        createdAt: 'Today',
                      },
                      ...prev.coinLedger,
                    ],
                  }
                : prev
            );
          }
        }
        if (path === '/api/reports' && opts.method === 'POST') {
          const activeId = sessionsRef.current[opts.portalOverride || portal]?.userId || 'u-m1042';
          const reporter = db?.users.find((u) => u.id === activeId);
          const target = db?.users.find((u) => u.id === body.targetId);
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  reports: [
                    {
                      id: `rp-${Date.now()}`,
                      code: `JOD-RP-${Math.floor(1100 + Math.random() * 899)}`,
                      reporterId: activeId,
                      reporterName: reporter?.displayName || 'User',
                      targetId: String(body.targetId || ''),
                      targetName: target?.displayName || 'User',
                      category: String(body.category || 'Harassment'),
                      evidence: String(body.details || 'User submitted report'),
                      priority: 'High',
                      assignedTo: 'Moderator 01',
                      status: 'Open',
                      createdAt: 'Just now',
                    },
                    ...prev.reports,
                  ],
                }
              : prev
          );
        }
        if (path === '/api/tickets' && opts.method === 'POST') {
          const activeId = sessionsRef.current[opts.portalOverride || portal]?.userId || 'u-m1042';
          const usr = db?.users.find((u) => u.id === activeId);
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  tickets: [
                    {
                      id: `tk-${Date.now()}`,
                      code: `JOD-ST-${Math.floor(1100 + Math.random() * 899)}`,
                      userId: activeId,
                      userName: usr?.displayName || 'User',
                      userRole: usr?.role === 'female' ? 'Female' : 'Male',
                      category: String(body.category || 'General'),
                      subject: String(body.subject || 'Support request'),
                      priority: 'Medium',
                      assignedTo: 'Support 01',
                      status: 'Open',
                      messages: [{ sender: usr?.displayName || 'User', text: String(body.message || ''), at: 'Just now' }],
                      createdAt: 'Just now',
                    },
                    ...prev.tickets,
                  ],
                }
              : prev
          );
        }
        if (path === '/api/admin/banners' && opts.method === 'POST') {
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  banners: [
                    {
                      id: `bn-${Date.now()}`,
                      title: String(body.title || 'New Banner'),
                      imageUrl: body.imageUrl,
                      audience: String(body.audience || 'All users'),
                      placement: String(body.placement || 'Home'),
                      actionTarget: String(body.actionTarget || 'Home'),
                      startDate: String(body.startDate || 'Today'),
                      expiryDate: String(body.expiryDate || '31 Dec'),
                      status: (body.status || 'Active') as any,
                    },
                    ...prev.banners,
                  ],
                }
              : prev
          );
        }
        if (path === '/api/admin/notifications' && opts.method === 'POST') {
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  notificationCampaigns: [
                    {
                      id: `nc-${Date.now()}`,
                      title: String(body.title || 'Notification'),
                      message: String(body.message || ''),
                      audience: String(body.audience || 'All users'),
                      channel: (body.channel || 'Push + in-app') as any,
                      redirect: String(body.redirect || 'Home'),
                      scheduledAt: String(body.scheduledAt || 'Send now'),
                      status: 'Sent',
                    },
                    ...prev.notificationCampaigns,
                  ],
                }
              : prev
          );
        }
        if (path === '/api/admin/gifts' && opts.method === 'POST') {
          setDb((prev) => {
            if (!prev) return prev;
            const exists = body.id && prev.gifts.some((g) => g.id === body.id);
            const updatedGift = {
              id: body.id || `g-${Date.now()}`,
              name: String(body.name || 'Gift'),
              category: String(body.category || 'Classic'),
              icon: (body.icon || 'gift') as any,
              coins: Number(body.coins) || 10,
              creatorRupees: Number(body.creatorRupees) || 4,
              status: (body.status || 'Active') as any,
              sortOrder: Number(body.sortOrder) || 1,
            };
            return {
              ...prev,
              gifts: exists
                ? prev.gifts.map((g) => (g.id === body.id ? updatedGift : g))
                : [updatedGift, ...prev.gifts],
            };
          });
        }
        if (path === '/api/admin/pricing' && opts.method === 'PUT' && Array.isArray(body.rates)) {
          setDb((prev) => (prev ? { ...prev, serviceRates: body.rates } : prev));
        }
        if (path.startsWith('/api/admin/verification/') && opts.method === 'POST') {
          const uid = path.split('/').pop();
          const decision = body.decision === 'Approved' ? 'Approved' : 'Rejected';
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  users: prev.users.map((u) =>
                    u.id === uid
                      ? {
                          ...u,
                          verificationStatus: decision,
                          identityStatus: decision === 'Approved' ? 'Verified' : 'Rejected',
                          selfieStatus: decision === 'Approved' ? 'Verified' : 'Rejected',
                        }
                      : u
                  ),
                }
              : prev
          );
        }
        if (path.startsWith('/api/admin/withdrawals/') && path.endsWith('/review') && opts.method === 'POST') {
          const wid = path.split('/')[4];
          const decision = body.decision === 'Approved' ? 'Approved' : 'Rejected';
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  withdrawals: prev.withdrawals.map((w) => (w.id === wid ? { ...w, status: decision } : w)),
                }
              : prev
          );
        }
        if (path.startsWith('/api/admin/withdrawals/') && path.endsWith('/confirm-paid') && opts.method === 'POST') {
          const wid = path.split('/')[4];
          setDb((prev) =>
            prev
              ? {
                  ...prev,
                  withdrawals: prev.withdrawals.map((w) =>
                    w.id === wid
                      ? { ...w, status: 'Paid', transferId: body.transferId, paidAt: body.paidDate || 'Today' }
                      : w
                  ),
                }
              : prev
          );
        }
        return { ok: true } as T;
      }

      const p = opts.portalOverride || portal;
      const token = sessionsRef.current[p]?.token;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(opts.headers as Record<string, string>),
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(path, { ...opts, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || `Request failed (${res.status})`;
        throw Object.assign(new Error(msg), { status: res.status, data });
      }
      void refreshState();
      return data as T;
    },
    [db, portal, refreshState]
  );

  const downloadCsv = useCallback(
    async (dataset: string) => {
      try {
        const token = sessionsRef.current.admin?.token;
        const res = await fetch(`/api/admin/export/${dataset}`, {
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
    () => db?.users.find((u) => u.id === sessions.male.userId) || db?.users.find((u) => u.role === 'male') || null,
    [db, sessions.male.userId]
  );
  const femaleUser = useMemo(
    () => db?.users.find((u) => u.id === sessions.female.userId) || db?.users.find((u) => u.role === 'female') || null,
    [db, sessions.female.userId]
  );
  const adminUser = useMemo(
    () => db?.users.find((u) => u.id === sessions.admin.userId) || db?.users.find((u) => u.role === 'admin') || null,
    [db, sessions.admin.userId]
  );
  const onboardingUser = useMemo(
    () =>
      db?.users.find((u) => u.id === sessions.onboarding.userId) ||
      db?.users.find((u) => u.id === 'u-f1102') ||
      null,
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
    switchDemoUser,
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
