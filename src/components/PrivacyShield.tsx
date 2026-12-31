import React, { useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useJod } from '../client/JodContext';

const PROTECTED_SCREENS = new Set([
  // Male calls, chats, chat history, live & groups
  'M19', 'M20', 'M22', 'M23', 'M24', 'M25', 'M29', 'M34', 'M35', 'M41',
  // Female calls, chats, chat history, live & groups
  'F03', 'F09', 'F10', 'F11', 'F12', 'F13', 'F14', 'F15', 'F18', 'F27', 'F28',
]);

export const PrivacyShield: React.FC = () => {
  const { db, screenId, activeUser, api, notify } = useJod();
  const [shieldReason, setShieldReason] = useState<string | null>(null);
  const lastLoggedRef = useRef<number>(0);

  const hasActiveCall = Boolean(
    activeUser &&
      (db?.sessions || []).some(
        (s) => s.status === 'Active' && (s.maleId === activeUser.id || s.femaleId === activeUser.id)
      )
  );
  const isProtected = PROTECTED_SCREENS.has(screenId) || hasActiveCall;

  useEffect(() => {
    if (!isProtected) {
      setShieldReason(null);
      return;
    }

    const reportAttempt = (method: string) => {
      const now = Date.now();
      if (now - lastLoggedRef.current > 4000) {
        lastLoggedRef.current = now;
        void api('/api/security/capture-attempt', {
          method: 'POST',
          body: JSON.stringify({ screenId, method }),
        }).catch(() => {});
      }
    };

    const triggerShield = (reason: string, durationMs = 2800, method?: string) => {
      setShieldReason(reason);
      if (method) reportAttempt(method);
      if (durationMs > 0) {
        window.setTimeout(() => {
          setShieldReason((cur) => (cur === reason ? null : cur));
        }, durationMs);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isPrintScreen = e.key === 'PrintScreen' || e.code === 'PrintScreen';
      const isPrintOrSave = (e.ctrlKey || e.metaKey) && (key === 'p' || key === 's' || key === 'u');
      const isMacShot = e.metaKey && e.shiftKey && (key === '3' || key === '4' || key === '5' || key === 's');
      const isWinSnip = e.ctrlKey && e.shiftKey && key === 's';
      if (isPrintScreen || isPrintOrSave || isMacShot || isWinSnip) {
        e.preventDefault();
        e.stopPropagation();
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText('').catch(() => {});
        }
        notify('Screenshots & screen capture are disabled for call & chat privacy.', 'error');
        triggerShield('Screenshots & screen recording are blocked for user privacy.', 3000, e.key);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText('').catch(() => {});
        }
        notify('Screenshots & screen capture are disabled for call & chat privacy.', 'error');
        triggerShield('Screenshots & screen recording are blocked for user privacy.', 3000, 'PrintScreen');
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onCopyCut = (e: ClipboardEvent) => {
      e.preventDefault();
      notify('Copying content is disabled in protected calls & chats.', 'info');
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        setShieldReason('Protected Call & Chat — Content hidden while app is in background.');
      } else {
        setShieldReason(null);
      }
    };

    const onBlur = () => {
      setShieldReason('Protected Call & Chat — Screen capture & screenshots are disabled.');
    };

    const onFocus = () => {
      setShieldReason(null);
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('contextmenu', onContextMenu, true);
    window.addEventListener('copy', onCopyCut, true);
    window.addEventListener('cut', onCopyCut, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('contextmenu', onContextMenu, true);
      window.removeEventListener('copy', onCopyCut, true);
      window.removeEventListener('cut', onCopyCut, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isProtected, screenId, api, notify]);

  if (!isProtected) return null;

  return (
    <>
      {/* Subtle diagonal privacy watermark on protected calls, chats & history */}
      {activeUser && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden opacity-[0.045] select-none flex items-center justify-center"
        >
          <div className="-rotate-24 text-[#301050] font-display font-extrabold text-xl tracking-widest whitespace-nowrap">
            {activeUser.jodId} • JOD PROTECTED • NO SCREENSHOT
          </div>
        </div>
      )}

      {/* Privacy Curtain when backgrounded, unfocused, or capture key detected */}
      {shieldReason && (
        <div className="fixed inset-0 z-[90] bg-[#140424]/95 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center text-white select-none">
          <div className="w-16 h-16 rounded-full bg-rose-500/20 border border-rose-400/50 flex items-center justify-center mb-4">
            <ShieldAlert className="w-8 h-8 text-rose-400" />
          </div>
          <h3 className="font-display font-extrabold text-lg mb-1.5">Privacy Protection Active</h3>
          <p className="text-xs text-white/80 max-w-xs leading-relaxed">{shieldReason}</p>
        </div>
      )}
    </>
  );
};
