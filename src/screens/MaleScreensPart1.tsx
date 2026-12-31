import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  Bell,
  Camera,
  Check,
  Eye,
  Flame,
  Gift,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  Phone,
  PictureInPicture2,
  Play,
  Plus,
  Radio,
  RotateCw,
  Search,
  Send,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  SquarePen,
  Star,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatDuration, useJod } from '../client/JodContext';
import { useCall } from '../client/CallContext';
import { InCallGiftOverlay } from '../components/InCallGiftOverlay';
import { useLiveKitRoom } from '../client/useLiveKitRoom';
import { calcDistanceKm } from '../components/CityAutocompleteInput';
import { JOD_LANGUAGES, languagesOverlap } from '../shared/languages';
import {
  CardRow,
  FormInput,
  GiftIcon,
  JodLogo,
  KeyValueRow,
  MaleBottomNav,
  MaleBrandHeader,
  MobileHeader,
  MobileShell,
  OutlineButton,
  PrimaryButton,
  SelectInput,
  StatusCircle,
  ToggleSwitch,
} from '../components/ui';
import type { ServiceType, UserAccount } from '../shared/types';

export const MaleScreensPart1: React.FC = () => {
  const { db, screenId, params, navigate, api, notify, maleUser, uploadMedia, getPortalToken, refreshState } = useJod();
  const [waitSeconds, setWaitSeconds] = useState(30);

  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    ageRange: '18 - 35',
    language: 'All',
    location: 'All India',
    availability: 'All',
    rating: '4+',
    verifiedOnly: true,
  });
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [randomType, setRandomType] = useState<ServiceType>('random_video');
  const [randomLang, setRandomLang] = useState('Telugu / English');
  const [chatText, setChatText] = useState('');
  const [liveComment, setLiveComment] = useState('');
  const [selectedGiftId, setSelectedGiftId] = useState('g-rose');
  const { micMuted: callMuted, setMicMuted: setCallMuted, camOff, setCamOff, speakerOn, setSpeakerOn, rtc: maleRtc, enterPictureInPicture } = useCall();
  const [showCallGifts, setShowCallGifts] = useState(false);
  const [showLiveGifts, setShowLiveGifts] = useState(false);
  const [showGroupGifts, setShowGroupGifts] = useState(false);
  const [groupChatText, setGroupChatText] = useState('');
  const [zoomGroupOpen, setZoomGroupOpen] = useState(false);
  const [swapVideoView, setSwapVideoView] = useState(false);
  const [isCallFullscreen, setIsCallFullscreen] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'All' | 'Audio' | 'Video' | 'Gifts' | 'Declined'>('All');
  const [liveFilter, setLiveFilter] = useState<'Popular' | 'Nearby' | 'Following' | 'New'>('Popular');
  const [chatTab, setChatTab] = useState<'All' | 'Unread' | 'Online'>('All');
  const [showComposeSheet, setShowComposeSheet] = useState(false);
  const [activeBanner, setActiveBanner] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveBanner((prev) => (prev + 1) % 4);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const coinBalance = maleUser ? Math.floor(maleUser.purchasedCoins + maleUser.bonusCoins) : 0;

  const approvedCreators = useMemo(
    () =>
      (db?.users || []).filter(
        (u) =>
          u.role === 'female' &&
          u.verificationStatus === 'Approved' &&
          u.status !== 'Suspended' &&
          languagesOverlap(u.languages, maleUser?.languages)
      ),
    [db, maleUser?.languages]
  );

  const onlineCreators = useMemo(
    () => approvedCreators.filter((u) => u.availabilityStatus === 'Online'),
    [approvedCreators]
  );

  const liveStreams = useMemo(() => (db?.liveStreams || []).filter((l) => l.status === 'Live'), [db]);
  const activeGroups = useMemo(() => (db?.groupRooms || []).filter((g) => g.status !== 'Ended'), [db]);

  const unreadNotifs = useMemo(
    () => (db?.notifications || []).filter((n) => n.userId === maleUser?.id && !n.read).length,
    [db, maleUser]
  );

  const getRate = (id: ServiceType) => db?.serviceRates.find((r) => r.id === id);

  const selectedCreator: UserAccount | undefined =
    approvedCreators.find((c) => c.id === params.creatorId) || approvedCreators[0];

  // Auto-match timer on M10 Finding a match
  useEffect(() => {
    if (screenId !== 'M10') return;
    const t = setTimeout(() => {
      const candidate = onlineCreators[Math.floor(Math.random() * Math.max(1, onlineCreators.length))] || approvedCreators[0];
      if (candidate) {
        navigate('M11', { creatorId: candidate.id, serviceType: params.serviceType || randomType });
      }
    }, 1800);
    return () => clearTimeout(t);
  }, [screenId, onlineCreators, approvedCreators, navigate, params.serviceType, randomType]);

  // Watch pending request status on M12 / M21 for live cross-portal acceptance!
  const currentReq = useMemo(
    () => db?.requests.find((r) => r.id === params.requestId),
    [db, params.requestId]
  );

  // Auto-refresh live streams while viewing M27 or M29
  useEffect(() => {
    if (screenId !== 'M27' && screenId !== 'M29') return;
    void refreshState();
    const timer = window.setInterval(() => {
      void refreshState();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [screenId, refreshState]);

  // 30-second timeout countdown + fast 1.5s sync poll while waiting on M12 / M21
  useEffect(() => {
    if (screenId !== 'M12' && screenId !== 'M21') return;
    setWaitSeconds(30);
    const secTimer = window.setInterval(() => {
      setWaitSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    const pollTimer = window.setInterval(() => {
      void refreshState();
    }, 1500);
    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(pollTimer);
    };
  }, [screenId, params.requestId, refreshState]);

  useEffect(() => {
    if ((screenId === 'M12' || screenId === 'M21') && waitSeconds === 0 && currentReq?.status === 'Pending') {
      void api(`/api/requests/${currentReq.id}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action: 'cancel' }),
      }).catch(() => { });
    }
  }, [screenId, waitSeconds, currentReq, api]);

  useEffect(() => {
    if ((screenId === 'M12' || screenId === 'M21') && currentReq) {
      if (currentReq.status === 'Accepted' && currentReq.sessionId) {
        if (currentReq.serviceType.includes('video')) {
          navigate('M23', { sessionId: currentReq.sessionId, creatorId: currentReq.femaleId });
        } else if (currentReq.serviceType.includes('audio')) {
          navigate('M22', { sessionId: currentReq.sessionId, creatorId: currentReq.femaleId });
        } else {
          const conv = db?.conversations.find(
            (c) => c.maleId === currentReq.maleId && c.femaleId === currentReq.femaleId
          );
          navigate('M16', { conversationId: conv?.id, creatorId: currentReq.femaleId });
        }
      } else if (currentReq.status === 'Declined') {
        navigate('M13', { creatorId: currentReq.femaleId });
      }
    }
  }, [screenId, currentReq, navigate, db]);

  // Watch active session on M22/M23 for auto-end on low coins or remote end
  const activeSession = useMemo(() => {
    if (!db) return undefined;
    if (params.sessionId) return db.sessions.find((s) => s.id === params.sessionId);
    return db.sessions.find((s) => s.maleId === maleUser?.id && s.status === 'Active');
  }, [db, params.sessionId, maleUser]);

  useEffect(() => {
    if ((screenId === 'M22' || screenId === 'M23') && activeSession && activeSession.status !== 'Active') {
      navigate('M25', { sessionId: activeSession.id });
    }
  }, [screenId, activeSession, navigate]);

  // WebRTC is managed persistently by CallProvider so minimizing never drops the call

  const targetLiveId = params.liveId || db?.liveStreams.find((l) => l.status === 'Live')?.id;
  const targetGroupId = params.groupId || db?.groupRooms.find((g) => g.status === 'Active')?.id;
  const targetGroupObj = db?.groupRooms.find((g) => g.id === targetGroupId);
  const isGroupSpeaker = Boolean(
    targetGroupObj?.participants.some((p) => p.userId === maleUser?.id && (p.role === 'Speaker' || p.role === 'Host'))
  );
  const isLiveViewerScreen = screenId === 'M29';
  const isGroupViewerScreen = screenId === 'M33' || screenId === 'M34';

  // Register Male viewer join/leave on M29 so live viewer count & per-minute billing run
  useEffect(() => {
    if (screenId !== 'M29' || !targetLiveId) return;
    void api(`/api/live/${targetLiveId}/join`, { method: 'POST' }).catch(() => { });
    return () => {
      void api(`/api/live/${targetLiveId}/leave`, { method: 'POST' }).catch(() => { });
    };
  }, [screenId, targetLiveId, api]);

  const maleLiveKit = useLiveKitRoom({
    enabled: (isLiveViewerScreen && Boolean(targetLiveId)) || (isGroupViewerScreen && Boolean(targetGroupId)),
    roomName: isLiveViewerScreen ? targetLiveId : isGroupViewerScreen ? targetGroupId : undefined,
    role: screenId === 'M34' ? 'speaker' : isGroupViewerScreen && isGroupSpeaker ? 'speaker' : 'viewer',
    isVideo: isLiveViewerScreen || screenId === 'M34',
    muted: callMuted,
    camOff,
    authToken: getPortalToken('male'),
  });

  const getServiceBlockReason = (creator: any, service: 'video' | 'audio' | 'chat'): string | null => {
    if (!creator) return 'Creator not found.';
    if (service === 'video' && creator.availability?.videoCalls === false) {
      return `${creator.displayName} is not available for video calls.`;
    }
    if (service === 'audio' && creator.availability?.audioCalls === false) {
      return `${creator.displayName} is not available for audio calls.`;
    }
    if (service === 'chat' && creator.availability?.acceptChat === false) {
      return `${creator.displayName} is not available for chat.`;
    }
    if ((service === 'video' || service === 'audio') && creator.availabilityStatus === 'Busy') {
      return `${creator.displayName} is currently busy on another call, live stream, or group room.`;
    }
    return null;
  };

  const sendConnectionRequest = async (femaleId: string, serviceType: ServiceType, isRandom = false) => {
    try {
      const res = await api<{ request: any }>('/api/requests', {
        method: 'POST',
        body: JSON.stringify({ femaleId, serviceType, isRandom }),
      });
      notify('Request sent! 0 coins charged until accepted.', 'success');
      if (serviceType === 'audio_call') {
        navigate('M21', { requestId: res.request.id, creatorId: femaleId, serviceType });
      } else {
        navigate('M12', { requestId: res.request.id, creatorId: femaleId, serviceType });
      }
    } catch (err: any) {
      if (err.data?.lowCoins) {
        navigate('M24', { serviceType });
      } else {
        notify(err.message, 'error');
      }
    }
  };

  // ============== M01 • Home dashboard (Exact rich reference style) ==============
  if (screenId === 'M01') {
    const adminBanners = (db?.banners || [])
      .filter((b) => b.status === 'Active' && (b.audience === 'Male' || b.audience === 'All users'))
      .map((b) => ({
        id: b.id,
        gradient: 'from-[#5D009B] via-[#8F00A8] to-[#D4008C]',
        image: b.imageUrl || '/src/assets/images/jod_hero_woman_1797869168496.jpg',
        titleTop: 'Featured',
        titleMid: b.title,
        titleBotPrefix: 'on ',
        titleBotScript: 'Jod',
        subtitle: `${b.placement} • ${b.actionTarget}`,
        cta: 'Explore Now',
        target:
          b.actionTarget.toLowerCase().includes('coin') || b.actionTarget.toLowerCase().includes('recharge')
            ? 'M40'
            : b.actionTarget.toLowerCase().includes('live')
              ? 'M27'
              : b.actionTarget.toLowerCase().includes('talk')
                ? 'M47'
                : 'M02',
      }));

    const defaultHeroBanners = [
      {
        id: 'meet',
        gradient: 'from-[#5D009B] via-[#8F00A8] to-[#D4008C]',
        image: '/src/assets/images/jod_hero_woman_1797869168496.jpg',
        titleTop: 'Meet',
        titleMid: 'Real People',
        titleBotPrefix: 'on ',
        titleBotScript: 'Jod',
        subtitle: 'Chat • Video Call • Go Live\nSend Gifts • Make New Friends',
        cta: 'Explore Now',
        target: 'M02',
      },
      {
        id: 'live',
        gradient: 'from-[#7B00A8] via-[#C60098] to-[#FF1482]',
        image: '/src/assets/images/profile_priya_1797869166092.jpg',
        titleTop: 'Watch',
        titleMid: 'Live Streams',
        titleBotPrefix: 'on ',
        titleBotScript: 'Jod',
        subtitle: 'Join Interactive Rooms\nSend Gifts • Chat in Real Time',
        cta: 'Join Live',
        target: 'M27',
      },
      {
        id: 'random',
        gradient: 'from-[#4A0096] via-[#9D00A8] to-[#E6007A]',
        image: '/src/assets/images/profile_riya_1797869165445.jpg',
        titleTop: 'Instant',
        titleMid: 'Video Match',
        titleBotPrefix: 'with ',
        titleBotScript: 'Jod',
        subtitle: '1-on-1 Verified Creators\nAudio & Video • Instant Connect',
        cta: 'Connect Now',
        target: 'M09',
      },
      {
        id: 'coins',
        gradient: 'from-[#6800B0] via-[#B4009E] to-[#FF1E8A]',
        image: '/src/assets/images/profile_meera_1797869168022.jpg',
        titleTop: 'Unlock',
        titleMid: 'Bonus Coins',
        titleBotPrefix: 'for ',
        titleBotScript: 'You',
        subtitle: 'Extra Minutes • VIP Priority\nSpecial Recharge Offers Today',
        cta: 'Get Coins',
        target: 'M40',
      },
    ];
    const heroBanners = [...adminBanners, ...defaultHeroBanners];
    const currentBanner = heroBanners[activeBanner % heroBanners.length] || heroBanners[0];

    const quickServices = [
      { label: 'Random Connect', icon: Shuffle, badge: 'Hot', screen: 'M09', color: 'text-[#F10082]' },
      { label: 'Chat', icon: MessageCircle, screen: 'M14', color: 'text-[#F10082]' },
      { label: 'Audio Call', icon: Phone, screen: 'M02', color: 'text-[#F10082]' },
      { label: 'Video Call', icon: Video, screen: 'M02', color: 'text-[#7200D7]' },
      { label: 'Live Stream', icon: Radio, badge: 'Live', screen: 'M27', color: 'text-[#F10082]' },
      { label: 'Groups', icon: Users, screen: 'M31', color: 'text-[#7200D7]' },
    ];

    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MaleBrandHeader />

        <div className="px-3.5 py-2.5 space-y-3 pb-4">
          {/* Multi-Slide Life-Like Hero Banner + Carousel Dots */}
          <div>
            <div
              className={`relative rounded-[24px] overflow-hidden bg-gradient-to-r ${currentBanner.gradient} min-h-[164px] flex items-center shadow-[0_12px_28px_rgba(198,0,168,0.28)]`}
            >
              {/* Right Portrait with Soft Neon Heart Glow */}
              <div className="absolute right-0 top-0 bottom-0 w-[56%] pointer-events-none">
                <img
                  src={currentBanner.image}
                  alt={currentBanner.titleMid}
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#6E009F] via-[#7A009E]/35 to-transparent" />
              </div>

              {/* Glowing Neon Hearts */}
              <Heart className="absolute left-[44%] top-4 w-6 h-6 text-[#FF7BE0] drop-shadow-[0_0_10px_rgba(255,80,210,0.95)] pointer-events-none" />
              <Heart className="absolute left-[49%] bottom-5 w-4 h-4 text-[#FF7BE0] drop-shadow-[0_0_8px_rgba(255,80,210,0.9)] pointer-events-none" />

              <div className="relative z-10 p-4 max-w-[64%] text-white">
                <h2 className="font-display font-extrabold text-[22px] leading-[1.08] tracking-tight drop-shadow-xs">
                  {currentBanner.titleTop}
                  <br />
                  {currentBanner.titleMid}
                  <br />
                  <span>{currentBanner.titleBotPrefix}</span>
                  <span className="font-serif italic font-bold text-[25px] text-white">
                    {currentBanner.titleBotScript}
                  </span>
                </h2>
                <p className="text-[10.5px] text-white/95 mt-1.5 whitespace-pre-line leading-snug font-medium">
                  {currentBanner.subtitle}
                </p>
                <button
                  type="button"
                  onClick={() => navigate(currentBanner.target)}
                  className="mt-2.5 inline-flex items-center gap-1.5 bg-white text-[#E1007A] font-extrabold text-[11.5px] px-4 py-1.5 rounded-full shadow-[0_6px_16px_rgba(0,0,0,0.18)] hover:bg-[#FFF5FC] active:scale-[0.98] transition cursor-pointer"
                >
                  <span>{currentBanner.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.6]" />
                </button>
              </div>
            </div>

            {/* 4 Carousel Dots */}
            <div className="flex items-center justify-center gap-1.5 mt-2">
              {heroBanners.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveBanner(idx)}
                  aria-label={`Banner ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${activeBanner === idx ? 'w-5 bg-[#F10082]' : 'w-1.5 bg-[#E6B8DC]'
                    }`}
                />
              ))}
            </div>
          </div>

          {/* 6 Quick Service Tiles */}
          <div className="grid grid-cols-6 gap-1.5">
            {quickServices.map((svc) => {
              const Icon = svc.icon;
              const isFilled = svc.label === 'Chat' || svc.label === 'Audio Call' || svc.label === 'Video Call' || svc.label === 'Groups';
              return (
                <button
                  key={svc.label}
                  type="button"
                  onClick={() => navigate(svc.screen)}
                  className="relative rounded-2xl jod-tile-gloss border border-[#F6D3EC] py-2 px-1 flex flex-col items-center justify-center gap-1 cursor-pointer group hover:border-[#F10082] active:scale-95 transition"
                >
                  {svc.badge && (
                    <span className="absolute -top-2 right-0.5 px-1.5 py-0.5 rounded-full jod-gradient text-white text-[9px] font-extrabold leading-none shadow-xs">
                      {svc.badge}
                    </span>
                  )}
                  <Icon className={`w-5 h-5 text-[#F10082] ${isFilled ? 'fill-[#F10082]' : 'stroke-[2.3]'}`} />
                  <span className="text-[9.5px] font-bold text-[#301050] text-center leading-tight">
                    {svc.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Daily Reward Promotional Card */}
          <div className="relative rounded-[22px] overflow-hidden bg-gradient-to-r from-[#FF2A7A] via-[#C600A8] to-[#6B00D7] px-3.5 py-2.5 text-white flex items-center justify-between gap-2.5 shadow-[0_12px_26px_rgba(216,0,166,0.3)]">
            <div className="flex items-center gap-3 min-w-0 relative z-10">
              <div className="w-[58px] h-[58px] rounded-2xl overflow-hidden shrink-0 shadow-[0_6px_14px_rgba(0,0,0,0.22)]">
                <img
                  src="/assets/daily-reward-gift.jpg"
                  alt="Daily Reward"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="font-display font-extrabold text-[15px] leading-tight">
                  Daily Reward
                </div>
                <div className="text-[13px] font-bold text-white leading-snug">
                  Claim Free Coins
                </div>
                <div className="text-[11px] text-white/90 font-medium leading-snug">
                  and Special Offers!
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('M45')}
              className="relative z-10 shrink-0 bg-white text-[#250842] font-extrabold text-[12px] px-3.5 py-2 rounded-full flex items-center gap-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.18)] cursor-pointer hover:bg-[#FFF5FC] active:scale-[0.98] transition"
            >
              <span>Claim Now</span>
              <Gift className="w-3.5 h-3.5 text-[#F10082] fill-[#F10082]/25" />
            </button>
          </div>

          {/* Online Now Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <h3 className="font-display font-extrabold text-[16px] text-[#250842]">Online Now</h3>
                <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#301050]">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                  {(1283 + onlineCreators.length).toLocaleString('en-IN')} Active
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('M02')}
                className="text-[12px] font-bold text-[#F10082] flex items-center gap-0.5 cursor-pointer"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {approvedCreators.slice(0, 3).map((c) => {
                const cardImg = c.avatarUrl || c.photos?.[0];
                return (
                  <div
                    key={c.id}
                    onClick={() => navigate('M05', { creatorId: c.id })}
                    className="rounded-[18px] p-[3px] bg-white border border-[#F5D6EC] shadow-[0_8px_18px_rgba(48,16,80,0.1)] cursor-pointer group"
                  >
                    <div className="relative rounded-[15px] overflow-hidden aspect-[3/3.45] bg-[#301050]">
                      {cardImg ? (
                        <img
                          src={cardImg}
                          alt={c.displayName}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#FF0F80] via-[#9B00D7] to-[#301050] flex items-center justify-center font-display font-extrabold text-3xl text-white/75">
                          {(c.displayName || 'C')[0]}
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#3B0036]/90 via-[#3B0036]/35 to-transparent" />
                      <div
                        className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-white text-[9px] font-bold flex items-center gap-1 shadow-xs ${c.availabilityStatus === 'Online'
                            ? 'bg-[#16A34A]'
                            : c.availabilityStatus === 'Busy'
                              ? 'bg-amber-500'
                              : 'bg-[#6E6676]/85'
                          }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${c.availabilityStatus === 'Online'
                              ? 'bg-emerald-200'
                              : c.availabilityStatus === 'Busy'
                                ? 'bg-amber-200'
                                : 'bg-white/60'
                            }`}
                        />
                        {c.availabilityStatus}
                      </div>
                      <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/45 backdrop-blur-xs text-white flex items-center justify-center shadow-xs">
                        <Video className="w-3 h-3" />
                      </div>
                      <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-end justify-between gap-1 text-white">
                        <div className="min-w-0">
                          <div className="font-bold text-[11.5px] leading-tight truncate drop-shadow-xs">
                            {c.displayName}, {c.age}
                          </div>
                          <div className="flex items-center gap-0.5 text-[10px] text-amber-300 font-bold mt-0.5">
                            <Star className="w-2.5 h-2.5 fill-amber-300" /> {c.rating.toFixed(1)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const reason = getServiceBlockReason(c, 'video');
                            if (reason) {
                              notify(reason, 'info');
                              return;
                            }
                            navigate('M20', { creatorId: c.id });
                          }}
                          className={`w-7 h-7 rounded-full text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(241,0,130,0.45)] cursor-pointer ${
                            c.availability?.videoCalls === false ? 'bg-gray-400/90' : 'bg-[#F10082]'
                          }`}
                        >
                          <Video className="w-3.5 h-3.5 fill-white" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Go Live Now Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display font-extrabold text-[16px] text-[#250842] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#FF5E1A] fill-[#FF5E1A]" /> Go Live Now
              </h3>
              <button
                type="button"
                onClick={() => navigate('M27')}
                className="text-[12px] font-bold text-[#F10082] flex items-center gap-0.5 cursor-pointer"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {liveStreams.slice(0, 3).map((live) => (
                <div
                  key={live.id}
                  onClick={() => navigate('M28', { liveId: live.id })}
                  className="rounded-[18px] p-[3px] bg-white border border-[#F5D6EC] shadow-[0_8px_18px_rgba(241,0,130,0.12)] cursor-pointer group"
                >
                  <div className="relative rounded-[15px] overflow-hidden aspect-[1/1.05] bg-[#3B0054]">
                    <img
                      src={live.hostAvatar}
                      alt={live.hostName}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#6A0080]/80 via-transparent to-[#F10082]/20" />
                    <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#F10082] text-white text-[9px] font-extrabold flex items-center gap-0.5 shadow-xs">
                      ◆ LIVE
                    </div>
                    <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-black/55 backdrop-blur-xs text-white text-[9px] font-bold flex items-center gap-0.5">
                      <Eye className="w-2.5 h-2.5" />
                      {live.viewerCount >= 1000
                        ? `${(live.viewerCount / 1000).toFixed(1)}K`
                        : live.viewerCount}
                    </div>
                    <div className="absolute bottom-1.5 left-2 text-[11px] font-bold text-white drop-shadow-xs">
                      {live.hostName}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </MobileShell>
    );
  }

  // ============== M02 • Discover people & M03 • Search profiles & M06 • Favourite profiles ==============
  if (screenId === 'M02' || screenId === 'M03' || screenId === 'M06') {
    const isFav = screenId === 'M06';
    const isSearch = screenId === 'M03';
    const list = approvedCreators
      .filter((c) => {
        if (isFav && !(maleUser?.favourites || []).includes(c.id)) return false;
        if (filters.availability === 'Online now' && c.availabilityStatus !== 'Online') return false;
        if (filters.language !== 'All' && !languagesOverlap(c.languages, [filters.language])) return false;
        if (filters.location && filters.location !== 'All India' && !c.city.toLowerCase().includes(filters.location.toLowerCase())) return false;
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          c.displayName.toLowerCase().includes(q) ||
          c.jodId.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.languages.join(' ').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const dA = calcDistanceKm(maleUser?.latitude, maleUser?.longitude, a.latitude, a.longitude) ?? 99999;
        const dB = calcDistanceKm(maleUser?.latitude, maleUser?.longitude, b.latitude, b.longitude) ?? 99999;
        return dA - dB;
      });

    return (
      <MobileShell bottomNav={<MaleBottomNav active="discover" />}>
        <MaleBrandHeader />
        <div className="px-3.5 pt-1 pb-4 flex-1 flex flex-col gap-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-extrabold text-[23px] text-[#250842] leading-tight tracking-tight">
                  {isFav ? 'Your favourites' : isSearch ? 'Search profiles' : 'Discover'}
                </h2>
                <p className="text-[12px] text-[#5E4E70] mt-0.5 font-medium">
                  {isFav ? 'Saved creator profiles' : 'Find and connect with real people'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('M04')}
                className="px-3.5 py-1.5 rounded-full bg-white border border-[#E5C9E8] text-[#250842] text-[12px] font-bold flex items-center gap-1.5 cursor-pointer hover:border-[#F10082] transition shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#301050]" />
                <span>Filters</span>
              </button>
            </div>

            {isSearch && (
              <div className="flex items-center gap-2 bg-white border border-[#EED9F0] rounded-2xl px-3.5 py-2.5 shadow-xs">
                <Search className="w-4 h-4 text-[#765C89]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search profiles by name or ID"
                  className="flex-1 text-sm bg-transparent focus:outline-none text-[#301050]"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { label: 'All', active: filters.availability === 'All', onClick: () => setFilters((f) => ({ ...f, availability: 'All' })) },
                { label: 'Online', dot: true, active: filters.availability === 'Online now', onClick: () => setFilters((f) => ({ ...f, availability: 'Online now' })) },
                { label: 'Nearby', icon: <MapPin className="w-3.5 h-3.5 text-[#F10082]" />, active: false, onClick: () => navigate('M04') },
                { label: 'Verified', icon: <BadgeCheck className="w-3.5 h-3.5 fill-[#F10082] text-white" />, active: false, onClick: () => navigate('M04') },
                { label: 'New', icon: <Sparkles className="w-3.5 h-3.5 text-[#F10082]" />, active: false, onClick: () => navigate('M04') },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.onClick}
                  className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold flex items-center gap-1 whitespace-nowrap transition cursor-pointer shrink-0 ${chip.active
                      ? 'bg-[#F10082] text-white border border-[#F10082]'
                      : 'bg-white border border-[#E5C9E8] text-[#250842] hover:border-[#F10082]'
                    }`}
                >
                  {'dot' in chip && chip.dot && (
                    <span className={`w-2 h-2 rounded-full ${chip.active ? 'bg-emerald-300' : 'bg-[#16A34A]'}`} />
                  )}
                  {'icon' in chip && !chip.active && chip.icon}
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {list.map((c) => {
                const cardImg = c.avatarUrl || c.photos?.[0];
                return (
                  <div
                    key={c.id}
                    onClick={() => navigate('M05', { creatorId: c.id })}
                    className="rounded-[20px] p-[3px] bg-white border border-[#F3DCEB] shadow-[0_8px_20px_rgba(48,16,80,0.08)] cursor-pointer group"
                  >
                    <div className="relative rounded-[17px] overflow-hidden aspect-[1/1.06] bg-[#FCE5F4]">
                      {cardImg ? (
                        <img
                          src={cardImg}
                          alt={c.displayName}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#FF0F80] via-[#9B00D7] to-[#301050] flex items-center justify-center font-display font-extrabold text-4xl text-white/75">
                          {(c.displayName || 'C')[0]}
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                      <span
                        className={`absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white flex items-center gap-1 shadow-xs ${c.availabilityStatus === 'Online'
                            ? 'bg-[#16A34A]'
                            : c.availabilityStatus === 'Busy'
                              ? 'bg-amber-500'
                              : 'bg-[#6E6676]/85 backdrop-blur-xs'
                          }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${c.availabilityStatus === 'Online'
                              ? 'bg-emerald-200'
                              : c.availabilityStatus === 'Busy'
                                ? 'bg-amber-200'
                                : 'bg-white/60'
                            }`}
                        />
                        {c.availabilityStatus}
                      </span>
                      <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/40 backdrop-blur-xs text-white flex items-center justify-center shadow-xs">
                        <Video className="w-3.5 h-3.5 fill-white" />
                      </div>
                      <div className="absolute bottom-2 left-2.5 right-2 flex items-end justify-between gap-1 text-white">
                        <div className="min-w-0">
                          <div className="font-extrabold text-[13px] flex items-center gap-1 truncate drop-shadow-sm">
                            {c.displayName}, {c.age}
                            <BadgeCheck className="w-3.5 h-3.5 fill-[#1DA1F2] text-white shrink-0" />
                          </div>
                          <div className="flex items-center gap-1 text-[10.5px] text-white/95 mt-0.5 truncate">
                            <MapPin className="w-2.5 h-2.5 shrink-0" />
                            <span>
                              {c.city}
                              {(() => {
                                const km = calcDistanceKm(maleUser?.latitude, maleUser?.longitude, c.latitude, c.longitude);
                                return km !== null ? ` • ${km} km` : '';
                              })()}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] font-bold mt-0.5">
                            <Star className="w-3 h-3 fill-[#FACC15] text-[#FACC15]" />
                            <span className="text-white">{c.rating.toFixed(1)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {(() => {
                            const isFavCard = (maleUser?.favourites || []).includes(c.id);
                            return (
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  try {
                                    await api('/api/users/favourite', {
                                      method: 'POST',
                                      body: JSON.stringify({ targetId: c.id }),
                                    });
                                    notify(isFavCard ? `Unfollowed ${c.displayName}` : `Following ${c.displayName}! You'll get live & online alerts.`, 'success');
                                  } catch (err: any) {
                                    notify(err?.message || 'Unable to update follow status', 'error');
                                  }
                                }}
                                className={`px-2.5 h-8 rounded-full text-[10.5px] font-extrabold flex items-center gap-1 shadow-[0_4px_10px_rgba(0,0,0,0.16)] cursor-pointer transition ${isFavCard
                                    ? 'bg-[#FCE5F4] text-[#7200D7] border border-[#EED9F0]'
                                    : 'bg-white text-[#F10082]'
                                  }`}
                                aria-label={isFavCard ? 'Following' : 'Follow'}
                              >
                                <Heart className={`w-3.5 h-3.5 stroke-[2.2] ${isFavCard ? 'fill-[#F10082] text-[#F10082]' : ''}`} />
                                <span>{isFavCard ? 'Following' : 'Follow'}</span>
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate('M16', { creatorId: c.id });
                            }}
                            className="w-8 h-8 rounded-full bg-[#FF1485] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(241,0,130,0.42)] cursor-pointer"
                            aria-label="Chat"
                          >
                            <MessageCircle className="w-4 h-4 fill-white" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {list.length === 0 && (
                <div className="col-span-2 bg-white border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#765C89]">
                  No profiles match your filter.
                </div>
              )}
            </div>
          </div>
        </div>
      </MobileShell>
    );
  }

  // ============== M04 • Discover filters ==============
  if (screenId === 'M04') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="discover" />}>
        <MobileHeader title="Discover filters" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <h2 className="font-display font-bold text-xl text-[#301050]">Find your preference</h2>
            <SelectInput
              label="Age range"
              value={filters.ageRange}
              onChange={(e) => setFilters({ ...filters, ageRange: e.target.value })}
              options={['18 - 25', '18 - 35', '25 - 40', 'All ages (18+)']}
            />
            <SelectInput
              label="Language"
              value={filters.language}
              onChange={(e) => setFilters({ ...filters, language: e.target.value })}
              options={['All', ...JOD_LANGUAGES.map((l) => l.name)]}
            />
            <SelectInput
              label="Location"
              value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              options={['All India', 'Hyderabad', 'Bengaluru', 'Mumbai', 'Chennai']}
            />
            <SelectInput
              label="Availability"
              value={filters.availability}
              onChange={(e) => setFilters({ ...filters, availability: e.target.value })}
              options={['All', 'Online now']}
            />
            <SelectInput
              label="Rating"
              value={filters.rating}
              onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
              options={['4+', '4.5+', 'All']}
            />
            <div className="bg-white border border-[#EED9F0] rounded-2xl px-4 py-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#301050]">Verified only</div>
                <div className="text-xs text-[#765C89]">{filters.verifiedOnly ? 'Enabled' : 'Disabled'}</div>
              </div>
              <ToggleSwitch
                checked={filters.verifiedOnly}
                onChange={(v) => setFilters({ ...filters, verifiedOnly: v })}
              />
            </div>
          </div>
          <PrimaryButton
            onClick={() => {
              notify('Discovery filters applied', 'success');
              navigate('M02');
            }}
          >
            Apply filters
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M05 • Enhanced Creator Profile ==============
  if (screenId === 'M05' && selectedCreator) {
    const isFav = (maleUser?.favourites || []).includes(selectedCreator.id);
    const chatRate = getRate('private_chat')?.maleCoinsPerMin ?? 5;
    const audioRate = getRate('audio_call')?.maleCoinsPerMin ?? 10;
    const videoRate = getRate('video_call')?.maleCoinsPerMin ?? 20;
    const distKm = calcDistanceKm(
      maleUser?.latitude,
      maleUser?.longitude,
      selectedCreator.latitude,
      selectedCreator.longitude
    );

    return (
      <MobileShell bottomNav={<MaleBottomNav active="discover" />}>
        <MobileHeader
          title={selectedCreator.displayName}
          rightSlot={
            <button
              type="button"
              onClick={async () => {
                await api('/api/users/favourite', {
                  method: 'POST',
                  body: JSON.stringify({ targetId: selectedCreator.id }),
                });
                notify(
                  isFav
                    ? `Unfollowed ${selectedCreator.displayName}`
                    : `Following ${selectedCreator.displayName}! You will be notified when she goes Live or Online.`,
                  'success'
                );
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition shadow-xs ${isFav
                  ? 'bg-[#FCE5F4] text-[#7200D7] border border-[#EED9F0]'
                  : 'bg-gradient-to-r from-[#FF0F80] to-[#9B00D7] text-white'
                }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#F10082] text-[#F10082]' : ''}`} />
              <span>{isFav ? 'Following' : 'Follow'}</span>
            </button>
          }
        />
        <div className="p-4 pb-6 flex-1 flex flex-col gap-4">
          {/* Vibrant Hero Profile Card */}
          <div className="relative rounded-[28px] overflow-hidden aspect-[4/4.1] bg-gradient-to-br from-[#FF0F80] via-[#9B00D7] to-[#301050] border border-[#EED9F0] shadow-[0_16px_40px_rgba(114,0,215,0.22)]">
            {selectedCreator.avatarUrl || selectedCreator.photos?.[0] ? (
              <img
                src={selectedCreator.avatarUrl || selectedCreator.photos[0]}
                alt={selectedCreator.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-display font-extrabold text-7xl text-white/40">
                {selectedCreator.displayName[0]}
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#1A0533] via-[#1A0533]/65 to-transparent" />

            <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-white/95 text-[#7200D7] text-xs font-extrabold shadow flex items-center gap-1">
                <BadgeCheck className="w-3.5 h-3.5 text-sky-500" /> Verified
              </span>
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold text-white flex items-center gap-1.5 shadow ${selectedCreator.availabilityStatus === 'Online'
                    ? 'bg-emerald-600'
                    : selectedCreator.availabilityStatus === 'Busy'
                      ? 'bg-amber-600'
                      : 'bg-black/55 backdrop-blur-xs'
                  }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${selectedCreator.availabilityStatus === 'Online'
                      ? 'bg-emerald-300 animate-pulse'
                      : selectedCreator.availabilityStatus === 'Busy'
                        ? 'bg-amber-200'
                        : 'bg-white/60'
                    }`}
                />
                {selectedCreator.availabilityStatus}
              </span>
            </div>

            <div className="absolute bottom-3.5 inset-x-3.5 text-white flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-2xl leading-tight truncate">
                  {selectedCreator.displayName}, {selectedCreator.age}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-white/90 mt-1">
                  {selectedCreator.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-pink-300" />
                      {selectedCreator.city}
                      {distKm !== null ? ` • ${distKm} km` : ''}
                    </span>
                  )}
                  <span>• {(selectedCreator.languages || ['English', 'Hindi']).join(', ')}</span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await api('/api/users/favourite', {
                      method: 'POST',
                      body: JSON.stringify({ targetId: selectedCreator.id }),
                    });
                    notify(
                      isFav
                        ? `Unfollowed ${selectedCreator.displayName}`
                        : `Following ${selectedCreator.displayName}! You will be notified when she goes Live or Online.`,
                      'success'
                    );
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 cursor-pointer shadow ${isFav
                      ? 'bg-white text-[#7200D7]'
                      : 'bg-gradient-to-r from-[#FF0F80] to-[#9B00D7] text-white border border-white/40'
                    }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#F10082] text-[#F10082]' : ''}`} />
                  <span>{isFav ? 'Following' : 'Follow'}</span>
                </button>
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-xs text-amber-300 text-xs font-extrabold">
                  <Star className="w-3.5 h-3.5 fill-amber-300" /> {selectedCreator.rating.toFixed(1)}
                </div>
              </div>
            </div>
          </div>

          {/* Bio & Interests */}
          <div className="jod-gloss-card border border-[#EED9F0] rounded-3xl p-4 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#7200D7]">About {selectedCreator.displayName}</div>
            <p className="text-sm text-[#301050] leading-relaxed">
              {selectedCreator.bio || 'Friendly creator ready for fun conversations, audio calls, and live video sessions.'}
            </p>
            {(selectedCreator.interests || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedCreator.interests.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-[11px] font-bold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Vibrant Connect Action Cards */}
          {selectedCreator.availabilityStatus === 'Busy' && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800 font-semibold flex items-center justify-between gap-2">
              <span>{selectedCreator.displayName} is currently busy on another call, live stream, or group room.</span>
            </div>
          )}
          <div className="grid grid-cols-3 gap-2.5">
            {(() => {
              const videoBlocked = getServiceBlockReason(selectedCreator, 'video');
              const audioBlocked = getServiceBlockReason(selectedCreator, 'audio');
              const chatBlocked = getServiceBlockReason(selectedCreator, 'chat');
              return (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (videoBlocked) {
                        notify(videoBlocked, 'info');
                        return;
                      }
                      navigate('M20', { creatorId: selectedCreator.id });
                    }}
                    className={`rounded-2xl p-3 text-white shadow-[0_8px_20px_rgba(241,0,130,0.3)] flex flex-col items-center text-center gap-1 cursor-pointer transition ${
                      videoBlocked
                        ? 'bg-gray-400/90 opacity-75'
                        : 'bg-gradient-to-br from-[#FF0F80] to-[#C600A8] hover:brightness-105 active:scale-[0.98]'
                    }`}
                  >
                    <Video className="w-5 h-5" />
                    <div className="font-display font-bold text-xs">
                      {selectedCreator.availability?.videoCalls === false
                        ? 'No Video'
                        : selectedCreator.availabilityStatus === 'Busy'
                          ? 'Busy'
                          : 'Video Call'}
                    </div>
                    <div className="text-[10px] text-white/90 font-semibold">{videoRate} coins/min</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (audioBlocked) {
                        notify(audioBlocked, 'info');
                        return;
                      }
                      navigate('M19', { creatorId: selectedCreator.id });
                    }}
                    className={`rounded-2xl p-3 text-white shadow-[0_8px_20px_rgba(114,0,215,0.28)] flex flex-col items-center text-center gap-1 cursor-pointer transition ${
                      audioBlocked
                        ? 'bg-gray-400/90 opacity-75'
                        : 'bg-gradient-to-br from-[#7200D7] to-[#4A0096] hover:brightness-105 active:scale-[0.98]'
                    }`}
                  >
                    <Phone className="w-5 h-5" />
                    <div className="font-display font-bold text-xs">
                      {selectedCreator.availability?.audioCalls === false
                        ? 'No Audio'
                        : selectedCreator.availabilityStatus === 'Busy'
                          ? 'Busy'
                          : 'Audio Call'}
                    </div>
                    <div className="text-[10px] text-white/90 font-semibold">{audioRate} coins/min</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (chatBlocked) {
                        notify(chatBlocked, 'info');
                        return;
                      }
                      sendConnectionRequest(selectedCreator.id, 'private_chat');
                    }}
                    className={`rounded-2xl p-3 border shadow-xs flex flex-col items-center text-center gap-1 cursor-pointer transition ${
                      chatBlocked
                        ? 'bg-gray-100 border-gray-200 text-gray-500 opacity-80'
                        : 'bg-white border-[#EED9F0] text-[#301050] hover:border-[#F10082] active:scale-[0.98]'
                    }`}
                  >
                    <MessageCircle className={`w-5 h-5 ${chatBlocked ? 'text-gray-400' : 'text-[#F10082]'}`} />
                    <div className="font-display font-bold text-xs">
                      {chatBlocked ? 'No Chat' : 'Private Chat'}
                    </div>
                    <div className="text-[10px] text-[#6B5082] font-semibold">{chatRate} coins/min</div>
                  </button>
                </>
              );
            })()}
          </div>

          {/* Send Gift CTA */}
          <button
            type="button"
            onClick={() => navigate('M35', { creatorId: selectedCreator.id })}
            className="w-full rounded-2xl p-3.5 bg-gradient-to-r from-[#FFF0F8] to-[#F5EBFF] border border-[#F3CBE7] flex items-center justify-between cursor-pointer hover:border-[#F10082] transition"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF0F80] to-[#9B00D7] text-white flex items-center justify-center shadow-xs">
                <Gift className="w-4 h-4" />
              </span>
              <div className="text-left">
                <div className="font-display font-bold text-xs text-[#301050]">Send a Virtual Gift</div>
                <div className="text-[11px] text-[#6B5082]">Make {selectedCreator.displayName}&apos;s day special</div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#F10082]" />
          </button>

          {(selectedCreator.photos || []).length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#7200D7]">Photos</div>
              <div className="grid grid-cols-3 gap-2">
                {selectedCreator.photos.slice(0, 6).map((url, idx) => (
                  <img
                    key={`${url}-${idx}`}
                    src={url}
                    alt={`${selectedCreator.displayName} ${idx + 1}`}
                    className="w-full aspect-square rounded-2xl object-cover border border-[#EED9F0]"
                  />
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-xs font-semibold pt-1">
            <span className="text-[#765C89]">
              {isFav ? 'Following • Live & online alerts enabled' : 'Follow to get Live & online alerts'}
            </span>
            <button
              type="button"
              onClick={() => navigate('M07', { creatorId: selectedCreator.id })}
              className="text-[#7200D7] hover:underline cursor-pointer"
            >
              Rate profile
            </button>
            <button
              type="button"
              onClick={() => navigate('M57', { targetId: selectedCreator.id })}
              className="text-[#765C89] hover:underline cursor-pointer"
            >
              Report
            </button>
          </div>
          <PrimaryButton onClick={() => navigate('M20', { creatorId: selectedCreator.id })}>
            Video Call Now • {videoRate} coins/min
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M07 • Rate a profile & M08 • Rating confirmation ==============
  if (screenId === 'M07') {
    const creator = selectedCreator || approvedCreators[0];
    return (
      <MobileShell bottomNav={<MaleBottomNav active="discover" />}>
        <MobileHeader title="Rate a profile" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="text-center space-y-4">
            <h2 className="font-display font-bold text-xl text-[#301050] text-left">
              How was your interaction?
            </h2>
            {creator && (
              <img
                src={creator.avatarUrl}
                alt={creator.displayName}
                className="w-24 h-24 rounded-full object-cover mx-auto border-4 border-[#FCE5F4]"
              />
            )}
            <div className="font-display font-bold text-lg text-[#301050]">
              {creator?.displayName || 'Creator'}
            </div>
            <div className="flex justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRatingStars(n)}
                  className="cursor-pointer transition hover:scale-110"
                >
                  <Star
                    className={`w-9 h-9 ${n <= ratingStars ? 'text-amber-400 fill-amber-400' : 'text-amber-400'
                      }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={4}
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="Write optional feedback"
              className="w-full bg-white border border-[#EED9F0] rounded-2xl p-4 text-sm text-[#301050] focus:outline-none focus:border-[#F10082]"
            />
          </div>
          <PrimaryButton
            onClick={async () => {
              await api('/api/ratings', {
                method: 'POST',
                body: JSON.stringify({
                  creatorId: creator?.id,
                  stars: ratingStars,
                  interactionType: params.interactionType || 'Audio call',
                  comment: ratingComment,
                }),
              });
              notify('Rating submitted!', 'success');
              navigate('M08', {
                creatorId: creator?.id,
                stars: ratingStars,
                interactionType: params.interactionType || 'Audio call',
              });
            }}
          >
            Submit rating
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M08') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="discover" />}>
        <MobileHeader title="Rating confirmation" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">Thanks for your feedback</h2>
            <StatusCircle variant="success" />
            <div className="space-y-3 mt-2">
              <CardRow title="Rating" subtitle={`${params.stars || 5} stars`} showChevron={false} />
              <CardRow
                title="Interaction"
                subtitle={params.interactionType || 'Audio call'}
                showChevron={false}
              />
              <CardRow title="Status" subtitle="Submitted for moderation" showChevron={false} />
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M05', { creatorId: params.creatorId })}>
            Back to profile
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M09–M13 • Random Connect Flow ==============
  if (screenId === 'M09') {
    const rChat = getRate('random_chat')?.maleCoinsPerMin ?? 5;
    const rAudio = getRate('random_audio')?.maleCoinsPerMin ?? 10;
    const rVideo = getRate('random_video')?.maleCoinsPerMin ?? 20;
    const options: Array<{ id: ServiceType; title: string; sub: string }> = [
      { id: 'random_chat', title: 'Random chat', sub: `${rChat} coins/min` },
      { id: 'random_audio', title: 'Random audio', sub: `${rAudio} coins/min` },
      { id: 'random_video', title: 'Random video', sub: `${rVideo} coins/min` },
    ];
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MobileHeader
          brandMode="male"
          coinBalance={coinBalance}
          unreadCount={unreadNotifs}
          onCoinClick={() => navigate('M39')}
          onBellClick={() => navigate('M49')}
        />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Meet someone new</h2>
            {options.map((opt) => (
              <CardRow
                key={opt.id}
                title={opt.title}
                subtitle={opt.sub}
                icon={<Check className={`w-4 h-4 ${randomType === opt.id ? 'text-[#F10082]' : 'opacity-30'}`} />}
                className={randomType === opt.id ? 'border-[#F10082] bg-[#FFF9FD]' : ''}
                onClick={() => setRandomType(opt.id)}
              />
            ))}
            <SelectInput
              label="Language preference"
              value={randomLang}
              onChange={(e) => setRandomLang(e.target.value)}
              options={['Telugu / English', 'Hindi / English', 'English', 'All Languages']}
            />
          </div>
          <PrimaryButton onClick={() => navigate('M10', { serviceType: randomType })}>
            Find a match
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M10') {
    const svc = (params.serviceType || randomType) as ServiceType;
    const rate = getRate(svc);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MobileHeader
          brandMode="male"
          coinBalance={coinBalance}
          onCoinClick={() => navigate('M39')}
          onBellClick={() => navigate('M49')}
        />
        <div className="p-5 flex-1 flex flex-col justify-between items-center text-center">
          <h2 className="font-display font-bold text-xl text-[#301050] self-start">
            Finding someone available
          </h2>
          <div className="my-6">
            <div className="w-40 h-40 rounded-full bg-[#FCE5F4] border-[14px] border-[#F10082]/25 flex items-center justify-center animate-pulse">
              <Search className="w-12 h-12 text-[#7200D7]" />
            </div>
            <div className="font-display font-bold text-lg text-[#7200D7] mt-4">Searching...</div>
          </div>
          <div className="w-full space-y-3">
            <CardRow title="Connection type" subtitle={rate?.label || 'Video call'} showChevron={false} />
            <CardRow
              title="Rate"
              subtitle={`${rate?.maleCoinsPerMin || 20} coins/min`}
              showChevron={false}
            />
            <OutlineButton onClick={() => navigate('M09')}>Cancel search</OutlineButton>
          </div>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M11') {
    const creator = selectedCreator || approvedCreators[0];
    const svc = (params.serviceType || 'random_video') as ServiceType;
    const rate = getRate(svc);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MobileHeader
          brandMode="male"
          coinBalance={coinBalance}
          onCoinClick={() => navigate('M39')}
          onBellClick={() => navigate('M49')}
        />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your suggested connection</h2>
            {creator && (
              <div className="relative rounded-3xl overflow-hidden aspect-[4/3]">
                <img src={creator.avatarUrl} alt={creator.displayName} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white text-[#7200D7] text-xs font-bold">
                  Verified
                </span>
              </div>
            )}
            <div className="font-bold text-sm text-[#301050]">
              {creator?.displayName}, {creator?.age} • Verified
            </div>
            <div className="text-xs text-[#765C89]">Language: {creator?.languages.join(', ')}</div>
            <KeyValueRow label={rate?.label || 'Video'} value={`${rate?.maleCoinsPerMin || 20} coins/min`} />
            <KeyValueRow label="Consent" value="Request required" />
          </div>
          <PrimaryButton onClick={() => creator && sendConnectionRequest(creator.id, svc, true)}>
            Send {svc.includes('video') ? 'video' : svc.includes('audio') ? 'audio' : 'chat'} request
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M12') {
    const creator = selectedCreator || approvedCreators[0];
    const svc = (params.serviceType || 'video_call') as ServiceType;
    const rate = getRate(svc);
    const isTimedOut =
      waitSeconds === 0 || currentReq?.status === 'Timed out' || currentReq?.status === 'Cancelled';
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MobileHeader
          brandMode="male"
          coinBalance={coinBalance}
          onCoinClick={() => navigate('M39')}
          onBellClick={() => navigate('M49')}
        />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">
              {isTimedOut ? 'No answer right now' : 'Waiting for acceptance'}
            </h2>
            <StatusCircle variant={isTimedOut ? 'danger' : 'success'} />
            <div className="space-y-3">
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 font-display font-bold text-sm text-[#250842] flex items-center justify-between">
                <span>
                  {creator?.displayName} • {rate?.label || 'Video call'} request
                </span>
                {!isTimedOut && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-extrabold tabular-nums">
                    {waitSeconds}s
                  </span>
                )}
              </div>
              <CardRow
                title="Rate"
                subtitle={`${rate?.maleCoinsPerMin || 20} coins/min`}
                showChevron={false}
              />
              <CardRow
                title="Status"
                subtitle={isTimedOut ? 'Request expired after 30s — 0 coins charged' : '0 coins charged until connected'}
                showChevron={false}
              />
            </div>
          </div>
          {isTimedOut ? (
            <div className="grid grid-cols-2 gap-3">
              <OutlineButton onClick={() => navigate('M05', { creatorId: creator?.id })}>Back</OutlineButton>
              <PrimaryButton onClick={() => creator && sendConnectionRequest(creator.id, svc)}>
                Request again
              </PrimaryButton>
            </div>
          ) : (
            <PrimaryButton
              onClick={async () => {
                if (params.requestId) {
                  await api(`/api/requests/${params.requestId}/respond`, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'cancel' }),
                  });
                }
                navigate('M02');
              }}
            >
              Cancel request
            </PrimaryButton>
          )}
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M13') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MobileHeader
          brandMode="male"
          coinBalance={coinBalance}
          onCoinClick={() => navigate('M39')}
          onBellClick={() => navigate('M49')}
        />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">Not available right now</h2>
            <StatusCircle variant="danger" />
            <div className="space-y-3">
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 font-display font-bold text-sm text-[#250842]">
                Your request was declined.
              </div>
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 font-display font-bold text-sm text-[#250842]">
                No coins charged.
              </div>
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 font-display font-bold text-sm text-[#250842]">
                Try another available profile.
              </div>
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M02')}>Discover profiles</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M14–M18 • Chats ==============
  if (screenId === 'M14') {
    const convs = (db?.conversations || []).filter((c) => c.maleId === maleUser?.id);
    const totalUnread = convs.reduce((s, c) => s + c.unreadMale, 0);
    const filteredConvs = convs.filter((conv) => {
      if (chatTab === 'Unread') return conv.unreadMale > 0;
      if (chatTab === 'Online') {
        const partner = db?.users.find((u) => u.id === conv.femaleId);
        return partner?.availabilityStatus === 'Online';
      }
      return true;
    });

    return (
      <MobileShell bottomNav={<MaleBottomNav active="chats" />}>
        <MaleBrandHeader />
        <div className="px-3.5 pt-1 pb-20 flex-1 flex flex-col gap-3 relative">
          <div className="space-y-3">
            <div>
              <h2 className="font-display font-extrabold text-[22px] text-[#4A0D7A] leading-tight tracking-tight">
                Chats
              </h2>
              <p className="text-[12px] text-[#5E4E70] mt-0.5 font-medium">Your conversations</p>
            </div>
            <div className="flex items-center justify-between gap-1.5 pt-1">
              {[
                { label: 'All', active: chatTab === 'All', onClick: () => setChatTab('All') },
                { label: 'Unread', badge: totalUnread > 0 ? totalUnread : undefined, active: chatTab === 'Unread', onClick: () => setChatTab('Unread') },
                { label: 'Online', dot: true, active: chatTab === 'Online', onClick: () => setChatTab('Online') },
                { label: 'Calls', icon: <Phone className="w-3.5 h-3.5 text-[#F10082] fill-[#F10082]" />, active: false, onClick: () => navigate('M26') },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.onClick}
                  className={`relative flex-1 py-1.5 px-2.5 rounded-full text-[11.5px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition cursor-pointer ${chip.active
                      ? 'bg-[#F10082] text-white border border-[#F10082]'
                      : 'bg-white border border-[#E5C9E8] text-[#250842] hover:border-[#F10082]'
                    }`}
                >
                  {'dot' in chip && chip.dot && (
                    <span className={`w-2 h-2 rounded-full ${chip.active ? 'bg-emerald-300' : 'bg-[#16A34A]'}`} />
                  )}
                  {'icon' in chip && chip.icon}
                  <span>{chip.label}</span>
                  {'badge' in chip && typeof chip.badge === 'number' && chip.badge > 0 && (
                    <span className="absolute -top-2 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F10082] text-white text-[9.5px] font-extrabold flex items-center justify-center leading-none shadow-xs">
                      {chip.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="divide-y divide-[#F0DDF4]/80">
              {filteredConvs.map((conv, idx) => {
                const partner = db?.users.find((u) => u.id === conv.femaleId);
                const isOnline = partner?.availabilityStatus === 'Online';
                const lastSeenLabels = ['Last seen 10 min ago', 'Last seen 30 min ago', 'Last seen 1 hour ago', 'Last seen 2 days ago'];
                return (
                  <div
                    key={conv.id}
                    onClick={() => navigate('M16', { conversationId: conv.id, creatorId: conv.femaleId })}
                    className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/60 rounded-2xl px-1 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-[52px] h-[52px] rounded-full p-[2px] bg-gradient-to-tr from-[#F10082] to-[#7200D7] shrink-0 shadow-xs">
                        <div className="w-full h-full rounded-full overflow-hidden border border-white bg-[#FCE5F4] flex items-center justify-center font-bold text-[#F10082]">
                          {partner?.avatarUrl ? (
                            <img src={partner.avatarUrl} alt={partner.displayName} className="w-full h-full object-cover" />
                          ) : (
                            'C'
                          )}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[14px] text-[#250842] flex items-center gap-1.5 truncate">
                          <span>{partner?.displayName || 'Creator'}{partner?.age ? `, ${partner.age}` : ''}</span>
                          <BadgeCheck className="w-4 h-4 fill-[#1DA1F2] text-white shrink-0" />
                          {isOnline ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A34A]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" /> Online
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#6B5082] font-normal truncate">
                              {lastSeenLabels[idx % lastSeenLabels.length]}
                            </span>
                          )}
                        </div>
                        <div className="text-[12.5px] text-[#5E4E70] mt-0.5 truncate">{conv.lastMessage}</div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-[11px] text-[#5E4E70] font-medium">{conv.lastMessageAt}</span>
                      {conv.unreadMale > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#F10082] text-white text-[11px] font-extrabold flex items-center justify-center shadow-xs">
                          {conv.unreadMale}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredConvs.length === 0 && (
                <div className="py-8 text-center text-xs text-[#6B5082]">
                  No conversations in this tab yet.
                </div>
              )}
            </div>
          </div>

          {/* Floating Compose Button */}
          <button
            type="button"
            onClick={() => setShowComposeSheet(true)}
            className="fixed bottom-24 right-5 sm:absolute sm:bottom-4 sm:right-4 w-13 h-13 rounded-full bg-gradient-to-br from-[#A600E6] to-[#7200D7] text-white flex items-center justify-center shadow-[0_8px_22px_rgba(114,0,215,0.4)] cursor-pointer hover:brightness-105 transition z-10"
            aria-label="Compose message"
          >
            <SquarePen className="w-5 h-5" />
          </button>

          {/* Quick Compose Sheet */}
          {showComposeSheet && (
            <div
              className="fixed inset-0 z-40 bg-[#250842]/45 backdrop-blur-xs flex items-end justify-center"
              onClick={() => setShowComposeSheet(false)}
            >
              <div
                className="w-full max-w-[430px] bg-white rounded-t-[28px] p-4 pb-6 shadow-2xl border-t border-[#EED9F0] space-y-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-extrabold text-[17px] text-[#250842]">New Message</h3>
                    <p className="text-[11.5px] text-[#6B5082]">Select a creator to start chatting</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowComposeSheet(false)}
                    className="w-8 h-8 rounded-full bg-[#FCE5F4] text-[#F10082] flex items-center justify-center cursor-pointer"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#F3E6F7]">
                  {approvedCreators.map((c) => {
                    const existing = convs.find((cv) => cv.femaleId === c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setShowComposeSheet(false);
                          navigate('M16', { conversationId: existing?.id, creatorId: c.id });
                        }}
                        className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FFF5FC] rounded-xl px-1.5 cursor-pointer transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={c.avatarUrl}
                            alt={c.displayName}
                            className="w-11 h-11 rounded-full object-cover border border-[#F3D8EC] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-[13.5px] text-[#250842] flex items-center gap-1 truncate">
                              <span>{c.displayName}, {c.age}</span>
                              <BadgeCheck className="w-3.5 h-3.5 fill-[#1DA1F2] text-white shrink-0" />
                            </div>
                            <div className="text-[11px] text-[#6B5082] flex items-center gap-1">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${c.availabilityStatus === 'Online'
                                    ? 'bg-[#16A34A]'
                                    : c.availabilityStatus === 'Busy'
                                      ? 'bg-amber-500'
                                      : 'bg-[#765C89]/50'
                                  }`}
                              />
                              <span>{c.availabilityStatus}</span>
                              <span>• {c.city}</span>
                            </div>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-[11px] font-bold shrink-0">
                          Message
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M15') {
    const reqs = (db?.requests || []).filter((r) => r.maleId === maleUser?.id);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="chats" />}>
        <MobileHeader title="Message requests" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Message requests</h2>
            {reqs.map((r) => (
              <CardRow
                key={r.id}
                title={r.femaleName}
                subtitle={`${r.status} • ${r.createdAt}`}
                icon={r.femaleName[0]}
                onClick={() => navigate('M05', { creatorId: r.femaleId })}
              />
            ))}
          </div>
          <PrimaryButton onClick={() => navigate('M14')}>Manage requests</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M16') {
    const conv =
      db?.conversations.find((c) => c.id === params.conversationId) ||
      (params.creatorId
        ? db?.conversations.find((c) => c.maleId === maleUser?.id && c.femaleId === params.creatorId)
        : db?.conversations.find((c) => c.maleId === maleUser?.id));
    const partner = db?.users.find((u) => u.id === (conv?.femaleId || params.creatorId)) || approvedCreators[0];
    const msgs = (db?.messages || []).filter((m) => m.conversationId === conv?.id);
    const chatRate = getRate('private_chat')?.maleCoinsPerMin ?? 5;

    return (
      <MobileShell bottomNav={<MaleBottomNav active="chats" />}>
        <MobileHeader
          title="Private chat"
          rightSlot={
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigate('M17', { conversationId: conv?.id, creatorId: partner?.id })}
                className="text-xs font-bold text-[#7200D7] px-2 py-1 rounded-lg hover:bg-[#FCE5F4] cursor-pointer"
              >
                Media
              </button>
              <button
                type="button"
                onClick={() => navigate('M18', { conversationId: conv?.id, creatorId: partner?.id })}
                className="text-xs font-bold text-[#F10082] px-2 py-1 rounded-lg hover:bg-[#FCE5F4] cursor-pointer"
              >
                Options
              </button>
            </div>
          }
        />
        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#301050] mb-2">
              {partner?.displayName} • {partner?.availabilityStatus || 'Online'}
            </h2>
            <div className="bg-white border border-[#EED9F0] rounded-2xl p-3 flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                {partner?.avatarUrl && (
                  <img src={partner.avatarUrl} alt={partner.displayName} className="w-10 h-10 rounded-full object-cover" />
                )}
                <div>
                  <div className="font-bold text-xs text-[#301050]">Active conversation</div>
                  <div className="text-[11px] text-[#765C89]">Admin-set rate applies</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const reason = getServiceBlockReason(partner, 'audio');
                    if (reason) {
                      notify(reason, 'info');
                      return;
                    }
                    navigate('M19', { creatorId: partner?.id });
                  }}
                  className={`p-2 rounded-full cursor-pointer ${partner?.availabilityStatus === 'Busy' || partner?.availability?.audioCalls === false
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-[#FCE5F4] text-[#F10082]'
                    }`}
                  title={getServiceBlockReason(partner, 'audio') || 'Audio call'}
                >
                  <Phone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const reason = getServiceBlockReason(partner, 'video');
                    if (reason) {
                      notify(reason, 'info');
                      return;
                    }
                    navigate('M20', { creatorId: partner?.id });
                  }}
                  className={`p-2 rounded-full cursor-pointer ${partner?.availabilityStatus === 'Busy' || partner?.availability?.videoCalls === false
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-[#FCE5F4] text-[#7200D7]'
                    }`}
                  title={getServiceBlockReason(partner, 'video') || 'Video call'}
                >
                  <Video className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('M35', { creatorId: partner?.id, context: 'Chat' })}
                  className="p-2 rounded-full bg-[#FCE5F4] text-[#F10082] cursor-pointer"
                  title="Send gift"
                >
                  <Gift className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {msgs.map((m) => {
                const isMine = m.senderId === maleUser?.id;
                return (
                  <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm shadow-xs ${isMine
                          ? 'jod-gradient text-white rounded-br-sm'
                          : 'jod-gloss-card border border-[#EED9F0] text-[#301050] rounded-bl-sm'
                        }`}
                    >
                      {m.kind === 'photo' && (m.text.startsWith('http') || m.text.startsWith('/')) ? (
                        <img src={m.text} alt="Shared photo" className="w-48 max-w-full rounded-xl mb-1 object-cover" />
                      ) : (
                        <div>{m.text}</div>
                      )}
                      <div className={`text-[10px] mt-1 text-right ${isMine ? 'text-white/80' : 'text-[#765C89]'}`}>
                        {m.createdAt}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold">
              Rate: {chatRate} coins/min
            </span>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                let targetConvId = conv?.id;
                if (!targetConvId && partner?.id) {
                  const started = await api<{ conversation: { id: string } }>('/api/chats/start', {
                    method: 'POST',
                    body: JSON.stringify({ femaleId: partner.id }),
                  });
                  targetConvId = started.conversation.id;
                }
                if (!targetConvId) return;
                await api(`/api/chats/${targetConvId}/messages`, {
                  method: 'POST',
                  body: JSON.stringify({ text: chatText }),
                });
                setChatText('');
              }}
              className="flex items-center gap-2"
            >
              <label className="w-12 h-12 rounded-2xl bg-white border border-[#EED9F0] text-[#7200D7] flex items-center justify-center shrink-0 cursor-pointer hover:border-[#F10082] transition">
                <Camera className="w-5 h-5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file || !conv) return;
                    try {
                      notify('Uploading photo...', 'info');
                      const url = await uploadMedia(file, 'chat', 'male');
                      await api(`/api/chats/${conv.id}/messages`, {
                        method: 'POST',
                        body: JSON.stringify({ text: url, kind: 'photo' }),
                      });
                      notify('Photo sent!', 'success');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to send photo', 'error');
                    }
                  }}
                />
              </label>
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

  if (screenId === 'M17') {
    const partner = selectedCreator || approvedCreators[0];
    const sentGiftsCount = (db?.giftTransactions || []).filter(
      (g) => g.senderId === maleUser?.id && g.receiverId === partner?.id
    ).length;
    return (
      <MobileShell bottomNav={<MaleBottomNav active="chats" />}>
        <MobileHeader title="Chat media" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h2 className="font-display font-bold text-xl text-[#301050]">Shared media</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { title: 'Photos', sub: `${partner?.photos.length || 3} shared`, img: partner?.avatarUrl },
                { title: 'Gifts', sub: `${sentGiftsCount} sent`, img: '/src/assets/images/profile_priya_1797869166092.jpg' },
                { title: 'Links', sub: 'No links', img: '/src/assets/images/profile_riya_1797869165445.jpg' },
              ].map((card) => (
                <div key={card.title} className="jod-gloss-card border border-[#EED9F0] rounded-3xl overflow-hidden shadow-[0_6px_18px_rgba(48,16,80,0.06)]">
                  <img src={card.img} alt={card.title} className="w-full h-28 object-cover" />
                  <div className="p-3 text-center">
                    <div className="font-display font-bold text-sm text-[#250842]">{card.title}</div>
                    <div className="text-xs text-[#6B5082]">{card.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M16', params)}>Back to chat</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M18') {
    const conv = db?.conversations.find((c) => c.id === params.conversationId) || db?.conversations[0];
    const isMuted = Boolean(conv?.mutedBy.includes(maleUser?.id || ''));
    return (
      <MobileShell bottomNav={<MaleBottomNav active="chats" />}>
        <MobileHeader title="Chat options" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Conversation settings</h2>
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <div className="font-display font-bold text-sm text-[#250842]">Mute chat</div>
                <div className="text-xs text-[#6B5082]">{isMuted ? 'On' : 'Off'}</div>
              </div>
              <ToggleSwitch
                checked={isMuted}
                onChange={async () => {
                  if (conv) await api(`/api/chats/${conv.id}/mute`, { method: 'POST' });
                }}
              />
            </div>
            <CardRow
              title="View profile"
              subtitle="Open"
              icon={<Check className="w-4 h-4" />}
              onClick={() => navigate('M05', { creatorId: conv?.femaleId })}
            />
            <CardRow
              title="Clear conversation"
              subtitle="On this device"
              icon={<Check className="w-4 h-4" />}
              onClick={async () => {
                if (conv) {
                  await api(`/api/chats/${conv.id}/clear`, { method: 'POST' });
                  notify('Conversation cleared', 'info');
                }
              }}
            />
            <CardRow
              title="Block user"
              subtitle="Manage"
              icon={<Check className="w-4 h-4" />}
              onClick={() => navigate('M55', { targetId: conv?.femaleId })}
            />
            <CardRow
              title="Report conversation"
              subtitle="Submit"
              icon={<Check className="w-4 h-4" />}
              onClick={() => navigate('M57', { targetId: conv?.femaleId })}
            />
          </div>
          <PrimaryButton onClick={() => navigate('M16', params)}>Done</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M19–M26 • Audio & Video Calls ==============
  if (screenId === 'M19' || screenId === 'M20') {
    const isVideo = screenId === 'M20';
    const creator = selectedCreator || approvedCreators[0];
    const rate = getRate(isVideo ? 'video_call' : 'audio_call');
    const freeMin = Math.floor((isVideo ? maleUser?.freeVideoSeconds || 0 : maleUser?.freeAudioSeconds || 0) / 60);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="chats" />}>
        <MobileHeader title={isVideo ? 'Video request' : 'Audio request'} />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">
              {isVideo ? `Video call with ${creator?.displayName}` : `Audio call with ${creator?.displayName}`}
            </h2>
            {creator && (
              <img
                src={creator.avatarUrl}
                alt={creator.displayName}
                className="w-24 h-24 rounded-full object-cover mx-auto border-4 border-[#FCE5F4]"
              />
            )}
            <div className="text-center font-bold text-sm text-[#301050]">Request details</div>
            <KeyValueRow label="Rate" value={`${rate?.maleCoinsPerMin || (isVideo ? 20 : 10)} coins/min`} />
            <KeyValueRow label="Free time" value={`${freeMin} minute${freeMin === 1 ? '' : 's'} available`} />
            <KeyValueRow label="Balance" value={`${coinBalance.toLocaleString('en-IN')} coins`} />
            <KeyValueRow label="Billing" value="Starts only when connected" />
            {(() => {
              const blockReason = getServiceBlockReason(creator, isVideo ? 'video' : 'audio');
              return blockReason ? (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800 font-semibold">
                  {blockReason}
                </div>
              ) : null;
            })()}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <OutlineButton onClick={() => navigate('M05', { creatorId: creator?.id })}>
              Decline / Cancel
            </OutlineButton>
            <PrimaryButton
              disabled={Boolean(getServiceBlockReason(creator, isVideo ? 'video' : 'audio'))}
              onClick={() => {
                const reason = getServiceBlockReason(creator, isVideo ? 'video' : 'audio');
                if (reason) {
                  notify(reason, 'info');
                  return;
                }
                if (creator) sendConnectionRequest(creator.id, isVideo ? 'video_call' : 'audio_call');
              }}
            >
              {getServiceBlockReason(creator, isVideo ? 'video' : 'audio')
                ? 'Unavailable'
                : isVideo
                  ? 'Send video request'
                  : 'Send audio request'}
            </PrimaryButton>
          </div>
        </div>
      </MobileShell>
    );
  }

  // M21 • Outgoing audio call
  if (screenId === 'M21') {
    const creator = selectedCreator || approvedCreators[0];
    const isTimedOut =
      waitSeconds === 0 || currentReq?.status === 'Timed out' || currentReq?.status === 'Cancelled';
    return (
      <MobileShell dark>
        <div className="flex-1 flex flex-col justify-between items-center p-6 text-center">
          <div className="pt-8">
            <h2 className="font-display font-bold text-2xl text-white">
              {isTimedOut ? 'No answer' : `Calling ${creator?.displayName || 'Creator'}...`}
            </h2>
          </div>
          <div>
            {creator && (
              <div className="relative inline-block">
                {!isTimedOut && <span className="absolute -inset-3 rounded-full bg-white/15 animate-ping" />}
                <img
                  src={creator.avatarUrl}
                  alt={creator.displayName}
                  className="relative w-32 h-32 rounded-full object-cover mx-auto border-4 border-white/60 shadow-[0_12px_36px_rgba(241,0,130,0.45)]"
                />
              </div>
            )}
            <div className="text-sm font-bold text-white mt-6">
              {isTimedOut ? 'Request timed out after 30s' : `Awaiting acceptance • ${waitSeconds}s`}
            </div>
            <div className="inline-block px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs text-white/90 mt-2">
              No coins charged
            </div>
          </div>
          {isTimedOut ? (
            <div className="w-full grid grid-cols-2 gap-3 pb-6">
              <OutlineButton onClick={() => navigate('M05', { creatorId: creator?.id })}>Back</OutlineButton>
              <PrimaryButton onClick={() => creator && sendConnectionRequest(creator.id, 'audio_call')}>
                Request again
              </PrimaryButton>
            </div>
          ) : (
            <div className="w-full space-y-4 pb-6">
              <div className="flex justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setCallMuted(!callMuted)}
                  className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                >
                  {callMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOff(!camOff)}
                  className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                >
                  <Video className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowCallGifts(true)}
                  className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
                  title="Send gift"
                >
                  <Gift className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (params.requestId) {
                      await api(`/api/requests/${params.requestId}/respond`, {
                        method: 'POST',
                        body: JSON.stringify({ action: 'cancel' }),
                      });
                    }
                    navigate('M01');
                  }}
                  className="w-12 h-12 rounded-full bg-[#F10082] flex items-center justify-center cursor-pointer shadow-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="text-sm font-bold text-white">Cancel call</div>
            </div>
          )}
        </div>
      </MobileShell>
    );
  }

  // M22 • Active audio call & M23 • Active video call
  if (screenId === 'M22' || screenId === 'M23') {
    const isVideo = screenId === 'M23';
    const ses = activeSession;
    const creator =
      db?.users.find((u) => u.id === (ses?.femaleId || params.creatorId)) || approvedCreators[0];
    const rateNum = ses?.maleCoinsPerMin ?? (isVideo ? 20 : 10);

    return (
      <MobileShell dark>
        <div className="relative flex-1 flex flex-col justify-between items-center p-5 text-center">
          <div className="pt-2 flex flex-col items-center gap-1">
            <h2 className="font-display font-bold text-xl text-white">
              {creator?.displayName || 'Creator'}
            </h2>
            <div className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-bold text-white tabular-nums">
              {formatDuration(ses?.durationSeconds || 0)} • {Math.round(ses?.coinsDeducted || 0)} coins
            </div>
          </div>

          {isVideo ? (
            <div
              className={
                isCallFullscreen
                  ? 'fixed inset-0 z-50 bg-[#1A0630] overflow-hidden'
                  : 'relative w-full flex-1 my-4 rounded-3xl overflow-hidden shadow-2xl bg-[#230D41] min-h-[380px]'
              }
            >
              {/* Remote video (full when !swapVideoView, PiP when swapVideoView) */}
              <video
                ref={maleRtc.remoteVideoRef}
                autoPlay
                playsInline
                muted
                onClick={() => swapVideoView && setSwapVideoView(false)}
                className={
                  swapVideoView
                    ? `absolute top-3 right-3 w-22 h-32 rounded-2xl object-cover border-2 border-white/40 shadow-xl z-20 cursor-pointer ${maleRtc.hasRemoteVideo ? 'block' : 'hidden'}`
                    : `absolute inset-0 w-full h-full object-cover z-0 ${maleRtc.hasRemoteVideo ? 'block' : 'hidden'}`
                }
              />
              {!maleRtc.hasRemoteVideo && (
                <div
                  onClick={() => swapVideoView && setSwapVideoView(false)}
                  className={
                    swapVideoView
                      ? 'absolute top-3 right-3 w-22 h-32 rounded-2xl overflow-hidden border-2 border-white/40 shadow-xl z-20 cursor-pointer bg-[#230D41]'
                      : 'absolute inset-0 w-full h-full z-0'
                  }
                >
                  <img
                    src={creator?.avatarUrl}
                    alt={creator?.displayName}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Local video (PiP when !swapVideoView, full when swapVideoView) */}
              <video
                ref={maleRtc.localVideoRef}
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
                      : 'absolute top-3 right-3 w-22 h-32 rounded-2xl bg-[#230D41]/90 border-2 border-white/30 shadow-xl z-20 flex items-center justify-center cursor-pointer'
                  }
                >
                  <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#7200D7] text-white font-bold text-sm flex items-center justify-center shadow">
                    {(maleUser?.displayName || 'R')[0]}
                  </span>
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
              <img
                src={creator?.avatarUrl}
                alt={creator?.displayName}
                className="w-32 h-32 rounded-full object-cover mx-auto border-4 border-white/30 shadow-xl"
              />
              <div className="text-xs text-white/75 mt-5">
                {callMuted ? 'Mic muted' : 'Mic on'} • Recording off
              </div>
            </div>
          )}

          <div className="w-full space-y-3 pb-4">
            <div className="flex justify-center gap-4">
              <button
                type="button"
                onClick={() => setCallMuted(!callMuted)}
                className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                {callMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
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
                  onClick={() => void maleRtc.switchCamera()}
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
                title="Send gift"
              >
                <Gift className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (ses) {
                    await api(`/api/sessions/${ses.id}/end`, { method: 'POST' });
                    navigate('M25', { sessionId: ses.id });
                  } else {
                    navigate('M25');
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
                onClick={() => navigate('M01')}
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
            mode="send"
            receiverId={creator?.id}
            receiverName={creator?.displayName}
          />
        </div>
      </MobileShell>
    );
  }

  // M24 • Low coin alert
  if (screenId === 'M24') {
    const rate = getRate((params.serviceType as ServiceType) || 'video_call');
    return (
      <MobileShell bottomNav={<MaleBottomNav active="chats" />}>
        <MobileHeader title="Low coin alert" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">Running low on coins</h2>
            <StatusCircle variant="danger" />
            <div className="space-y-3">
              <CardRow title="Balance" subtitle={`${coinBalance} coins`} showChevron={false} />
              <CardRow
                title={rate?.label || 'Video rate'}
                subtitle={`${rate?.maleCoinsPerMin || 20} coins/min`}
                showChevron={false}
              />
              <CardRow title="Session" subtitle="Will end if balance runs out" showChevron={false} />
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M40')}>Recharge now</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // M25 • Call summary
  if (screenId === 'M25') {
    const ses =
      db?.sessions.find((s) => s.id === params.sessionId) ||
      db?.sessions.find((s) => s.maleId === maleUser?.id);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="chats" />}>
        <MobileHeader title="Call summary" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <h2 className="font-display font-bold text-xl text-[#301050] mb-2">Call completed</h2>
            <KeyValueRow label="Partner" value={ses?.femaleName || 'Priya'} />
            <KeyValueRow label="Service" value={ses?.serviceType.replace('_', ' ') || 'Video call'} />
            <KeyValueRow label="Duration" value={formatDuration(ses?.durationSeconds ?? 0)} />
            <KeyValueRow label="Free duration" value={formatDuration(ses?.freeSecondsUsed ?? 0)} />
            <KeyValueRow label="Paid duration" value={formatDuration(ses?.paidSecondsUsed ?? 0)} />
            <KeyValueRow label="Coins deducted" value={Math.round(ses?.coinsDeducted || 0)} />
            <KeyValueRow label="Remaining balance" value={coinBalance.toLocaleString('en-IN')} highlight />
          </div>
          <PrimaryButton
            onClick={() =>
              navigate('M07', {
                creatorId: ses?.femaleId,
                interactionType: ses?.serviceType.includes('video') ? 'Video call' : 'Audio call',
              })
            }
          >
            Rate interaction
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // M26 • Call & gift history
  if (screenId === 'M26') {
    const calls = (db?.sessions || []).filter((s) => {
      if (s.maleId !== maleUser?.id) return false;
      if (historyFilter === 'Gifts') return false;
      if (historyFilter === 'Audio') return s.serviceType.includes('audio');
      if (historyFilter === 'Video') return s.serviceType.includes('video');
      if (historyFilter === 'Declined') return s.status === 'Declined';
      return true;
    });
    const gifts =
      historyFilter === 'All' || historyFilter === 'Gifts'
        ? (db?.giftTransactions || []).filter((g) => g.senderId === maleUser?.id)
        : [];
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Call & gift history" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your recent calls &amp; gifts</h2>
            <div className="flex gap-1.5 flex-wrap">
              {(['All', 'Audio', 'Video', 'Gifts', 'Declined'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setHistoryFilter(f)}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${historyFilter === f ? 'jod-gradient text-white' : 'bg-[#FCE5F4] text-[#7200D7]'
                    }`}
                >
                  {f}
                </button>
              ))}
            </div>
            {calls.map((c) => (
              <CardRow
                key={c.id}
                title={c.femaleName}
                subtitle={
                  c.status === 'Declined'
                    ? 'Declined • 0 coins'
                    : `${c.serviceType.includes('video') ? 'Video' : c.serviceType.includes('audio') ? 'Audio' : 'Chat'} • ${Math.max(
                      1,
                      Math.round(c.durationSeconds / 60)
                    )} min • ${Math.round(c.coinsDeducted)} coins`
                }
                icon={c.femaleName[0]}
                onClick={() => navigate('M25', { sessionId: c.id })}
              />
            ))}
            {gifts.map((g) => (
              <CardRow
                key={g.id}
                title={`🎁 ${g.giftName} → ${g.receiverName}`}
                subtitle={`${g.coins} coins • ${g.context} • ${g.createdAt}`}
                icon={<Gift className="w-4 h-4 text-[#F10082]" />}
              />
            ))}
            {calls.length === 0 && gifts.length === 0 && (
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-xs text-[#6B5082] text-center">
                No call or gift history yet.
              </div>
            )}
          </div>
          <PrimaryButton onClick={() => setHistoryFilter('All')}>Show all history</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M27–M34 • Live Streams & Group Rooms ==============
  if (screenId === 'M27') {
    const filteredLives = (() => {
      let list = [...liveStreams];
      if (liveFilter === 'Following') {
        list = list.filter((l) => (maleUser?.favourites || []).includes(l.hostId));
      } else if (liveFilter === 'Nearby' && maleUser?.city) {
        const myCity = maleUser.city.toLowerCase();
        list.sort((a, b) => {
          const aCity = approvedCreators.find((c) => c.id === a.hostId)?.city?.toLowerCase() === myCity ? 0 : 1;
          const bCity = approvedCreators.find((c) => c.id === b.hostId)?.city?.toLowerCase() === myCity ? 0 : 1;
          return aCity - bCity;
        });
      } else if (liveFilter === 'Popular') {
        list.sort((a, b) => (b.viewerCount || 0) - (a.viewerCount || 0));
      }
      return list;
    })();
    return (
      <MobileShell bottomNav={<MaleBottomNav active="live" />}>
        <MaleBrandHeader />
        <div className="px-3.5 pt-1 pb-4 flex-1 flex flex-col gap-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-extrabold text-[22px] text-[#4A0D7A] flex items-center gap-1.5 leading-tight tracking-tight">
                  <Radio className="w-5 h-5 text-[#F10082] stroke-[2.4]" /> Live Streams
                </h2>
                <p className="text-[11.5px] text-[#5E4E70] mt-0.5 font-medium">
                  Watch, Chat &amp; Go Live with Real People
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('M31')}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-[#FF0F80] via-[#D400A5] to-[#7200D7] text-white text-[12.5px] font-bold flex items-center gap-1.5 shadow-[0_6px_16px_rgba(241,0,130,0.3)] cursor-pointer shrink-0"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Group Rooms</span>
              </button>
            </div>
            <div className="flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { label: 'Popular' as const },
                { label: 'Nearby' as const, icon: <MapPin className="w-3.5 h-3.5 text-[#F10082]" /> },
                { label: 'Following' as const, icon: <Heart className="w-3.5 h-3.5 text-[#F10082]" /> },
                { label: 'New' as const, icon: <Sparkles className="w-3.5 h-3.5 text-[#F10082]" /> },
              ].map((chip) => {
                const isActive = liveFilter === chip.label;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setLiveFilter(chip.label)}
                    className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition ${isActive
                        ? 'bg-[#F10082] text-white border border-[#F10082]'
                        : 'bg-white border border-[#E5C9E8] text-[#250842]'
                      }`}
                  >
                    {!isActive && chip.icon}
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
            {filteredLives.length === 0 ? (
              <div className="bg-white/95 border border-[#EED9F0] rounded-3xl p-6 text-center space-y-3 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-[#FCE5F4] text-[#F10082] flex items-center justify-center mx-auto">
                  <Radio className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-display font-bold text-base text-[#301050]">
                    {liveFilter === 'Following' ? 'No followed creators live right now' : 'No live streams right now'}
                  </div>
                  <p className="text-xs text-[#6B5082] mt-1">
                    When a creator goes live, their stream will appear here automatically.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void refreshState()}
                    className="px-4 py-2 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#7200D7] text-white text-xs font-bold cursor-pointer shadow-sm"
                  >
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('M02')}
                    className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer"
                  >
                    Discover Creators
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {filteredLives.map((live) => {
                  const hostCreator = approvedCreators.find((c) => c.id === live.hostId || c.displayName === live.hostName);
                  const hostAge = hostCreator?.age || 24;
                  const hostImg = live.hostAvatar || hostCreator?.avatarUrl;
                  return (
                    <div
                      key={live.id}
                      onClick={() => navigate('M28', { liveId: live.id })}
                      className="rounded-[20px] p-[3px] bg-white border border-[#F3D8EC] shadow-[0_8px_20px_rgba(198,0,168,0.14)] cursor-pointer group"
                    >
                      <div className="relative rounded-[17px] overflow-hidden aspect-[1/1.12] bg-[#3B0054]">
                        {hostImg ? (
                          <img
                            src={hostImg}
                            alt={live.hostName}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#FF0F80] via-[#9B00D7] to-[#3B0054] flex items-center justify-center font-display font-extrabold text-4xl text-white">
                            {(live.hostName || 'L')[0]}
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#4B006E]/88 via-transparent to-[#F10082]/22" />
                        <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-[#F10082] text-white text-[10px] font-extrabold shadow-xs">
                          ◆ LIVE
                        </span>
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {live.viewerCount >= 1000
                            ? `${(live.viewerCount / 1000).toFixed(1)}K`
                            : live.viewerCount}
                        </span>
                        <div className="absolute bottom-2 left-2 right-2 text-white space-y-1.5">
                          <div>
                            <div className="font-extrabold text-[13px] flex items-center gap-1 drop-shadow-sm">
                              <span>{live.hostName}, {hostAge}</span>
                              <BadgeCheck className="w-3.5 h-3.5 fill-[#1DA1F2] text-white shrink-0" />
                            </div>
                            <div className="text-[10.5px] text-white/95 font-medium flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" /> Live Now
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate('M29', { liveId: live.id });
                              }}
                              className="flex-1 bg-white text-[#250842] font-extrabold text-[11px] py-1.5 rounded-full flex items-center justify-center gap-1 shadow-[0_4px_10px_rgba(0,0,0,0.16)] cursor-pointer"
                            >
                              <Video className="w-3.5 h-3.5 fill-[#F10082] text-[#F10082]" />
                              <span>Join Live</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate('M30', { liveId: live.id });
                              }}
                              className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FF1485] to-[#D400A5] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(241,0,130,0.42)] cursor-pointer shrink-0"
                              aria-label="Send gift"
                            >
                              <Gift className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M28') {
    const live = db?.liveStreams.find((l) => l.id === params.liveId) || liveStreams[0];
    const viewRate = getRate('live_viewing')?.maleCoinsPerMin ?? 5;
    return (
      <MobileShell bottomNav={<MaleBottomNav active="live" />}>
        <MobileHeader title="Live room details" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">{live?.hostName} is live</h2>
            {live && (
              <div className="relative rounded-3xl overflow-hidden aspect-[4/3]">
                <img src={live.hostAvatar} alt={live.hostName} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white text-[#7200D7] text-xs font-bold">
                  Verified
                </span>
              </div>
            )}
            <div className="font-bold text-sm text-[#301050]">{live?.title}</div>
            <KeyValueRow label="Viewers" value={live?.viewerCount.toLocaleString('en-IN') || '154'} />
            <KeyValueRow label="Entry" value="Free" />
            <KeyValueRow label="Viewing" value={`${viewRate} coins/min`} />
          </div>
          <PrimaryButton onClick={() => navigate('M29', { liveId: live?.id })}>Join live</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M29') {
    const live = db?.liveStreams.find((l) => l.id === params.liveId) || liveStreams[0];
    if (!live || live.status !== 'Live') {
      return (
        <MobileShell bottomNav={<MaleBottomNav active="live" />}>
          <MaleBrandHeader />
          <div className="p-5 flex-1 flex flex-col justify-center items-center text-center gap-4">
            <div className="w-16 h-16 rounded-3xl bg-[#FCE5F4] text-[#F10082] flex items-center justify-center shadow-sm">
              <Radio className="w-8 h-8" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-[#301050]">Live stream has ended</h2>
              <p className="text-xs text-[#6B5082] mt-1">
                {live?.hostName ? `${live.hostName} has ended this broadcast.` : 'This broadcast is no longer live.'}
              </p>
            </div>
            <PrimaryButton onClick={() => navigate('M27')}>Back to Live Streams</PrimaryButton>
          </div>
        </MobileShell>
      );
    }
    const viewRate = getRate('live_viewing')?.maleCoinsPerMin ?? 5;
    const hostCreator = approvedCreators.find((c) => c.id === live?.hostId || c.displayName === live?.hostName);
    const hostImg = live?.hostAvatar || hostCreator?.avatarUrl;
    return (
      <MobileShell dark>
        <div className="relative flex-1 h-full w-full overflow-hidden bg-[#120422] text-white select-none">
          <div ref={maleLiveKit.audioContainerRef} className="hidden" />

          {/* Full-bleed Live Video (fixed to screen, zero scroll) */}
          <video
            ref={maleLiveKit.remoteVideoRef}
            autoPlay
            playsInline
            className={`absolute inset-0 w-full h-full object-cover ${maleLiveKit.hasRemoteVideo ? 'block' : 'hidden'}`}
          />
          {!maleLiveKit.hasRemoteVideo && (
            hostImg ? (
              <img
                src={hostImg}
                alt={live?.hostName}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-[#3B0054] via-[#7200D7] to-[#120422] flex items-center justify-center font-display font-extrabold text-6xl text-white/35">
                {(live?.hostName || 'L')[0]}
              </div>
            )
          )}

          {/* Top & Bottom subtle legibility gradients */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 via-black/30 to-transparent z-10" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/85 via-black/45 to-transparent z-10" />

          {/* Top Floating HUD */}
          <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 bg-black/45 backdrop-blur-md border border-white/20 rounded-full pl-1.5 pr-3 py-1 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#7200D7] flex items-center justify-center font-bold text-xs shrink-0">
                {(live?.hostName || 'L')[0]}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate leading-tight">
                  {live?.hostName || 'Live Host'}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-white/85 tabular-nums">
                  <span className="inline-flex items-center gap-1 px-1.5 rounded-full bg-[#F10082] text-white font-extrabold text-[9px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    LIVE
                  </span>
                  <span>{viewRate} coins/min</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="px-2.5 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-xs font-bold flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                <span className="tabular-nums">{live?.viewerCount ?? 1}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('M27')}
                className="w-8 h-8 rounded-full bg-[#F10082] flex items-center justify-center cursor-pointer shadow-lg"
                title="Leave live"
                aria-label="Leave live"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Floating Live Comments + Gift & Comment Bar */}
          <div className="absolute bottom-3 inset-x-3 z-20 flex flex-col gap-2">
            <div className="max-h-36 overflow-y-auto flex flex-col items-start gap-1.5 pr-2">
              {(live?.comments || []).slice(-50).map((c) => {
                const isGiftMsg = c.text.includes('sent you');
                return (
                  <div
                    key={c.id}
                    className={`max-w-[88%] px-3 py-1.5 rounded-2xl backdrop-blur-sm text-[11.5px] leading-snug ${isGiftMsg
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
              })}
            </div>

            <div className="flex items-center gap-2">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!liveComment.trim() || !live) return;
                  try {
                    await api(`/api/live/${live.id}/comment`, {
                      method: 'POST',
                      body: JSON.stringify({ text: liveComment }),
                    });
                    setLiveComment('');
                  } catch (err: any) {
                    notify(err.message, 'error');
                  }
                }}
                className="flex-1 flex items-center gap-1.5 bg-black/50 backdrop-blur-md border border-white/20 rounded-full p-1 pl-3"
              >
                <input
                  type="text"
                  value={liveComment}
                  onChange={(e) => setLiveComment(e.target.value)}
                  placeholder="Say something nice..."
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-white/70 focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-full bg-[#F10082] text-xs font-bold cursor-pointer shrink-0"
                >
                  Send
                </button>
              </form>
              <button
                type="button"
                onClick={() => setShowLiveGifts(true)}
                className="h-10 px-3.5 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#9B00D7] border border-white/30 flex items-center gap-1.5 text-xs font-extrabold shadow-lg cursor-pointer shrink-0"
                title="Send live gift"
              >
                <Gift className="w-4 h-4" />
                <span>Gift</span>
              </button>
            </div>
          </div>

          {/* Transparent In-Live Gift Drawer (stays inside M29 without exiting stream) */}
          <InCallGiftOverlay
            open={showLiveGifts}
            onClose={() => setShowLiveGifts(false)}
            mode="send"
            receiverId={live?.hostId}
            receiverName={live?.hostName}
            context="Live"
            liveId={live?.id}
          />
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M30') {
    const live = db?.liveStreams.find((l) => l.id === params.liveId) || liveStreams[0];
    const gifts = (db?.gifts || []).filter((g) => g.status === 'Active');
    return (
      <MobileShell bottomNav={<MaleBottomNav active="live" />}>
        <MobileHeader title="Live send gift" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050] mb-4">
              Send a gift to {live?.hostName || 'Creator'}
            </h2>
            <div className="grid grid-cols-3 gap-2.5">
              {gifts.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGiftId(g.id)}
                  className={`jod-gloss-card rounded-2xl p-3.5 border text-center transition cursor-pointer ${selectedGiftId === g.id
                      ? 'border-[#F10082] ring-2 ring-[#FCE5F4] shadow-[0_8px_20px_rgba(241,0,130,0.14)]'
                      : 'border-[#EED9F0] hover:border-[#D7B6EF]'
                    }`}
                >
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FFE4F3] to-[#F3E8FF] border border-white shadow-xs flex items-center justify-center mx-auto mb-2">
                    <GiftIcon icon={g.icon} className="w-5 h-5" />
                  </div>
                  <div className="font-display font-bold text-xs text-[#250842]">{g.name}</div>
                  <div className="text-[11px] font-semibold text-[#6B5082] mt-0.5">{g.coins} coins</div>
                </button>
              ))}
            </div>
          </div>
          <PrimaryButton
            onClick={() =>
              navigate('M36', {
                giftId: selectedGiftId,
                creatorId: live?.hostId,
                liveId: live?.id,
                context: 'Live',
              })
            }
          >
            Send selected gift
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M31') {
    const joinedRooms = activeGroups.filter((room) =>
      room.participants.some((p) => p.userId === maleUser?.id)
    );
    const availableRooms = activeGroups.filter(
      (room) => !room.participants.some((p) => p.userId === maleUser?.id)
    );
    return (
      <MobileShell bottomNav={<MaleBottomNav active="live" />}>
        <MobileHeader title="Group room directory" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            {joinedRooms.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-lg text-[#301050]">Your joined rooms</h2>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {joinedRooms.length} active
                  </span>
                </div>
                {joinedRooms.map((room) => (
                  <div
                    key={room.id}
                    className="jod-gloss-card border border-emerald-200 rounded-2xl p-3 flex items-center justify-between gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => navigate(room.roomType === 'Video' ? 'M34' : 'M33', { groupId: room.id })}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-2xl jod-gradient text-white flex items-center justify-center shrink-0 overflow-hidden">
                        {room.hostAvatar ? (
                          <img src={room.hostAvatar} alt={room.hostName} className="w-full h-full object-cover" />
                        ) : (
                          <Users className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-[#301050] truncate">{room.name}</div>
                        <div className="text-[11px] text-[#765C89] truncate">
                          Host {room.hostName} • {room.language} • {room.roomType} • {room.participants.length}/{room.capacity}
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate(room.roomType === 'Video' ? 'M34' : 'M33', { groupId: room.id })}
                        className="px-3 py-1.5 rounded-full jod-gradient text-white text-xs font-bold cursor-pointer"
                      >
                        Enter
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await api(`/api/groups/${room.id}/action`, {
                              method: 'POST',
                              body: JSON.stringify({ action: 'leave' }),
                            });
                            notify(`Left ${room.name}`, 'info');
                          } catch (err: any) {
                            notify(err.message, 'error');
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                      >
                        Leave
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              <h2 className="font-display font-bold text-lg text-[#301050]">Available group rooms</h2>
              {availableRooms.length === 0 ? (
                <div className="bg-white/80 border border-[#EED9F0] rounded-2xl p-4 text-xs text-[#765C89] text-center">
                  {joinedRooms.length > 0
                    ? 'You have already joined all active group rooms.'
                    : 'No active group rooms right now.'}
                </div>
              ) : (
                availableRooms.map((room) => (
                  <CardRow
                    key={room.id}
                    title={room.name}
                    subtitle={`Host ${room.hostName} • ${room.language} • ${room.roomType} • ${room.participants.length}/${room.capacity} • ${room.participantRateCoins} coins/min`}
                    icon={
                      room.hostAvatar ? (
                        <img src={room.hostAvatar} alt={room.hostName} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full jod-gradient text-white flex items-center justify-center">
                          <Users className="w-5 h-5" />
                        </div>
                      )
                    }
                    badge="Join"
                    showChevron={false}
                    onClick={() => navigate('M32', { groupId: room.id })}
                  />
                ))
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('M27')}
            className="w-full py-2.5 rounded-full bg-white border border-[#EED9F0] text-[#7200D7] text-xs font-bold cursor-pointer"
          >
            Back to Live Streams
          </button>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M32') {
    const room = db?.groupRooms.find((g) => g.id === params.groupId) || activeGroups[0];
    const alreadyJoined = !!room?.participants.some((p) => p.userId === maleUser?.id);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="live" />}>
        <MobileHeader title="Group room details" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">{room?.name}</h2>
            <KeyValueRow label="Host" value={room?.hostName} />
            <KeyValueRow label="Type" value={`${room?.roomType} room`} />
            <KeyValueRow label="Participants" value={`${room?.participants.length}/${room?.capacity}`} />
            <KeyValueRow label="Rate" value={`${room?.participantRateCoins} coins/min per user`} />
            <KeyValueRow label="Status" value={alreadyJoined ? 'Joined' : 'Available'} />
            <KeyValueRow label="Topic" value={room?.description} highlight />
          </div>
          <div className="space-y-2.5">
            <PrimaryButton
              onClick={async () => {
                if (!room) return;
                if (alreadyJoined) {
                  navigate(room.roomType === 'Video' ? 'M34' : 'M33', { groupId: room.id });
                  return;
                }
                try {
                  await api(`/api/groups/${room.id}/action`, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'join' }),
                  });
                  navigate(room.roomType === 'Video' ? 'M34' : 'M33', { groupId: room.id });
                } catch (err: any) {
                  notify(err.message, 'error');
                }
              }}
            >
              {alreadyJoined ? 'Enter room' : 'Join room'}
            </PrimaryButton>
            {alreadyJoined && room && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api(`/api/groups/${room.id}/action`, {
                      method: 'POST',
                      body: JSON.stringify({ action: 'leave' }),
                    });
                    notify(`Left ${room.name}`, 'info');
                    navigate('M31');
                  } catch (err: any) {
                    notify(err.message, 'error');
                  }
                }}
                className="w-full py-3 rounded-full bg-rose-50 text-rose-600 border border-rose-200 font-bold text-sm cursor-pointer"
              >
                Leave room
              </button>
            )}
          </div>
        </div>
      </MobileShell>
    );
  }

  // M33 • Active audio group & M34 • Active video group
  if (screenId === 'M33' || screenId === 'M34') {
    const isVideo = screenId === 'M34';
    const room = db?.groupRooms.find((g) => g.id === params.groupId) || activeGroups[0];
    const stageMembers = (room?.participants || []).filter((p) => p.role === 'Host' || p.role === 'Speaker');
    const listeners = (room?.participants || []).filter((p) => p.role === 'Listener');
    const myParticipant = (room?.participants || []).find((p) => p.userId === maleUser?.id);
    const hasPendingReq = (room?.speakerRequests || []).some((r) => r.userId === maleUser?.id);
    const roomMessages = room?.messages || [];

    const sendGroupChat = async () => {
      if (!room || !groupChatText.trim()) return;
      const text = groupChatText.trim();
      setGroupChatText('');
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
      <MobileShell bottomNav={<MaleBottomNav active="live" />}>
        <MobileHeader title={isVideo ? 'Active video group' : 'Party audio room'} />
        <div className="p-4 flex-1 flex flex-col justify-between gap-3 relative">
          <div ref={maleLiveKit.audioContainerRef} className="hidden" />
          <div className="space-y-3">
            <div className="bg-white border border-[#EED9F0] rounded-2xl p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display font-bold text-base text-[#301050] truncate">{room?.name}</h2>
                <div className="text-[11px] text-[#765C89] mt-0.5">
                  Host {room?.hostName} • {room?.language} • {room?.participants.length}/{room?.capacity} • {room?.participantRateCoins} coins/min
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGroupGifts(true)}
                className="shrink-0 px-3 py-1.5 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Gift</span>
              </button>
            </div>

            {isVideo && (
              <div className="bg-gradient-to-br from-[#2B0C49] to-[#4A1272] rounded-2xl p-3 text-white space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-pink-200">
                      Zoom Video Room ({maleLiveKit.connected ? 'Live' : 'Connecting...'})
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
                  {/* Remote Host / Participant Video Tiles */}
                  {maleLiveKit.remoteVideoTracks.map((tile) => (
                    <div key={tile.sid} className="relative rounded-xl overflow-hidden bg-[#16052B] aspect-[4/3] border border-pink-400/50">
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

                  {/* Self Camera Tile */}
                  <div className="relative rounded-xl overflow-hidden bg-[#16052B] aspect-[4/3] border border-white/25">
                    <video
                      ref={maleLiveKit.localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover ${!camOff ? 'block' : 'hidden'}`}
                    />
                    {camOff && (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                        <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center font-bold text-sm">
                          {(maleUser?.displayName || 'Y')[0]}
                        </div>
                        <span className="text-[10px] text-white/75">Camera Off</span>
                      </div>
                    )}
                    <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between text-[10px] font-bold bg-black/55 px-2 py-0.5 rounded-full">
                      <span className="truncate">{maleUser?.displayName || 'You'} (You)</span>
                      {callMuted ? <MicOff className="w-2.5 h-2.5 text-rose-400 shrink-0" /> : <Mic className="w-2.5 h-2.5 text-emerald-400 shrink-0" />}
                    </div>
                  </div>

                  {/* Other Audio-only Participants */}
                  {(room?.participants || [])
                    .filter(
                      (p) =>
                        p.userId !== maleUser?.id &&
                        !maleLiveKit.remoteVideoTracks.some((t) => t.participantIdentity === p.userId)
                    )
                    .map((p) => (
                      <div key={p.userId} className="rounded-xl bg-white/10 aspect-[4/3] border border-white/15 flex flex-col items-center justify-center gap-1 p-2">
                        <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center font-bold text-sm overflow-hidden">
                          {p.avatar ? <img src={p.avatar} alt={p.name} className="w-full h-full object-cover" /> : p.initial}
                        </div>
                        <span className="text-[10px] font-semibold truncate max-w-full">{p.name} ({p.role})</span>
                      </div>
                    ))}
                </div>

                {/* Inline Video Controls */}
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCallMuted(!callMuted)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer ${callMuted ? 'bg-rose-500 text-white' : 'bg-white/15 text-white'}`}
                  >
                    {callMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{callMuted ? 'Muted' : 'Mic On'}</span>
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
                    onClick={() => void maleLiveKit.switchCamera()}
                    className="px-3 py-1.5 rounded-full bg-white/15 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Flip</span>
                  </button>
                </div>
              </div>
            )}

            {/* Stage Mic Seats */}
            <div className="bg-gradient-to-br from-[#2B0C49] to-[#4A1272] rounded-2xl p-3.5 text-white">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-pink-200">
                  Stage Mic Seats ({stageMembers.length})
                </span>
                <span className="text-[10px] text-white/75">
                  {myParticipant?.role === 'Speaker' ? 'On Mic' : hasPendingReq ? 'Mic Requested' : 'Listening'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                {stageMembers.map((p) => (
                  <div key={p.userId} className="flex flex-col items-center gap-1">
                    <div className="relative w-13 h-13 rounded-full bg-white/15 text-white font-display font-bold text-base flex items-center justify-center overflow-hidden border-2 border-[#FF4DA6]">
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
                  </div>
                ))}
                {myParticipant?.role === 'Listener' && (
                  <button
                    type="button"
                    disabled={hasPendingReq}
                    onClick={async () => {
                      if (!room) return;
                      await api(`/api/groups/${room.id}/action`, {
                        method: 'POST',
                        body: JSON.stringify({ action: 'request-speak' }),
                      });
                      notify('Speaker seat requested!', 'success');
                    }}
                    className="flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    <div className="w-13 h-13 rounded-full border-2 border-dashed border-white/45 bg-white/10 flex items-center justify-center">
                      <Plus className="w-4 h-4 text-white/90" />
                    </div>
                    <div className="text-[10px] font-semibold text-white/90">
                      {hasPendingReq ? 'Pending' : 'Take mic'}
                    </div>
                  </button>
                )}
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

            {/* Live Room Chat */}
            <div className="bg-white border border-[#EED9F0] rounded-2xl p-3 flex flex-col gap-2">
              <div className="text-[11px] font-bold text-[#5E4773]">Room chat</div>
              <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                {roomMessages.length === 0 ? (
                  <div className="text-[11px] text-[#8E7AA0]">Say hello to the room!</div>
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
                  value={groupChatText}
                  onChange={(e) => setGroupChatText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void sendGroupChat();
                  }}
                  placeholder="Chat in room..."
                  className="flex-1 text-xs px-3 py-2 rounded-full bg-[#FAF1FC] border border-[#EED9F0] outline-none text-[#301050]"
                />
                <button
                  type="button"
                  onClick={() => void sendGroupChat()}
                  className="w-8 h-8 rounded-full jod-gradient text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {isVideo && (
              <button
                type="button"
                onClick={() => setCamOff(!camOff)}
                className="w-full py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer"
              >
                Camera &amp; mic controls ({camOff ? 'Cam off' : 'Active'})
              </button>
            )}
          </div>

          <PrimaryButton
            onClick={async () => {
              if (room) {
                await api(`/api/groups/${room.id}/action`, {
                  method: 'POST',
                  body: JSON.stringify({ action: 'leave' }),
                });
              }
              navigate('M31');
            }}
          >
            Leave room
          </PrimaryButton>

          {isVideo && zoomGroupOpen && (
            <div className="fixed inset-0 z-[95] bg-[#140426] text-white flex flex-col justify-between p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display font-bold text-sm">{room?.name} • Zoom Meeting</div>
                  <div className="text-[11px] text-white/75">
                    Host: {room?.hostName} • {room?.participants.length || 1} participants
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
                {maleLiveKit.remoteVideoTracks.map((tile) => (
                  <div key={tile.sid} className="relative rounded-2xl overflow-hidden bg-[#230D41] aspect-[4/3] border-2 border-[#FF4DA6]">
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
                <div className="relative rounded-2xl overflow-hidden bg-[#230D41] aspect-[4/3] border border-white/25">
                  <video
                    ref={maleLiveKit.localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${!camOff ? 'block' : 'hidden'}`}
                  />
                  {camOff && (
                    <div className="w-full h-full flex items-center justify-center font-bold text-xl">
                      {(maleUser?.displayName || 'Y')[0]}
                    </div>
                  )}
                  <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full bg-black/60 text-[11px] font-bold">
                    {maleUser?.displayName || 'You'}
                  </span>
                </div>
                {(room?.participants || [])
                  .filter(
                    (p) =>
                      p.userId !== maleUser?.id &&
                      !maleLiveKit.remoteVideoTracks.some((t) => t.participantIdentity === p.userId)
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
                  onClick={() => setCallMuted(!callMuted)}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer ${callMuted ? 'bg-rose-500' : 'bg-white/15'}`}
                >
                  {callMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{callMuted ? 'Unmute' : 'Mute'}</span>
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
                  onClick={() => void maleLiveKit.switchCamera()}
                  className="px-4 py-2.5 rounded-full bg-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Flip</span>
                </button>
              </div>
            </div>
          )}

          {room && (
            <InCallGiftOverlay
              open={showGroupGifts}
              onClose={() => setShowGroupGifts(false)}
              mode="send"
              receiverId={room.hostId}
              receiverName={room.hostName}
              context="Group"
              groupId={room.id}
            />
          )}
        </div>
      </MobileShell>
    );
  }

  return null;
};
