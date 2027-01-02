/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, useMemo, useState } from 'react';
import { Grid, Search, X, ShieldCheck, Users, Sparkles, Compass } from 'lucide-react';
import { JodProvider, useJod } from './client/JodContext';
import { CallProvider } from './client/CallContext';
import { JodLogo, PolicyModal, ToastStack } from './components/ui';
import { PrivacyShield } from './components/PrivacyShield';
import { IncomingCallOverlay } from './components/IncomingCallOverlay';
import { OnboardingScreens } from './screens/OnboardingScreens';
import { MaleScreensPart1 } from './screens/MaleScreensPart1';
import { MaleScreensPart2 } from './screens/MaleScreensPart2';
import { FemaleScreensPart1 } from './screens/FemaleScreensPart1';
import { FemaleScreensPart2 } from './screens/FemaleScreensPart2';
import { AdminScreensPart1 } from './screens/AdminScreensPart1';
import { AdminScreensPart2 } from './screens/AdminScreensPart2';
import {
  ADMIN_SCREENS,
  ALL_SCREENS,
  FEMALE_SCREENS,
  MALE_SCREENS,
  ONBOARDING_SCREENS,
  type ScreenDef,
} from './shared/screens';
import type { PortalType } from './shared/types';

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected display error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="h-dvh w-full jod-studio-bg flex flex-col items-center justify-center p-6 text-center">
          <JodLogo variant="stacked" className="h-20 w-auto mb-4" />
          <h2 className="font-display font-extrabold text-xl text-[#250842] mb-2">
            Something went wrong loading this view
          </h2>
          <p className="text-xs text-[#6B5082] max-w-sm mb-4">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-sm font-bold shadow-md cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const PORTAL_TABS: { id: PortalType; label: string; count: number; defaultScreen: string }[] = [
  { id: 'onboarding', label: 'Onboarding', count: ONBOARDING_SCREENS.length, defaultScreen: 'O01' },
  { id: 'male', label: 'Male App', count: MALE_SCREENS.length, defaultScreen: 'M01' },
  { id: 'female', label: 'Female Creator', count: FEMALE_SCREENS.length, defaultScreen: 'F01' },
];

const PUBLIC_SCREENS: ScreenDef[] = [...ONBOARDING_SCREENS, ...MALE_SCREENS, ...FEMALE_SCREENS];

