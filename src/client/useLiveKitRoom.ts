import { useCallback, useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track, type RemoteTrack } from 'livekit-client';
import { API_BASE } from './JodContext';

interface UseLiveKitRoomOpts {
  enabled: boolean;
  roomName?: string;
  role: 'host' | 'speaker' | 'viewer';
  isVideo: boolean;
  muted?: boolean;
  camOff?: boolean;
  authToken?: string | null;
}

export function useLiveKitRoom({
  enabled,
  roomName,
  role,
  isVideo,
  muted = false,
  camOff = false,
  authToken,
}: UseLiveKitRoomOpts) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<Room | null>(null);

  const [connected, setConnected] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const canPublish = role === 'host' || role === 'speaker';

  const switchCamera = useCallback(async () => {
    const room = roomRef.current;
    if (!room || !connected || !canPublish || !isVideo) return;
    const nextMode: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    try {
      const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
      if (camPub?.videoTrack) {
        await camPub.videoTrack.restartTrack({ facingMode: nextMode });
        if (localVideoRef.current) {
          camPub.videoTrack.attach(localVideoRef.current);
        }
      } else {
        await room.localParticipant.setCameraEnabled(true, { facingMode: nextMode });
      }
      setFacingMode(nextMode);
    } catch {
      // Ignore if device has only one camera
    }
  }, [connected, canPublish, isVideo, facingMode]);

  useEffect(() => {
    const room = roomRef.current;
    if (!room || !connected || !canPublish) return;
    void room.localParticipant.setMicrophoneEnabled(!muted).catch(() => {});
    if (isVideo) {
      void room.localParticipant.setCameraEnabled(!camOff).catch(() => {});
    }
  }, [muted, camOff, connected, canPublish, isVideo]);

  useEffect(() => {
    if (!enabled || !roomName || !authToken) {
      setConnected(false);
      setHasRemoteVideo(false);
      return;
    }

    let cancelled = false;
    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
    });
    roomRef.current = room;

    const attachRemoteTrack = (track: RemoteTrack) => {
      if (track.kind === Track.Kind.Video && remoteVideoRef.current) {
        track.attach(remoteVideoRef.current);
        setHasRemoteVideo(true);
      } else if (track.kind === Track.Kind.Audio && audioContainerRef.current) {
        const el = track.attach();
        el.autoplay = true;
        audioContainerRef.current.appendChild(el);
      }
    };

    room.on(RoomEvent.TrackSubscribed, (track) => {
      if (!cancelled) attachRemoteTrack(track);
    });

    room.on(RoomEvent.TrackUnsubscribed, (track) => {
      track.detach().forEach((el) => el.remove());
      if (track.kind === Track.Kind.Video) setHasRemoteVideo(false);
    });

    const connect = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/rtc/livekit-token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ roomName, role }),
        });
        if (!res.ok) return;
        const { token, url } = (await res.json()) as { token: string; url: string };
        if (cancelled) return;

        await room.connect(url, token);
        if (cancelled) {
          await room.disconnect();
          return;
        }
        setConnected(true);

        if (canPublish) {
          try {
            await room.localParticipant.setMicrophoneEnabled(!muted);
          } catch {
            // mic permission optional
          }
          if (isVideo && !camOff) {
            try {
              await room.localParticipant.setCameraEnabled(true);
              const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
              if (camPub?.videoTrack && localVideoRef.current) {
                camPub.videoTrack.attach(localVideoRef.current);
              }
            } catch {
              // camera permission optional
            }
          }
        }
      } catch {
        if (!cancelled) setConnected(false);
      }
    };

    void connect();

    return () => {
      cancelled = true;
      roomRef.current = null;
      setConnected(false);
      setHasRemoteVideo(false);
      if (audioContainerRef.current) {
        audioContainerRef.current.innerHTML = '';
      }
      void room.disconnect();
    };
  }, [enabled, roomName, role, isVideo, authToken]);

  return {
    localVideoRef,
    remoteVideoRef,
    audioContainerRef,
    connected,
    hasRemoteVideo,
    facingMode,
    switchCamera,
  };
}
