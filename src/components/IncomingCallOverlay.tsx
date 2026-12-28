import React, { useEffect, useState } from 'react';
import { Bell, MessageCircle, Phone, Video, X } from 'lucide-react';
import { formatDuration, useJod } from '../client/JodContext';

export const IncomingCallOverlay: React.FC = () => {
  const { db, portal, screenId, maleUser, femaleUser, api, navigate, notify } = useJod();
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>([]);

  const availableNotif =
    portal === 'male' && maleUser
      ? (db?.notifications || []).find(
          (n) =>
            n.userId === maleUser.id &&
            !n.read &&
            n.title === 'Creator available now' &&
            !dismissedNotifIds.includes(n.id)
        )
      : undefined;
  const [busy, setBusy] = useState(false);

  const pendingReq =
    portal === 'female' &&
    femaleUser &&
    screenId !== 'F09' &&
    screenId !== 'F11' &&
    screenId !== 'F13'
      ? (db?.requests || []).find((r) => r.femaleId === femaleUser.id && r.status === 'Pending')
      : undefined;

  const ongoingSession =
    (portal === 'male' &&
      maleUser &&
      screenId !== 'M22' &&
      screenId !== 'M23' &&
      (db?.sessions || []).find(
        (s) => s.maleId === maleUser.id && s.status === 'Active' && (s.serviceType.includes('video') || s.serviceType.includes('audio'))
      )) ||
    (portal === 'female' &&
      femaleUser &&
      screenId !== 'F11' &&
      screenId !== 'F13' &&
      (db?.sessions || []).find(
        (s) => s.femaleId === femaleUser.id && s.status === 'Active' && (s.serviceType.includes('video') || s.serviceType.includes('audio'))
      )) ||
    undefined;

  useEffect(() => {
    if (!pendingReq) return;
    let ctx: AudioContext | null = null;
    const playTone = () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        ctx = ctx || new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
      } catch {
        // ignore audio autoplay restriction
      }
    };
    playTone();
    const timer = window.setInterval(playTone, 2800);
    return () => {
      window.clearInterval(timer);
      if (ctx && ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
      }
    };
  }, [pendingReq?.id]);

  // 1. WhatsApp-style Floating Ongoing Call Bar (Rejoin or End from anywhere)
  if (ongoingSession) {
    const isVideo = ongoingSession.serviceType.includes('video');
    const peerName = portal === 'male' ? ongoingSession.femaleName : ongoingSession.maleName;
    const rejoinScreen = portal === 'male' ? (isVideo ? 'M23' : 'M22') : isVideo ? 'F13' : 'F11';
    const endSummaryScreen = portal === 'male' ? 'M25' : isVideo ? 'F14' : 'F12';

    return (
      <div className="fixed top-3 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
        <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#117349]/95 backdrop-blur-xl border border-emerald-300/30 text-white shadow-2xl px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0 animate-pulse">
              {isVideo ? <Video className="w-4 h-4 text-white" /> : <Phone className="w-4 h-4 text-white" />}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                Ongoing {isVideo ? 'Video' : 'Audio'} Call • {peerName}
              </div>
              <div className="text-[11px] text-emerald-100 tabular-nums">
                {formatDuration(ongoingSession.durationSeconds)} • Tap to return
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate(rejoinScreen, {
                  sessionId: ongoingSession.id,
                  creatorId: ongoingSession.femaleId,
                })
              }
              className="px-3.5 py-1.5 rounded-full bg-white text-[#117349] text-xs font-extrabold shadow cursor-pointer hover:bg-emerald-50"
            >
              Rejoin
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api(`/api/sessions/${ongoingSession.id}/end`, { method: 'POST' });
                  navigate(endSummaryScreen, { sessionId: ongoingSession.id });
                } finally {
                  setBusy(false);
                }
              }}
              className="w-8 h-8 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center cursor-pointer"
              title="End call"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!pendingReq && availableNotif) {
    const creatorId = (availableNotif as { creatorId?: string }).creatorId;
    return (
      <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[85] w-[calc(100%-24px)] max-w-[374px] animate-in fade-in slide-in-from-top-3 duration-200">
        <div className="rounded-2xl bg-gradient-to-r from-[#FF0F80] via-[#C600A8] to-[#5B00A8] text-white px-3.5 py-2.5 shadow-[0_12px_30px_rgba(198,0,168,0.45)] border border-white/25 flex items-center justify-between gap-2.5">
          <div
            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
            onClick={() => {
              setDismissedNotifIds((prev) => [...prev, availableNotif.id]);
              navigate('M05', creatorId ? { creatorId } : undefined);
            }}
          >
            <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-white animate-bounce" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">{availableNotif.title}</div>
              <div className="text-[11px] text-white/90 truncate">{availableNotif.body}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setDismissedNotifIds((prev) => [...prev, availableNotif.id]);
              navigate('M05', creatorId ? { creatorId } : undefined);
            }}
            className="px-3 py-1 rounded-full bg-white text-[#9B00D7] text-[11px] font-extrabold shrink-0 cursor-pointer shadow"
          >
            Connect
          </button>
          <button
            type="button"
            onClick={() => setDismissedNotifIds((prev) => [...prev, availableNotif.id])}
            className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (!pendingReq) return null;

  const isVideo = pendingReq.serviceType.includes('video');
  const isChat = pendingReq.serviceType.includes('chat');
  const Icon = isVideo ? Video : isChat ? MessageCircle : Phone;

  return (
    <div className="fixed top-4 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-md rounded-3xl bg-[#250842]/95 backdrop-blur-xl border border-white/20 text-white shadow-2xl p-4 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF0084] to-[#7200D7] flex items-center justify-center shrink-0 animate-pulse">
            <Icon className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#FF88C6] uppercase tracking-wider">
              Incoming {isVideo ? 'Video Call' : isChat ? 'Chat' : 'Audio Call'}
            </div>
            <div className="font-display font-extrabold text-base truncate">{pendingReq.maleName}</div>
            <div className="text-[11px] text-white/80">₹{pendingReq.femaleRupeesPerMin}/min</div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api(`/api/requests/${pendingReq.id}/respond`, {
                  method: 'POST',
                  portalOverride: 'female',
                  body: JSON.stringify({ action: 'decline' }),
                });
                notify('Request declined', 'info');
              } catch (err: any) {
                notify(err?.message || 'Unable to decline', 'error');
              } finally {
                setBusy(false);
              }
            }}
            className="w-10 h-10 rounded-full bg-rose-500/90 hover:bg-rose-500 text-white flex items-center justify-center cursor-pointer"
            title="Decline"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const res = await api(`/api/requests/${pendingReq.id}/respond`, {
                  method: 'POST',
                  portalOverride: 'female',
                  body: JSON.stringify({ action: 'accept' }),
                });
                const target = isChat ? 'F09' : isVideo ? 'F13' : 'F11';
                navigate(target, {
                  requestId: pendingReq.id,
                  sessionId: res.session?.id,
                  conversationId: res.conversation?.id,
                });
              } catch (err: any) {
                notify(err?.message || 'Unable to accept', 'error');
              } finally {
                setBusy(false);
              }
            }}
            className="px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-extrabold cursor-pointer shadow-lg"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
};