const ScreenDirectoryModal: React.FC<{ open: boolean; onClose: () => void; isAdminMode: boolean }> = ({
  open,
  onClose,
  isAdminMode,
}) => {
  const { screenId, navigate } = useJod();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | PortalType>(isAdminMode ? 'admin' : 'all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = isAdminMode
      ? ADMIN_SCREENS
      : tab === 'onboarding'
      ? ONBOARDING_SCREENS
      : tab === 'male'
      ? MALE_SCREENS
      : tab === 'female'
      ? FEMALE_SCREENS
      : PUBLIC_SCREENS;
    if (!q) return list;
    return list.filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.group.toLowerCase().includes(q)
    );
  }, [query, tab, isAdminMode]);

  const grouped = useMemo(() => {
    const map = new Map<string, ScreenDef[]>();
    for (const s of filtered) {
      const key = `${s.portal.toUpperCase()} • ${s.group}`;
      const arr = map.get(key) || [];
      arr.push(s);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [filtered]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B0731]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[86vh] bg-white rounded-3xl border border-[#EED9F0] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#F3E4F7] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <JodLogo variant="horizontal" className="h-7 w-auto" />
            <div>
              <h2 className="text-[16px] font-extrabold text-[#2A0E46] leading-tight">
                {isAdminMode ? 'Admin Screen Directory' : 'Complete UI Screen Directory'}
              </h2>
              <p className="text-[12px] text-[#7A6A8C]">
                {isAdminMode
                  ? `${ADMIN_SCREENS.length} interactive screens in the Admin Console`
                  : `${PUBLIC_SCREENS.length} interactive screens across Onboarding, Male & Female Creator`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close directory"
            className="w-9 h-9 rounded-full bg-[#FCF5FE] border border-[#EED9F0] flex items-center justify-center text-[#5B2E8A] hover:bg-[#F7E8FC]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[#F3E4F7] bg-[#FCF7FE] flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(isAdminMode
              ? [{ id: 'admin' as const, label: `Admin (${ADMIN_SCREENS.length})` }]
              : [
                  { id: 'all' as const, label: `All (${PUBLIC_SCREENS.length})` },
                  { id: 'onboarding' as const, label: `Onboarding (${ONBOARDING_SCREENS.length})` },
                  { id: 'male' as const, label: `Male (${MALE_SCREENS.length})` },
                  { id: 'female' as const, label: `Female (${FEMALE_SCREENS.length})` },
                ]
            ).map((item) => {
              const active = isAdminMode ? true : tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3 py-1.5 rounded-xl text-[12px] font-bold transition ${
                    active
                      ? 'jod-gradient text-white shadow-xs'
                      : 'bg-white text-[#5B2E8A] border border-[#EED9F0] hover:bg-[#F9EEFC]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-[#8D7AA3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID or screen title..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-white border border-[#EED9F0] text-[13px] text-[#2A0E46] placeholder:text-[#9D8EB0] focus:outline-none focus:border-[#E6007A]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {grouped.length === 0 ? (
            <div className="py-12 text-center text-[14px] text-[#7A6A8C]">
              No screens matched "{query}".
            </div>
          ) : (
            grouped.map(([groupLabel, screens]) => (
              <div key={groupLabel}>
                <div className="text-[11px] font-extrabold tracking-wider text-[#9A52B8] uppercase mb-2.5">
                  {groupLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {screens.map((s) => {
                    const isCurrent = s.id === screenId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          navigate(s.id, {}, s.portal);
                          onClose();
                        }}
                        className={`text-left px-3 py-2.5 rounded-2xl border transition flex items-center gap-2.5 ${
                          isCurrent
                            ? 'jod-gradient text-white border-transparent shadow-sm'
                            : 'bg-white border-[#F0DDF4] hover:border-[#E6007A] hover:bg-[#FFF7FC]'
                        }`}
                      >
                        <span
                          className={`text-[11px] font-extrabold px-2 py-0.5 rounded-lg shrink-0 ${
                            isCurrent
                              ? 'bg-white/20 text-white'
                              : 'bg-[#FCE8F4] text-[#D80073]'
                          }`}
                        >
                          {s.id}
                        </span>
                        <span
                          className={`text-[13px] font-semibold truncate ${
                            isCurrent ? 'text-white' : 'text-[#2A0E46]'
                          }`}
                        >
                          {s.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const ScreenRouter: React.FC = () => {
  const { screenId, maleUser, femaleUser, getPortalToken, navigate } = useJod();
  const num = Number(screenId.slice(1));

  React.useEffect(() => {
    if (screenId.startsWith('M') && (!maleUser || !getPortalToken('male'))) {
      navigate('O01', {}, 'onboarding');
      return;
    }
    if (screenId.startsWith('F') && (!femaleUser || !getPortalToken('female'))) {
      navigate('O01', {}, 'onboarding');
      return;
    }
    if (screenId.startsWith('F') && femaleUser && femaleUser.verificationStatus !== 'Approved') {
      const target =
        femaleUser.verificationStatus === 'Rejected'
          ? 'O16'
          : !femaleUser.voiceVerificationUrl
            ? 'O13'
            : 'O15';
      navigate(target, { role: 'female' }, 'onboarding');
      return;
    }
    if (screenId.startsWith('A') && screenId !== 'A00' && screenId !== 'A01' && screenId !== 'A02' && !getPortalToken('admin')) {
      navigate('A01', {}, 'admin');
    }
  }, [screenId, maleUser, femaleUser, getPortalToken, navigate]);

  if (screenId.startsWith('O')) {
    return <OnboardingScreens />;
  }
  if (screenId.startsWith('M')) {
    if (!maleUser || !getPortalToken('male')) return <OnboardingScreens />;
    return num <= 34 ? <MaleScreensPart1 /> : <MaleScreensPart2 />;
  }
  if (screenId.startsWith('F')) {
    if (!femaleUser || !getPortalToken('female')) return <OnboardingScreens />;
    if (femaleUser.verificationStatus !== 'Approved') return <OnboardingScreens />;
    return num <= 35 ? <FemaleScreensPart1 /> : <FemaleScreensPart2 />;
  }
  if (screenId.startsWith('A')) {
    if (screenId !== 'A00' && screenId !== 'A01' && screenId !== 'A02' && !getPortalToken('admin')) {
      return <AdminScreensPart1 />;
    }
    return num <= 39 ? <AdminScreensPart1 /> : <AdminScreensPart2 />;
  }
  return <OnboardingScreens />;
};

const JodWorkspace: React.FC = () => {
  const {
    db,
    loading,
    screenId,
    activePolicy,
    setActivePolicy,
  } = useJod();

  const canRenderWithoutDb =
    screenId === 'O01' ||
    screenId === 'O02' ||
    screenId === 'O03' ||
    screenId === 'O04' ||
    screenId === 'O05' ||
    screenId === 'O06' ||
    screenId === 'A00' ||
    screenId === 'A01';

  return (
    <div className="h-dvh overflow-hidden jod-studio-bg text-[#2A0E46] flex flex-col">
      {/* Main Stage */}
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {(loading || !db) && !canRenderWithoutDb ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
            <JodLogo variant="stacked" className="h-24 w-auto animate-pulse" />
            <p className="text-[13px] font-semibold text-[#7A6A8C]">Loading JOD platform...</p>
          </div>
        ) : (
          <AppErrorBoundary>
            <ScreenRouter />
          </AppErrorBoundary>
        )}
      </main>

      <IncomingCallOverlay />
      <PrivacyShield />
      <PolicyModal policy={activePolicy} onClose={() => setActivePolicy(null)} />
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <JodProvider>
      <CallProvider>
        <JodWorkspace />
      </CallProvider>
    </JodProvider>
  );
}
