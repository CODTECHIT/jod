import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE, WS_URL } from './JodContext';

interface UseWebRtcMediaOpts {
  enabled: boolean;
  isVideo: boolean;
  sessionId?: string;
  selfUserId?: string;
  peerUserId?: string;
  isInitiator: boolean;
  muted: boolean;
  camOff: boolean;
  token?: string | null;
}

const FALLBACK_ICE: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export function useWebRtcMedia({
  enabled,
  isVideo,
  sessionId,
  selfUserId,
  peerUserId,
  isInitiator,
  muted,
  camOff,
  token,
}: UseWebRtcMediaOpts) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  const [connState, setConnState] = useState<'idle' | 'connecting' | 'connected' | 'unavailable'>('idle');
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [localStreamState, setLocalStreamState] = useState<MediaStream | null>(null);
  const [remoteStreamState, setRemoteStreamState] = useState<MediaStream | null>(null);

  const bindLocalVideo = useCallback((el: HTMLVideoElement | null) => {
    localVideoRef.current = el;
    if (el && localStreamRef.current && el.srcObject !== localStreamRef.current) {
      el.srcObject = localStreamRef.current;
    }
  }, []);

  const bindRemoteVideo = useCallback((el: HTMLVideoElement | null) => {
    remoteVideoRef.current = el;
    if (el && remoteStreamRef.current && el.srcObject !== remoteStreamRef.current) {
      el.srcObject = remoteStreamRef.current;
    }
  }, []);

  const switchCamera = useCallback(async () => {
    if (!isVideo || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    const nextMode: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    try {
      const nextCamStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 24, max: 30 },
          facingMode: { ideal: nextMode },
        },
        audio: false,
      });
      const newVideoTrack = nextCamStream.getVideoTracks()[0];
      if (!newVideoTrack) return;
      newVideoTrack.enabled = !camOff;

      const currentStream = localStreamRef.current;
      if (currentStream) {
        currentStream.getVideoTracks().forEach((oldTrack) => {
          currentStream.removeTrack(oldTrack);
          oldTrack.stop();
        });
        currentStream.addTrack(newVideoTrack);
      } else {
        localStreamRef.current = nextCamStream;
      }

      if (pcRef.current) {
        const senders = pcRef.current.getSenders();
        const videoSender = senders.find((s) => s.track?.kind === 'video');
        if (videoSender) {
          await videoSender.replaceTrack(newVideoTrack);
        } else if (localStreamRef.current) {
          pcRef.current.addTrack(newVideoTrack, localStreamRef.current);
        }
      }

      if (localVideoRef.current && localStreamRef.current) {
        localVideoRef.current.srcObject = null;
        localVideoRef.current.srcObject = localStreamRef.current;
      }
      setLocalStreamState(localStreamRef.current);
      setFacingMode(nextMode);
    } catch {
      // Ignore if device has only one camera or permission denied
    }
  }, [isVideo, facingMode, camOff]);

  // Sync mute & camera toggles instantaneously without renegotiation
  useEffect(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
    stream.getVideoTracks().forEach((t) => {
      t.enabled = !camOff;
    });
  }, [muted, camOff]);

  useEffect(() => {
    if (!enabled || !sessionId || !selfUserId || !peerUserId || !token) {
      setConnState('idle');
      setHasRemoteVideo(false);
      return;
    }

    let cancelled = false;
    setConnState('connecting');

    const cleanup = () => {
      if (wsRef.current) {
        try {
          if (wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(
              JSON.stringify({ event: 'rtc:hangup', targetUserId: peerUserId, sessionId })
            );
          }
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
      if (pcRef.current) {
        try {
          pcRef.current.close();
        } catch {
          // ignore
        }
        pcRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      remoteStreamRef.current = null;
      pendingIceRef.current = [];
      setLocalStreamState(null);
      setRemoteStreamState(null);
      setHasRemoteVideo(false);
    };

    const start = async () => {
      try {
        let iceServers: RTCIceServer[] = FALLBACK_ICE;
        try {
          const iceRes = await fetch(`${API_BASE}/api/rtc/ice-servers`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (iceRes.ok) {
            const iceJson = await iceRes.json();
            if (Array.isArray(iceJson.iceServers) && iceJson.iceServers.length > 0) {
              iceServers = iceJson.iceServers;
            }
          }
        } catch {
          // fallback to STUN
        }

        let localStream: MediaStream | null = null;
        if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
          try {
            localStream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                sampleRate: 48000,
                channelCount: 1,
              },
              video: isVideo
                ? {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    frameRate: { ideal: 24, max: 30 },
                    facingMode: 'user',
                  }
                : false,
            });
          } catch {
            if (isVideo) {
              try {
                localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
              } catch {
                localStream = null;
              }
            }
          }
        }

        if (cancelled) {
          localStream?.getTracks().forEach((t) => t.stop());
          return;
        }

        if (localStream) {
          localStream.getAudioTracks().forEach((t) => {
            t.enabled = !muted;
            try {
              t.contentHint = 'speech';
            } catch {
              // ignore unsupported contentHint
            }
          });
          localStream.getVideoTracks().forEach((t) => {
            t.enabled = !camOff;
          });
          localStreamRef.current = localStream;
          setLocalStreamState(localStream);
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = localStream;
          }
        }

        const pc = new RTCPeerConnection({
          iceServers,
          bundlePolicy: 'max-bundle',
          rtcpMuxPolicy: 'require',
          iceCandidatePoolSize: 4,
        });
        pcRef.current = pc;

        const remoteStream = new MediaStream();
        remoteStreamRef.current = remoteStream;
        setRemoteStreamState(remoteStream);

        if (localStream) {
          localStream.getTracks().forEach((track) => {
            const sender = pc.addTrack(track, localStream!);
            if (track.kind === 'audio') {
              try {
                const params = sender.getParameters();
                if (!params.encodings || params.encodings.length === 0) {
                  params.encodings = [{}];
                }
                params.encodings[0].maxBitrate = 48000;
                void sender.setParameters(params).catch(() => {});
              } catch {
                // ignore
              }
            }
          });
        }

        pc.ontrack = (ev) => {
          const addUnique = (track: MediaStreamTrack) => {
            if (!remoteStream.getTracks().some((t) => t.id === track.id)) {
              remoteStream.addTrack(track);
            }
            if (track.kind === 'video') setHasRemoteVideo(true);
          };
          ev.streams[0]?.getTracks().forEach(addUnique);
          if (!ev.streams.length && ev.track) {
            addUnique(ev.track);
          }
          if (remoteVideoRef.current && remoteVideoRef.current.srcObject !== remoteStream) {
            remoteVideoRef.current.srcObject = remoteStream;
          }
          if (remoteAudioRef.current && remoteAudioRef.current.srcObject !== remoteStream) {
            remoteAudioRef.current.srcObject = remoteStream;
          }
        };

        const wsUrlWithToken = `${WS_URL}${WS_URL.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
        const ws = new WebSocket(wsUrlWithToken);
        wsRef.current = ws;

        const sendOffer = async (iceRestart = false) => {
          if (!pcRef.current || ws.readyState !== WebSocket.OPEN) return;
          const offer = await pcRef.current.createOffer({
            offerToReceiveAudio: true,
            offerToReceiveVideo: isVideo,
            iceRestart,
          });
          await pcRef.current.setLocalDescription(offer);
          ws.send(
            JSON.stringify({
              event: 'rtc:offer',
              targetUserId: peerUserId,
              sessionId,
              sdp: offer,
            })
          );
        };

        let restartAttempted = false;
        pc.onconnectionstatechange = () => {
          if (cancelled) return;
          if (pc.connectionState === 'connected') {
            restartAttempted = false;
            setConnState('connected');
          } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
            setConnState('connecting');
            if (isInitiator && !restartAttempted) {
              restartAttempted = true;
              try {
                pc.restartIce();
                void sendOffer(true);
              } catch {
                // ignore
              }
            }
          }
        };

        pc.onicecandidate = (ev) => {
          if (ev.candidate && ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                event: 'rtc:ice',
                targetUserId: peerUserId,
                sessionId,
                candidate: ev.candidate.toJSON(),
              })
            );
          }
        };

        ws.onopen = () => {
          ws.send(JSON.stringify({ event: 'rtc:auth', token }));
          if (isInitiator) {
            void sendOffer(false);
          }
        };

        ws.onmessage = async (msgEv) => {
          if (cancelled) return;
          try {
            const msg = JSON.parse(msgEv.data);
            if (msg.sessionId && msg.sessionId !== sessionId) return;

            if (msg.event === 'rtc:offer' && msg.sdp && pcRef.current) {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.sdp));
              for (const ice of pendingIceRef.current) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(ice));
              }
              pendingIceRef.current = [];
              const answer = await pcRef.current.createAnswer();
              await pcRef.current.setLocalDescription(answer);
              ws.send(
                JSON.stringify({
                  event: 'rtc:answer',
                  targetUserId: peerUserId,
                  sessionId,
                  sdp: answer,
                })
              );
            } else if (msg.event === 'rtc:answer' && msg.sdp && pcRef.current) {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.sdp));
              for (const ice of pendingIceRef.current) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(ice));
              }
              pendingIceRef.current = [];
            } else if (msg.event === 'rtc:ice' && msg.candidate && pcRef.current) {
              if (pcRef.current.remoteDescription) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
              } else {
                pendingIceRef.current.push(msg.candidate);
              }
            }
          } catch {
            // ignore transient signaling errors
          }
        };
      } catch {
        if (!cancelled) setConnState('unavailable');
      }
    };

    void start();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [enabled, isVideo, sessionId, selfUserId, peerUserId, isInitiator, token]);

  return {
    localVideoRef: bindLocalVideo,
    remoteVideoRef: bindRemoteVideo,
    remoteAudioRef,
    localStream: localStreamState,
    remoteStream: remoteStreamState,
    connState,
    hasRemoteVideo,
    facingMode,
    switchCamera,
  };
}
