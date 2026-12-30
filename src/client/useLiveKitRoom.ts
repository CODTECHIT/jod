import { useCallback, useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track, type LocalVideoTrack, type RemoteTrack } from 'livekit-client';
import { API_BASE } from './JodContext';

export interface LiveKitRemoteVideoTile {
  sid: string;
  participantIdentity: string;
  participantName: string;
  track: RemoteTrack;
}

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
  const localVideoElRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoElRef = useRef<HTMLVideoElement | null>(null);
  const localVideoTrackRef = useRef<LocalVideoTrack | null>(null);
  const primaryRemoteVideoTrackRef = useRef<RemoteTrack | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<Room | null>(null);

  const [connected, setConnected] = useState(false);
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [remoteVideoTracks, setRemoteVideoTracks] = useState<LiveKitRemoteVideoTile[]>([]);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const canPublish = role === 'host' || role === 'speaker';

  const bindLocalVideo = useCallback((el: HTMLVideoElement | null) => {
    localVideoElRef.current = el;
    if (el && localVideoTrackRef.current) {
      localVideoTrackRef.current.attach(el);
    }
  }, []);

  const bindRemoteVideo = useCallback((el: HTMLVideoElement | null) => {
    remoteVideoElRef.current = el;
    if (el && primaryRemoteVideoTrackRef.current) {
      primaryRemoteVideoTrackRef.current.attach(el);
    }
  }, []);

  const syncLocalTrack = useCallback((room: Room | null) => {
    if (!room) return;
    const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
    const vTrack = (camPub?.videoTrack as LocalVideoTrack | undefined) || null;
    localVideoTrackRef.current = vTrack;
    setHasLocalVideo(Boolean(vTrack));
    if (vTrack && localVideoElRef.current) {
      vTrack.attach(localVideoElRef.current);
    }
  }, []);

  const switchCamera = useCallback(async () => {
    const room = roomRef.current;
    if (!room || !connected || !canPublish || !isVideo) return;
    const nextMode: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    try {
      const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
      if (camPub?.videoTrack) {
        await camPub.videoTrack.restartTrack({ facingMode: nextMode });
        syncLocalTrack(room);
      } else {
        await room.localParticipant.setCameraEnabled(true, { facingMode: nextMode });
        syncLocalTrack(room);
      }
      setFacingMode(nextMode);
    } catch {
      // Ignore if device has only one camera
    }
  }, [connected, canPublish, isVideo, facingMode, syncLocalTrack]);

  useEffect(() => {
    const room = roomRef.current;
    if (!room || !connected || !canPublish) return;
    void room.localParticipant.setMicrophoneEnabled(!muted).catch(() => {});
    if (isVideo) {
      void room.localParticipant
        .setCameraEnabled(!camOff)
        .then(() => {
          syncLocalTrack(room);
        })
        .catch(() => {});
    }
  }, [muted, camOff, connected, canPublish, isVideo, syncLocalTrack]);

  useEffect(() => {
    if (!enabled || !roomName || !authToken) {
      setConnected(false);
      setHasLocalVideo(false);
      setHasRemoteVideo(false);
      setRemoteVideoTracks([]);
      localVideoTrackRef.current = null;
      primaryRemoteVideoTrackRef.current = null;
      return;
    }

    let cancelled = false;
    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
    });
    roomRef.current = room;

    const attachRemoteTrack = (
      track: RemoteTrack,
      participantIdentity: string,
      participantName: string
    ) => {
      if (track.kind === Track.Kind.Video) {
        if (!primaryRemoteVideoTrackRef.current) {
          primaryRemoteVideoTrackRef.current = track;
          if (remoteVideoElRef.current) {
            track.attach(remoteVideoElRef.current);
          }
        }
        setHasRemoteVideo(true);
        const sid = track.sid || `${participantIdentity}-${Date.now()}`;
        setRemoteVideoTracks((prev) => {
          if (prev.some((x) => x.sid === sid || x.participantIdentity === participantIdentity)) {
            return prev.map((x) =>
              x.participantIdentity === participantIdentity
                ? { sid, participantIdentity, participantName, track }
                : x
            );
          }
          return [...prev, { sid, participantIdentity, participantName, track }];
        });
      } else if (track.kind === Track.Kind.Audio && audioContainerRef.current) {
        const el = track.attach();
        el.autoplay = true;
        audioContainerRef.current.appendChild(el);
      }
    };

    room.on(RoomEvent.TrackSubscribed, (track, _pub, participant) => {
      if (!cancelled) {
        attachRemoteTrack(track, participant.identity, participant.name || participant.identity);
      }
    });

    room.on(RoomEvent.TrackUnsubscribed, (track, _pub, participant) => {
      track.detach().forEach((el) => el.remove());
      if (track.kind === Track.Kind.Video) {
        setRemoteVideoTracks((prev) => {
          const next = prev.filter((x) => x.participantIdentity !== participant.identity);
          primaryRemoteVideoTrackRef.current = next[0]?.track || null;
          setHasRemoteVideo(next.length > 0);
          return next;
        });
      }
    });

    room.on(RoomEvent.LocalTrackPublished, () => {
      if (!cancelled) syncLocalTrack(room);
    });

    room.on(RoomEvent.LocalTrackUnpublished, () => {
      if (!cancelled) syncLocalTrack(room);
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
              syncLocalTrack(room);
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
      localVideoTrackRef.current = null;
      primaryRemoteVideoTrackRef.current = null;
      setConnected(false);
      setHasLocalVideo(false);
      setHasRemoteVideo(false);
      setRemoteVideoTracks([]);
      if (audioContainerRef.current) {
        audioContainerRef.current.innerHTML = '';
      }
      void room.disconnect();
    };
  }, [enabled, roomName, role, isVideo, authToken, syncLocalTrack]);

  return {
    localVideoRef: bindLocalVideo,
    remoteVideoRef: bindRemoteVideo,
    audioContainerRef,
    connected,
    hasLocalVideo,
    hasRemoteVideo,
    remoteVideoTracks,
    facingMode,
    switchCamera,
  };
}
