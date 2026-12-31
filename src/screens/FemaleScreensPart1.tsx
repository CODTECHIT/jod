import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Coins,
  Compass,
  Crown,
  Eye,
  Gift,
  Heart,
  History,
  Infinity as InfinityIcon,
  Landmark,
  MapPin,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  Phone,
  Play,
  Radio,
  Send,
  Smartphone,
  Star,
  TrendingUp,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Wallet,
  X,
  Bell,
  PictureInPicture2,
  RotateCw,
  SlidersHorizontal,
} from 'lucide-react';
import { formatDuration, formatInr, useJod } from '../client/JodContext';
import { languagesOverlap } from '../shared/languages';
import { useCall } from '../client/CallContext';
import { InCallGiftOverlay } from '../components/InCallGiftOverlay';
import { useLiveKitRoom } from '../client/useLiveKitRoom';
import {
  CardRow,
  FemaleBottomNav,
  FormInput,
  KeyValueRow,
  MobileHeader,
  MobileShell,
  OutlineButton,
  PrimaryButton,
  SelectInput,
  StatusCircle,
  ToggleSwitch,
  WeeklyBarChart,
} from '../components/ui';

export const FemaleScreensPart1: React.FC = () => {
  const { db, screenId, params, navigate, switchPortal, api, notify, femaleUser, getPortalToken } = useJod();

  const [chatText, setChatText] = useState('');
  const { micMuted, setMicMuted, camOff, setCamOff, speakerOn, setSpeakerOn, rtc: femaleRtc, enterPictureInPicture } = useCall();
  const [showCallGifts, setShowCallGifts] = useState(false);
  const [liveDrawer, setLiveDrawer] = useState<'none' | 'viewers' | 'settings' | 'gifts'>('none');
  const [connectTab, setConnectTab] = useState<'requests' | 'chats' | 'history' | 'explore'>('requests');
  const [exploreLang, setExploreLang] = useState<string>('All');
  const [exploreLimit, setExploreLimit] = useState<number>(50);
  const [expandedExploreId, setExpandedExploreId] = useState<string | null>(null);
  const [selectedExploreMsg, setSelectedExploreMsg] = useState<Record<string, string>>({});
  const [sendingExploreId, setSendingExploreId] = useState<string | null>(null);
  const [reqFilter, setReqFilter] = useState<'all' | 'video' | 'audio' | 'chat' | 'missed'>('all');
  const [notifyingReqId, setNotifyingReqId] = useState<string | null>(null);
  const [notifiedReqIds, setNotifiedReqIds] = useState<string[]>([]);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'video' | 'audio' | 'chat' | 'missed'>('all');
  const [withdrawMethod, setWithdrawMethod] = useState<'upi' | 'bank' | 'wallet'>('upi');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');

  const [swapVideoView, setSwapVideoView] = useState(false);
  const [isCallFullscreen, setIsCallFullscreen] = useState(false);
  const [liveTitle, setLiveTitle] = useState('Music & good vibes');
  const [liveDesc, setLiveDesc] = useState('Friendly evening music & chat!');
  const [liveLang, setLiveLang] = useState('Telugu');
  const [liveAudience, setLiveAudience] = useState<'Public' | 'Followers'>('Public');

  const [groupName, setGroupName] = useState('Music & chill');
  const [groupDesc, setGroupDesc] = useState('Friendly conversation');
  const [groupType, setGroupType] = useState<'Audio' | 'Video'>('Audio');
  const [groupLang, setGroupLang] = useState('Telugu');
  const [groupCap, setGroupCap] = useState('20');
  const [groupVis, setGroupVis] = useState<'Public' | 'Private'>('Public');
  const [femaleGroupChatText, setFemaleGroupChatText] = useState('');
  const [showSpeakerRequests, setShowSpeakerRequests] = useState(false);
  const [zoomGroupOpen, setZoomGroupOpen] = useState(false);
  const [txFilter, setTxFilter] = useState<'All' | 'Settled' | 'Pending'>('All');

  const creator = femaleUser;
  const activeCallSession = useMemo(() => {
    if (!db || !creator) return undefined;
    if (params.sessionId) return db.sessions.find((s) => s.id === params.sessionId);
    return db.sessions.find((s) => s.femaleId === creator.id && s.status === 'Active');
  }, [db, params.sessionId, creator]);

  // WebRTC is managed persistently by CallProvider so minimizing never drops the call

  useEffect(() => {
    if (screenId === 'F03' && params.tab === 'explore') {
      setConnectTab('explore');
    }
  }, [screenId, params.tab]);

  useEffect(() => {
    if (screenId === 'F09' && params.prefillMessage) {
      setChatText(String(params.prefillMessage));
    }
  }, [screenId, params.prefillMessage]);

  useEffect(() => {
    if ((screenId === 'F11' || screenId === 'F13') && activeCallSession && activeCallSession.status !== 'Active') {
      navigate(screenId === 'F13' ? 'F14' : 'F12', { sessionId: activeCallSession.id });
    }
  }, [screenId, activeCallSession, navigate]);
  const unreadNotifs = useMemo(
    () => (db?.notifications || []).filter((n) => n.userId === creator?.id && !n.read).length,
    [db, creator]
  );

  const creatorEarnings = useMemo(() => {
    const entries = (db?.earningLedger || []).filter((e) => e.creatorId === creator?.id);
    const byService = (svc: string) =>
      entries.filter((e) => e.service === svc).reduce((s, e) => s + e.amountInr, 0);
    return {
      entries,
      chat: byService('Chat'),
      audio: byService('Audio'),
      video: byService('Video'),
      live: byService('Live'),
      groups: byService('Group'),
      gifts: byService('Gift'),
    };
  }, [db, creator]);

  const pendingRequests = useMemo(
    () => (db?.requests || []).filter((r) => r.femaleId === creator?.id && r.status === 'Pending'),
    [db, creator]
  );

  const activeSession = useMemo(() => {
    if (!db) return undefined;
    if (params.sessionId) return db.sessions.find((s) => s.id === params.sessionId);
    return db.sessions.find((s) => s.femaleId === creator?.id && s.status === 'Active');
  }, [db, params.sessionId, creator]);

  const myLive = useMemo(() => {
    if (!db) return undefined;
    if (params.liveId) return db.liveStreams.find((l) => l.id === params.liveId);
    return db.liveStreams.find((l) => l.hostId === creator?.id && l.status === 'Live') || db.liveStreams[0];
  }, [db, params.liveId, creator]);

  const myGroup = useMemo(() => {
    if (!db) return undefined;
    if (params.groupId) return db.groupRooms.find((g) => g.id === params.groupId);
    return db.groupRooms.find((g) => g.hostId === creator?.id) || db.groupRooms[0];
  }, [db, params.groupId, creator]);

  const isLiveHostScreen = screenId === 'F18';
  const isGroupHostScreen = screenId === 'F27' || screenId === 'F28';
  const femaleLiveKit = useLiveKitRoom({
    enabled: (isLiveHostScreen && Boolean(myLive?.id)) || (isGroupHostScreen && Boolean(myGroup?.id)),
    roomName: isLiveHostScreen ? myLive?.id : isGroupHostScreen ? myGroup?.id : undefined,
    role: 'host',
    isVideo: isLiveHostScreen || screenId === 'F28',
    muted: micMuted,
    camOff,
    authToken: getPortalToken('female'),
  });

  const respondRequest = async (reqId: string, action: 'accept' | 'decline') => {
    try {
      const res = await api<{ request: any; session?: any; conversation?: any }>(`/api/requests/${reqId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      if (action === 'decline') {
        notify('Request declined safely (₹0 earned).', 'info');
        navigate('F08', { request: res.request });
        return;
      }
      notify('Session connected! Earnings counter started.', 'success');
      const svc = res.request.serviceType as string;
      if (svc.includes('video')) navigate('F13', { sessionId: res.session?.id });
      else if (svc.includes('audio')) navigate('F11', { sessionId: res.session?.id });
      else navigate('F09', { conversationId: res.conversation?.id, sessionId: res.session?.id });
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  // ============== F01 • Earning home dashboard ==============
  if (screenId === 'F01') {
    const breakdown = [
      {
        label: 'Chat',
        service: 'Chat',
        amount: creatorEarnings.chat,
        icon: MessageCircle,
        bg: 'from-[#FF2E93] to-[#E6007A]',
      },
      {
        label: 'Audio Call',
        service: 'Audio',
        amount: creatorEarnings.audio,
        icon: Phone,
        bg: 'from-[#FF4D8D] to-[#E6007A]',
      },
      {
        label: 'Video Call',
        service: 'Video',
        amount: creatorEarnings.video,
        icon: Video,
        bg: 'from-[#9B00D7] to-[#7200D7]',
      },
      {
        label: 'Live',
        service: 'Live',
        amount: creatorEarnings.live,
        icon: Radio,
        bg: 'from-[#A855F7] to-[#7200D7]',
      },
      {
        label: 'Groups',
        service: 'Group',
        amount: creatorEarnings.groups,
        icon: Users,
        bg: 'from-[#FF7A45] to-[#F97316]',
      },
      {
        label: 'Gifts',
        service: 'Gift',
        amount: creatorEarnings.gifts,
        icon: Gift,
        bg: 'from-[#FBBF24] to-[#F59E0B]',
      },
    ];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const todayDate = new Date();
    const weekDays = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(todayDate);
      d.setDate(todayDate.getDate() - (6 - idx));
      const label = dayNames[d.getDay()];
      const dayNum = String(d.getDate()).padStart(2, '0');
      const monthShort = d.toLocaleString('en-US', { month: 'short' });
      const dateMatch = `${dayNum} ${monthShort}`;
      const dayEntriesSum = creatorEarnings.entries
        .filter((e) =>
          idx === 6
            ? e.createdAt?.includes('Today') || e.createdAt?.includes(dateMatch)
            : e.createdAt?.includes(dateMatch)
        )
        .reduce((sum, e) => sum + (e.amountInr || 0), 0);
      const val = idx === 6 ? Math.max(creator?.todayEarnings ?? 0, dayEntriesSum) : dayEntriesSum;
      return { label, dateLabel: `${label}, ${dateMatch}`, amount: Math.round(val) };
    });
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="home" />}>
        <MobileHeader
          brandMode="female"
          onlineStatus={creator?.availabilityStatus || 'Online'}
          unreadCount={unreadNotifs}
          onStatusClick={() => navigate('F02')}
          onBellClick={() => navigate('F53')}
        />
        <div className="px-3.5 pt-1 pb-6 space-y-3.5">
          {/* Greeting + Creator Portrait */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-[#301050] leading-snug">
                Good Morning,
              </div>
              <h2 className="font-display font-extrabold text-[28px] text-[#301050] leading-tight flex items-center gap-1.5">
                <span>{creator?.displayName || 'Creator'}</span>
                <span className="text-2xl">🌸</span>
              </h2>
              <p className="text-[11.5px] text-[#5E4E70] font-medium mt-0.5">
                Keep connecting, chatting &amp; earning!
              </p>
            </div>
            <div className="relative shrink-0">
              <div className="w-[86px] h-[86px] rounded-full p-[3px] bg-gradient-to-tr from-[#FF0F80] to-[#7200D7] shadow-[0_8px_24px_rgba(241,0,130,0.28)]">
                <img
                  src={creator?.avatarUrl || '/src/assets/images/profile_ananya_1797869167398.jpg'}
                  alt={creator?.displayName || 'Creator'}
                  className="w-full h-full rounded-full object-cover border-2 border-white"
                />
              </div>
              <span className="absolute -top-1 -left-2 drop-shadow-[0_4px_10px_rgba(241,0,130,0.45)]">
                <Heart className="w-6 h-6 fill-[#FF4DA6] text-[#FF4DA6] -rotate-12" />
              </span>
              <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-br from-[#FF1B8D] to-[#C60098] border-2 border-white shadow-md flex items-center justify-center">
                <Crown className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              </span>
            </div>
          </div>

          {/* Go Online / Availability Quick Bar */}
          <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-[#301050]">
                {creator?.availability?.online ? 'You are Online' : 'You are Offline'}
              </div>
              <div className="text-[11px] text-[#6B5082] truncate">
                {creator?.availability?.online
                  ? 'Visible to users for calls, chats & live'
                  : 'Tap Go Online to start receiving calls & chats'}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!creator) return;
                const nextOnline = !creator.availability?.online;
                try {
                  await api('/api/users/availability', {
                    method: 'PATCH',
                    body: JSON.stringify({ online: nextOnline }),
                  });
                  notify(nextOnline ? 'You are now Online!' : 'You are now Offline', 'success');
                } catch (err: any) {
                  notify(err?.message || 'Unable to update online status', 'error');
                }
              }}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-extrabold shadow-sm transition cursor-pointer ${
                creator?.availability?.online
                  ? 'bg-[#DCFCE7] text-[#117349] border border-[#86EFAC]'
                  : 'jod-gradient text-white'
              }`}
            >
              {creator?.availability?.online ? '● Online' : 'Go Online'}
            </button>
          </div>

          {/* Explore Online Users Quick Card */}
          <button
            type="button"
            onClick={() => navigate('F03', { tab: 'explore' })}
            className="w-full text-left bg-gradient-to-r from-[#FFF0F8] via-[#F7ECFF] to-[#FFF0F8] border border-[#EBC6EC] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-xs hover:border-[#F10082] transition cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#7200D7] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Compass className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#301050]">Explore Online Users</div>
                <div className="text-[11px] text-[#6B5082] truncate">
                  Message online users speaking {(creator?.languages || []).join(', ') || 'your languages'}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-3 py-1 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#7200D7] text-white text-[11px] font-bold">
              Explore
            </span>
          </button>

          {/* Futuristic Holographic Available Earnings Card */}
          <div
            onClick={() => navigate('F39')}
            className="relative rounded-[26px] bg-gradient-to-br from-[#FF0F80] via-[#B800A8] to-[#4A0096] p-4 text-white shadow-[0_16px_36px_rgba(216,0,166,0.34),inset_0_1px_1px_rgba(255,255,255,0.45)] border border-white/30 overflow-hidden cursor-pointer group"
          >
            {/* Futuristic Plasma Glow & Holographic Sweep */}
            <div className="jod-holo-sweep" />
            <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#FF66D9]/25 blur-2xl pointer-events-none" />
            <div className="absolute -left-8 -bottom-8 w-32 h-32 rounded-full bg-[#7C3AED]/30 blur-2xl pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-white/95">
                  <Wallet className="w-4 h-4" />
                  <span>Available Earnings</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-[9.5px] font-extrabold tracking-wider text-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-pulse" />
                    LIVE
                  </span>
                </div>
                <div className="font-display font-extrabold text-[36px] tabular-nums leading-tight mt-1 drop-shadow-[0_4px_12px_rgba(0,0,0,0.2)]">
                  {formatInr(creator?.availableEarnings ?? 0)}
                </div>
              </div>
              <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 shadow-[0_10px_24px_rgba(0,0,0,0.28)] border border-white/35 jod-float-slow">
                <img
                  src="/assets/female-wallet-coins.jpg"
                  alt="Earnings wallet"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-2.5 mt-3.5">
              <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 px-3 py-2 flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-white" />
                </div>
                <div>
                  <div className="text-[10px] text-white/80 font-medium">Today</div>
                  <div className="font-display font-bold text-[13.5px] tabular-nums">
                    {formatInr(creator?.todayEarnings ?? 0)}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 px-3 py-2 flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <InfinityIcon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="text-[10px] text-white/80 font-medium">Lifetime</div>
                  <div className="font-display font-bold text-[13.5px] tabular-nums">
                    {formatInr(creator?.lifetimeEarnings ?? 0)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Earnings Breakdown */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="font-display font-extrabold text-[14.5px] text-[#301050] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#7200D7]" />
                <span>Earnings Breakdown</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('F33')}
                className="px-2.5 py-1 rounded-full bg-white/95 border border-[#EAD6EE] shadow-[0_2px_8px_rgba(48,16,80,0.05)] text-[11px] font-bold text-[#301050] flex items-center gap-1 cursor-pointer hover:border-[#F10082] transition"
              >
                <span>This Week : {formatInr(creatorEarnings.entries.reduce((sum, e) => sum + (e.amountInr || 0), 0))}</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#7200D7]" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {breakdown.map((b) => {
                const Icon = b.icon;
                return (
                  <div
                    key={b.label}
                    onClick={() => navigate('F34', { service: b.service })}
                    className="bg-white/95 border border-[#F3CBE7] rounded-2xl p-3 text-center shadow-[0_6px_18px_rgba(48,16,80,0.06)] cursor-pointer hover:border-[#F10082] transition"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${b.bg} text-white flex items-center justify-center mx-auto shadow-sm`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="text-[11px] font-semibold text-[#5E4E70] mt-2">{b.label}</div>
                    <div className="font-display font-extrabold text-[15px] text-[#5B0F8C] tabular-nums mt-0.5">
                      {formatInr(b.amount)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Weekly Earnings Chart (tap candles to compare daily earnings, no redirect) */}
          <div className="bg-white/95 border border-[#F0DDF4] rounded-3xl p-4 shadow-[0_8px_24px_rgba(48,16,80,0.06)]">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="font-display font-extrabold text-[14.5px] text-[#250842] flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[#F10082]" />
                <span>Weekly Earnings</span>
              </div>
              <span className="text-[11px] font-bold text-[#7200D7] bg-[#FCE5F4] px-2.5 py-0.5 rounded-full">
                Tap bar to view day
              </span>
            </div>
            <WeeklyBarChart
              labels={weekDays.map((d) => d.label)}
              values={weekDays.map((d) => d.amount)}
            />
          </div>
        </div>
      </MobileShell>
    );
  }

  // ============== F02 • Availability controls ==============
  if (screenId === 'F02') {
    const avail = creator?.availability || {
      online: true,
      acceptChat: true,
      audioCalls: true,
      videoCalls: true,
      randomMatching: false,
      groupRequests: true,
    };
    const updateAvail = async (patch: Partial<typeof avail>) => {
      try {
        await api('/api/users/availability', { method: 'PATCH', body: JSON.stringify(patch) });
      } catch (err: any) {
        notify(err.message, 'error');
      }
    };
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="home" />}>
        <MobileHeader
          brandMode="female"
          onlineStatus={creator?.availabilityStatus || 'Online'}
          onBellClick={() => navigate('F53')}
        />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Manage availability</h2>
            {creator?.verificationStatus !== 'Approved' && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs font-semibold text-amber-800">
                Your profile is {creator?.verificationStatus}. Only approved creators can go Online.
              </div>
            )}
            {(
              [
                ['online', 'Online status'],
                ['acceptChat', 'Accept chat'],
                ['audioCalls', 'Audio calls'],
                ['videoCalls', 'Video calls'],
                ['randomMatching', 'Random matching'],
                ['groupRequests', 'Group requests'],
              ] as const
            ).map(([k, label]) => (
              <div
                key={k}
                className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3.5 flex items-center justify-between"
              >
                <div>
                  <div className="font-display font-bold text-sm text-[#250842]">{label}</div>
                  <div className="text-xs text-[#6B5082]">{avail[k] ? 'On' : 'Off'}</div>
                </div>
                <ToggleSwitch checked={avail[k]} onChange={(v) => updateAvail({ [k]: v })} />
              </div>
            ))}
          </div>
          <PrimaryButton
            onClick={() => {
              notify('Availability preferences saved', 'success');
              navigate('F01');
            }}
          >
            Save availability
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== F03–F08 • Incoming Requests & Rejection ==============
  if (screenId === 'F03') {
    const targetScreenFor = (svc: string, isRandom: boolean) => {
      if (isRandom) return 'F07';
      if (svc.includes('video')) return 'F06';
      if (svc.includes('audio')) return 'F05';
      return 'F04';
    };
    const missedRequests = (db?.requests || []).filter(
      (r) => r.femaleId === creator?.id && (r.status === 'Timed out' || r.status === 'Cancelled')
    );
    const allRequestsWithMissed = [...pendingRequests, ...missedRequests];
    const callHistorySessions = (db?.sessions || []).filter(
      (s) => s.femaleId === creator?.id && (s.serviceType.includes('video') || s.serviceType.includes('audio'))
    );
    const myConvs = [...(db?.conversations || []).filter((c) => c.femaleId === creator?.id)].sort(
      (a, b) => (b.unreadFemale || 0) - (a.unreadFemale || 0)
    );
    const pendingChatRequests = pendingRequests.filter((r) => r.serviceType.includes('chat'));
    const unreadChatsCount = myConvs.reduce((sum, c) => sum + (c.unreadFemale || 0), 0);

    const videoReqCount = allRequestsWithMissed.filter((r) => r.serviceType.includes('video')).length;
    const audioReqCount = allRequestsWithMissed.filter((r) => r.serviceType.includes('audio')).length;
    const chatReqCount = allRequestsWithMissed.filter((r) => r.serviceType.includes('chat')).length;

    const visibleRequests = allRequestsWithMissed.filter((r) => {
      if (reqFilter === 'missed') return r.status === 'Timed out' || r.status === 'Cancelled';
      if (reqFilter === 'video') return r.serviceType.includes('video');
      if (reqFilter === 'audio') return r.serviceType.includes('audio');
      if (reqFilter === 'chat') return r.serviceType.includes('chat');
      return true;
    });

    const visibleCallHistory = callHistorySessions.filter((s) => {
      if (historyFilter === 'video') return s.serviceType.includes('video');
      if (historyFilter === 'audio') return s.serviceType.includes('audio');
      return true;
    });

    const autoPromptFor = (svcType: string, name: string) => {
      if (svcType.includes('video')) {
        return `Hey ${name}! 😊 It was lovely talking earlier — free to catch up on a video call?`;
      }
      if (svcType.includes('audio')) {
        return `Hi ${name}! ✨ Hope you're doing well — would you like to chat on an audio call again?`;
      }
      return `Hey ${name}! 😊 Hope your day is going great — let's catch up whenever you're free!`;
    };

    const creatorLangs = creator?.languages || [];
    const exploreUsers = (db?.users || []).filter((u) => {
      if (u.role !== 'male' || u.status !== 'Active') return false;
      if (u.availabilityStatus !== 'Online' || u.availability?.online === false) return false;
      if (creatorLangs.length === 0 || !languagesOverlap(u.languages, creatorLangs)) return false;
      if (exploreLang !== 'All' && !languagesOverlap(u.languages, [exploreLang])) return false;
      return true;
    });

    const sendExploreMsg = async (maleId: string, maleName: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      setSendingExploreId(maleId);
      try {
        await api('/api/female/explore/message', {
          method: 'POST',
          body: JSON.stringify({ maleId, text: clean }),
        });
        setExpandedExploreId(null);
        notify(`Message sent to ${maleName}!`, 'success');
      } catch (err: any) {
        notify(err?.message || 'Unable to send message', 'error');
      } finally {
        setSendingExploreId(null);
      }
    };

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="requests" />}>
        <MobileHeader
          brandMode="female"
          onlineStatus={creator?.availabilityStatus || 'Online'}
          unreadCount={unreadNotifs}
          onStatusClick={() => navigate('F02')}
          onBellClick={() => navigate('F53')}
        />
        <div className="pb-6 space-y-3">
          {/* Vibrant Creator Connect Hub Header */}
          <div
            className="relative overflow-hidden pt-2.5 pb-4 px-4 text-white bg-gradient-to-r from-[#FF0F80] via-[#C600A8] to-[#4A0096] shadow-[0_12px_28px_rgba(198,0,168,0.28)]"
            style={{ borderRadius: '0 0 28px 28px / 0 0 18px 18px' }}
          >
            <div className="jod-holo-sweep" />
            <div className="relative flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={creator?.avatarUrl || '/src/assets/images/profile_ananya_1797869167398.jpg'}
                  alt={creator?.displayName || 'Creator'}
                  className="w-12 h-12 rounded-full object-cover border-2 border-white/85 shrink-0 shadow-sm"
                />
                <div className="min-w-0">
                  <h2 className="font-display font-extrabold text-[18px] leading-tight text-white">
                    Connect &amp; History
                  </h2>
                  <p className="text-[11px] text-white/90 mt-0.5 truncate">
                    {allRequestsWithMissed.length} Requests • {myConvs.length + pendingChatRequests.length} Chats • {callHistorySessions.length} Calls
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('F02')}
                className="shrink-0 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 border border-white/40 text-[11px] font-bold text-white cursor-pointer"
              >
                Rates &amp; Mode
              </button>
            </div>
          </div>

          <div className="px-3.5 space-y-3">
            {/* Vibrant 4-Tab Segmented Dock: Requests | Chats | History | Explore */}
            <div className="grid grid-cols-4 gap-1 bg-gradient-to-r from-[#FFF0F8] via-[#F7ECFF] to-[#FFF0F8] border border-[#EBC6EC] p-1 rounded-[20px] shadow-[0_8px_20px_rgba(114,0,215,0.08)]">
              {(
                [
                  { id: 'requests' as const, label: 'Requests', count: allRequestsWithMissed.length, icon: Phone, badge: pendingRequests.length > 0 },
                  { id: 'chats' as const, label: 'Chats', count: myConvs.length + pendingChatRequests.length, icon: MessageCircle, badge: unreadChatsCount > 0 },
                  { id: 'history' as const, label: 'History', count: callHistorySessions.length, icon: History, badge: false },
                  { id: 'explore' as const, label: 'Explore', count: exploreUsers.length, icon: Compass, badge: false },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = connectTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setConnectTab(tab.id)}
                    className={`py-2 px-1 rounded-2xl text-[10.5px] font-extrabold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#FF0F80] via-[#C600A8] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(241,0,130,0.32)] scale-[1.01]'
                        : 'bg-white/75 text-[#4A1C70] hover:bg-white border border-transparent hover:border-[#EED9F0]'
                    }`}
                  >
                    <Icon className={`w-3 h-3 shrink-0 ${active ? 'text-white' : 'text-[#C600A8]'}`} />
                    <span>{tab.label}</span>
                    <span
                      className={`px-1 py-0.5 rounded-full text-[9px] font-extrabold tabular-nums shrink-0 ${
                        active
                          ? 'bg-white/25 text-white'
                          : tab.badge
                            ? 'bg-[#F10082] text-white'
                            : 'bg-[#F3E8FF] text-[#7200D7]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {!creator && (
              <div className="jod-gloss-card border border-[#F5C2E0] rounded-2xl p-4 text-center space-y-2.5">
                <div className="font-display font-bold text-sm text-[#250842]">Sign in to view requests &amp; history</div>
                <PrimaryButton onClick={() => switchPortal('onboarding', 'O04')}>
                  Sign in as Female Creator
                </PrimaryButton>
              </div>
            )}

            {/* TAB 1: ALL REQUESTS (Video, Audio, Chat & Missed Calls) */}
            {connectTab === 'requests' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    { id: 'all' as const, label: `All (${allRequestsWithMissed.length})`, icon: SlidersHorizontal, activeBg: 'from-[#FF0F80] to-[#7200D7]', idleCls: 'bg-[#FFF5FA] border-[#F4C8E3] text-[#7200D7]' },
                    { id: 'video' as const, label: `Video (${videoReqCount})`, icon: Video, activeBg: 'from-[#EC4899] to-[#BE185D]', idleCls: 'bg-[#FDF2F8] border-[#FBCFE8] text-[#BE185D]' },
                    { id: 'audio' as const, label: `Audio (${audioReqCount})`, icon: Phone, activeBg: 'from-[#8B5CF6] to-[#6D28D9]', idleCls: 'bg-[#F5F3FF] border-[#DDD6FE] text-[#6D28D9]' },
                    { id: 'chat' as const, label: `Chat (${chatReqCount})`, icon: MessageCircle, activeBg: 'from-[#10B981] to-[#047857]', idleCls: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]' },
                    { id: 'missed' as const, label: `Missed (${missedRequests.length})`, icon: Bell, activeBg: 'from-[#F43F5E] to-[#BE123C]', idleCls: 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]' },
                  ].map((chip) => {
                    const Icon = chip.icon;
                    const active = reqFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setReqFilter(chip.id)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                          active
                            ? `bg-gradient-to-r ${chip.activeBg} text-white border-transparent shadow-sm`
                            : chip.idleCls
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>

                {visibleRequests.map((r) => {
                  const caller = db?.users.find((u) => u.id === r.maleId);
                  const isMissed = r.status === 'Timed out' || r.status === 'Cancelled';
                  const isVideo = r.serviceType.includes('video');
                  const isAudio = r.serviceType.includes('audio');
                  const SvcIcon = isVideo ? Video : isAudio ? Phone : MessageCircle;
                  const svcLabel = isVideo ? 'Video Call' : isAudio ? 'Audio Call' : 'Chat';
                  const isNotified =
                    notifiedReqIds.includes(r.id) ||
                    Boolean((r as { notifiedAvailableAt?: string }).notifiedAvailableAt);
                  return (
                    <div
                      key={r.id}
                      onClick={() => {
                        if (!isMissed) navigate(targetScreenFor(r.serviceType, r.isRandom), { requestId: r.id });
                      }}
                      className={`bg-white/95 rounded-3xl p-3 shadow-[0_6px_18px_rgba(48,16,80,0.06)] flex items-center justify-between gap-2 transition border ${
                        isMissed
                          ? 'border-[#FECDD3] bg-gradient-to-r from-white to-[#FFF7F9]'
                          : 'border-[#F3CBE7] cursor-pointer hover:border-[#F10082]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={caller?.avatarUrl || '/src/assets/images/profile_male_onboarding.jpg'}
                            alt={r.maleName}
                            className="w-12 h-12 rounded-full object-cover border-2 border-[#FCE5F4]"
                          />
                          <span
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                              isMissed ? 'bg-rose-500' : 'bg-[#15994E]'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-[13.5px] text-[#301050] truncate">
                            {r.maleName}{caller?.age ? `, ${caller.age}` : ''}
                          </div>
                          <div className="text-[11px] flex items-center gap-1.5 truncate mt-0.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isVideo
                                  ? 'bg-[#FDF2F8] text-[#BE185D]'
                                  : isAudio
                                    ? 'bg-[#F5F3FF] text-[#6D28D9]'
                                    : 'bg-[#ECFDF5] text-[#047857]'
                              }`}
                            >
                              <SvcIcon className="w-2.5 h-2.5" />
                              <span>{svcLabel}</span>
                            </span>
                            {isMissed ? (
                              <span className="text-[10.5px] font-bold text-rose-600">Missed ({r.status})</span>
                            ) : (
                              <span className="font-bold text-[#301050]">₹{r.femaleRupeesPerMin}/min</span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#765C89] mt-0.5">
                            {caller?.city || 'India'} • {r.createdAt}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isMissed ? (
                          isNotified ? (
                            <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              <span>Notified</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={notifyingReqId === r.id}
                              onClick={async (e) => {
                                e.stopPropagation();
                                setNotifyingReqId(r.id);
                                try {
                                  await api('/api/users/notify-available', {
                                    method: 'POST',
                                    body: JSON.stringify({ targetUserId: r.maleId, requestId: r.id }),
                                  });
                                  setNotifiedReqIds((prev) => (prev.includes(r.id) ? prev : [...prev, r.id]));
                                  notify(`Notified ${r.maleName} that you are available now`, 'success');
                                } catch (err: any) {
                                  notify(err?.message || 'Unable to send notification', 'error');
                                } finally {
                                  setNotifyingReqId(null);
                                }
                              }}
                              className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#9B00D7] text-white text-[11px] font-bold shadow-sm cursor-pointer disabled:opacity-60 flex items-center gap-1"
                            >
                              <Bell className="w-3 h-3" />
                              <span>{notifyingReqId === r.id ? 'Sending…' : 'Notify Available'}</span>
                            </button>
                          )
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                  const res = await api(`/api/requests/${r.id}/respond`, {
                                    method: 'POST',
                                    body: JSON.stringify({ action: 'accept' }),
                                  });
                                  notify('Request accepted', 'success');
                                  const targetScreen = r.serviceType.includes('chat')
                                    ? 'F09'
                                    : r.serviceType.includes('video')
                                      ? 'F13'
                                      : 'F11';
                                  navigate(targetScreen, {
                                    requestId: r.id,
                                    sessionId: res.session?.id,
                                    conversationId: res.conversation?.id,
                                  });
                                } catch (err: any) {
                                  notify(err?.message || 'Unable to accept request', 'error');
                                }
                              }}
                              className="px-3.5 py-2 rounded-full bg-gradient-to-r from-[#22C55E] to-[#15994E] text-white text-[11px] font-extrabold shadow-sm cursor-pointer"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                  await api(`/api/requests/${r.id}/respond`, {
                                    method: 'POST',
                                    body: JSON.stringify({ action: 'decline' }),
                                  });
                                  notify('Request declined', 'info');
                                } catch (err: any) {
                                  notify(err?.message || 'Unable to decline request', 'error');
                                }
                              }}
                              className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center cursor-pointer"
                              aria-label="Reject"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}

                {visibleRequests.length === 0 && (
                  <div className="bg-white/95 border border-[#EED9F0] rounded-2xl p-6 text-center space-y-2">
                    <div className="font-display font-bold text-sm text-[#301050]">No requests in this filter</div>
                    <p className="text-xs text-[#765C89]">
                      Incoming Video, Audio, Chat requests and Missed calls will appear here.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CHATS (Pending Chat Requests + All Previous & Active Chats) */}
            {connectTab === 'chats' && (
              <div className="space-y-2.5">
                {pendingChatRequests.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#047857] px-1">
                      New Chat Requests ({pendingChatRequests.length})
                    </div>
                    {pendingChatRequests.map((r) => {
                      const caller = db?.users.find((u) => u.id === r.maleId);
                      return (
                        <div
                          key={r.id}
                          className="bg-gradient-to-r from-[#ECFDF5] to-white border border-[#A7F3D0] rounded-[20px] p-3 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={caller?.avatarUrl || '/src/assets/images/profile_male_onboarding.jpg'}
                              alt={r.maleName}
                              className="w-10 h-10 rounded-full object-cover border border-[#A7F3D0] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-display font-bold text-sm text-[#250842] truncate">{r.maleName}</div>
                              <div className="text-[11px] text-[#047857] font-semibold">
                                Chat Request • ₹{r.femaleRupeesPerMin}/min • {r.createdAt}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await api(`/api/requests/${r.id}/respond`, {
                                  method: 'POST',
                                  body: JSON.stringify({ action: 'accept' }),
                                });
                                navigate('F09', { requestId: r.id, conversationId: res.conversation?.id });
                              } catch (err: any) {
                                notify(err?.message || 'Unable to accept chat', 'error');
                              }
                            }}
                            className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#10B981] to-[#047857] text-white text-[11px] font-bold shadow-xs cursor-pointer shrink-0"
                          >
                            Accept Chat
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2">
                  {myConvs.length > 0 && (
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7200D7] px-1">
                      All Conversations ({myConvs.length})
                    </div>
                  )}
                  {myConvs.map((conv) => {
                    const sender = db?.users.find((u) => u.id === conv.maleId);
                    const senderName = sender?.displayName || 'User';
                    const unread = conv.unreadFemale || 0;
                    return (
                      <div
                        key={conv.id}
                        onClick={() => {
                          if (unread > 0) {
                            void api(`/api/chats/${conv.id}/read`, { method: 'POST' }).catch(() => {});
                          }
                          navigate('F09', { conversationId: conv.id });
                        }}
                        className={`bg-white/95 rounded-[20px] p-3 border shadow-[0_6px_18px_rgba(48,16,80,0.05)] flex items-center justify-between gap-2.5 cursor-pointer transition hover:border-[#F10082] ${
                          unread > 0 ? 'border-[#F10082] ring-1 ring-[#F10082]/20' : 'border-[#F1D5EA]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative shrink-0">
                            {sender?.avatarUrl ? (
                              <img
                                src={sender.avatarUrl}
                                alt={senderName}
                                className="w-11 h-11 rounded-full object-cover border border-[#EED9F0]"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#7200D7] text-white font-display font-bold text-base flex items-center justify-center">
                                {senderName[0]}
                              </div>
                            )}
                            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#15994E] border-2 border-white" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display font-bold text-sm text-[#250842] truncate">
                                {senderName}
                              </span>
                              {unread > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F10082] text-white text-[10px] font-extrabold shrink-0">
                                  {unread} new
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#6B5082] truncate mt-0.5">
                              {conv.lastMessage || 'Tap to view conversation'}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-[10px] text-[#765C89]">{conv.lastMessageAt}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate('F09', {
                                  conversationId: conv.id,
                                  prefillMessage: autoPromptFor('chat', senderName),
                                });
                              }}
                              className="px-2.5 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-[10px] font-bold cursor-pointer"
                            >
                              Say Hi
                            </button>
                            <span className="px-3 py-1 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#9B00D7] text-white text-[11px] font-bold">
                              Open
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {myConvs.length === 0 && pendingChatRequests.length === 0 && (
                  <div className="bg-white/95 border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#765C89]">
                    No chat requests or conversations yet.
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: VIDEO & AUDIO CALL HISTORY (with auto-generated reconnect message) */}
            {connectTab === 'history' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    { id: 'all' as const, label: `All Calls (${callHistorySessions.length})`, icon: History, activeBg: 'from-[#FF0F80] to-[#7200D7]', idleCls: 'bg-[#FFF5FA] border-[#F4C8E3] text-[#7200D7]' },
                    { id: 'video' as const, label: `Video (${callHistorySessions.filter((s) => s.serviceType.includes('video')).length})`, icon: Video, activeBg: 'from-[#EC4899] to-[#BE185D]', idleCls: 'bg-[#FDF2F8] border-[#FBCFE8] text-[#BE185D]' },
                    { id: 'audio' as const, label: `Audio (${callHistorySessions.filter((s) => s.serviceType.includes('audio')).length})`, icon: Phone, activeBg: 'from-[#8B5CF6] to-[#6D28D9]', idleCls: 'bg-[#F5F3FF] border-[#DDD6FE] text-[#6D28D9]' },
                  ].map((chip) => {
                    const Icon = chip.icon;
                    const active = historyFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setHistoryFilter(chip.id)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-all border ${
                          active
                            ? `bg-gradient-to-r ${chip.activeBg} text-white border-transparent shadow-sm`
                            : chip.idleCls
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>

                {visibleCallHistory.map((c) => {
                  const caller = db?.users.find((u) => u.id === c.maleId);
                  const callerName = c.maleName || caller?.displayName || 'User';
                  const isVideo = c.serviceType.includes('video');
                  const SvcIcon = isVideo ? Video : Phone;
                  const svcLabel = isVideo ? 'Video Call' : 'Audio Call';
                  const conv = myConvs.find((cv) => cv.maleId === c.maleId);
                  const suggestedMsg = autoPromptFor(c.serviceType, callerName);
                  return (
                    <div
                      key={c.id}
                      className="bg-white/95 border border-[#EED9F0] rounded-2xl p-3 space-y-2 shadow-[0_6px_16px_rgba(48,16,80,0.05)]"
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              isVideo ? 'bg-[#FDF2F8] text-[#BE185D]' : 'bg-[#F5F3FF] text-[#6D28D9]'
                            }`}
                          >
                            <SvcIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#301050] truncate">
                              {callerName}
                            </div>
                            <div className="text-[11px] text-[#6B5082] truncate">
                              {svcLabel} • {formatDuration(c.durationSeconds)} • {c.startedAt}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-display font-extrabold text-sm text-[#117349] tabular-nums">
                            +₹{Math.round(c.femaleEarningsInr)}
                          </div>
                          <div className="text-[10px] font-semibold text-[#765C89]">{c.status}</div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#F4E6F7] flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#6B5082] italic truncate flex-1">
                          &ldquo;{suggestedMsg}&rdquo;
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (conv) {
                              navigate('F09', {
                                conversationId: conv.id,
                                maleId: c.maleId,
                                prefillMessage: suggestedMsg,
                              });
                            } else {
                              notify(`Ready to message ${callerName}: "${suggestedMsg}"`, 'info');
                              navigate('F09', {
                                maleId: c.maleId,
                                prefillMessage: suggestedMsg,
                              });
                            }
                          }}
                          className="shrink-0 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#7200D7] text-white text-[11px] font-bold shadow-xs cursor-pointer flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Message Again</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {visibleCallHistory.length === 0 && (
                  <div className="bg-white/95 border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#765C89]">
                    No video or audio call history yet.
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: EXPLORE ONLINE USERS IN YOUR LANGUAGES */}
            {connectTab === 'explore' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {['All', ...creatorLangs].map((lang) => {
                    const active = exploreLang === lang;
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          setExploreLang(lang);
                          setExploreLimit(50);
                        }}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 cursor-pointer transition-all border ${
                          active
                            ? 'bg-gradient-to-r from-[#FF0F80] to-[#7200D7] text-white border-transparent shadow-sm'
                            : 'bg-[#FFF5FA] border-[#F4C8E3] text-[#7200D7]'
                        }`}
                      >
                        {lang === 'All' ? `All My Languages (${exploreUsers.length})` : lang}
                      </button>
                    );
                  })}
                </div>

                {exploreUsers.slice(0, exploreLimit).map((u) => {
                  const isExpanded = expandedExploreId === u.id;
                  const isSending = sendingExploreId === u.id;
                  const presets = [
                    `Hey ${u.displayName}! 😊 Hope your day is going well — up for a friendly chat?`,
                    `Hi ${u.displayName}! ✨ Would you like to connect for a relaxing audio call?`,
                    `Hey ${u.displayName}! 🌸 Free for a quick video call to say hi?`,
                  ];
                  const selectedMsg = selectedExploreMsg[u.id] || presets[0];
                  return (
                    <div
                      key={u.id}
                      className={`bg-white/95 border rounded-3xl p-3.5 shadow-[0_6px_18px_rgba(48,16,80,0.06)] transition ${
                        isExpanded ? 'border-[#F10082] ring-1 ring-[#F10082]/20 space-y-3' : 'border-[#EED9F0] hover:border-[#F10082]/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedExploreId(isExpanded ? null : u.id)}
                        className="w-full flex items-center justify-between gap-2.5 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative shrink-0">
                            <img
                              src={u.avatarUrl || '/src/assets/images/profile_male_onboarding.jpg'}
                              alt={u.displayName}
                              className="w-12 h-12 rounded-full object-cover border-2 border-[#FCE5F4]"
                            />
                            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#15994E] border-2 border-white" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#301050] truncate">
                              {u.displayName}{u.age ? `, ${u.age}` : ''}
                            </div>
                            <div className="text-[11px] text-[#6B5082] truncate">
                              {u.city || 'India'} • {(u.languages || []).join(', ')}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#117349] text-[10px] font-extrabold">
                          ● Online
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="pt-2 border-t border-[#F4E6F7] space-y-2.5">
                          <div className="text-[11px] font-bold text-[#7200D7]">
                            Select a message to send to {u.displayName}:
                          </div>
                          <div className="flex flex-col gap-1.5">
                            {presets.map((preset) => {
                              const isChosen = selectedMsg === preset;
                              return (
                                <button
                                  key={preset}
                                  type="button"
                                  disabled={isSending}
                                  onClick={() =>
                                    setSelectedExploreMsg((prev) => ({ ...prev, [u.id]: preset }))
                                  }
                                  className={`w-full text-left px-3 py-2 rounded-2xl border text-[11px] font-semibold cursor-pointer transition ${
                                    isChosen
                                      ? 'bg-gradient-to-r from-[#FF0F80] to-[#7200D7] text-white border-transparent shadow-sm'
                                      : 'bg-[#FFF5FA] hover:bg-[#FCE5F4] border-[#F2C6E3] text-[#5B188A]'
                                  }`}
                                >
                                  {preset}
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              disabled={isSending || !selectedMsg}
                              onClick={() => void sendExploreMsg(u.id, u.displayName, selectedMsg)}
                              className="px-5 py-2 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#7200D7] text-white text-xs font-extrabold shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{isSending ? 'Sending...' : 'Send'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {exploreUsers.length > exploreLimit && (
                  <div className="pt-1 flex flex-col items-center gap-1.5">
                    <div className="text-[11px] font-semibold text-[#6B5082]">
                      Showing {Math.min(exploreLimit, exploreUsers.length)} of {exploreUsers.length} online profiles
                    </div>
                    <button
                      type="button"
                      onClick={() => setExploreLimit((n) => n + 20)}
                      className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#7200D7] text-white text-xs font-extrabold shadow-sm cursor-pointer hover:opacity-95 transition"
                    >
                      View More (+{Math.min(20, exploreUsers.length - exploreLimit)})
                    </button>
                  </div>
                )}

                {exploreUsers.length === 0 && (
                  <div className="bg-white/95 border border-[#EED9F0] rounded-2xl p-6 text-center space-y-1.5">
                    <div className="font-display font-bold text-sm text-[#301050]">No online users in this language right now</div>
                    <p className="text-xs text-[#765C89]">
                      Online male users speaking {exploreLang === 'All' ? creatorLangs.join(', ') || 'your languages' : exploreLang} will appear here automatically.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F04' || screenId === 'F05' || screenId === 'F06' || screenId === 'F07') {
    const req =
      db?.requests.find((r) => r.id === params.requestId) ||
      pendingRequests.find((r) =>
        screenId === 'F07'
          ? r.isRandom
          : screenId === 'F06'
          ? r.serviceType.includes('video')
          : screenId === 'F05'
          ? r.serviceType.includes('audio')
          : r.serviceType.includes('chat')
      ) ||
      pendingRequests[0];

    const chatRateInr = db?.serviceRates.find((r) => r.id === 'private_chat')?.femaleRupeesPerMin ?? 2;
    const audioRateInr = db?.serviceRates.find((r) => r.id === 'audio_call')?.femaleRupeesPerMin ?? 4;
    const videoRateInr = db?.serviceRates.find((r) => r.id === 'video_call')?.femaleRupeesPerMin ?? 8;
    const randRateInr = db?.serviceRates.find((r) => r.id === 'random_audio')?.femaleRupeesPerMin ?? audioRateInr;
    const headerMap = {
      F04: { title: 'Incoming chat request', heading: `${req?.maleName || 'User'} wants to chat`, accept: 'Accept chat', type: 'Private chat', rate: `₹${chatRateInr}/min` },
      F05: { title: 'Incoming audio request', heading: `${req?.maleName || 'User'} is calling`, accept: 'Accept call', type: 'Audio call', rate: `₹${audioRateInr}/min` },
      F06: { title: 'Incoming video request', heading: `${req?.maleName || 'User'} wants video`, accept: 'Accept video call', type: 'Video call', rate: `₹${videoRateInr}/min` },
      F07: { title: 'Random request', heading: 'New random connection', accept: 'Accept request', type: 'Random audio', rate: `₹${randRateInr}/min` },
    }[screenId];

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="requests" />}>
        <MobileHeader title={headerMap.title} />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">{headerMap.heading}</h2>
            <div className="w-24 h-24 rounded-full bg-[#FCE5F4] text-[#7200D7] font-display font-bold text-2xl flex items-center justify-center mx-auto my-2">
              {(req?.maleName || 'R')[0]}
            </div>
            <div className="text-center font-bold text-sm text-[#301050]">Request details</div>
            {screenId === 'F07' && <KeyValueRow label="Caller" value={req?.maleName || 'Karan'} />}
            <KeyValueRow label="Type" value={req ? req.serviceType.replace('_', ' ') : headerMap.type} />
            <KeyValueRow
              label="Earning"
              value={req ? `₹${req.femaleRupeesPerMin}/min` : headerMap.rate}
            />
            {screenId === 'F04' && <KeyValueRow label="Billing" value="Connected eligible time" />}
            {screenId !== 'F07' && <KeyValueRow label="Caller" value="Verified adult" />}
            {screenId === 'F06' && <KeyValueRow label="Camera" value="Off until accepted" highlight />}
            {(screenId === 'F05' || screenId === 'F07') && (
              <KeyValueRow label="Status" value={req?.status || 'Waiting for response'} />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <OutlineButton
              onClick={() => (req ? respondRequest(req.id, 'decline') : navigate('F08'))}
            >
              Decline / Cancel
            </OutlineButton>
            <PrimaryButton
              onClick={() =>
                req
                  ? respondRequest(req.id, 'accept')
                  : navigate(screenId === 'F06' ? 'F13' : screenId === 'F04' ? 'F09' : 'F11')
              }
            >
              {headerMap.accept}
            </PrimaryButton>
          </div>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F08') {
    const req = params.request;
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="requests" />}>
        <MobileHeader title="Request rejected" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">Request declined</h2>
            <StatusCircle variant="danger" />
            <div className="space-y-3">
              <CardRow title="Caller" subtitle={req?.maleName || 'User'} showChevron={false} />
              <CardRow
                title="Type"
                subtitle={req?.serviceType?.replace('_', ' ') || 'Video'}
                showChevron={false}
              />
              <CardRow title="Earning" subtitle="₹0" showChevron={false} />
              <CardRow title="Status" subtitle="Declined safely" showChevron={false} />
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('F03')}>Back to requests</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== F09–F15 • Female Chat, Audio, Video & Summaries ==============
  if (screenId === 'F09') {
    const conv =
      db?.conversations.find((c) => c.id === params.conversationId) ||
      (params.maleId ? db?.conversations.find((c) => c.femaleId === creator?.id && c.maleId === params.maleId) : undefined) ||
      db?.conversations.find((c) => c.femaleId === creator?.id);
    const partner = db?.users.find((u) => u.id === conv?.maleId);
    const msgs = (db?.messages || []).filter((m) => m.conversationId === conv?.id);
    const chatEarn = db?.serviceRates.find((r) => r.id === 'private_chat')?.femaleRupeesPerMin ?? 2;

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="requests" />}>
        <MobileHeader
          title="Female private chat"
          rightSlot={
            <button
              type="button"
              onClick={async () => {
                if (conv?.activeSessionId) {
                  try {
                    await api(`/api/sessions/${conv.activeSessionId}/end`, { method: 'POST' });
                  } catch {
                    // ignore if already ended
                  }
                }
                navigate('F10', { sessionId: conv?.activeSessionId });
              }}
              className="text-xs font-bold text-[#F10082] cursor-pointer"
            >
              End chat
            </button>
          }
        />
        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#301050] mb-2">
              {partner?.displayName || 'User'} • Active chat
            </h2>
            <div className="bg-white border border-[#EED9F0] rounded-2xl p-3 flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#FCE5F4] text-[#7200D7] font-bold text-sm flex items-center justify-center">
                  {(partner?.displayName || 'R')[0]}
                </div>
                <div>
                  <div className="font-bold text-xs text-[#301050]">Active conversation</div>
                  <div className="text-[11px] text-[#765C89]">Admin-set rate applies</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('F11')}
                  className="p-2 rounded-full bg-[#FCE5F4] text-[#F10082] cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('F13')}
                  className="p-2 rounded-full bg-[#FCE5F4] text-[#7200D7] cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {msgs.map((m) => {
                const isMine = m.senderId === creator?.id;
                return (
                  <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm ${
                        isMine
                          ? 'bg-[#FCE5F4] text-[#301050] rounded-br-sm'
                          : 'bg-white border border-[#EED9F0] text-[#301050] rounded-bl-sm'
                      }`}
                    >
                      <div>{m.text}</div>
                      <div className="text-[10px] text-[#765C89] mt-1 text-right">{m.createdAt}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold">
              Rate: ₹{chatEarn}/min
            </span>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                if (conv) {
                  await api(`/api/chats/${conv.id}/messages`, {
                    method: 'POST',
                    body: JSON.stringify({ text: chatText }),
                  });
                } else if (params.maleId) {
                  const res = await api<{ conversation: { id: string } }>('/api/female/explore/message', {
                    method: 'POST',
                    body: JSON.stringify({ maleId: params.maleId, text: chatText }),
                  });
                  navigate('F09', { conversationId: res.conversation.id, maleId: params.maleId });
                }
                setChatText('');
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-white border border-[#EED9F0] rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-[#F10082]"
              />
              <button
                type="submit"
                className="w-12 h-12 rounded-2xl jod-gradient text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F10' || screenId === 'F12' || screenId === 'F14') {
    const ses =
      db?.sessions.find((s) => s.id === params.sessionId) ||
      db?.sessions.find((s) => s.femaleId === creator?.id);
    const meta = {
      F10: { header: 'Chat session summary', heading: 'Chat completed', rate: '₹2/min' },
      F12: { header: 'Audio earnings summary', heading: 'Audio call completed', rate: '₹4/min' },
      F14: { header: 'Video earnings summary', heading: 'Video call completed', rate: '₹8/min' },
    }[screenId];
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="requests" />}>
        <MobileHeader title={meta.header} />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">{meta.heading}</h2>
            <KeyValueRow label="User" value={ses?.maleName || 'User'} />
            <KeyValueRow
              label={screenId === 'F10' ? 'Billable duration' : 'Duration'}
              value={formatDuration(ses?.durationSeconds ?? 0)}
            />
            <KeyValueRow
              label="Rate"
              value={ses ? `₹${ses.femaleRupeesPerMin}/min` : meta.rate}
            />
            <KeyValueRow
              label={screenId === 'F10' ? 'Gross earnings' : 'Earning'}
              value={`₹${(ses?.femaleEarningsInr ?? 0).toFixed(2)}`}
            />
            {(ses?.durationSeconds ?? 0) > 0 && (ses?.durationSeconds ?? 0) < 30 && (ses?.femaleEarningsInr ?? 0) === 0 && (
              <div className="rounded-xl bg-[#FFF5FC] border border-[#EED9F0] px-3 py-2 text-[11px] font-semibold text-[#6B5082]">
                Under 30 seconds — no payout rule applied (₹0.00).
              </div>
            )}
            <KeyValueRow label="Status" value={ses?.status === 'Settled' ? 'Settled' : 'Pending settlement'} highlight />
          </div>
          <PrimaryButton onClick={() => navigate('F33')}>View earnings</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F11' || screenId === 'F13') {
    const isVideo = screenId === 'F13';
    const ses = activeSession;
    const rate = ses?.femaleRupeesPerMin ?? (isVideo ? 8 : 4);
    return (
      <MobileShell dark>
        <div className="relative flex-1 flex flex-col justify-between items-center p-5 text-center">
          <div className="pt-2 flex flex-col items-center gap-1">
            <h2 className="font-display font-bold text-xl text-white">
              {ses?.maleName || (isVideo ? 'Rahul' : 'Arjun')}
            </h2>
            <div className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-bold text-white tabular-nums">
              {formatDuration(ses?.durationSeconds || 0)} • ₹{(ses?.femaleEarningsInr || 0).toFixed(2)}
            </div>
          </div>

          {isVideo ? (
            <div
              className={
                isCallFullscreen
                  ? 'fixed inset-0 z-50 bg-[#1A0630] overflow-hidden'
                  : 'relative w-full flex-1 my-4 rounded-3xl overflow-hidden bg-[#230D41]/80 border border-white/15 min-h-[380px]'
              }
            >
              {/* Remote video (full when !swapVideoView, PiP when swapVideoView) */}
              <video
                ref={femaleRtc.remoteVideoRef}
                autoPlay
                playsInline
                muted
                onClick={() => swapVideoView && setSwapVideoView(false)}
                className={
                  swapVideoView
                    ? `absolute top-3 right-3 w-22 h-32 rounded-2xl object-cover border-2 border-white/40 shadow-xl z-20 cursor-pointer ${femaleRtc.hasRemoteVideo ? 'block' : 'hidden'}`
                    : `absolute inset-0 w-full h-full object-cover z-0 ${femaleRtc.hasRemoteVideo ? 'block' : 'hidden'}`
                }
              />
              {!femaleRtc.hasRemoteVideo && (
                <div
                  onClick={() => swapVideoView && setSwapVideoView(false)}
                  className={
                    swapVideoView
                      ? 'absolute top-3 right-3 w-22 h-32 rounded-2xl bg-[#230D41] border-2 border-white/40 shadow-xl z-20 flex flex-col items-center justify-center p-2 cursor-pointer'
                      : 'absolute inset-0 p-6 flex flex-col items-center justify-center z-0'
                  }
                >
                  <div className={`${swapVideoView ? 'w-12 h-12 text-base' : 'w-24 h-24 text-2xl'} rounded-full bg-[#FCE5F4] text-[#7200D7] font-display font-bold flex items-center justify-center`}>
                    {(ses?.maleName || 'R')[0]}
                  </div>
                  {!swapVideoView && (
                    <div className="text-sm font-semibold text-white mt-4">
                      {ses?.maleName || 'Caller'} • {camOff ? 'Camera off' : femaleRtc.connState === 'connected' ? 'Live HD' : 'Connecting video...'}
                    </div>
                  )}
                </div>
              )}

              {/* Local video (PiP when !swapVideoView, full when swapVideoView) */}
              <video
                ref={femaleRtc.localVideoRef}
                autoPlay
                playsInline
                muted
                onClick={() => !swapVideoView && setSwapVideoView(true)}
                className={
                  (swapVideoView
                    ? `absolute inset-0 w-full h-full object-cover z-0 ${camOff ? 'hidden' : 'block'}`
                    : `absolute top-3 right-3 w-22 h-32 rounded-2xl object-cover border-2 border-white/40 shadow-xl z-20 cursor-pointer ${camOff ? 'hidden' : 'block'}`)
                }
              />
              {camOff && (
                <div
                  onClick={() => !swapVideoView && setSwapVideoView(true)}
                  className={
                    swapVideoView
                      ? 'absolute inset-0 z-0 bg-[#230D41] flex items-center justify-center'
                      : 'absolute top-3 right-3 w-22 h-32 rounded-2xl overflow-hidden border-2 border-white/40 bg-[#230D41] flex items-center justify-center shadow-xl z-20 cursor-pointer'
                  }
                >
                  {creator?.avatarUrl ? (
                    <img src={creator.avatarUrl} alt={creator.displayName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-[#FCE5F4] text-[#7200D7] font-bold flex items-center justify-center">
                      {(creator?.displayName || 'C')[0]}
                    </span>
                  )}
                </div>
              )}

              {/* Top-left Swap & Fullscreen controls */}
              <div className="absolute top-3 left-3 z-30 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSwapVideoView((v) => !v)}
                  className="px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/25 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer hover:bg-black/70"
                  title="Swap camera view"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{swapVideoView ? 'Opponent Full' : 'My Cam Full'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsCallFullscreen((v) => !v)}
                  className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer hover:bg-black/70"
                  title={isCallFullscreen ? 'Exit full screen' : 'Full screen'}
                >
                  {isCallFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          ) : (
            <div className="my-8">
              <div className="w-28 h-28 rounded-full bg-[#FCE5F4] text-[#7200D7] font-display font-bold text-3xl flex items-center justify-center mx-auto shadow-xl">
                {(ses?.maleName || 'A')[0]}
              </div>
              <div className="text-xs text-white/75 mt-5">
                {micMuted ? 'Mic muted' : 'Mic on'} • Private recording disabled
              </div>
            </div>
          )}

          <div className="w-full space-y-3 pb-4">
            <div className="flex justify-center gap-4">
              <button
                type="button"
                onClick={() => setMicMuted(!micMuted)}
                className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              {!isVideo && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !speakerOn;
                    setSpeakerOn(next);
                    notify(next ? 'Speaker on' : 'Speaker off (earpiece)', 'info');
                  }}
                  className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition ${
                    speakerOn ? 'bg-white text-[#7200D7] shadow-md' : 'bg-white/15 text-white'
                  }`}
                  title={speakerOn ? 'Speaker on' : 'Speaker off'}
                  aria-label={speakerOn ? 'Turn speaker off' : 'Turn speaker on'}
                >
                  {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </button>
              )}
              {isVideo && (
                <button
                  type="button"
                  onClick={() => setCamOff(!camOff)}
                  className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                  title={camOff ? 'Turn camera on' : 'Turn camera off'}
                >
                  {camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>
              )}
              {isVideo && (
                <button
                  type="button"
                  onClick={() => void femaleRtc.switchCamera()}
                  className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                  title="Switch front/back camera"
                  aria-label="Switch camera"
                >
                  <RotateCw className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCallGifts(true)}
                className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                title="Received gifts"
              >
                <Gift className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (ses) {
                    await api(`/api/sessions/${ses.id}/end`, { method: 'POST' });
                    navigate(isVideo ? 'F14' : 'F12', { sessionId: ses.id });
                  } else {
                    navigate(isVideo ? 'F14' : 'F12');
                  }
                }}
                className="w-12 h-12 rounded-full bg-[#F10082] flex items-center justify-center cursor-pointer shadow-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => navigate('F01')}
                className="text-xs font-semibold text-white/80 underline cursor-pointer"
              >
                Minimize call
              </button>
              <span className="text-white/40">•</span>
              <button
                type="button"
                onClick={() => void enterPictureInPicture()}
                className="text-xs font-semibold text-white/80 underline cursor-pointer inline-flex items-center gap-1"
              >
                <PictureInPicture2 className="w-3.5 h-3.5" />
                <span>Pop-out</span>
              </button>
              <span className="text-white/40">•</span>
              <span className="text-sm font-bold text-white">End call</span>
            </div>
          </div>
          <InCallGiftOverlay
            open={showCallGifts}
            onClose={() => setShowCallGifts(false)}
            mode="received"
          />
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F15') {
    const calls = (db?.sessions || []).filter((s) => s.femaleId === creator?.id);
    const missedCalls = (db?.requests || []).filter(
      (r) => r.femaleId === creator?.id && (r.status === 'Timed out' || r.status === 'Cancelled')
    );
    const filteredCalls = calls.filter((c) => {
      if (historyFilter === 'missed') return false;
      if (historyFilter === 'video') return c.serviceType.includes('video');
      if (historyFilter === 'audio') return c.serviceType.includes('audio');
      if (historyFilter === 'chat') return c.serviceType.includes('chat');
      return true;
    });
    const showMissed = historyFilter === 'all' || historyFilter === 'missed';

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="requests" />}>
        <MobileHeader title="Call & chat history" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Communication history</h2>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                [
                  ['all', `All (${calls.length + missedCalls.length})`],
                  ['video', 'Video'],
                  ['audio', 'Audio'],
                  ['chat', 'Chats'],
                  ['missed', `Missed (${missedCalls.length})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setHistoryFilter(id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                    historyFilter === id ? 'jod-gradient text-white' : 'bg-white border border-[#EED9F0] text-[#5E4E70]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {showMissed &&
              missedCalls.map((r) => {
                const isNotified =
                  notifiedReqIds.includes(r.id) ||
                  Boolean((r as { notifiedAvailableAt?: string }).notifiedAvailableAt);
                return (
                  <div
                    key={r.id}
                    className="jod-gloss-card border border-[#F3D1E6] rounded-2xl p-3.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#301050] truncate">{r.maleName}</div>
                      <div className="text-xs text-[#9D174D] font-semibold">
                        Missed ({r.status}) • {r.serviceType.includes('video') ? 'Video' : r.serviceType.includes('audio') ? 'Audio' : 'Chat'}
                      </div>
                    </div>
                    {isNotified ? (
                      <span className="shrink-0 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Notified
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={notifyingReqId === r.id}
                        onClick={async () => {
                          setNotifyingReqId(r.id);
                          try {
                            await api('/api/users/notify-available', {
                              method: 'POST',
                              body: JSON.stringify({ targetUserId: r.maleId, requestId: r.id }),
                            });
                            setNotifiedReqIds((prev) => (prev.includes(r.id) ? prev : [...prev, r.id]));
                            notify(`Notified ${r.maleName} that you are available now`, 'success');
                          } catch (err: any) {
                            notify(err?.message || 'Unable to send notification', 'error');
                          } finally {
                            setNotifyingReqId(null);
                          }
                        }}
                        className="shrink-0 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#9B00D7] text-white text-[11px] font-bold shadow cursor-pointer disabled:opacity-60"
                      >
                        {notifyingReqId === r.id ? 'Sending…' : 'Notify Available'}
                      </button>
                    )}
                  </div>
                );
              })}
            {filteredCalls.map((c) => (
              <CardRow
                key={c.id}
                title={c.maleName}
                subtitle={
                  c.status === 'Declined'
                    ? 'Declined • ₹0'
                    : `${c.serviceType.includes('video') ? 'Video' : c.serviceType.includes('audio') ? 'Audio' : 'Chat'} • ${Math.max(
                        1,
                        Math.round(c.durationSeconds / 60)
                      )} min • ₹${Math.round(c.femaleEarningsInr)}`
                }
                icon={c.maleName[0]}
                onClick={() => navigate(c.serviceType.includes('video') ? 'F14' : 'F12', { sessionId: c.id })}
              />
            ))}
            {filteredCalls.length === 0 && (!showMissed || missedCalls.length === 0) && (
              <div className="bg-white/95 border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#765C89]">
                No {historyFilter === 'all' ? '' : `${historyFilter} `}history yet.
              </div>
            )}
          </div>
          <PrimaryButton onClick={() => navigate('F03')}>Back to Requests</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== F16–F23 • Live Host Hub & Broadcast ==============
  if (screenId === 'F16') {
    const liveRooms = (db?.liveStreams || []).slice(0, 6);
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader
          brandMode="female"
          onlineStatus={creator?.availabilityStatus || 'Online'}
          unreadCount={unreadNotifs}
          onStatusClick={() => navigate('F02')}
          onBellClick={() => navigate('F53')}
        />
        <div className="pb-6 space-y-3.5">
          {/* Curvy Full-Bleed Live Host Hero */}
          <div
            className="relative overflow-hidden pt-3 pb-5 px-4 text-white bg-gradient-to-r from-[#FF0F80] via-[#C600A8] to-[#4A0096] shadow-[0_14px_32px_rgba(198,0,168,0.32)] flex items-center justify-between gap-2"
            style={{ borderRadius: '0 0 34px 34px / 0 0 22px 22px' }}
          >
            <div className="jod-holo-sweep" />
            <div className="absolute -top-6 left-1/3 w-48 h-16 rounded-full bg-white/15 blur-xl pointer-events-none" />
            <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-[#38BDF8]/20 blur-2xl pointer-events-none" />
            <div className="relative shrink-0 -ml-1">
              <div className="w-[84px] h-[84px] rounded-full p-[2.5px] bg-gradient-to-br from-white/95 to-[#FF8CE0] shadow-lg">
                <img
                  src={creator?.avatarUrl || '/src/assets/images/profile_ananya_1797869167398.jpg'}
                  alt={creator?.displayName || 'Creator'}
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>
            <div className="min-w-0 flex-1 text-center relative z-10">
              <div className="flex items-center justify-center gap-1">
                <Crown className="w-5 h-5 fill-[#FFD646] text-[#F59E0B] -rotate-12 -mt-2" />
                <h2 className="font-display font-extrabold text-[22px] leading-tight text-white drop-shadow-xs">
                  Live Host
                </h2>
              </div>
              <p className="text-[11px] text-white/95 font-medium mt-0.5">Go Live • Connect • Interact</p>
              <button
                type="button"
                onClick={() => navigate('F17')}
                className="mt-2 inline-flex items-center gap-1.5 px-6 py-1.5 rounded-full bg-gradient-to-r from-[#FF2E93] to-[#E6007A] border border-white/45 text-white font-extrabold text-[12.5px] shadow-[0_6px_18px_rgba(241,0,130,0.48)] cursor-pointer hover:brightness-105 active:scale-[0.98] transition"
              >
                <Radio className="w-4 h-4" />
                <span>Go Live</span>
              </button>
            </div>
            <div className="flex flex-col items-center gap-1.5 shrink-0 relative z-10">
              <Heart className="w-6 h-6 fill-[#FF4DA6] text-[#FF4DA6] drop-shadow-[0_0_10px_rgba(255,77,166,0.95)] jod-float-slow" />
              <button
                type="button"
                onClick={() => navigate('F17')}
                className="relative w-11 h-11 rounded-full bg-white/15 border-2 border-white/80 flex items-center justify-center shadow-[0_0_20px_rgba(255,100,220,0.85)] cursor-pointer"
                aria-label="Start live"
              >
                <span className="absolute -inset-1.5 rounded-full border border-white/40 animate-ping" />
                <Play className="w-4.5 h-4.5 fill-white text-white ml-0.5" />
              </button>
            </div>
          </div>

          <div className="px-3.5 space-y-3.5">
          {/* 3 Quick Action Cards */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('F24')}
              className="jod-gloss-card border border-[#F3CBE7] rounded-[20px] p-3 text-center shadow-[0_6px_18px_rgba(48,16,80,0.06)] cursor-pointer hover:border-[#F10082] transition"
            >
              <div className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-[#9B00D7] to-[#7200D7] text-white flex items-center justify-center mx-auto shadow-sm">
                <Video className="w-5 h-5 fill-white" />
              </div>
              <div className="font-display font-bold text-[12px] text-[#250842] mt-2">Live Room</div>
            </button>
            <button
              type="button"
              onClick={() => navigate('F19')}
              className="jod-gloss-card border border-[#F3CBE7] rounded-[20px] p-3 text-center shadow-[0_6px_18px_rgba(48,16,80,0.06)] cursor-pointer hover:border-[#F10082] transition"
            >
              <div className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-[#FF8C32] to-[#F59E0B] text-white flex items-center justify-center mx-auto shadow-sm">
                <Users className="w-5 h-5" />
              </div>
              <div className="font-display font-bold text-[12px] text-[#250842] mt-2">My Fans</div>
            </button>
            <button
              type="button"
              onClick={() => navigate('F23')}
              className="jod-gloss-card border border-[#F3CBE7] rounded-[20px] p-3 text-center shadow-[0_6px_18px_rgba(48,16,80,0.06)] cursor-pointer hover:border-[#F10082] transition flex flex-col items-center justify-center"
            >
              <Crown className="w-10 h-10 fill-[#FFD646] text-[#F59E0B] drop-shadow-[0_4px_8px_rgba(245,158,11,0.3)]" />
              <div className="font-display font-bold text-[12px] text-[#250842] mt-2">Leader Board</div>
            </button>
          </div>

          {/* Live Rooms 3x2 Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="font-display font-extrabold text-[15.5px] text-[#250842] flex items-center gap-1.5">
                <Radio className="w-4.5 h-4.5 text-[#F10082]" />
                <span>Live Rooms</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('F24')}
                className="text-xs font-bold text-[#5B0F8C] flex items-center gap-0.5 cursor-pointer"
              >
                <span>See All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {liveRooms.map((live) => (
                <div
                  key={live.id}
                  onClick={() => navigate(live.status === 'Live' ? 'F18' : 'F22', { liveId: live.id })}
                  className="rounded-[18px] p-[2.5px] bg-white border border-[#F3D8EC] shadow-[0_6px_16px_rgba(48,16,80,0.1)] cursor-pointer group"
                >
                  <div className="relative rounded-[15px] overflow-hidden aspect-[3/3.65] bg-[#301050]">
                    <img
                      src={live.hostAvatar || creator?.avatarUrl || '/assets/jod-logo-stacked.png'}
                      alt={live.hostName}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                    <span
                      className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-white text-[9px] font-extrabold flex items-center gap-1 shadow-xs ${
                        live.status === 'Live' ? 'bg-[#F10082]' : 'bg-black/65'
                      }`}
                    >
                      {live.status === 'Live' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      {live.status === 'Live' ? 'LIVE' : 'ENDED'}
                    </span>
                    <div className="absolute bottom-2 left-2 right-2 text-white">
                      <div className="font-bold text-xs flex items-center gap-1 truncate">
                        <span>{live.hostName}</span>
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      </div>
                      <div className="text-[10px] text-white/95 font-semibold flex items-center gap-1 mt-0.5">
                        <Eye className="w-3 h-3" />
                        {live.viewerCount >= 1000
                          ? `${(live.viewerCount / 1000).toFixed(1)}K`
                          : live.viewerCount}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F17') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Create live stream" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <h2 className="font-display font-bold text-xl text-[#301050]">Set up your stream</h2>
            <FormInput label="Live title" value={liveTitle} onChange={(e) => setLiveTitle(e.target.value)} />
            <FormInput label="Description" value={liveDesc} onChange={(e) => setLiveDesc(e.target.value)} />
            <SelectInput
              label="Language"
              value={liveLang}
              onChange={(e) => setLiveLang(e.target.value)}
              options={['Telugu', 'English', 'Hindi', 'Tamil']}
            />
            <SelectInput
              label="Audience"
              value={liveAudience}
              onChange={(e) => setLiveAudience(e.target.value as 'Public' | 'Followers')}
              options={['Public', 'Followers']}
            />
            <KeyValueRow label="Mic & camera" value="Permissions ready ✓" highlight />
            {creator && creator.verificationStatus !== 'Approved' && (
              <div className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                Your creator profile is currently <strong>{creator.verificationStatus}</strong>. Admin approval is required before hosting live streams.
              </div>
            )}
          </div>
          <PrimaryButton
            onClick={async () => {
              if (creator && creator.verificationStatus !== 'Approved') {
                notify('Only approved female creators can host live streams.', 'error');
                return;
              }
              try {
                const res = await api<{ live: any }>('/api/live', {
                  method: 'POST',
                  body: JSON.stringify({
                    title: liveTitle,
                    description: liveDesc,
                    language: liveLang,
                    audience: liveAudience,
                  }),
                });
                notify('You are now LIVE!', 'success');
                navigate('F18', { liveId: res.live.id });
              } catch (err: any) {
                notify(err?.message || 'Unable to start live stream.', 'error');
              }
            }}
          >
            Start live
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F18') {
    const live = myLive;
    if (live && live.status !== 'Live') {
      return (
        <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
          <MobileHeader title="Live stream ended" />
          <div className="p-5 flex-1 flex flex-col justify-center items-center text-center gap-4">
            <h2 className="font-display font-bold text-xl text-[#301050]">This broadcast has ended</h2>
            <p className="text-xs text-[#6B5082]">
              Ended streams cannot be resumed. View its saved summary or start a new broadcast.
            </p>
            <div className="flex gap-2">
              <PrimaryButton onClick={() => navigate('F22', { liveId: live.id })}>View summary</PrimaryButton>
              <PrimaryButton onClick={() => navigate('F17')}>Start new live</PrimaryButton>
            </div>
          </div>
        </MobileShell>
      );
    }
    const comments = (live?.comments || []).slice(-50);
    const viewers = live?.viewers || [];
    return (
      <MobileShell dark>
        <div className="relative flex-1 h-full w-full overflow-hidden bg-[#120422] text-white select-none">
          <div ref={femaleLiveKit.audioContainerRef} className="hidden" />

          {/* Full-bleed Live Camera Background (fixed to screen, zero scroll) */}
          <video
            ref={femaleLiveKit.localVideoRef}
            autoPlay
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover ${femaleLiveKit.connected && !camOff ? 'block' : 'hidden'}`}
          />
          {(!femaleLiveKit.connected || camOff) && (
            <img
              src={live?.hostAvatar || creator?.avatarUrl || '/assets/jod-logo-stacked.png'}
              alt="Live broadcast"
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          {/* Top & Bottom subtle legibility gradients */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 via-black/30 to-transparent z-10" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-10" />

          {/* Top Floating HUD */}
          <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 bg-black/45 backdrop-blur-md border border-white/20 rounded-full pl-1.5 pr-3 py-1 min-w-0">
              {creator?.avatarUrl ? (
                <img
                  src={creator.avatarUrl}
                  alt={creator.displayName}
                  className="w-8 h-8 rounded-full object-cover border border-white/60 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#7200D7] flex items-center justify-center font-bold text-xs shrink-0">
                  {(creator?.displayName || 'L')[0]}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate leading-tight">
                  {creator?.displayName || 'Live Host'}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-white/85 tabular-nums">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-[#F10082] text-white font-extrabold text-[9px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    LIVE
                  </span>
                  <span>{formatDuration(live?.durationSeconds || 0)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setLiveDrawer((d) => (d === 'viewers' ? 'none' : 'viewers'))}
                className="px-2.5 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-black/65"
                title="Viewers"
              >
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                <span className="tabular-nums">{live?.viewerCount ?? 1}</span>
              </button>
              <button
                type="button"
                onClick={() => void femaleLiveKit.switchCamera()}
                className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center cursor-pointer hover:bg-black/65"
                title="Flip front/back camera"
                aria-label="Flip camera"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (live) {
                    await api(`/api/live/${live.id}/moderate`, {
                      method: 'POST',
                      body: JSON.stringify({ action: 'end' }),
                    });
                  }
                  navigate('F22', { liveId: live?.id });
                }}
                className="w-8 h-8 rounded-full bg-[#F10082] flex items-center justify-center cursor-pointer shadow-lg"
                title="End stream"
                aria-label="End stream"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Floating Live Comments + Controls */}
          <div className="absolute bottom-3 inset-x-3 z-20 flex flex-col gap-2.5">
            {/* Scrollable Vertical Live Chat & Gift Feed */}
            <div className="max-h-40 overflow-y-auto flex flex-col items-start gap-1.5 pr-2">
              {live?.commentsMuted && (
                <div className="px-2.5 py-1 rounded-full bg-amber-500/30 border border-amber-300/40 text-[10px] font-semibold text-amber-100">
                  Comments are muted
                </div>
              )}
              {comments.length === 0 ? (
                <div className="px-3 py-1.5 rounded-2xl bg-black/35 backdrop-blur-sm text-[11px] text-white/80">
                  Stream is live! Viewers &amp; gifts will appear here.
                </div>
              ) : (
                comments.map((c) => {
                  const isGiftMsg = c.text.includes('sent you');
                  return (
                    <div
                      key={c.id}
                      className={`max-w-[88%] px-3 py-1.5 rounded-2xl backdrop-blur-sm text-[11.5px] leading-snug ${
                        isGiftMsg
                          ? 'bg-gradient-to-r from-[#FF0F80]/85 to-[#9B00D7]/85 border border-pink-300/50 text-white font-semibold shadow-md'
                          : 'bg-black/45 text-white/95'
                      }`}
                    >
                      <span className={`font-bold mr-1.5 ${isGiftMsg ? 'text-amber-200' : 'text-pink-300'}`}>
                        {c.userName}
                      </span>
                      <span>{c.text}</span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Glass Action Bar */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLiveDrawer((d) => (d === 'viewers' ? 'none' : 'viewers'))}
                  className="h-10 px-3 rounded-full bg-black/50 backdrop-blur-md border border-white/20 flex items-center gap-1.5 text-xs font-bold cursor-pointer hover:bg-black/70"
                >
                  <Users className="w-4 h-4 text-sky-300" />
                  <span>Viewers</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLiveDrawer((d) => (d === 'settings' ? 'none' : 'settings'))}
                  className="h-10 px-3 rounded-full bg-black/50 backdrop-blur-md border border-white/20 flex items-center gap-1.5 text-xs font-bold cursor-pointer hover:bg-black/70"
                >
                  <SlidersHorizontal className="w-4 h-4 text-purple-300" />
                  <span>Settings</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setLiveDrawer((d) => (d === 'gifts' ? 'none' : 'gifts'))}
                className="h-10 px-3.5 rounded-full bg-gradient-to-r from-[#FF0F80]/90 to-[#9B00D7]/90 backdrop-blur-md border border-white/30 flex items-center gap-1.5 text-xs font-extrabold shadow-lg cursor-pointer"
              >
                <Gift className="w-4 h-4" />
                <span className="tabular-nums">
                  ₹{((live?.viewingEarningsInr ?? 0) + (live?.giftEarningsInr ?? 0)).toFixed(2)}
                </span>
              </button>
            </div>
          </div>

          {/* Transparent In-Live Viewers & Moderation Drawer */}
          {liveDrawer === 'viewers' && (
            <div
              className="absolute inset-0 z-30 bg-black/40 backdrop-blur-[2px] flex flex-col justify-end"
              onClick={() => setLiveDrawer('none')}
            >
              <div
                className="rounded-t-3xl bg-[#1A0533]/85 backdrop-blur-xl border-t border-white/25 p-4 space-y-3 max-h-[65%] flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-display font-bold text-sm">Live Viewers ({live?.viewerCount ?? 1})</div>
                    <div className="text-[11px] text-white/75">Manage audience without ending your stream</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLiveDrawer('none')}
                    className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="overflow-y-auto space-y-2 pr-1">
                  {viewers.length === 0 ? (
                    <div className="text-xs text-white/70 py-4 text-center">
                      No viewers have joined yet.
                    </div>
                  ) : (
                    viewers.map((v) => (
                      <div
                        key={v.userId}
                        className="rounded-2xl bg-white/10 border border-white/15 px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{v.name}</div>
                          <div className="text-[10px] text-white/70">{v.blocked ? 'Muted / Blocked' : v.activity || 'Active'}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!live) return;
                              await api(`/api/live/${live.id}/moderate`, {
                                method: 'POST',
                                body: JSON.stringify({ action: 'muteUser', targetUserId: v.userId }),
                              });
                              notify(`${v.name} muted`, 'info');
                            }}
                            className="px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-bold cursor-pointer"
                          >
                            Mute
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!live) return;
                              await api(`/api/live/${live.id}/moderate`, {
                                method: 'POST',
                                body: JSON.stringify({ action: 'kick', targetUserId: v.userId }),
                              });
                              notify(`${v.name} removed`, 'info');
                            }}
                            className="px-2.5 py-1 rounded-full bg-rose-500/80 text-[10px] font-bold cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Transparent In-Live Stream Settings Drawer */}
          {liveDrawer === 'settings' && (
            <div
              className="absolute inset-0 z-30 bg-black/40 backdrop-blur-[2px] flex flex-col justify-end"
              onClick={() => setLiveDrawer('none')}
            >
              <div
                className="rounded-t-3xl bg-[#1A0533]/85 backdrop-blur-xl border-t border-white/25 p-4 space-y-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <div className="font-display font-bold text-sm">Live Stream Settings</div>
                  <button
                    type="button"
                    onClick={() => setLiveDrawer('none')}
                    className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMicMuted((v) => !v)}
                    className="rounded-2xl bg-white/10 border border-white/15 p-3 flex items-center gap-2.5 text-left cursor-pointer hover:bg-white/15"
                  >
                    {micMuted ? <MicOff className="w-4 h-4 text-rose-400" /> : <Mic className="w-4 h-4 text-emerald-400" />}
                    <div>
                      <div className="text-xs font-bold">{micMuted ? 'Mic Muted' : 'Mic On'}</div>
                      <div className="text-[10px] text-white/70">Tap to toggle</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCamOff((v) => !v)}
                    className="rounded-2xl bg-white/10 border border-white/15 p-3 flex items-center gap-2.5 text-left cursor-pointer hover:bg-white/15"
                  >
                    {camOff ? <VideoOff className="w-4 h-4 text-rose-400" /> : <Video className="w-4 h-4 text-emerald-400" />}
                    <div>
                      <div className="text-xs font-bold">{camOff ? 'Camera Off' : 'Camera On'}</div>
                      <div className="text-[10px] text-white/70">Tap to toggle</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void femaleLiveKit.switchCamera()}
                    className="rounded-2xl bg-white/10 border border-white/15 p-3 flex items-center gap-2.5 text-left cursor-pointer hover:bg-white/15"
                  >
                    <RotateCw className="w-4 h-4 text-sky-300" />
                    <div>
                      <div className="text-xs font-bold">Flip Camera</div>
                      <div className="text-[10px] text-white/70">
                        {femaleLiveKit.facingMode === 'user' ? 'Front' : 'Back'} active
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!live) return;
                      await api(`/api/live/${live.id}/moderate`, {
                        method: 'POST',
                        body: JSON.stringify({ action: 'muteComments' }),
                      });
                      notify(live.commentsMuted ? 'Comments unmuted' : 'Comments muted', 'info');
                    }}
                    className="rounded-2xl bg-white/10 border border-white/15 p-3 flex items-center gap-2.5 text-left cursor-pointer hover:bg-white/15"
                  >
                    <MessageCircle className="w-4 h-4 text-pink-300" />
                    <div>
                      <div className="text-xs font-bold">
                        {live?.commentsMuted ? 'Unmute Chat' : 'Mute Chat'}
                      </div>
                      <div className="text-[10px] text-white/70">Viewer comments</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Transparent In-Live Received Gifts Drawer */}
          <InCallGiftOverlay
            open={liveDrawer === 'gifts'}
            onClose={() => setLiveDrawer('none')}
            mode="received"
          />
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F19') {
    const live = myLive;
    const followers = (db?.users || []).filter(
      (u) => u.role === 'male' && creator?.id && (u.favourites || []).includes(creator.id)
    );
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="My Fans & Followers" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-r from-[#FF0F80] via-[#C600A8] to-[#5B00A8] p-4 text-white shadow-[0_12px_28px_rgba(198,0,168,0.28)] flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white/85">Your Followers</div>
                <div className="font-display font-extrabold text-3xl tabular-nums mt-0.5">{followers.length}</div>
                <div className="text-[11px] text-white/85 mt-0.5">
                  Fans get notified when you go Live or Online
                </div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display font-bold text-base text-[#301050]">
                People following you ({followers.length})
              </h2>
              {followers.length === 0 ? (
                <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-5 text-center text-xs text-[#765C89]">
                  No followers yet. When a male user follows your profile, they will appear here.
                </div>
              ) : (
                followers.map((fan) => (
                  <div
                    key={fan.id}
                    className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {fan.avatarUrl ? (
                        <img
                          src={fan.avatarUrl}
                          alt={fan.displayName}
                          className="w-11 h-11 rounded-full object-cover border border-[#EED9F0] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#7200D7] text-white font-display font-bold text-base flex items-center justify-center shrink-0">
                          {(fan.displayName || 'F')[0]}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-[#250842] truncate">
                          {fan.displayName}
                        </div>
                        <div className="text-[11px] text-[#7200D7] font-semibold">
                          Started following you{fan.city ? ` • ${fan.city}` : ''}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-[10px] font-extrabold shrink-0">
                      Follower
                    </span>
                  </div>
                ))
              )}
            </div>

            {(live?.viewers || []).length > 0 && (
              <div className="space-y-2.5">
                <h2 className="font-display font-bold text-base text-[#301050]">Manage live viewers</h2>
                {(live?.viewers || []).map((v) => (
                  <CardRow
                    key={v.userId}
                    title={v.name}
                    subtitle={`${v.activity} • ${v.minutes} min`}
                    icon={v.name[0]}
                    onClick={() => navigate('F20', { liveId: live?.id, viewerUserId: v.userId })}
                  />
                ))}
              </div>
            )}
          </div>
          {live?.status === 'Live' && (
            <PrimaryButton onClick={() => navigate('F18', { liveId: live.id })}>
              Back to Live Stream
            </PrimaryButton>
          )}
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F20') {
    const live = myLive;
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Live moderation" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Host safety controls</h2>
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <div className="font-display font-bold text-sm text-[#250842]">Mute comments</div>
                <div className="text-xs text-[#6B5082]">{live?.commentsMuted ? 'On' : 'Off'}</div>
              </div>
              <ToggleSwitch
                checked={Boolean(live?.commentsMuted)}
                onChange={async () => {
                  if (live) {
                    await api(`/api/live/${live.id}/moderate`, {
                      method: 'POST',
                      body: JSON.stringify({ action: 'toggle-mute-comments' }),
                    });
                  }
                }}
              />
            </div>
            <CardRow
              title="Remove viewer"
              subtitle="Select"
              icon={<Check className="w-4 h-4" />}
              onClick={async () => {
                if (live && live.viewers[0]) {
                  await api(`/api/live/${live.id}/moderate`, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'remove-viewer', viewerUserId: live.viewers[0].userId }),
                  });
                  notify('Viewer removed from live stream', 'info');
                }
              }}
            />
            <CardRow
              title="Block viewer"
              subtitle="Select"
              icon={<Check className="w-4 h-4" />}
              onClick={() => navigate('F59')}
            />
            <CardRow
              title="Report comment"
              subtitle="Review"
              icon={<Check className="w-4 h-4" />}
              onClick={() => navigate('F61')}
            />
            <CardRow
              title="End stream"
              subtitle="Available"
              icon={<Check className="w-4 h-4" />}
              onClick={async () => {
                if (live) {
                  await api(`/api/live/${live.id}/moderate`, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'end' }),
                  });
                }
                navigate('F22', { liveId: live?.id });
              }}
            />
          </div>
          <PrimaryButton onClick={() => navigate('F18', { liveId: live?.id })}>Done</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F21') {
    const latestGift = (db?.giftTransactions || []).find((g) => g.receiverId === creator?.id);
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Live gift received" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">New gift received!</h2>
            <StatusCircle variant="success" />
            <div className="space-y-3">
              <CardRow title="From" subtitle={latestGift?.senderName || 'User'} showChevron={false} />
              <CardRow title="Gift" subtitle={latestGift?.giftName || 'Diamond'} showChevron={false} />
              <CardRow title="Gift value" subtitle={`${latestGift?.coins || 100} coins`} showChevron={false} />
              <CardRow title="Estimated earnings" subtitle={`₹${latestGift?.creatorRupees || 40}`} showChevron={false} />
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('F18', params)}>Continue live</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F22') {
    const live = (db?.liveStreams || []).find((l) => l.id === params.liveId) || myLive;
    const viewingInr = Math.round((live?.viewingEarningsInr ?? 0) * 100) / 100;
    const giftInr = Math.round((live?.giftEarningsInr ?? 0) * 100) / 100;
    const total = Math.round((viewingInr + giftInr) * 100) / 100;
    const viewersList = live?.viewers || [];
    const chatHistory = live?.comments || [];
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Live stream summary" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">
              {live?.title || 'Live session completed'}
            </h2>
            <KeyValueRow label="Duration" value={formatDuration(live?.durationSeconds ?? 0)} />
            <KeyValueRow label="Unique viewers" value={live?.uniqueViewers ?? 0} />
            <KeyValueRow label="Gifts" value={`${live?.giftsCoins ?? 0} coins`} />
            <KeyValueRow label="Viewing earnings" value={`₹${viewingInr.toFixed(2)}`} />
            <KeyValueRow label="Gift earnings" value={`₹${giftInr.toFixed(2)}`} />
            <KeyValueRow label="Total earned" value={`₹${total.toFixed(2)}`} highlight />

            {viewersList.length > 0 && (
              <div className="bg-white/95 border border-[#EED9F0] rounded-2xl p-3 space-y-1.5">
                <div className="text-xs font-bold text-[#301050]">Viewers Joined ({viewersList.length})</div>
                {viewersList.map((v) => (
                  <div key={v.userId} className="flex items-center justify-between text-xs text-[#6B5082]">
                    <span className="font-semibold text-[#250842]">{v.name}</span>
                    <span>{v.minutes} min</span>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white/95 border border-[#EED9F0] rounded-2xl p-3 space-y-1.5">
              <div className="text-xs font-bold text-[#301050]">Live Chat &amp; Gift History ({chatHistory.length})</div>
              {chatHistory.length === 0 ? (
                <div className="text-xs text-[#765C89]">No chat messages in this broadcast.</div>
              ) : (
                <div className="max-h-40 overflow-y-auto space-y-1.5">
                  {chatHistory.map((c) => (
                    <div key={c.id} className="text-xs text-[#301050]">
                      <span className="font-bold text-[#7200D7] mr-1">{c.userName}:</span>
                      <span>{c.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('F33')}>View earnings</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F23') {
    const lives = (db?.liveStreams || []).filter((l) => l.hostId === creator?.id);
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Live history" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Past broadcasts</h2>
            {lives.map((l) => (
              <CardRow
                key={l.id}
                title={l.title}
                subtitle={`${Math.max(1, Math.round(l.durationSeconds / 60))} min • ₹${l.viewingEarningsInr + l.giftEarningsInr}`}
                icon={<Radio className="w-4 h-4" />}
                onClick={() => navigate('F22', { liveId: l.id })}
              />
            ))}
          </div>
          <PrimaryButton onClick={() => navigate('F33')}>View analytics</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== F24–F32 • Group Host Rooms ==============
  if (screenId === 'F24') {
    const rooms = (db?.groupRooms || []).filter(
      (r) => !creator || r.hostId === creator.id || r.participants.some((p) => p.userId === creator.id)
    );
    const activeRooms = rooms.filter((r) => r.status === 'Active');
    const endedRooms = rooms.filter((r) => r.status !== 'Active');
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Group host dashboard" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#FAF1FC] border border-[#EED9F0] p-3 flex items-center justify-between gap-2">
              <div className="text-xs text-[#4A0D7A]">
                <span className="font-bold">Group Room vs Live Stream:</span> Host multi-member rooms here, or switch to solo Live Stream.
              </div>
              <button
                type="button"
                onClick={() => navigate('F17')}
                className="shrink-0 px-3 py-1.5 rounded-full bg-white border border-[#EED9F0] text-[#7200D7] text-[11px] font-bold cursor-pointer"
              >
                Go Live
              </button>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display font-bold text-lg text-[#301050]">Active group rooms</h2>
              {activeRooms.length === 0 ? (
                <div className="bg-white/80 border border-[#EED9F0] rounded-2xl p-4 text-xs text-[#765C89] text-center">
                  No active group rooms. Create one below!
                </div>
              ) : (
                activeRooms.map((r) => (
                  <CardRow
                    key={r.id}
                    title={r.name}
                    subtitle={`${r.roomType} • ${r.participants.length}/${r.capacity} members • ₹${Math.round(r.roomIncomeInr)}`}
                    icon={
                      <div className="w-full h-full jod-gradient text-white flex items-center justify-center">
                        <Users className="w-5 h-5" />
                      </div>
                    }
                    badge="Manage"
                    showChevron={false}
                    onClick={() => navigate(r.roomType === 'Video' ? 'F28' : 'F27', { groupId: r.id })}
                  />
                ))
              )}
            </div>

            {endedRooms.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="font-display font-bold text-sm text-[#765C89]">Ended rooms</h3>
                {endedRooms.slice(0, 5).map((r) => (
                  <CardRow
                    key={r.id}
                    title={r.name}
                    subtitle={`${r.roomType} • ${r.participants.length}/${r.capacity} • ₹${Math.round(r.roomIncomeInr)}`}
                    icon={<Users className="w-4 h-4" />}
                    badge="Ended"
                    showChevron={false}
                    onClick={() => navigate('F32', { groupId: r.id })}
                  />
                ))}
              </div>
            )}
          </div>
          <PrimaryButton onClick={() => navigate('F25')}>Create group room</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F25') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Create group room" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Create your room</h2>
            <FormInput label="Room name" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
            <FormInput label="Description" value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} />
            <SelectInput
              label="Room type"
              value={groupType}
              onChange={(e) => setGroupType(e.target.value as 'Audio' | 'Video')}
              options={['Audio', 'Video']}
            />
            <SelectInput
              label="Language"
              value={groupLang}
              onChange={(e) => setGroupLang(e.target.value)}
              options={['Telugu', 'English', 'Hindi']}
            />
            <FormInput label="Participants" value={groupCap} onChange={(e) => setGroupCap(e.target.value)} />
            <SelectInput
              label="Visibility"
              value={groupVis}
              onChange={(e) => setGroupVis(e.target.value as 'Public' | 'Private')}
              options={['Public', 'Private']}
            />
          </div>
          <PrimaryButton onClick={() => navigate('F26')}>Create room</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F26') {
    const rate = db?.serviceRates.find((r) => r.id === 'group_participant');
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Room pricing preview" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Review your room</h2>
            <KeyValueRow label="Entry charge" value="0 coins" />
            <KeyValueRow label="Participant rate" value={`${rate?.maleCoinsPerMin || 5} coins/min`} />
            <KeyValueRow label="Your earning" value={`₹${rate?.femaleRupeesPerMin || 2}/min/participant`} />
            <KeyValueRow label="Capacity" value={groupCap} />
            <KeyValueRow label="Rate set by" value="JOD admin" highlight />
          </div>
          <PrimaryButton
            onClick={async () => {
              try {
                const res = await api<{ room: any }>('/api/groups', {
                  method: 'POST',
                  body: JSON.stringify({
                    name: groupName,
                    description: groupDesc,
                    roomType: groupType,
                    language: groupLang,
                    capacity: Number(groupCap) || 20,
                    visibility: groupVis,
                  }),
                });
                notify('Group room is now active!', 'success');
                navigate(groupType === 'Video' ? 'F28' : 'F27', { groupId: res.room.id });
              } catch (err: any) {
                notify(err.message, 'error');
              }
            }}
          >
            Start room
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F27' || screenId === 'F28') {
    const isVideo = screenId === 'F28';
    const room = myGroup;
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader
          title={isVideo ? 'Active video group host' : 'Active audio group host'}
          rightSlot={
            <button
              type="button"
              onClick={() => navigate('F30', { groupId: room?.id })}
              className="text-xs font-bold text-[#7200D7] cursor-pointer"
            >
              Controls
            </button>
          }
        />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div ref={femaleLiveKit.audioContainerRef} className="hidden" />
          <div className="space-y-4">
            <h2 className="font-display font-bold text-xl text-[#301050]">{room?.name} • Host</h2>
            {isVideo && (
              <div className="bg-gradient-to-br from-[#2B0C49] to-[#4A1272] rounded-2xl p-3 text-white space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-pink-200">
                      Zoom Video Room ({femaleLiveKit.connected ? 'Live' : 'Connecting...'})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZoomGroupOpen(true)}
                    className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Open Zoom Window</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {/* Host Self Tile */}
                  <div className="relative rounded-xl overflow-hidden bg-[#16052B] aspect-[4/3] border border-pink-400/50">
                    <video
                      ref={femaleLiveKit.localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover ${!camOff ? 'block' : 'hidden'}`}
                    />
                    {camOff && (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                        <div className="w-10 h-10 rounded-full bg-[#F10082]/30 border border-pink-300 flex items-center justify-center font-bold text-sm">
                          {(creator?.displayName || 'H')[0]}
                        </div>
                        <span className="text-[10px] text-white/75">Camera Off</span>
                      </div>
                    )}
                    <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between text-[10px] font-bold bg-black/55 px-2 py-0.5 rounded-full">
                      <span className="truncate">{creator?.displayName || 'You'} (Host)</span>
                      {micMuted ? <MicOff className="w-2.5 h-2.5 text-rose-400 shrink-0" /> : <Mic className="w-2.5 h-2.5 text-emerald-400 shrink-0" />}
                    </div>
                  </div>

                  {/* Remote Participant Video Tiles */}
                  {femaleLiveKit.remoteVideoTracks.map((tile) => (
                    <div key={tile.sid} className="relative rounded-xl overflow-hidden bg-[#16052B] aspect-[4/3] border border-white/20">
                      <video
                        ref={(el) => {
                          if (el) tile.track.attach(el);
                        }}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-1.5 left-1.5 right-1.5 text-[10px] font-bold bg-black/55 px-2 py-0.5 rounded-full truncate">
                        {tile.participantName}
                      </div>
                    </div>
                  ))}

                  {/* Audio-only / Waiting Participant Tiles */}
                  {(room?.participants || [])
                    .filter(
                      (p) =>
                        p.userId !== creator?.id &&
                        !femaleLiveKit.remoteVideoTracks.some((t) => t.participantIdentity === p.userId)
                    )
                    .map((p) => (
                      <div key={p.userId} className="relative rounded-xl bg-white/10 aspect-[4/3] border border-white/15 flex flex-col items-center justify-center gap-1 p-2">
                        <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center font-bold text-sm overflow-hidden">
                          {p.avatar ? <img src={p.avatar} alt={p.name} className="w-full h-full object-cover" /> : p.initial}
                        </div>
                        <span className="text-[10px] font-semibold truncate max-w-full">{p.name}</span>
                      </div>
                    ))}
                </div>

                {/* Inline Video Controls */}
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setMicMuted(!micMuted)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer ${micMuted ? 'bg-rose-500 text-white' : 'bg-white/15 text-white'}`}
                  >
                    {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{micMuted ? 'Muted' : 'Mic On'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCamOff(!camOff)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer ${camOff ? 'bg-rose-500 text-white' : 'bg-white/15 text-white'}`}
                  >
                    {camOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                    <span>{camOff ? 'Cam Off' : 'Cam On'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void femaleLiveKit.switchCamera()}
                    className="px-3 py-1.5 rounded-full bg-white/15 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Flip</span>
                  </button>
                </div>
              </div>
            )}
            <div className="bg-white border border-[#EED9F0] rounded-2xl p-4">
              <div className="font-bold text-sm text-[#301050] tabular-nums">
                {room?.participants.length || 1} participants • {formatDuration(room?.durationSeconds || 0)}
              </div>
              <div className="text-xs text-[#765C89] mt-0.5">
                Room earnings {formatInr(room?.roomIncomeInr ?? 0)} • Capacity {room?.participants.length || 0}/{room?.capacity || 20}
              </div>
              {room && (
                <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-[#F4E6F8]">
                  <span className="text-xs font-semibold text-[#5E4773]">Max members</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const nextCap = Math.max(room.participants.length, (room.capacity || 20) - 5);
                        await api(`/api/groups/${room.id}/action`, {
                          method: 'POST',
                          body: JSON.stringify({ action: 'update-capacity', capacity: nextCap }),
                        });
                        notify(`Max members updated to ${nextCap}`, 'success');
                      }}
                      className="w-7 h-7 rounded-full bg-[#FAF1FC] border border-[#EED9F0] text-[#7200D7] font-bold text-sm cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold text-[#301050] min-w-[28px] text-center">{room.capacity}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const nextCap = Math.min(200, (room.capacity || 20) + 5);
                        await api(`/api/groups/${room.id}/action`, {
                          method: 'POST',
                          body: JSON.stringify({ action: 'update-capacity', capacity: nextCap }),
                        });
                        notify(`Max members updated to ${nextCap}`, 'success');
                      }}
                      className="w-7 h-7 rounded-full bg-[#FAF1FC] border border-[#EED9F0] text-[#7200D7] font-bold text-sm cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>

            {(() => {
              const stageMembers = (room?.participants || []).filter((p) => p.role === 'Host' || p.role === 'Speaker');
              const listeners = (room?.participants || []).filter((p) => p.role === 'Listener');
              const roomMessages = room?.messages || [];
              const sendHostChat = async () => {
                if (!room || !femaleGroupChatText.trim()) return;
                const text = femaleGroupChatText.trim();
                setFemaleGroupChatText('');
                try {
                  await api(`/api/groups/${room.id}/action`, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'chat', text }),
                  });
                } catch (err: any) {
                  notify(err.message, 'error');
                }
              };
              return (
                <>
                  <div className="bg-gradient-to-br from-[#2B0C49] to-[#4A1272] rounded-2xl p-3.5 text-white">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-pink-200">
                        Stage Mic Seats ({stageMembers.length})
                      </span>
                      <span className="text-[10px] text-white/75">Tap speaker to mute/unmute</span>
                    </div>
                    <div className="grid grid-cols-4 gap-2.5">
                      {stageMembers.map((p) => (
                        <button
                          key={p.userId}
                          type="button"
                          onClick={async () => {
                            if (!room || p.role === 'Host') return;
                            await api(`/api/groups/${room.id}/action`, {
                              method: 'POST',
                              body: JSON.stringify({ action: 'mute', targetUserId: p.userId }),
                            });
                            notify(`${p.muted ? 'Unmuted' : 'Muted'} ${p.name}`, 'info');
                          }}
                          className="flex flex-col items-center gap-1 cursor-pointer"
                        >
                          <div className="relative w-13 h-13 rounded-full bg-white/15 text-white font-bold flex items-center justify-center overflow-hidden border-2 border-[#FF4DA6]">
                            {p.avatar ? (
                              <img src={p.avatar} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              p.initial
                            )}
                            <span className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-[#1F0737] flex items-center justify-center">
                              {p.muted ? <MicOff className="w-2.5 h-2.5 text-rose-400" /> : <Mic className="w-2.5 h-2.5 text-emerald-400" />}
                            </span>
                          </div>
                          <div className="text-[10px] font-semibold truncate max-w-[64px]">{p.name}</div>
                          <div className="text-[9px] text-pink-200">{p.role}</div>
                        </button>
                      ))}
                    </div>
                    {listeners.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center gap-2 overflow-x-auto no-scrollbar">
                        <span className="text-[10px] text-white/70 shrink-0">Listeners ({listeners.length}):</span>
                        {listeners.map((l) => (
                          <span key={l.userId} className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] text-white/90 shrink-0">
                            {l.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-[#EED9F0] rounded-2xl p-3 flex flex-col gap-2">
                    <div className="text-[11px] font-bold text-[#5E4773]">Room chat</div>
                    <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                      {roomMessages.length === 0 ? (
                        <div className="text-[11px] text-[#8E7AA0]">Welcome your listeners!</div>
                      ) : (
                        roomMessages.map((m) => (
                          <div key={m.id} className="text-xs leading-snug bg-[#FAF1FC] rounded-xl px-2.5 py-1.5">
                            <span className="font-bold text-[#7200D7]">{m.userName}: </span>
                            <span className="text-[#301050]">{m.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        value={femaleGroupChatText}
                        onChange={(e) => setFemaleGroupChatText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void sendHostChat();
                        }}
                        placeholder="Message room..."
                        className="flex-1 text-xs px-3 py-2 rounded-full bg-[#FAF1FC] border border-[#EED9F0] outline-none text-[#301050]"
                      />
                      <button
                        type="button"
                        onClick={() => void sendHostChat()}
                        className="w-8 h-8 rounded-full jod-gradient text-white flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowSpeakerRequests((v) => !v)}
                className="px-3.5 py-1.5 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer flex items-center gap-1.5"
              >
                <span>Speaker requests: {room?.speakerRequests.length || 0}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('F31', { groupId: room?.id })}
                className="px-3.5 py-1.5 rounded-full bg-white border border-[#EED9F0] text-[#F10082] text-xs font-bold cursor-pointer"
              >
                Invite participants
              </button>
            </div>

            {showSpeakerRequests && (
              <div className="bg-white border border-[#EED9F0] rounded-2xl p-3 space-y-2">
                <div className="text-xs font-bold text-[#301050]">Speaker requests</div>
                {(room?.speakerRequests || []).length === 0 ? (
                  <div className="text-xs text-[#765C89]">No pending speaker requests right now.</div>
                ) : (
                  (room?.speakerRequests || []).map((sr) => (
                    <div
                      key={sr.userId}
                      className="jod-gloss-card border border-[#EED9F0] rounded-xl p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FF1B8D] to-[#7200D7] text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {sr.initial}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-xs text-[#250842] truncate">{sr.name}</div>
                          <div className="text-[10px] text-[#6B5082]">Wants to speak</div>
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!room) return;
                            await api(`/api/groups/${room.id}/action`, {
                              method: 'POST',
                              body: JSON.stringify({ action: 'approve-speaker', targetUserId: sr.userId }),
                            });
                            notify(`${sr.name} approved as speaker`, 'success');
                          }}
                          className="px-3 py-1 rounded-full jod-gradient text-white text-[11px] font-bold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!room) return;
                            await api(`/api/groups/${room.id}/action`, {
                              method: 'POST',
                              body: JSON.stringify({ action: 'decline-speaker', targetUserId: sr.userId }),
                            });
                            notify(`Declined ${sr.name}`, 'info');
                          }}
                          className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-[11px] font-bold cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <PrimaryButton
            onClick={async () => {
              if (room) {
                await api(`/api/groups/${room.id}/action`, {
                  method: 'POST',
                  body: JSON.stringify({ action: 'end' }),
                });
              }
              navigate('F32', { groupId: room?.id });
            }}
          >
            End group
          </PrimaryButton>

          {isVideo && zoomGroupOpen && (
            <div className="fixed inset-0 z-[95] bg-[#140426] text-white flex flex-col justify-between p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display font-bold text-sm">{room?.name} • Zoom Meeting</div>
                  <div className="text-[11px] text-white/75">
                    Host: {creator?.displayName || 'You'} • {room?.participants.length || 1} participants
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomGroupOpen(false)}
                  className="px-3 py-1.5 rounded-full bg-white/15 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Minimize</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 my-4 flex-1 content-start overflow-y-auto">
                <div className="relative rounded-2xl overflow-hidden bg-[#230D41] aspect-[4/3] border-2 border-[#FF4DA6]">
                  <video
                    ref={femaleLiveKit.localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${!camOff ? 'block' : 'hidden'}`}
                  />
                  {camOff && (
                    <div className="w-full h-full flex items-center justify-center font-bold text-xl">
                      {(creator?.displayName || 'H')[0]}
                    </div>
                  )}
                  <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-black/60 text-[11px] font-bold">
                    {creator?.displayName || 'You'} (Host)
                  </span>
                </div>
                {femaleLiveKit.remoteVideoTracks.map((tile) => (
                  <div key={tile.sid} className="relative rounded-2xl overflow-hidden bg-[#230D41] aspect-[4/3] border border-white/25">
                    <video
                      ref={(el) => {
                        if (el) tile.track.attach(el);
                      }}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-black/60 text-[11px] font-bold">
                      {tile.participantName}
                    </span>
                  </div>
                ))}
                {(room?.participants || [])
                  .filter(
                    (p) =>
                      p.userId !== creator?.id &&
                      !femaleLiveKit.remoteVideoTracks.some((t) => t.participantIdentity === p.userId)
                  )
                  .map((p) => (
                    <div key={p.userId} className="rounded-2xl bg-white/10 aspect-[4/3] border border-white/15 flex flex-col items-center justify-center gap-1.5">
                      <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center font-bold text-base">
                        {p.initial}
                      </div>
                      <span className="text-xs font-semibold">{p.name}</span>
                    </div>
                  ))}
              </div>
              <div className="flex items-center justify-center gap-3 pb-2">
                <button
                  type="button"
                  onClick={() => setMicMuted(!micMuted)}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer ${micMuted ? 'bg-rose-500' : 'bg-white/15'}`}
                >
                  {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{micMuted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCamOff(!camOff)}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer ${camOff ? 'bg-rose-500' : 'bg-white/15'}`}
                >
                  {camOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                  <span>{camOff ? 'Cam On' : 'Cam Off'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void femaleLiveKit.switchCamera()}
                  className="px-4 py-2.5 rounded-full bg-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Flip</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F29') {
    const room = myGroup;
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Speaker requests" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Speaker requests</h2>
            {(room?.speakerRequests || []).map((sr) => (
              <div
                key={sr.userId}
                className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-3.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FF1B8D] to-[#7200D7] text-white font-bold flex items-center justify-center shadow-xs">
                    {sr.initial}
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm text-[#250842]">{sr.name}</div>
                    <div className="text-xs text-[#6B5082]">Wants to speak</div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!room) return;
                      await api(`/api/groups/${room.id}/action`, {
                        method: 'POST',
                        body: JSON.stringify({ action: 'approve-speaker', targetUserId: sr.userId }),
                      });
                      notify(`${sr.name} approved as speaker`, 'success');
                    }}
                    className="px-3 py-1.5 rounded-full jod-gradient text-white text-xs font-bold cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!room) return;
                      await api(`/api/groups/${room.id}/action`, {
                        method: 'POST',
                        body: JSON.stringify({ action: 'decline-speaker', targetUserId: sr.userId }),
                      });
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
          <PrimaryButton onClick={() => navigate('F27', { groupId: room?.id })}>Manage requests</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F30') {
    const room = myGroup;
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Group participant controls" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Manage participants</h2>
            <CardRow
              title="Mute participant"
              subtitle="Select"
              icon={<Check className="w-4 h-4" />}
              onClick={async () => {
                const target = room?.participants.find((p) => p.role !== 'Host');
                if (room && target) {
                  await api(`/api/groups/${room.id}/action`, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'mute', targetUserId: target.userId }),
                  });
                  notify(`Toggled mute for ${target.name}`, 'info');
                }
              }}
            />
            <CardRow
              title="Remove participant"
              subtitle="Select"
              icon={<Check className="w-4 h-4" />}
              onClick={async () => {
                const target = room?.participants.find((p) => p.role !== 'Host');
                if (room && target) {
                  await api(`/api/groups/${room.id}/action`, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'remove', targetUserId: target.userId }),
                  });
                  notify(`Removed ${target.name}`, 'info');
                }
              }}
            />
            <CardRow
              title="Block participant"
              subtitle="Select"
              icon={<Check className="w-4 h-4" />}
              onClick={() => navigate('F59')}
            />
            <CardRow
              title="Approve speaker"
              subtitle="Review"
              icon={<Check className="w-4 h-4" />}
              onClick={() => navigate('F29', { groupId: room?.id })}
            />
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <div className="font-display font-bold text-sm text-[#250842]">Lock room</div>
                <div className="text-xs text-[#6B5082]">{room?.locked ? 'On' : 'Off'}</div>
              </div>
              <ToggleSwitch
                checked={Boolean(room?.locked)}
                onChange={async () => {
                  if (room) {
                    await api(`/api/groups/${room.id}/action`, {
                      method: 'POST',
                      body: JSON.stringify({ action: 'toggle-lock' }),
                    });
                  }
                }}
              />
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('F27', { groupId: room?.id })}>Done</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F31') {
    const males = (db?.users || []).filter((u) => u.role === 'male');
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Invite participants" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Invite to your room</h2>
            {males.slice(0, 5).map((u) => (
              <CardRow
                key={u.id}
                title={u.displayName}
                subtitle={`${u.status === 'Active' ? 'Online' : 'Offline'} • Invite`}
                icon={u.displayName[0]}
                onClick={() => notify(`Invitation sent to ${u.displayName}!`, 'success')}
              />
            ))}
          </div>
          <PrimaryButton
            onClick={() => {
              notify('Room invitation link copied!', 'success');
              navigate('F27', params);
            }}
          >
            Share invitation
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F32') {
    const room = myGroup;
    const roomIncome = room?.roomIncomeInr ?? 0;
    const giftIncome = room?.giftIncomeInr ?? 0;
    const total = roomIncome + giftIncome;
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="live" />}>
        <MobileHeader title="Group earnings summary" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <h2 className="font-display font-bold text-xl text-[#301050]">Room completed</h2>
            <KeyValueRow label="Room duration" value={formatDuration(room?.durationSeconds ?? 0)} />
            <KeyValueRow label="Participants" value={room?.participants.length ?? 0} />
            <KeyValueRow label="Billable participant minutes" value={room?.billableParticipantMinutes ?? 0} />
            <KeyValueRow label="Room income" value={formatInr(roomIncome)} />
            <KeyValueRow label="Gift income" value={formatInr(giftIncome)} />
            <KeyValueRow label="Total earnings" value={formatInr(total)} highlight />
          </div>
          <PrimaryButton onClick={() => navigate('F33')}>View earnings</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== F33–F35 • Earnings Analytics, Transactions & Detail ==============
  if (screenId === 'F33') {
    const walletBalance = creator?.availableEarnings ?? 0;
    const totalEarnings = creator?.lifetimeEarnings ?? 0;
    const liveEarningsVal = creatorEarnings.live || 0;
    const giftsEarningsVal = creatorEarnings.gifts || 0;
    const bonusEarningsVal = creatorEarnings.entries
      .filter((e) => e.service.toLowerCase().includes('bonus'))
      .reduce((sum, e) => sum + e.amountInr, 0);
    const thisWeekVal = creatorEarnings.entries.reduce((sum, e) => sum + e.amountInr, 0);
    const avatarSrc = creator?.avatarUrl || '/src/assets/images/profile_ananya_1797869167398.jpg';

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader
          brandMode="female"
          onlineStatus={creator?.availabilityStatus || 'Online'}
          unreadCount={unreadNotifs}
          onStatusClick={() => navigate('F02')}
          onBellClick={() => navigate('F53')}
        />
        <div className="pb-6 space-y-3.5">
          {/* Curvy Full-Bleed My Earnings Hero */}
          <div
            className="relative overflow-hidden pt-2.5 pb-5 px-4 text-white bg-gradient-to-r from-[#FF0F80] via-[#C600A8] to-[#4A0096] shadow-[0_14px_32px_rgba(198,0,168,0.32)] flex items-center gap-3"
            style={{ borderRadius: '0 0 34px 34px / 0 0 22px 22px' }}
          >
            <div className="jod-holo-sweep" />
            <div className="absolute -top-6 left-1/3 w-44 h-16 rounded-full bg-white/15 blur-xl pointer-events-none" />
            <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-[#38BDF8]/20 blur-2xl pointer-events-none" />
            <div className="relative shrink-0">
              <div className="w-[72px] h-[72px] rounded-full p-[2.5px] bg-gradient-to-br from-white/95 via-[#FF99D6] to-[#FF0F80] shadow-lg">
                <img
                  src={avatarSrc}
                  alt={creator?.name || 'Creator'}
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <Crown
                size={18}
                className="absolute -top-1 -right-1 text-[#F59E0B] fill-[#FFD646] rotate-12 drop-shadow-[0_2px_6px_rgba(0,0,0,0.25)]"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-display font-extrabold text-[22px] leading-tight tracking-tight text-white drop-shadow-xs">
                My Earnings
              </h1>
              <p className="text-[11px] leading-snug text-white/95 mt-0.5 font-medium">
                Track your earnings, wallet balance and withdraw anytime.
              </p>
            </div>
            <div className="shrink-0 w-[68px] h-[68px] rounded-2xl overflow-hidden shadow-[0_10px_22px_rgba(0,0,0,0.26)] jod-float-slow">
              <img
                src="/assets/female-wallet-coins.jpg"
                alt="Wallet"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="px-3.5 space-y-3.5">

          {/* Futuristic Holographic Wallet Balance Card */}
          <div className="relative rounded-[26px] bg-gradient-to-br from-[#FF0F7B] via-[#C600A8] to-[#5200B8] p-4 text-white shadow-[0_16px_36px_rgba(216,0,166,0.34),inset_0_1px_1px_rgba(255,255,255,0.45)] overflow-hidden border border-white/30">
            <div className="jod-holo-sweep" />
            <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#FF66D9]/25 blur-2xl pointer-events-none" />
            <div className="absolute -left-8 -bottom-8 w-32 h-32 rounded-full bg-[#38BDF8]/20 blur-2xl pointer-events-none" />

            <div className="relative z-10 flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-white/95 text-[12px] font-semibold">
                  <Wallet size={14} className="text-white" />
                  <span>Wallet Balance</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-[9.5px] font-extrabold tracking-wider text-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-pulse" />
                    LIVE
                  </span>
                </div>
                <div className="font-display font-extrabold text-[35px] leading-none tracking-tight tabular-nums mt-1.5 drop-shadow-[0_4px_12px_rgba(0,0,0,0.2)]">
                  {formatInr(walletBalance)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('F39')}
                className="shrink-0 inline-flex items-center gap-1.5 bg-white text-[#2E0A4F] hover:bg-white/95 active:scale-[0.97] transition px-3.5 py-2 rounded-full text-[12px] font-extrabold shadow-[0_8px_18px_rgba(0,0,0,0.18)] cursor-pointer mt-2"
              >
                <Wallet size={14} className="text-[#7200D7]" />
                <span>Withdraw</span>
              </button>
            </div>

            <div className="relative z-10 mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-2 flex items-center gap-1.5">
                <div className="w-7 h-7 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Play size={12} className="text-white fill-white ml-0.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[9.5px] text-white/80 truncate">Live Earnings</div>
                  <div className="font-display font-bold text-[12.5px] tabular-nums">
                    {formatInr(liveEarningsVal)}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-2 flex items-center gap-1.5">
                <div className="w-7 h-7 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Gift size={13} className="text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-[9.5px] text-white/80 truncate">Gifts Earnings</div>
                  <div className="font-display font-bold text-[12.5px] tabular-nums">
                    {formatInr(giftsEarningsVal)}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-2 flex items-center gap-1.5">
                <div className="w-7 h-7 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Star size={13} className="text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-[9.5px] text-white/80 truncate">Bonus</div>
                  <div className="font-display font-bold text-[12.5px] tabular-nums">
                    {formatInr(bonusEarningsVal)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Total Earnings & This Week Summary Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[18px] bg-gradient-to-br from-[#FFF0F7] to-[#FCE4F2] border border-[#F5CEE6] p-3 shadow-[0_6px_16px_rgba(198,0,168,0.08)] flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FFD85C] to-[#F59E0B] flex items-center justify-center shadow-sm shrink-0">
                <Coins size={20} className="text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#5E3A73]">Total Earnings</div>
                <div className="font-display font-extrabold text-[18px] leading-tight text-[#250842] tabular-nums">
                  {formatInr(totalEarnings)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('F34')}
              className="rounded-[18px] bg-gradient-to-br from-[#F7F1FF] to-[#EFE5FF] border border-[#DFC9FA] p-3 shadow-[0_6px_16px_rgba(114,0,215,0.08)] flex items-center justify-between gap-2 text-left active:scale-[0.98] transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#A855F7] to-[#7200D7] flex items-center justify-center shadow-sm shrink-0">
                  <TrendingUp size={19} className="text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#5E3A73]">This Week</div>
                  <div className="font-display font-extrabold text-[18px] leading-tight text-[#250842] tabular-nums">
                    {formatInr(thisWeekVal)}
                  </div>
                </div>
              </div>
              <ChevronRight size={16} className="text-[#5E3A73] shrink-0" />
            </button>
          </div>

          {/* Withdraw Earnings Section */}
          <div className="space-y-2.5 pt-0.5">
            <div>
              <div className="flex items-center gap-2">
                <Wallet size={17} className="text-[#D6009A]" />
                <h2 className="font-display font-extrabold text-[16px] text-[#250842]">
                  Withdraw Earnings
                </h2>
              </div>
              <p className="text-[11px] text-[#6E5385] mt-0.5">
                Choose a withdrawal method and transfer your earnings.
              </p>
            </div>

            {/* 3 Withdrawal Method Cards */}
            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  id: 'upi' as const,
                  title: 'UPI',
                  sub: '(Instant)',
                  icon: <Smartphone size={18} className="text-[#F97316]" />,
                  iconBg: 'bg-gradient-to-br from-[#FFF4E5] to-[#FFE1C2]',
                },
                {
                  id: 'bank' as const,
                  title: 'Bank Transfer',
                  sub: '(1-3 Days)',
                  icon: <Landmark size={18} className="text-[#2563EB]" />,
                  iconBg: 'bg-gradient-to-br from-[#EBF4FF] to-[#DBEAFE]',
                },
                {
                  id: 'wallet' as const,
                  title: 'Wallet to Wallet',
                  sub: '(Instant)',
                  icon: <Wallet size={18} className="text-[#7200D7]" />,
                  iconBg: 'bg-gradient-to-br from-[#F3E8FF] to-[#E9D5FF]',
                },
              ].map((m) => {
                const selected = withdrawMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setWithdrawMethod(m.id)}
                    className={`relative rounded-[16px] p-2.5 text-center transition cursor-pointer flex flex-col items-center justify-center min-h-[82px] ${
                      selected
                        ? 'bg-gradient-to-b from-[#FFF3FA] to-[#FCE6F5] border-[1.5px] border-[#B400B9] shadow-[0_6px_16px_rgba(180,0,185,0.16)]'
                        : 'bg-white/95 border border-[#EADAF3] shadow-[0_4px_12px_rgba(48,16,80,0.05)] hover:border-[#D5B5EB]'
                    }`}
                  >
                    {selected && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#7200D7] text-white flex items-center justify-center shadow">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                    <div className={`w-8 h-8 rounded-xl ${m.iconBg} flex items-center justify-center mb-1`}>
                      {m.icon}
                    </div>
                    <div className="font-display font-bold text-[11px] leading-tight text-[#250842]">
                      {m.title}
                    </div>
                    <div className="text-[10px] text-[#6E5385] font-medium mt-0.5">{m.sub}</div>
                  </button>
                );
              })}
            </div>

            {/* Amount Input */}
            <div className="flex items-center bg-white/95 border border-[#E7D4F2] rounded-[14px] px-3.5 py-2.5 shadow-[0_4px_12px_rgba(48,16,80,0.04)]">
              <span className="font-display font-extrabold text-[16px] text-[#250842] pr-2.5 border-r border-[#EADAF3] mr-2.5">
                ₹
              </span>
              <input
                type="number"
                inputMode="numeric"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="Enter withdrawal amount"
                className="w-full bg-transparent text-[13px] font-medium text-[#250842] placeholder:text-[#8B72A2] focus:outline-none"
              />
            </div>

            {/* Quick Amount Pills */}
            <div className="grid grid-cols-5 gap-1.5">
              {[100, 500, 1000, 2500, 5000].map((amt) => {
                const active = Number(withdrawAmount) === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setWithdrawAmount(String(amt))}
                    className={`py-1.5 rounded-full text-[11px] font-bold tabular-nums transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#FF0F80] to-[#9B00D6] text-white shadow-sm'
                        : 'bg-[#FBEAF7] text-[#301050] border border-[#F1CDE8] hover:bg-[#F7DCF1]'
                    }`}
                  >
                    ₹{amt.toLocaleString('en-IN')}
                  </button>
                );
              })}
            </div>

            {/* Glossy Withdraw Now CTA */}
            <button
              type="button"
              onClick={() => {
                const amt = Number(withdrawAmount);
                if (!amt || amt <= 0) {
                  notify('Enter or select a withdrawal amount');
                  return;
                }
                if (amt > walletBalance) {
                  notify('Amount exceeds available wallet balance');
                  return;
                }
                notify(`Withdrawal of ${formatInr(amt)} via ${withdrawMethod.toUpperCase()} initiated`);
                navigate('F42');
              }}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#FF0F80] via-[#D800A8] to-[#8400D6] text-white font-display font-bold text-[15px] shadow-[0_10px_22px_rgba(216,0,168,0.34)] hover:brightness-105 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send size={15} className="fill-white/20" />
              <span>Withdraw Now</span>
            </button>
          </div>

          {/* Transaction History */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History size={17} className="text-[#D6009A]" />
                <h2 className="font-display font-extrabold text-[16px] text-[#250842]">
                  Transaction History
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('F34')}
                className="inline-flex items-center gap-1 text-[12px] font-bold text-[#7200D7] hover:text-[#F10082] cursor-pointer"
              >
                <span>See All</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="bg-white/95 border border-[#EADAF3] rounded-[20px] shadow-[0_8px_20px_rgba(48,16,80,0.06)] divide-y divide-[#F2E6F7] overflow-hidden">
              <div className="flex items-center justify-between gap-2.5 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#E7FAEE] flex items-center justify-center shrink-0">
                    <ArrowDownToLine size={16} className="text-[#16A34A]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[13px] text-[#250842] truncate">
                      Withdrawal to UPI
                    </div>
                    <div className="text-[10.5px] text-[#7A6190] truncate">
                      UPI • 20 Dec 2026, 10:24 AM
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display font-extrabold text-[13.5px] text-[#250842] tabular-nums">
                    - ₹5,000
                  </div>
                  <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[9.5px] font-bold">
                    Success
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2.5 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#FFEAF5] flex items-center justify-center shrink-0">
                    <Gift size={16} className="text-[#F10082]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[13px] text-[#250842] truncate">
                      Gifts Earned
                    </div>
                    <div className="text-[10.5px] text-[#7A6190] truncate">
                      Live Room • 19 Dec 2026, 11:40 PM
                    </div>
                  </div>
                </div>
                <div className="font-display font-extrabold text-[13.5px] text-[#16A34A] tabular-nums shrink-0">
                  + ₹1,280
                </div>
              </div>

              <div className="flex items-center justify-between gap-2.5 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#F3E8FF] flex items-center justify-center shrink-0">
                    <Video size={16} className="text-[#7200D7]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[13px] text-[#250842] truncate">
                      Live Earnings
                    </div>
                    <div className="text-[10.5px] text-[#7A6190] truncate">
                      Live Session • 19 Dec 2026, 08:15 PM
                    </div>
                  </div>
                </div>
                <div className="font-display font-extrabold text-[13.5px] text-[#16A34A] tabular-nums shrink-0">
                  + ₹3,200
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F34') {
    const activeService = (params.service as string) || 'All';
    const serviceTabs = ['All', 'Chat', 'Audio', 'Video', 'Live', 'Group', 'Gift'] as const;
    const list = creatorEarnings.entries.filter((e) => {
      const matchesStatus = txFilter === 'All' || e.settlementStatus === txFilter;
      const matchesService = activeService === 'All' || e.service === activeService;
      return matchesStatus && matchesService;
    });
    const filteredTotal = Math.round(list.reduce((sum, e) => sum + (e.amountInr || 0), 0) * 100) / 100;
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title={activeService === 'All' ? 'Earning transactions' : `${activeService} earnings`} />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-xl text-[#301050]">
                {activeService === 'All' ? 'All earning activity' : `${activeService} activity`}
              </h2>
              <span className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-extrabold tabular-nums">
                ₹{filteredTotal.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {serviceTabs.map((svc) => (
                <button
                  key={svc}
                  type="button"
                  onClick={() => navigate('F34', svc === 'All' ? {} : { service: svc })}
                  className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                    activeService === svc ? 'bg-[#301050] text-white' : 'bg-white border border-[#EED9F0] text-[#5E4E70]'
                  }`}
                >
                  {svc}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {(['All', 'Settled', 'Pending'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTxFilter(f)}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                    txFilter === f ? 'jod-gradient text-white' : 'bg-[#FCE5F4] text-[#7200D7]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            {list.length === 0 ? (
              <div className="bg-white/95 border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#765C89]">
                No {activeService === 'All' ? '' : `${activeService.toLowerCase()} `}earnings yet • ₹0
              </div>
            ) : (
              list.map((e) => (
                <CardRow
                  key={e.id}
                  title={`${e.service} with ${e.counterpartyName}`}
                  subtitle={`+₹${e.amountInr} • ${e.settlementStatus}`}
                  icon={e.service[0]}
                  onClick={() => navigate('F35', { earningId: e.id })}
                />
              ))
            )}
          </div>
          <PrimaryButton onClick={() => { setTxFilter('All'); navigate('F34', {}); }}>
            Show all earnings
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'F35') {
    const entry =
      db?.earningLedger.find((e) => e.id === params.earningId) || creatorEarnings.entries[0];
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Earning detail" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">
              Transaction {entry?.code || 'JOD-E1042'}
            </h2>
            <KeyValueRow label="Service" value={entry?.service || 'Video call'} />
            <KeyValueRow label="User" value={entry?.counterpartyName || 'User'} />
            <KeyValueRow label="Billable time" value={`${entry?.billableMinutes || 10} min`} />
            <KeyValueRow label="Admin rate" value={entry?.rateLabel || '₹8/min'} />
            <KeyValueRow label="Earning" value={`₹${entry?.amountInr || 80}`} />
            <KeyValueRow label="Settlement" value={entry?.settlementStatus || 'Complete'} highlight />
          </div>
          <PrimaryButton onClick={() => navigate('F34')}>Back to history</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  return null;
};
