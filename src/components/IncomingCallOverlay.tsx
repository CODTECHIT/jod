import React, { useEffect, useState } from 'react';
import { MessageCircle, Phone, Video, X } from 'lucide-react';
import { useJod } from '../client/JodContext';

export const IncomingCallOverlay: React.FC = () => {
  const { db, portal, screenId, femaleUser, api, navigate, notify } = useJod();
  const [busy, setBusy] = useState(false);

  const pendingReq =
    portal === 'female' &&
    femaleUser &&
    screenId !== 'F09' &&
    screenId !== 'F11' &&
    screenId !== 'F13'
      ? (db?.requests || []).find((r) => r.femaleId === femaleUser.id && r.status === 'Pending')
      : undefined;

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
