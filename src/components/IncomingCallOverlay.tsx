import React, { useEffect, useRef, useState } from 'react';
import { Bell, MessageCircle, Mic, MicOff, Phone, PictureInPicture2, RotateCw, Video, X } from 'lucide-react';
import { formatDuration, useJod } from '../client/JodContext';
import { useCall } from '../client/CallContext';

export const IncomingCallOverlay: React.FC = () => {
  const { db, portal, screenId, maleUser, femaleUser, api, navigate, notify } = useJod();
  const { micMuted, setMicMuted, camOff, rtc, enterPictureInPicture } = useCall();
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem('jod_dismissed_banner_notifs') : null;
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const [bannerSwipe, setBannerSwipe] = useState({ x: 0, y: 0 });
  const bannerSwipeRef = useRef<{ startX: number; startY: number; moved: boolean } | null>(null);

  const matchingBannerNotifs =
    portal === 'male' && maleUser
      ? (db?.notifications || []).filter(
          (n) =>
            n.userId === maleUser.id &&
            !n.read &&
            (n.title === 'Creator available now' || n.title.includes('is LIVE now!')) &&
            !dismissedNotifIds.includes(n.id)
        )
      : [];
  const availableNotif = matchingBannerNotifs[0];

  const dismissBannerAlerts = () => {
    const idsToDismiss = matchingBannerNotifs.map((n) => n.id);
    if (idsToDismiss.length === 0) return;
    setDismissedNotifIds((prev) => {
      const next = Array.from(new Set([...prev, ...idsToDismiss])).slice(-150);
      try {
        window.localStorage.setItem('jod_dismissed_banner_notifs', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setBannerSwipe({ x: 0, y: 0 });
  };
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!availableNotif) return;
    const timer = window.setTimeout(() => {
      dismissBannerAlerts();
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [availableNotif?.id]);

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

  const ongoingChatSession = ongoingSession
    ? undefined
    : (portal === 'male' &&
        maleUser &&
        screenId !== 'M16' &&
        (db?.sessions || []).find((s) => s.maleId === maleUser.id && s.status === 'Active' && s.serviceType === 'private_chat')) ||
      (portal === 'female' &&
        femaleUser &&
        screenId !== 'F09' &&
        (db?.sessions || []).find((s) => s.femaleId === femaleUser.id && s.status === 'Active' && s.serviceType === 'private_chat')) ||
      undefined;

  const ongoingLive = ongoingSession
    ? undefined
    : (portal === 'female' &&
        femaleUser &&
        screenId !== 'F18' &&
        (db?.liveStreams || []).find((l) => l.hostId === femaleUser.id && l.status === 'Live')) ||
      (portal === 'male' &&
        maleUser &&
        screenId !== 'M29' &&
        (db?.liveStreams || []).find(
          (l) => l.status === 'Live' && (l.viewers || []).some((v) => v.userId === maleUser.id && !(v as any).blocked && (v as any).active !== false)
        )) ||
      undefined;

  const ongoingGroup =
    ongoingSession || ongoingLive
      ? undefined
      : (portal === 'female' &&
          femaleUser &&
          screenId !== 'F27' &&
          screenId !== 'F28' &&
          (db?.groupRooms || []).find((g) => g.hostId === femaleUser.id && g.status === 'Active')) ||
        (portal === 'male' &&
          maleUser &&
          screenId !== 'M33' &&
          screenId !== 'M34' &&
          (db?.groupRooms || []).find((g) => g.status === 'Active' && g.participants.some((p) => p.userId === maleUser.id))) ||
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

  // 1. WhatsApp-style Draggable Mini Floating Call Window (when minimized / browsing other screens)
  if (ongoingSession) {
    const isVideo = ongoingSession.serviceType.includes('video');
    const peerName = portal === 'male' ? ongoingSession.femaleName : ongoingSession.maleName;
    const rejoinScreen = portal === 'male' ? (isVideo ? 'M23' : 'M22') : isVideo ? 'F13' : 'F11';
    const endSummaryScreen = portal === 'male' ? 'M25' : isVideo ? 'F14' : 'F12';

    return (
      <div
        className="fixed bottom-20 right-3 z-[85] w-[158px] rounded-2xl overflow-hidden bg-gradient-to-b from-[#1D0636] to-[#3B086A] text-white shadow-[0_18px_42px_rgba(0,0,0,0.52)] border-2 border-white/30 select-none touch-none"
        style={{ transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)` }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          dragStartRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: dragOffset.x,
            origY: dragOffset.y,
            moved: false,
          };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragStartRef.current) return;
          const dx = e.clientX - dragStartRef.current.startX;
          const dy = e.clientY - dragStartRef.current.startY;
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            dragStartRef.current.moved = true;
          }
          setDragOffset({ x: dragStartRef.current.origX + dx, y: dragStartRef.current.origY + dy });
        }}
        onPointerUp={() => {
          const wasMoved = dragStartRef.current?.moved;
          dragStartRef.current = null;
          if (!wasMoved) {
            navigate(rejoinScreen, {
              sessionId: ongoingSession.id,
              creatorId: ongoingSession.femaleId,
            });
          }
        }}
      >
        <div className="relative h-[164px] w-full bg-[#140426] flex flex-col items-center justify-center cursor-pointer">
          {isVideo ? (
            <>
              <video
                ref={rtc.remoteVideoRef}
                autoPlay
                playsInline
                muted
                className={`absolute inset-0 w-full h-full object-cover ${rtc.hasRemoteVideo ? 'block' : 'hidden'}`}
              />
              {!rtc.hasRemoteVideo && (
                <div className="flex flex-col items-center gap-1.5 z-10">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#7200D7] flex items-center justify-center font-display font-bold text-lg shadow-lg">
                    {(peerName || 'J')[0]}
                  </div>
                  <span className="text-[11px] font-bold text-white/90 truncate max-w-[130px]">{peerName}</span>
                </div>
              )}
              {!camOff && (
                <video
                  ref={rtc.localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`absolute top-2 right-2 w-10 h-14 rounded-lg object-cover border border-white/50 shadow-md z-20 ${rtc.facingMode === 'user' ? '-scale-x-100' : ''}`}
                />
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 z-10 px-2">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#7200D7] flex items-center justify-center font-display font-bold text-lg shadow-lg animate-pulse">
                {(peerName || 'J')[0]}
              </div>
              <div className="text-[11px] font-bold text-white truncate max-w-[132px]">{peerName}</div>
            </div>
          )}

          <div className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[10px] font-bold tabular-nums flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{formatDuration(ongoingSession.durationSeconds)}</span>
          </div>
          <div className="absolute bottom-1.5 inset-x-2 z-20 text-center text-[9.5px] font-semibold text-white/80 bg-black/40 rounded-full py-0.5">
            Tap to expand
          </div>
        </div>

        <div className="px-2 py-1.5 bg-black/45 flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={() => setMicMuted(!micMuted)}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            title={micMuted ? 'Unmute' : 'Mute'}
          >
            {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>
          {isVideo && (
            <button
              type="button"
              onClick={() => void rtc.switchCamera()}
              className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              title="Switch camera"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => void enterPictureInPicture()}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            title="Pop-out window"
          >
            <PictureInPicture2 className="w-3.5 h-3.5" />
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
            className="w-7 h-7 rounded-full bg-[#F10082] hover:bg-rose-500 text-white flex items-center justify-center cursor-pointer shadow"
            title="End call"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (!pendingReq && availableNotif) {
    const creatorId = (availableNotif as { creatorId?: string }).creatorId;
    const liveId = (availableNotif as { liveId?: string }).liveId;
    const isLiveAlert = Boolean(liveId) || availableNotif.title.includes('is LIVE now!');
    const handleAction = () => {
      dismissBannerAlerts();
      if (isLiveAlert && liveId) {
        navigate('M29', { liveId });
      } else {
        navigate('M05', creatorId ? { creatorId } : undefined);
      }
    };
    const swipeOpacity = Math.max(0.25, 1 - Math.abs(bannerSwipe.x) / 140 - Math.max(0, -bannerSwipe.y) / 90);
    return (
      <div
        className="fixed top-14 left-1/2 z-[85] w-[calc(100%-24px)] max-w-[374px] touch-none select-none"
        style={{
          transform: `translate3d(calc(-50% + ${bannerSwipe.x}px), ${bannerSwipe.y}px, 0)`,
          opacity: swipeOpacity,
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          bannerSwipeRef.current = { startX: e.clientX, startY: e.clientY, moved: false };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!bannerSwipeRef.current) return;
          const dx = e.clientX - bannerSwipeRef.current.startX;
          const dy = Math.min(20, e.clientY - bannerSwipeRef.current.startY);
          if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
            bannerSwipeRef.current.moved = true;
          }
          setBannerSwipe({ x: dx, y: dy });
        }}
        onPointerUp={(e) => {
          if ((e.target as HTMLElement).closest('button') || !bannerSwipeRef.current) {
            bannerSwipeRef.current = null;
            setBannerSwipe({ x: 0, y: 0 });
            return;
          }
          const dx = e.clientX - bannerSwipeRef.current.startX;
          const dy = e.clientY - bannerSwipeRef.current.startY;
          const moved = bannerSwipeRef.current.moved;
          bannerSwipeRef.current = null;
          if (Math.abs(dx) > 40 || dy < -25) {
            dismissBannerAlerts();
            return;
          }
          setBannerSwipe({ x: 0, y: 0 });
          if (!moved) {
            handleAction();
          }
        }}
        onPointerCancel={() => {
          bannerSwipeRef.current = null;
          setBannerSwipe({ x: 0, y: 0 });
        }}
      >
        <div className="rounded-2xl bg-gradient-to-r from-[#FF0F80] via-[#C600A8] to-[#5B00A8] text-white px-3.5 py-2.5 shadow-[0_12px_30px_rgba(198,0,168,0.45)] border border-white/25 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
            <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              {isLiveAlert ? <Video className="w-4 h-4 text-white animate-pulse" /> : <Bell className="w-4 h-4 text-white animate-bounce" />}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">{availableNotif.title}</div>
              <div className="text-[11px] text-white/90 truncate">{availableNotif.body}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleAction();
            }}
            className="px-3 py-1.5 rounded-full bg-white text-[#9B00D7] text-[11px] font-extrabold shrink-0 cursor-pointer shadow"
          >
            {isLiveAlert ? 'Watch Live' : 'Connect'}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismissBannerAlerts();
            }}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Dismiss notification"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (!pendingReq && (ongoingLive || ongoingGroup || ongoingChatSession)) {
    const isLive = Boolean(ongoingLive);
    const isGroup = Boolean(ongoingGroup);
    const label = isLive
      ? `LIVE: ${ongoingLive!.title} • ${formatDuration(ongoingLive!.durationSeconds)}`
      : isGroup
        ? `${ongoingGroup!.roomType} Group: ${ongoingGroup!.name} (${ongoingGroup!.participants.length}/${ongoingGroup!.capacity})`
        : `Chat with ${portal === 'male' ? ongoingChatSession!.femaleName : ongoingChatSession!.maleName} • ${formatDuration(ongoingChatSession!.durationSeconds)}`;

    const handleOpen = () => {
      if (isLive && ongoingLive) {
        navigate(portal === 'female' ? 'F18' : 'M29', { liveId: ongoingLive.id });
      } else if (isGroup && ongoingGroup) {
        if (portal === 'female') {
          navigate(ongoingGroup.roomType === 'Video' ? 'F28' : 'F27', { groupId: ongoingGroup.id });
        } else {
          navigate(ongoingGroup.roomType === 'Video' ? 'M34' : 'M33', { groupId: ongoingGroup.id });
        }
      } else if (ongoingChatSession) {
        navigate(portal === 'male' ? 'M16' : 'F09', {
          sessionId: ongoingChatSession.id,
          creatorId: ongoingChatSession.femaleId,
        });
      }
    };

    const handleEndOrLeave = async () => {
      if (busy) return;
      setBusy(true);
      try {
        if (isLive && ongoingLive) {
          await api(`/api/live/${ongoingLive.id}/moderate`, {
            method: 'POST',
            body: JSON.stringify({ action: portal === 'female' ? 'end' : 'leave' }),
          });
        } else if (isGroup && ongoingGroup) {
          await api(`/api/groups/${ongoingGroup.id}/action`, {
            method: 'POST',
            body: JSON.stringify({ action: portal === 'female' ? 'end' : 'leave' }),
          });
        } else if (ongoingChatSession) {
          await api(`/api/sessions/${ongoingChatSession.id}/end`, { method: 'POST' });
        }
      } catch (err: any) {
        notify(err?.message || 'Unable to close session', 'error');
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[84] w-[calc(100%-24px)] max-w-[374px]">
        <div className="rounded-2xl bg-[#1E0836]/95 backdrop-blur-md text-white px-3 py-2 shadow-[0_10px_24px_rgba(30,8,54,0.38)] border border-white/20 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleOpen}
            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
          >
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 animate-pulse ${isLive ? 'bg-rose-500' : 'bg-emerald-400'}`} />
            <span className="text-xs font-bold truncate">{label}</span>
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleOpen}
              className="px-3 py-1 rounded-full jod-gradient text-white text-[11px] font-bold cursor-pointer"
            >
              Return
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleEndOrLeave()}
              className="px-2.5 py-1 rounded-full bg-rose-500/90 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
            >
              {portal === 'female' ? 'End' : 'Leave'}
            </button>
          </div>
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
