import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useJod } from './JodContext';
import { useWebRtcMedia } from './useWebRtcMedia';

interface CallContextValue {
  activeSession: any;
  isVideo: boolean;
  micMuted: boolean;
  setMicMuted: React.Dispatch<React.SetStateAction<boolean>>;
  camOff: boolean;
  setCamOff: React.Dispatch<React.SetStateAction<boolean>>;
  speakerOn: boolean;
  setSpeakerOn: React.Dispatch<React.SetStateAction<boolean>>;
  rtc: ReturnType<typeof useWebRtcMedia>;
  isPipSupported: boolean;
  isPipActive: boolean;
  enterPictureInPicture: () => Promise<void>;
}

const CallContext = createContext<CallContextValue | null>(null);

export const CallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { db, portal, maleUser, femaleUser, api, getPortalToken } = useJod();
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [isPipActive, setIsPipActive] = useState(false);

  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pipDocWinRef = useRef<Window | null>(null);

  const activeSession = useMemo(() => {
    if (!db) return undefined;
    if (portal === 'male' && maleUser) {
      return db.sessions.find(
        (s) =>
          s.maleId === maleUser.id &&
          s.status === 'Active' &&
          (s.serviceType.includes('video') || s.serviceType.includes('audio'))
      );
    }
    if (portal === 'female' && femaleUser) {
      return db.sessions.find(
        (s) =>
          s.femaleId === femaleUser.id &&
          s.status === 'Active' &&
          (s.serviceType.includes('video') || s.serviceType.includes('audio'))
      );
    }
    return undefined;
  }, [db, portal, maleUser, femaleUser]);

  const isVideo = Boolean(activeSession?.serviceType.includes('video'));
  const selfUserId = portal === 'male' ? maleUser?.id : femaleUser?.id;
  const peerUserId = portal === 'male' ? activeSession?.femaleId : activeSession?.maleId;
  const token = portal === 'male' ? getPortalToken('male') : portal === 'female' ? getPortalToken('female') : null;

  // Reset mute/cam defaults when a new session begins
  useEffect(() => {
    if (!activeSession?.id) {
      setMicMuted(false);
      setCamOff(false);
      if (pipDocWinRef.current && !pipDocWinRef.current.closed) {
        try {
          pipDocWinRef.current.close();
        } catch {
          // ignore
        }
        pipDocWinRef.current = null;
      }
      if (typeof document !== 'undefined' && document.pictureInPictureElement) {
        void document.exitPictureInPicture().catch(() => {});
      }
      setIsPipActive(false);
    }
  }, [activeSession?.id]);

  const rtc = useWebRtcMedia({
    enabled: Boolean(activeSession && activeSession.status === 'Active' && selfUserId && peerUserId && token),
    isVideo,
    sessionId: activeSession?.id,
    selfUserId,
    peerUserId,
    isInitiator: portal === 'male',
    muted: micMuted,
    camOff,
    token,
  });

  const isPipSupported =
    typeof document !== 'undefined' &&
    Boolean(document.pictureInPictureEnabled || (window as unknown as { documentPictureInPicture?: unknown }).documentPictureInPicture);

  const enterPictureInPicture = useCallback(async () => {
    if (!activeSession) return;
    const winAny = window as unknown as {
      documentPictureInPicture?: {
        requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
      };
    };

    // 1. Try Document Picture-in-Picture (supports dual avatars / video + End button)
    if (winAny.documentPictureInPicture?.requestWindow) {
      try {
        if (pipDocWinRef.current && !pipDocWinRef.current.closed) {
          pipDocWinRef.current.focus();
          return;
        }
        const pipWin = await winAny.documentPictureInPicture.requestWindow({ width: 240, height: 320 });
        pipDocWinRef.current = pipWin;
        setIsPipActive(true);

        const doc = pipWin.document;
        doc.body.style.margin = '0';
        doc.body.style.background = 'linear-gradient(180deg, #1E0738 0%, #3F0A6E 100%)';
        doc.body.style.color = '#fff';
        doc.body.style.fontFamily = 'system-ui, -apple-system, sans-serif';
        doc.body.style.display = 'flex';
        doc.body.style.flexDirection = 'column';
        doc.body.style.alignItems = 'center';
        doc.body.style.justifyContent = 'space-between';
        doc.body.style.height = '100vh';
        doc.body.style.padding = '12px';
        doc.body.style.boxSizing = 'border-box';

        const peerName = portal === 'male' ? activeSession.femaleName : activeSession.maleName;
        const header = doc.createElement('div');
        header.textContent = `${peerName} • Live`;
        header.style.fontSize = '13px';
        header.style.fontWeight = '700';
        doc.body.appendChild(header);

        if (isVideo && rtc.remoteStream) {
          const vid = doc.createElement('video');
          vid.autoplay = true;
          vid.playsInline = true;
          vid.muted = true;
          vid.srcObject = rtc.remoteStream;
          vid.style.width = '100%';
          vid.style.height = '190px';
          vid.style.objectFit = 'cover';
          vid.style.borderRadius = '14px';
          vid.style.background = '#120322';
          doc.body.appendChild(vid);
        } else {
          const badge = doc.createElement('div');
          badge.textContent = (peerName || 'J')[0].toUpperCase();
          badge.style.width = '84px';
          badge.style.height = '84px';
          badge.style.borderRadius = '9999px';
          badge.style.background = 'linear-gradient(135deg, #FF0F80, #7200D7)';
          badge.style.display = 'flex';
          badge.style.alignItems = 'center';
          badge.style.justifyContent = 'center';
          badge.style.fontSize = '32px';
          badge.style.fontWeight = '800';
          doc.body.appendChild(badge);
        }

        const btnRow = doc.createElement('div');
        btnRow.style.display = 'flex';
        btnRow.style.gap = '10px';
        const endBtn = doc.createElement('button');
        endBtn.textContent = 'End Call';
        endBtn.style.background = '#F10082';
        endBtn.style.color = '#fff';
        endBtn.style.border = 'none';
        endBtn.style.borderRadius = '9999px';
        endBtn.style.padding = '8px 16px';
        endBtn.style.fontWeight = '700';
        endBtn.style.cursor = 'pointer';
        endBtn.onclick = async () => {
          await api(`/api/sessions/${activeSession.id}/end`, { method: 'POST' });
          pipWin.close();
        };
        btnRow.appendChild(endBtn);
        doc.body.appendChild(btnRow);

        pipWin.addEventListener('pagehide', () => {
          pipDocWinRef.current = null;
          setIsPipActive(false);
        });
        return;
      } catch {
        // Fallback to standard Video PiP below
      }
    }

    // 2. Standard Video Picture-in-Picture (works on Android Chrome & Safari/Desktop)
    const videoEl = pipVideoRef.current;
    if (!videoEl || !document.pictureInPictureEnabled) return;

    try {
      if (isVideo && rtc.remoteStream && rtc.remoteStream.getVideoTracks().length > 0) {
        videoEl.srcObject = rtc.remoteStream;
      } else {
        // Render avatar card onto canvas stream so audio calls also get OS PiP
        const canvas = pipCanvasRef.current || document.createElement('canvas');
        pipCanvasRef.current = canvas;
        canvas.width = 240;
        canvas.height = 320;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const grad = ctx.createLinearGradient(0, 0, 0, 320);
          grad.addColorStop(0, '#1E0738');
          grad.addColorStop(1, '#4A0096');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 240, 320);
          const peerName = portal === 'male' ? activeSession.femaleName : activeSession.maleName;
          ctx.fillStyle = '#FF0F80';
          ctx.beginPath();
          ctx.arc(120, 130, 44, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 34px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText((peerName || 'J')[0].toUpperCase(), 120, 132);
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText(peerName || 'Live Call', 120, 205);
          ctx.font = '13px sans-serif';
          ctx.fillStyle = '#E9D5FF';
          ctx.fillText('JOD Call Active', 120, 232);
        }
        const stream = canvas.captureStream(5);
        videoEl.srcObject = stream;
      }
      await videoEl.play().catch(() => {});
      await videoEl.requestPictureInPicture();
      setIsPipActive(true);
    } catch {
      // Browsers may block PiP without a direct user gesture
    }
  }, [activeSession, isVideo, portal, rtc.remoteStream, api]);

  // Best-effort auto-PiP when user minimizes app/switches tab during an active call
  useEffect(() => {
    const vid = pipVideoRef.current;
    if (!vid) return;
    const onLeave = () => setIsPipActive(false);
    vid.addEventListener('leavepictureinpicture', onLeave);
    return () => vid.removeEventListener('leavepictureinpicture', onLeave);
  }, []);

  useEffect(() => {
    if (!activeSession || activeSession.status !== 'Active') return;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && !document.pictureInPictureElement && !pipDocWinRef.current) {
        void enterPictureInPicture();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [activeSession, enterPictureInPicture]);

  useEffect(() => {
    const audioEl = rtc.remoteAudioRef.current as (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }) | null;
    if (!audioEl) return;
    audioEl.volume = speakerOn ? 1.0 : 0.45;
    if (typeof audioEl.setSinkId === 'function' && navigator.mediaDevices?.enumerateDevices) {
      void navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          const outputs = devices.filter((d) => d.kind === 'audiooutput');
          if (outputs.length === 0) return;
          const target = speakerOn
            ? outputs.find((d) => /speaker/i.test(d.label)) || outputs.find((d) => d.deviceId === 'default')
            : outputs.find((d) => /earpiece|communications|headset/i.test(d.label)) ||
              outputs.find((d) => d.deviceId === 'default');
          if (target && audioEl.setSinkId) {
            return audioEl.setSinkId(target.deviceId).catch(() => {});
          }
        })
        .catch(() => {});
    }
  }, [speakerOn, rtc.remoteAudioRef]);

  return (
    <CallContext.Provider
      value={{
        activeSession,
        isVideo,
        micMuted,
        setMicMuted,
        camOff,
        setCamOff,
        speakerOn,
        setSpeakerOn,
        rtc,
        isPipSupported,
        isPipActive,
        enterPictureInPicture,
      }}
    >
      {/* Persistent audio element keeps remote voice alive across screen switches */}
      <audio ref={rtc.remoteAudioRef} autoPlay playsInline className="hidden" />
      <video
        ref={pipVideoRef}
        autoPlay
        playsInline
        muted
        className="hidden"
      />
      {children}
    </CallContext.Provider>
  );
};

export function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error('useCall must be used inside CallProvider');
  return ctx;
}
