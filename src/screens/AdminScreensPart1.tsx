import React, { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Gift,
  MessageCircle,
  Phone,
  Radio,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { formatDuration, formatInr, useJod } from '../client/JodContext';
import { CityAutocompleteInput } from '../components/CityAutocompleteInput';
import { JOD_LANGUAGES, normalizeLanguageList } from '../shared/languages';
import {
  AdminDataTable,
  AdminLayout,
  canStaffAccessScreen,
  FormInput,
  getFirstAllowedAdminScreen,
  GiftIcon,
  JodLogo,
  OutlineButton,
  PrimaryButton,
  SelectInput,
  StatusText,
  WeeklyBarChart,
} from '../components/ui';
import type { ServiceRateConfig } from '../shared/types';

const USER_LINKS = [
  { label: 'Male users', screen: 'A04' },
  { label: 'Female profiles', screen: 'A06' },
  { label: 'Verification', screen: 'A08' },
  { label: 'Featured', screen: 'A10' },
  { label: 'Suspended', screen: 'A11' },
  { label: 'Deletions', screen: 'A12' },
  { label: 'Onboarding funnel', screen: 'A73' },
  { label: 'Leaderboard', screen: 'A74' },
];

const PRICING_LINKS = [
  { label: 'Service pricing', screen: 'A13' },
  { label: 'Edit billing', screen: 'A14' },
  { label: 'Commissions', screen: 'A15' },
  { label: 'Overrides', screen: 'A16' },
  { label: 'Coin packages', screen: 'A17' },
];

const COMM_LINKS = [
  { label: 'Chats', screen: 'A19' },
  { label: 'Audio', screen: 'A21' },
  { label: 'Video', screen: 'A22' },
  { label: 'Random log', screen: 'A24' },
  { label: 'Random settings', screen: 'A25' },
];

const LIVE_LINKS = [
  { label: 'Streams', screen: 'A26' },
  { label: 'Live moderation', screen: 'A27' },
  { label: 'Live history', screen: 'A28' },
  { label: 'Rooms', screen: 'A29' },
  { label: 'Group moderation', screen: 'A30' },
  { label: 'Group settings', screen: 'A31' },
];

const GIFT_LINKS = [
  { label: 'Gifts', screen: 'A32' },
  { label: 'Transactions', screen: 'A34' },
  { label: 'Free coins', screen: 'A35' },
  { label: 'Free talk time', screen: 'A37' },
  { label: 'Claims log', screen: 'A39' },
];

export const AdminScreensPart1: React.FC = () => {
  const { db, screenId, params, navigate, goBack, api, notify, setPortalAuth, downloadCsv, updateDb, uploadMedia, adminUser, getPortalToken } = useJod();
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const adminToken = getPortalToken('admin');
  const withAdminMediaToken = (url?: string) => {
    if (!url) return '';
    if (url.includes('/api/media/view') && adminToken && !url.includes('token=')) {
      return `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(adminToken)}`;
    }
    return url;
  };
  const renderImageLightbox = () =>
    previewImageUrl ? (
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        onClick={() => setPreviewImageUrl(null)}
      >
        <div
          className="relative max-w-3xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-[#EED9F0]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-3 flex items-center justify-between text-white">
            <span className="text-sm font-extrabold">Verification Photo Preview</span>
            <div className="flex items-center gap-2">
              <a
                href={previewImageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 text-xs font-bold text-white"
              >
                Open in New Tab
              </a>
              <button
                type="button"
                onClick={() => setPreviewImageUrl(null)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
          <div className="p-4 bg-[#180726] flex items-center justify-center max-h-[75vh]">
            <img src={previewImageUrl} alt="Verification preview" className="max-h-[70vh] w-auto object-contain rounded-xl" />
          </div>
        </div>
      </div>
    ) : null;

  // Add / Edit user & creator inline drawers
  const [showAddMale, setShowAddMale] = useState(false);
  const [newMaleName, setNewMaleName] = useState('');
  const [newMaleCity, setNewMaleCity] = useState('Hyderabad');
  const [newMaleLat, setNewMaleLat] = useState<number | undefined>(17.385);
  const [newMaleLng, setNewMaleLng] = useState<number | undefined>(78.4867);
  const [newMaleCoins, setNewMaleCoins] = useState('500');

  const [showAddFemale, setShowAddFemale] = useState(false);
  const [newFemaleName, setNewFemaleName] = useState('');
  const [newFemaleCity, setNewFemaleCity] = useState('Bengaluru');
  const [newFemaleLat, setNewFemaleLat] = useState<number | undefined>(12.9716);
  const [newFemaleLng, setNewFemaleLng] = useState<number | undefined>(77.5946);
  const [dashPeriod, setDashPeriod] = useState<'Today' | 'Yesterday' | 'This Week' | 'This Month' | 'This Year' | 'Custom'>('Today');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(5);
  const [activityPage, setActivityPage] = useState<number>(1);
  const [maleTab, setMaleTab] = useState<'all' | 'today'>('all');
  const [viewingMaleId, setViewingMaleId] = useState<string | null>(null);
  const [femaleTab, setFemaleTab] = useState<'all' | 'today_active'>('all');
  const [viewingFemaleId, setViewingFemaleId] = useState<string | null>(null);
  const [reviewingAppId, setReviewingAppId] = useState<string | null>(null);
  const [chatFilter, setChatFilter] = useState<'all' | 'today_chats' | 'today_earnings'>('all');
  const [audioFilter, setAudioFilter] = useState<'all' | 'today_calls' | 'today_earnings'>('all');
  const [videoFilter, setVideoFilter] = useState<'all' | 'today_calls' | 'today_earnings'>('all');
  const [liveFilter, setLiveFilter] = useState<'live' | 'ended' | 'today_earning' | 'total_earning'>('live');
  const [viewingLiveId, setViewingLiveId] = useState<string | null>(null);
  const [viewingRequestId, setViewingRequestId] = useState<string | null>(null);
  const [randomFilter, setRandomFilter] = useState<'all' | 'today_earning' | 'total_earning'>('all');
  const [viewingGroupId, setViewingGroupId] = useState<string | null>(null);

  // A01 / A02 auth
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [forgotStep, setForgotStep] = useState<'email' | 'code' | 'reset'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [confirmAdminPass, setConfirmAdminPass] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);

  // A09 verification note
  const [decisionNote, setDecisionNote] = useState('');

  // A10 featured modal/inline form
  const [showFeaturedForm, setShowFeaturedForm] = useState(false);
  const [featUserId, setFeatUserId] = useState('');
  const [featPlacement, setFeatPlacement] = useState('Home hero');
  const [featPriority, setFeatPriority] = useState<'High' | 'Normal' | 'Low'>('High');

  // A13 service pricing local state
  const [draftRates, setDraftRates] = useState<ServiceRateConfig[]>([]);

  // A14 single service edit
  const [editServiceId, setEditServiceId] = useState<string>('video_call');
  const [editMaleCharge, setEditMaleCharge] = useState('20');
  const [editFemaleEarn, setEditFemaleEarn] = useState('8');
  const [editMinBilled, setEditMinBilled] = useState('None');
  const [editEffDate, setEditEffDate] = useState('21 Dec');
  const [editRateStatus, setEditRateStatus] = useState<'Active' | 'Inactive'>('Active');

  // A15 commission rules
  const [commModel, setCommModel] = useState<'Fixed rate / Percentage' | 'Percentage'>('Fixed rate / Percentage');
  const [coinValueInr, setCoinValueInr] = useState('1');
  const [femaleShare, setFemaleShare] = useState('40');
  const [platformShare, setPlatformShare] = useState('60');
  const [giftShare, setGiftShare] = useState('40');
  const [groupPerPart, setGroupPerPart] = useState('Enabled');
  const [commDate, setCommDate] = useState('21 Dec');

  // A16 override form
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const [ovId, setOvId] = useState<string | undefined>(undefined);
  const [ovCreator, setOvCreator] = useState('Ananya');
  const [ovService, setOvService] = useState('Video call');
  const [ovGlobal, setOvGlobal] = useState('₹8/min');
  const [ovRate, setOvRate] = useState('₹10/min');

  // A17 / A18 recharge package form
  const [pkgId, setPkgId] = useState<string | undefined>(params.pkg?.id);
  const [pkgName, setPkgName] = useState(params.pkg?.name || '');
  const [pkgCoins, setPkgCoins] = useState(String(params.pkg?.coins || 100));
  const [pkgBonusType, setPkgBonusType] = useState<'percent' | 'coins'>(params.pkg?.bonusType || 'percent');
  const [pkgBonusPercent, setPkgBonusPercent] = useState(String(params.pkg?.bonusPercent ?? 10));
  const [pkgBonus, setPkgBonus] = useState(String(params.pkg?.bonusCoins ?? 10));
  const [pkgPrice, setPkgPrice] = useState(String(params.pkg?.priceInr || 99));
  const [pkgSku, setPkgSku] = useState(params.pkg?.sku || '');
  const [pkgStart, setPkgStart] = useState(params.pkg?.startDate || 'Today');
  const [pkgStatus, setPkgStatus] = useState<'Active' | 'Inactive'>(params.pkg?.status || 'Active');
  const [pkgOrder, setPkgOrder] = useState(String(params.pkg?.displayOrder || '1'));

  // A25 random matching settings
  const [rndChat, setRndChat] = useState('Enabled');
  const [rndAudio, setRndAudio] = useState('Enabled');
  const [rndVideo, setRndVideo] = useState('Enabled');
  const [rndTimeout, setRndTimeout] = useState('30');
  const [rndDailyLimit, setRndDailyLimit] = useState('20');
  const [rndAdult, setRndAdult] = useState('Yes');

  // A31 group settings
  const [grpAudio, setGrpAudio] = useState('Enabled');
  const [grpVideo, setGrpVideo] = useState('Enabled');
  const [grpMaxPart, setGrpMaxPart] = useState('20');
  const [grpPaidEntry, setGrpPaidEntry] = useState<'Optional' | 'Required' | 'Disabled'>('Optional');
  const [grpPerPart, setGrpPerPart] = useState('Enabled');
  const [grpSpeakerApproval, setGrpSpeakerApproval] = useState<'Required' | 'Optional'>('Required');

  // A33 gift form
  const [giftId, setGiftId] = useState<string | undefined>(params.gift?.id);
  const [giftName, setGiftName] = useState(params.gift?.name || 'Rose');
  const [giftCat, setGiftCat] = useState(params.gift?.category || 'Classic');
  const [giftCoins, setGiftCoins] = useState(String(params.gift?.coins || 10));
  const [giftCreatorVal, setGiftCreatorVal] = useState(String(params.gift?.creatorRupees || 4));
  const [giftStatus, setGiftStatus] = useState<'Active' | 'Inactive'>(params.gift?.status || 'Active');
  const [giftOrder, setGiftOrder] = useState(String(params.gift?.sortOrder || 1));
  const [giftImage, setGiftImage] = useState<string>(params.gift?.icon || '');

  // A36 free coin campaign form
  const [fcId, setFcId] = useState<string | undefined>(undefined);
  const [fcName, setFcName] = useState('Daily check-in');
  const [fcReward, setFcReward] = useState('25');
  const [fcAudience, setFcAudience] = useState('Male users');
  const [fcLimit, setFcLimit] = useState('1/day');
  const [fcElig, setFcElig] = useState('Verified accounts');
  const [fcExpiry, setFcExpiry] = useState('24 hours');
  const [fcStatus, setFcStatus] = useState<'Active' | 'Pending' | 'Inactive'>('Active');

  // A38 free talk offer form
  const [ftId, setFtId] = useState<string | undefined>(undefined);
  const [ftName, setFtName] = useState('Welcome talk time');
  const [ftType, setFtType] = useState<'Audio' | 'Video' | 'Chat'>('Audio');
  const [ftAllowance, setFtAllowance] = useState('3 min');
  const [ftAudience, setFtAudience] = useState('New males');
  const [ftLimit, setFtLimit] = useState('Once');
  const [ftExpiry, setFtExpiry] = useState('7 days');
  const [signupFreeEnabled, setSignupFreeEnabled] = useState(true);
  const [signupFreeAudioMin, setSignupFreeAudioMin] = useState('3');
  const [signupFreeVideoMin, setSignupFreeVideoMin] = useState('2');
  const [signupFreeChatMsgs, setSignupFreeChatMsgs] = useState('15');
  const [signupBonusCoins, setSignupBonusCoins] = useState('50');
  const [signupExpiryDays, setSignupExpiryDays] = useState('7');

  useEffect(() => {
    if (db) {
      setDraftRates(db.serviceRates);
      setCommModel(db.commissionRules.model);
      setCoinValueInr(String(db.commissionRules.coinValueInr ?? 1));
      setSignupFreeEnabled(db.appSettings.signupFreeTalkEnabled !== false);
      setSignupFreeAudioMin(String(db.appSettings.signupFreeAudioMinutes ?? 3));
      setSignupFreeVideoMin(String(db.appSettings.signupFreeVideoMinutes ?? 2));
      setSignupFreeChatMsgs(String(db.appSettings.signupFreeChatMessages ?? 15));
      setSignupBonusCoins(String(db.appSettings.signupBonusCoins ?? 50));
      setSignupExpiryDays(String(db.appSettings.signupFreeTalkExpiryDays ?? 7));
      setFemaleShare(String(db.commissionRules.femaleSharePct));
      setPlatformShare(String(db.commissionRules.platformGrossSharePct));
      setGiftShare(String(db.commissionRules.giftSharePct));
      setGroupPerPart(db.commissionRules.groupPerParticipantEnabled ? 'Enabled' : 'Disabled');
      setCommDate(db.commissionRules.effectiveDate);

      setRndChat(db.randomSettings.randomChat ? 'Enabled' : 'Disabled');
      setRndAudio(db.randomSettings.randomAudio ? 'Enabled' : 'Disabled');
      setRndVideo(db.randomSettings.randomVideo ? 'Enabled' : 'Disabled');
      setRndTimeout(String(db.randomSettings.requestTimeoutSec));
      setRndDailyLimit(String(db.randomSettings.dailyLimit));
      setRndAdult(db.randomSettings.requireAdultVerification ? 'Yes' : 'No');

      setGrpAudio(db.groupSettings.audioRooms ? 'Enabled' : 'Disabled');
      setGrpVideo(db.groupSettings.videoRooms ? 'Enabled' : 'Disabled');
      setGrpMaxPart(String(db.groupSettings.maxParticipants));
      setGrpPaidEntry(db.groupSettings.paidEntry);
      setGrpPerPart(db.groupSettings.perParticipantBilling ? 'Enabled' : 'Disabled');
      setGrpSpeakerApproval(db.groupSettings.speakerApproval);
    }
  }, [db, screenId]);

  useEffect(() => {
    if (params.pkg) {
      setPkgId(params.pkg.id);
      setPkgName(params.pkg.name);
      setPkgCoins(String(params.pkg.coins));
      setPkgBonus(String(params.pkg.bonusCoins));
      setPkgPrice(String(params.pkg.priceInr));
      setPkgSku(params.pkg.sku);
      setPkgStart(params.pkg.startDate);
      setPkgStatus(params.pkg.status);
      setPkgOrder(String(params.pkg.displayOrder));
    }
    if (params.gift) {
      setGiftId(params.gift.id);
      setGiftName(params.gift.name);
      setGiftCat(params.gift.category);
      setGiftCoins(String(params.gift.coins));
      setGiftCreatorVal(String(params.gift.creatorRupees));
      setGiftStatus(params.gift.status);
      setGiftOrder(String(params.gift.sortOrder));
      setGiftImage(params.gift.icon || '');
    }
  }, [params.pkg, params.gift]);

  if (!db) return null;

  const maleUsers = db.users.filter((u) => u.role === 'male');
  const femaleUsers = db.users.filter((u) => u.role === 'female');

  // A00 • Vibrant Admin Splash Screen (fixed to screen)
  if (screenId === 'A00') {
    return (
      <div
        className="h-full w-full overflow-hidden relative flex flex-col items-center justify-center p-5 text-white text-center select-none"
        style={{
          background: 'linear-gradient(155deg, #FF0084 0%, #C800B0 48%, #7200D7 100%)',
        }}
      >
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#FF77C6]/25 blur-3xl" />

        <div className="relative z-10 max-w-md w-full flex flex-col items-center">
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-[32px] bg-white/95 shadow-[0_24px_60px_rgba(37,8,66,0.35)] flex items-center justify-center p-4 mb-5 border border-white/60">
            <JodLogo variant="stacked" className="h-20 sm:h-24 w-auto" />
          </div>

          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs font-extrabold tracking-widest uppercase mb-3">
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
            JOD Admin Console
          </span>

          <h1 className="font-display font-extrabold text-2xl sm:text-4xl tracking-tight leading-tight">
            Meet. Connect. Belong.
          </h1>
          <p className="text-xs sm:text-base text-white/85 mt-2 max-w-xs">
            Manage creators, users, live rooms, payouts, and platform analytics in one place.
          </p>

          <button
            type="button"
            onClick={() => navigate('A01')}
            className="mt-7 w-full max-w-xs py-3.5 px-6 rounded-full bg-white text-[#7200D7] font-display font-extrabold text-sm sm:text-base shadow-[0_16px_36px_rgba(37,8,66,0.28)] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
          >
            Continue to Admin Login
          </button>

          <p className="mt-3.5 text-[11px] text-white/75 font-medium">
            Authorized JOD Administrators &amp; Staff Only
          </p>
        </div>
      </div>
    );
  }

  // A01 • Admin sign in (daily login: email + password only -> direct to Dashboard)
  if (screenId === 'A01') {
    const handleAdminSignIn = async () => {
      try {
        const res = await api('/api/auth/login', {
          method: 'POST',
          portalOverride: 'admin',
          body: JSON.stringify({ identifier: adminEmail, password: adminPass, role: 'admin' }),
        });
        if (!res?.token || !res?.user) {
          notify('Admin authentication failed. Please check credentials.', 'error');
          return;
        }
        setPortalAuth('admin', res.token, res.user.id);
        notify('Welcome to JOD Admin Console.', 'success');
        navigate(getFirstAllowedAdminScreen(res.user));
      } catch (err: any) {
        notify(err.message || 'Invalid admin credentials', 'error');
      }
    };

    return (
      <div
        className="h-full w-full overflow-hidden relative flex items-center justify-center p-4 sm:p-6"
        style={{
          background: 'linear-gradient(155deg, #FF0084 0%, #C800B0 48%, #7200D7 100%)',
        }}
      >
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-[#FF77C6]/25 blur-3xl" />

        <div className="relative z-10 max-w-4xl w-full bg-white/95 backdrop-blur-xl border border-white/60 rounded-[28px] overflow-hidden shadow-[0_28px_70px_rgba(37,8,66,0.34)] grid md:grid-cols-12">
          <div className="relative overflow-hidden md:col-span-5 jod-gradient-vertical text-white p-6 sm:p-8 flex flex-col items-center justify-center text-center">
            <div className="jod-holo-sweep" />
            <div className="relative z-10 bg-white rounded-2xl px-5 py-2.5 shadow-lg mb-3.5">
              <JodLogo variant="horizontal" className="h-10 w-auto" />
            </div>
            <div className="relative z-10 font-display font-extrabold text-lg sm:text-xl tracking-wide">JOD ADMIN</div>
            <p className="relative z-10 text-xs sm:text-sm text-white/85 mt-1">Secure management console</p>
          </div>
          <div className="md:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#250842]">Admin sign in</h1>
            <p className="text-xs sm:text-sm text-[#6B5082] mt-1 mb-4">Enter your administrator credentials to continue</p>
            <div className="space-y-3.5">
              <FormInput
                label="Email address"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
              />
              <div>
                <label className="block text-xs font-bold text-[#301050] mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showAdminPass ? 'text' : 'password'}
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    className="w-full bg-white border border-[#EED9F0] focus:border-[#F10082] focus:outline-none rounded-2xl px-4 py-3 pr-11 text-sm text-[#301050] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPass((v) => !v)}
                    aria-label={showAdminPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#7200D7] hover:bg-[#FCE5F4] transition cursor-pointer"
                  >
                    {showAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex items-center justify-end mt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(adminEmail);
                      setForgotCode('');
                      setNewAdminPass('');
                      setConfirmAdminPass('');
                      setForgotStep('email');
                      navigate('A02');
                    }}
                    className="text-xs font-bold text-[#F10082] hover:text-[#7200D7] cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>
              <PrimaryButton onClick={handleAdminSignIn} className="mt-2">
                Sign in to Console
              </PrimaryButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // A02 • Forgot Password & 2-Step Email Verification
  if (screenId === 'A02') {
    const handleSendResetCode = async () => {
      if (!forgotEmail.trim()) {
        notify('Please enter your admin email ID.', 'error');
        return;
      }
      try {
        await api('/api/auth/forgot-password', {
          method: 'POST',
          portalOverride: 'admin',
          body: JSON.stringify({ identifier: forgotEmail.trim() }),
        });
        notify(`Verification code sent to ${forgotEmail.trim()}`, 'info');
        setForgotStep('code');
      } catch (err: any) {
        notify(err?.message || 'Unable to send verification code.', 'error');
      }
    };

    const handleVerifyResetCode = () => {
      if (!/^\d{6}$/.test(forgotCode.trim())) {
        notify('Enter the 6-digit authentication code sent to your email.', 'error');
        return;
      }
      notify('Code entered. Set your new password below.', 'success');
      setForgotStep('reset');
    };

    const handleResetPassword = async () => {
      if (newAdminPass.trim().length < 6) {
        notify('New password must be at least 6 characters.', 'error');
        return;
      }
      if (newAdminPass !== confirmAdminPass) {
        notify('Passwords do not match.', 'error');
        return;
      }
      try {
        await api('/api/auth/reset-password', {
          method: 'POST',
          portalOverride: 'admin',
          body: JSON.stringify({
            identifier: forgotEmail.trim(),
            otp: forgotCode.trim(),
            newPassword: newAdminPass,
          }),
        });
        setAdminEmail(forgotEmail);
        setAdminPass(newAdminPass);
        setForgotStep('email');
        notify('Password updated! You can now sign in.', 'success');
        navigate('A01');
      } catch (err: any) {
        notify(err?.message || 'Invalid or expired verification code.', 'error');
      }
    };

    return (
      <div
        className="h-full w-full overflow-hidden relative flex items-center justify-center p-4 sm:p-6"
        style={{
          background: 'linear-gradient(155deg, #FF0084 0%, #C800B0 48%, #7200D7 100%)',
        }}
      >
        <div className="relative z-10 max-w-4xl w-full bg-white/95 backdrop-blur-xl border border-white/60 rounded-[28px] overflow-hidden shadow-[0_28px_70px_rgba(37,8,66,0.34)] grid md:grid-cols-12">
          <div className="relative overflow-hidden md:col-span-5 jod-gradient-vertical text-white p-6 sm:p-8 flex flex-col items-center justify-center text-center">
            <div className="jod-holo-sweep" />
            <div className="relative z-10 bg-white rounded-2xl px-5 py-2.5 shadow-lg mb-3.5">
              <JodLogo variant="horizontal" className="h-10 w-auto" />
            </div>
            <div className="relative z-10 font-display font-extrabold text-lg sm:text-xl tracking-wide">JOD ADMIN</div>
            <p className="relative z-10 text-xs sm:text-sm text-white/85 mt-1">Password Recovery</p>
          </div>
          <div className="md:col-span-7 p-6 sm:p-9 flex flex-col justify-center">
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#250842]">
              {forgotStep === 'email'
                ? 'Forgot Password'
                : forgotStep === 'code'
                  ? 'Two-factor verification'
                  : 'Create new password'}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B5082] mt-1 mb-4">
              {forgotStep === 'email'
                ? 'Enter your admin email ID to receive an authentication code'
                : forgotStep === 'code'
                  ? `Enter the 6-digit code sent to ${forgotEmail}`
                  : 'Enter and confirm your new administrator password'}
            </p>

            {forgotStep === 'email' && (
              <div className="space-y-3.5">
                <FormInput
                  label="Admin Email ID"
                  placeholder="admin@jod.example"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
                <PrimaryButton onClick={handleSendResetCode}>
                  Send Authentication Code
                </PrimaryButton>
                <button
                  type="button"
                  onClick={() => navigate('A01')}
                  className="w-full text-center text-xs font-bold text-[#6B5082] hover:text-[#250842] py-1 cursor-pointer"
                >
                  ← Back to Sign In
                </button>
              </div>
            )}

            {forgotStep === 'code' && (
              <div className="space-y-3.5">
                <FormInput
                  label="Authentication code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  value={forgotCode}
                  onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  helper="Enter the 6-digit verification code sent to your email."
                />
                <PrimaryButton onClick={handleVerifyResetCode}>
                  Verify Code
                </PrimaryButton>
                <button
                  type="button"
                  onClick={() => setForgotStep('email')}
                  className="w-full text-center text-xs font-bold text-[#6B5082] hover:text-[#250842] py-1 cursor-pointer"
                >
                  ← Change Email ID
                </button>
              </div>
            )}

            {forgotStep === 'reset' && (
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#301050] mb-1.5">New Password</label>
                  <div className="relative">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      placeholder="Enter new password"
                      value={newAdminPass}
                      onChange={(e) => setNewAdminPass(e.target.value)}
                      className="w-full bg-white border border-[#EED9F0] focus:border-[#F10082] focus:outline-none rounded-2xl px-4 py-3 pr-11 text-sm text-[#301050] transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass((v) => !v)}
                      aria-label={showNewPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#7200D7] hover:bg-[#FCE5F4] transition cursor-pointer"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <FormInput
                  label="Confirm Password"
                  type={showNewPass ? 'text' : 'password'}
                  placeholder="Re-enter new password"
                  value={confirmAdminPass}
                  onChange={(e) => setConfirmAdminPass(e.target.value)}
                />
                <PrimaryButton onClick={handleResetPassword}>
                  Reset Password
                </PrimaryButton>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // A03 • Command dashboard
  if (screenId === 'A03') {
    const onlineFemales = femaleUsers.filter((u) => u.availabilityStatus === 'Online').length;
    const busyFemales = femaleUsers.filter((u) => u.availabilityStatus === 'Busy').length;
    const rechargeRevenue = db.payments
      .filter((p) => p.status === 'Success')
      .reduce((s, p) => s + p.amountInr, 0);
    const totalFemaleEarnings = femaleUsers.reduce((s, u) => s + u.lifetimeEarnings, 0);
    const platformShareVal = Math.round(rechargeRevenue * (db.commissionRules.platformGrossSharePct / 100));
    const activeCalls = db.sessions.filter((s) => s.status === 'Active' && s.serviceType.includes('audio')).length;
    const activeVideoCalls = db.sessions.filter((s) => s.status === 'Active' && s.serviceType.includes('video')).length;
    const activeChats = db.conversations.length;
    const activeGroups = db.groupRooms.filter((g) => g.status === 'Active').length;
    const activeLives = db.liveStreams.filter((l) => l.status === 'Live').length;
    const pendingPayouts = db.withdrawals
      .filter((w) => w.status === 'Pending' || w.status === 'Under review' || w.status === 'Approved')
      .reduce((s, w) => s + w.amountInr, 0);

    const kpis = [
      { label: 'Male users', value: maleUsers.length.toLocaleString('en-IN'), icon: Users, to: 'A04', bg: 'from-[#FF1B8D] to-[#E6007A]' },
      { label: 'Female profiles', value: femaleUsers.length.toLocaleString('en-IN'), icon: Wallet, to: 'A06', bg: 'from-[#9333EA] to-[#6B21A8]' },
      { label: 'Online / Busy', value: `${onlineFemales} / ${busyFemales}`, icon: Radio, to: 'A06', bg: 'from-[#10B981] to-[#059669]' },
      { label: 'Recharge revenue', value: formatInr(rechargeRevenue), icon: Wallet, to: 'A48', bg: 'from-[#F59E0B] to-[#D97706]' },
      { label: 'Female earnings', value: formatInr(totalFemaleEarnings), icon: Gift, to: 'A40', bg: 'from-[#EC4899] to-[#BE185D]' },
      { label: 'Platform share', value: formatInr(platformShareVal), icon: Wallet, to: 'A47', bg: 'from-[#6366F1] to-[#4338CA]' },
      { label: 'Active calls', value: String(activeCalls), icon: Phone, to: 'A21', bg: 'from-[#14B8A6] to-[#0F766E]' },
      { label: 'Pending payouts', value: formatInr(pendingPayouts), icon: Wallet, to: 'A43', bg: 'from-[#F43F5E] to-[#E11D48]' },
      { label: 'Active groups', value: String(activeGroups), icon: Users, to: 'A29', bg: 'from-[#A855F7] to-[#7200D7]' },
      { label: 'Active chats', value: String(activeChats), icon: MessageCircle, to: 'A19', bg: 'from-[#FF2E93] to-[#C60098]' },
      { label: 'Active video calls', value: String(activeVideoCalls), icon: Video, to: 'A22', bg: 'from-[#3B82F6] to-[#1D4ED8]' },
      { label: 'Active live streams', value: String(activeLives), icon: Radio, to: 'A26', bg: 'from-[#F97316] to-[#EA580C]' },
    ].filter((k) => canStaffAccessScreen(adminUser, k.to));

    const liveVideo = db.sessions.filter((s) => s.serviceType === 'video_call').reduce((s, x) => s + x.femaleEarningsInr, 0);
    const liveAudio = db.sessions.filter((s) => s.serviceType === 'audio_call').reduce((s, x) => s + x.femaleEarningsInr, 0);
    const liveChat = db.sessions.filter((s) => s.serviceType.includes('chat')).reduce((s, x) => s + x.femaleEarningsInr, 0);
    const liveStreamAmt = db.liveStreams.reduce((s, l) => s + l.viewingEarningsInr, 0);
    const liveGiftsAmt = db.giftTransactions.reduce((s, g) => s + g.creatorRupees, 0);
    const todayCreatorEarn = femaleUsers.reduce((s, u) => s + (u.todayEarnings || 0), 0);
    const todayLiveSum = Math.max(liveVideo + liveAudio + liveChat + liveStreamAmt + liveGiftsAmt, todayCreatorEarn);
    const platformPct = db.commissionRules.platformGrossSharePct;

    const dailyEarningsData = [
      { day: 'Mon', fullDay: 'Monday', total: Math.round(todayLiveSum * 0.48), video: Math.round(todayLiveSum * 0.2), audio: Math.round(todayLiveSum * 0.1), chat: Math.round(todayLiveSum * 0.06), live: Math.round(todayLiveSum * 0.07), gifts: Math.round(todayLiveSum * 0.05) },
      { day: 'Tue', fullDay: 'Tuesday', total: Math.round(todayLiveSum * 0.64), video: Math.round(todayLiveSum * 0.27), audio: Math.round(todayLiveSum * 0.13), chat: Math.round(todayLiveSum * 0.08), live: Math.round(todayLiveSum * 0.09), gifts: Math.round(todayLiveSum * 0.07) },
      { day: 'Wed', fullDay: 'Wednesday', total: Math.round(todayLiveSum * 0.56), video: Math.round(todayLiveSum * 0.23), audio: Math.round(todayLiveSum * 0.11), chat: Math.round(todayLiveSum * 0.08), live: Math.round(todayLiveSum * 0.08), gifts: Math.round(todayLiveSum * 0.06) },
      { day: 'Thu', fullDay: 'Thursday', total: Math.round(todayLiveSum * 0.91), video: Math.round(todayLiveSum * 0.38), audio: Math.round(todayLiveSum * 0.17), chat: Math.round(todayLiveSum * 0.12), live: Math.round(todayLiveSum * 0.14), gifts: Math.round(todayLiveSum * 0.1) },
      { day: 'Fri', fullDay: 'Friday', total: Math.round(todayLiveSum * 0.73), video: Math.round(todayLiveSum * 0.31), audio: Math.round(todayLiveSum * 0.14), chat: Math.round(todayLiveSum * 0.1), live: Math.round(todayLiveSum * 0.11), gifts: Math.round(todayLiveSum * 0.07) },
      { day: 'Sat', fullDay: 'Saturday', total: todayLiveSum, video: liveVideo || Math.round(todayLiveSum * 0.42), audio: liveAudio || Math.round(todayLiveSum * 0.19), chat: liveChat || Math.round(todayLiveSum * 0.12), live: liveStreamAmt || Math.round(todayLiveSum * 0.15), gifts: liveGiftsAmt || Math.round(todayLiveSum * 0.12) },
      { day: 'Sun', fullDay: 'Sunday', total: Math.round(todayLiveSum * 0.85), video: Math.round(todayLiveSum * 0.36), audio: Math.round(todayLiveSum * 0.16), chat: Math.round(todayLiveSum * 0.11), live: Math.round(todayLiveSum * 0.13), gifts: Math.round(todayLiveSum * 0.09) },
    ];
    const maxDaily = Math.max(...dailyEarningsData.map((d) => d.total), 1);
    const activeDay = dailyEarningsData[selectedDayIdx] || dailyEarningsData[5];

    const recentFeed = [
      ...db.withdrawals.slice(0, 3).map((w) => ({
        title: 'Payout request',
        sub: `${formatInr(w.amountInr)} • ${w.creatorName} • ${w.status}`,
        to: 'A43',
      })),
      ...femaleUsers
        .filter((f) => f.verificationStatus === 'Pending')
        .map((f) => ({
          title: 'New creator',
          sub: `${f.displayName} • Verification pending`,
          to: 'A08',
        })),
      ...db.sessions.slice(0, 3).map((s) => ({
        title: `${s.serviceType.replace('_', ' ')} session`,
        sub: `${s.status} • ₹${Math.round(s.femaleEarningsInr)}`,
        to: s.serviceType.includes('video') ? 'A22' : 'A21',
      })),
      ...db.payments.slice(0, 3).map((p) => ({
        title: 'Recharge',
        sub: `${formatInr(p.amountInr)} • ${p.userName} • ${p.status}`,
        to: 'A48',
      })),
    ];
    const actPerPage = 4;
    const actTotalPages = Math.max(1, Math.ceil(recentFeed.length / actPerPage));
    const safeActPage = Math.min(activityPage, actTotalPages);
    const actSlice = recentFeed.slice((safeActPage - 1) * actPerPage, safeActPage * actPerPage);

    return (
      <AdminLayout
        section="Overview"
        title="Command dashboard"
        subtitle="Monitor the entire JOD platform in real time"
        hidePageHeader
      >
        {/* PDF Dashboard Date Filters */}
        <div className="flex flex-wrap items-center gap-1.5 mb-4">
          {(['Today', 'Yesterday', 'This Week', 'This Month', 'This Year', 'Custom'] as const).map((period) => (
            <button
              key={period}
              type="button"
              onClick={() => setDashPeriod(period)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                dashPeriod === period
                  ? 'jod-gradient text-white shadow-xs'
                  : 'bg-white border border-[#EED9F0] text-[#4A0D7A] hover:border-[#F10082]'
              }`}
            >
              {period}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <button
                key={k.label}
                type="button"
                onClick={() => navigate(k.to)}
                className="jod-gloss-card border border-[#EED9F0] rounded-[22px] p-4 text-left hover:border-[#F10082] hover:shadow-[0_10px_24px_rgba(241,0,130,0.12)] active:scale-[0.99] transition cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-10 h-10 rounded-[13px] bg-gradient-to-br ${k.bg} text-white flex items-center justify-center shadow-sm`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold text-[#F10082] opacity-0 group-hover:opacity-100 transition">
                    Open →
                  </span>
                </div>
                <div className="text-xs text-[#6B5082] font-semibold">{k.label}</div>
                <div className="font-display font-extrabold text-2xl text-[#250842] mt-0.5 tabular-nums">
                  {k.value}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-12 gap-5">
          {/* Interactive 7-Day Daily Earnings Candle Chart */}
          <div className="lg:col-span-8 jod-gloss-card border border-[#EED9F0] rounded-3xl p-5 shadow-[0_8px_24px_rgba(48,16,80,0.05)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display font-extrabold text-base text-[#250842]">
                  Daily earnings • Last 7 days
                </h2>
                <p className="text-xs text-[#6B5082]">Tap any candle to inspect that day&apos;s detailed earnings</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-extrabold tabular-nums">
                {activeDay.fullDay}: {formatInr(activeDay.total)}
              </span>
            </div>

            <div className="flex items-end justify-between gap-2 pt-2 pb-1" style={{ height: 185 }}>
              {dailyEarningsData.map((d, idx) => {
                const selected = idx === selectedDayIdx;
                const barH = Math.max(24, Math.round((d.total / maxDaily) * 115));
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className="flex-1 flex flex-col items-center justify-end gap-1.5 cursor-pointer group focus:outline-none"
                  >
                    <span
                      className={`text-[10px] sm:text-[11px] font-extrabold tabular-nums transition ${
                        selected ? 'text-[#F10082]' : 'text-[#5E3A73]'
                      }`}
                    >
                      ₹{(d.total / 1000).toFixed(1)}K
                    </span>
                    <div
                      className={`w-full max-w-[26px] rounded-t-xl rounded-b-md jod-gradient-vertical transition-all ${
                        selected
                          ? 'ring-2 ring-[#F10082] ring-offset-2 shadow-[0_6px_18px_rgba(241,0,130,0.38)] scale-105'
                          : 'opacity-80 group-hover:opacity-100'
                      }`}
                      style={{ height: barH }}
                    />
                    <span
                      className={`text-[11px] font-bold ${
                        selected ? 'text-[#F10082]' : 'text-[#765C89]'
                      }`}
                    >
                      {d.day}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Detailed Earning Breakdown for Selected Candle */}
            <div className="mt-4 pt-3.5 border-t border-[#F0DDF4]">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-extrabold text-[#250842]">
                  {activeDay.fullDay} Detailed Earnings
                </span>
                <span className="text-xs font-bold text-[#7200D7] tabular-nums">
                  Total: {formatInr(activeDay.total)}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {[
                  ['Video', activeDay.video],
                  ['Audio', activeDay.audio],
                  ['Chat', activeDay.chat],
                  ['Live', activeDay.live],
                  ['Gifts', activeDay.gifts],
                  [`Platform (${platformPct}%)`, Math.round(activeDay.total * (platformPct / 100))],
                ].map(([lbl, val]) => (
                  <div key={String(lbl)} className="bg-[#FFF5FC] border border-[#EED9F0] rounded-xl p-2 text-center">
                    <div className="text-[10px] font-semibold text-[#6B5082] truncate">{lbl}</div>
                    <div className="font-display font-extrabold text-xs text-[#250842] tabular-nums mt-0.5">
                      {formatInr(Number(val))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Paginated Recent Activity Card */}
          <div className="lg:col-span-4 jod-gloss-card border border-[#EED9F0] rounded-3xl p-5 shadow-[0_8px_24px_rgba(48,16,80,0.05)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display font-extrabold text-base text-[#250842]">Recent activity</h2>
                <span className="text-[11px] font-bold text-[#7200D7]">
                  Page {safeActPage}/{actTotalPages}
                </span>
              </div>
              <div className="space-y-2.5">
                {actSlice.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => navigate(item.to)}
                    className="w-full text-left flex items-start gap-3 p-2.5 rounded-2xl bg-white/80 border border-[#F3E2F5] hover:border-[#F10082] transition cursor-pointer"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F10082] mt-1.5 shrink-0 animate-pulse" />
                    <div>
                      <div className="text-sm font-bold text-[#250842] capitalize">{item.title}</div>
                      <div className="text-xs text-[#6B5082]">{item.sub}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#F0DDF4]">
              <button
                type="button"
                disabled={safeActPage <= 1}
                onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-full bg-white border border-[#EED9F0] text-[#4A0D7A] font-bold text-xs disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: actTotalPages }, (_, i) => i + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setActivityPage(pNum)}
                    className={`w-7 h-7 rounded-full font-bold text-xs cursor-pointer ${
                      pNum === safeActPage
                        ? 'jod-gradient text-white shadow-xs'
                        : 'bg-white border border-[#EED9F0] text-[#4A0D7A]'
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={safeActPage >= actTotalPages}
                onClick={() => setActivityPage((p) => Math.min(actTotalPages, p + 1))}
                className="px-3 py-1 rounded-full bg-white border border-[#EED9F0] text-[#4A0D7A] font-bold text-xs disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A04 • Male user directory
  if (screenId === 'A04') {
    const todayMaleUsers = maleUsers.filter(
      (u) => u.createdAt === '21 Dec' || u.createdAt === 'Just now' || u.createdAt === 'Today'
    );
    const displayedMales = maleTab === 'today' ? todayMaleUsers : maleUsers;
    const viewingMale = viewingMaleId ? maleUsers.find((u) => u.id === viewingMaleId) ?? null : null;

    return (
      <AdminLayout
        section="Users"
        title="Male user directory"
        subtitle="Search and manage male accounts"
        primaryAction={{ label: showAddMale ? 'Close form' : '+ Add male user', onClick: () => setShowAddMale((v) => !v) }}
      >
        {showAddMale && (
          <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl p-4 sm:p-5 mb-4 shadow-[0_8px_24px_rgba(48,16,80,0.06)]">
            <div className="font-display font-bold text-base text-[#250842] mb-3">Add new male user</div>
            <div className="grid sm:grid-cols-3 gap-3 mb-3">
              <FormInput label="Display name" placeholder="e.g. Siddharth" value={newMaleName} onChange={(e) => setNewMaleName(e.target.value)} />
              <CityAutocompleteInput
                label="City"
                value={newMaleCity}
                onChangeText={setNewMaleCity}
                onSelectLocation={(loc) => {
                  setNewMaleCity(loc.city);
                  setNewMaleLat(loc.latitude);
                  setNewMaleLng(loc.longitude);
                }}
              />
              <FormInput label="Starting coins" type="number" value={newMaleCoins} onChange={(e) => setNewMaleCoins(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2">
              <PrimaryButton
                fullWidth={false}
                className="px-6 py-2.5"
                onClick={async () => {
                  const name = newMaleName.trim() || 'New User';
                  try {
                    await api('/api/admin/users', {
                      method: 'POST',
                      body: JSON.stringify({
                        role: 'male',
                        name,
                        city: newMaleCity.trim() || 'Hyderabad',
                        latitude: newMaleLat,
                        longitude: newMaleLng,
                        purchasedCoins: Number(newMaleCoins) || 500,
                      }),
                    });
                    setNewMaleName('');
                    setShowAddMale(false);
                    notify(`Added male user ${name}`, 'success');
                  } catch (err: any) {
                    notify(err?.message || 'Unable to add male user', 'error');
                  }
                }}
              >
                Create user
              </PrimaryButton>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setMaleTab('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              maleTab === 'all'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Male Users ({maleUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setMaleTab('today')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              maleTab === 'today'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today Users ({todayMaleUsers.length})
          </button>
        </div>

        <AdminDataTable
          rows={displayedMales}
          statusExtractor={(u) => u.status}
          columns={[
            { key: 'jodId', label: 'User ID', render: (u) => <span className="font-semibold">{u.jodId}</span> },
            { key: 'name', label: 'Name', render: (u) => <span className="font-bold text-[#250842]">{u.displayName}</span> },
            {
              key: 'languages',
              label: 'Languages',
              render: (u) => <span className="text-xs font-medium text-[#52356B]">{(u.languages || []).join(', ') || '—'}</span>,
            },
            {
              key: 'coins',
              label: 'Coins',
              render: (u) => <span className="tabular-nums">{Math.floor(u.purchasedCoins + u.bonusCoins)}</span>,
            },
            { key: 'status', label: 'Status', render: (u) => <StatusText status={u.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (u) => (
                <button
                  type="button"
                  onClick={() => setViewingMaleId(u.id)}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />

        {viewingMale && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setViewingMaleId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <img
                    src={viewingMale.avatarUrl || '/src/assets/images/profile_male_onboarding.jpg'}
                    alt={viewingMale.displayName}
                    className="w-12 h-12 rounded-full object-cover border-2 border-white/80"
                  />
                  <div>
                    <h3 className="text-base font-extrabold leading-tight">{viewingMale.displayName}</h3>
                    <p className="text-xs text-white/85">{viewingMale.jodId} • Male User</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingMaleId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">User ID</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingMale.jodId}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Name</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingMale.displayName}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Email</div>
                  <div className="text-[#250842] font-bold mt-0.5 break-all">{viewingMale.email}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Mobile Number</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingMale.mobile || '—'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Age & City</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {viewingMale.age && viewingMale.age >= 18 ? `${viewingMale.age} yrs` : 'Age not set'} • {viewingMale.city || '—'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Total Coins</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {Math.floor(viewingMale.purchasedCoins + viewingMale.bonusCoins)} coins
                    <span className="block text-[10px] text-[#6B5082] font-normal">
                      ({Math.floor(viewingMale.purchasedCoins)} purchased + {Math.floor(viewingMale.bonusCoins)} bonus)
                    </span>
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Email Verification</div>
                  <div className="mt-0.5">
                    <StatusText status={viewingMale.emailVerified ? 'Verified' : 'Pending'} />
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Account Status</div>
                  <div className="mt-0.5">
                    <StatusText status={viewingMale.status} />
                  </div>
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="text-[#6B5082] font-semibold">Preferred Languages (up to 3)</div>
                    <span className="text-[11px] font-bold text-[#7200D7]">{(viewingMale.languages || []).length}/3</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {JOD_LANGUAGES.map((l) => {
                      const current = normalizeLanguageList(viewingMale.languages || [], 3);
                      const active = current.includes(l.name);
                      return (
                        <button
                          key={l.name}
                          type="button"
                          onClick={async () => {
                            const next = active
                              ? current.filter((x) => x !== l.name)
                              : [...current, l.name];
                            if (next.length === 0) {
                              notify('At least 1 language is required', 'info');
                              return;
                            }
                            if (next.length > 3) {
                              notify('You can select up to 3 languages', 'info');
                              return;
                            }
                            try {
                              await api(`/api/admin/users/${viewingMale.id}/languages`, {
                                method: 'PUT',
                                body: JSON.stringify({ languages: next }),
                              });
                              notify(`Updated languages for ${viewingMale.displayName}`, 'success');
                            } catch (err: any) {
                              notify(err.message, 'error');
                            }
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                            active
                              ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white'
                              : 'bg-white border border-[#EED9F0] text-[#52356B]'
                          }`}
                        >
                          {l.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="text-[#6B5082] font-semibold">Membership Tier</div>
                    <span className="text-[11px] font-bold text-[#7200D7]">
                      {viewingMale.membershipTier ||
                        ((viewingMale.totalRechargedInr || 0) >= 1000 || viewingMale.purchasedCoins >= 1000
                          ? 'Premium Member'
                          : (viewingMale.totalRechargedInr || 0) > 0 || viewingMale.purchasedCoins > 0
                            ? 'Gold Member'
                            : 'Standard Member')}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['Standard Member', 'Gold Member', 'Premium Member'] as const).map((tier) => {
                      const currentTier =
                        viewingMale.membershipTier ||
                        ((viewingMale.totalRechargedInr || 0) >= 1000 || viewingMale.purchasedCoins >= 1000
                          ? 'Premium Member'
                          : (viewingMale.totalRechargedInr || 0) > 0 || viewingMale.purchasedCoins > 0
                            ? 'Gold Member'
                            : 'Standard Member');
                      const active = currentTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={async () => {
                            try {
                              await api(`/api/admin/users/${viewingMale.id}/membership`, {
                                method: 'PUT',
                                body: JSON.stringify({ membershipTier: tier }),
                              });
                              notify(`Updated ${viewingMale.displayName} to ${tier}`, 'success');
                            } catch (err: any) {
                              notify(err?.message || 'Unable to update membership tier', 'error');
                            }
                          }}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                            active
                              ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white'
                              : 'bg-white border border-[#EED9F0] text-[#52356B]'
                          }`}
                        >
                          {tier}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Registered On</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingMale.createdAt}</div>
                </div>
              </div>

              <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const uid = viewingMale.id;
                    setViewingMaleId(null);
                    navigate('A05', { userId: uid });
                  }}
                  className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
                >
                  Edit User
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const uid = viewingMale.id;
                    const name = viewingMale.displayName;
                    try {
                      await api(`/api/admin/users/${uid}`, { method: 'DELETE' });
                      setViewingMaleId(null);
                      notify(`Removed ${name}`, 'info');
                    } catch (err: any) {
                      notify(err.message, 'error');
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                >
                  Delete User
                </button>
                <button
                  type="button"
                  onClick={() => setViewingMaleId(null)}
                  className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        {renderImageLightbox()}
      </AdminLayout>
    );
  }

  // A05 • Male user detail
  if (screenId === 'A05') {
    const u = maleUsers.find((x) => x.id === params.userId) || maleUsers[0];
    const callCount = db.sessions.filter((s) => s.maleId === u.id).length;
    const giftCount = db.giftTransactions.filter((g) => g.senderId === u.id).length;

    const handleToggleSuspend = async () => {
      try {
        await api(`/api/admin/users/${u.id}/suspend`, {
          method: 'POST',
          body: JSON.stringify({ reason: 'Admin moderation action' }),
        });
        notify(
          u.status === 'Suspended' ? `${u.displayName} restored.` : `${u.displayName} suspended.`,
          'success'
        );
      } catch (err: any) {
        notify(err.message || 'Unable to update status', 'error');
      }
    };

    const cards = [
      { label: 'JOD ID', val: u.jodId },
      { label: 'Name', val: u.name },
      {
        label: 'Membership Tier',
        val:
          u.membershipTier ||
          ((u.totalRechargedInr || 0) >= 1000 || u.purchasedCoins >= 1000
            ? 'Premium Member'
            : (u.totalRechargedInr || 0) > 0 || u.purchasedCoins > 0
              ? 'Gold Member'
              : 'Standard Member'),
      },
      { label: 'Age', val: u.age && u.age >= 18 ? `${u.age} yrs` : 'Not set' },
      { label: 'Email Verification', val: u.emailVerified ? 'Verified' : 'Pending verification' },
      { label: 'Balance', val: `${Math.floor(u.purchasedCoins + u.bonusCoins).toLocaleString('en-IN')} coins` },
      { label: 'Registration', val: u.createdAt },
      { label: 'Calls', val: String(callCount) },
      { label: 'Gifts sent', val: String(giftCount) },
      { label: 'Status', val: u.status },
    ];

    return (
      <AdminLayout
        section="Users"
        title="Male user detail"
        subtitle="Account overview and activity"
        primaryAction={{ label: 'Suspend / restore', onClick: handleToggleSuspend }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89] font-medium">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <PrimaryButton fullWidth={false} onClick={handleToggleSuspend} className="px-7">
              {u.status === 'Suspended' ? 'Restore account' : 'Suspend / restore'}
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A04')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A06 • Female profile directory (Verified female creators only)
  if (screenId === 'A06') {
    const verifiedFemales = femaleUsers.filter((u) => u.verificationStatus === 'Approved');
    const todayActiveFemales = verifiedFemales.filter(
      (u) =>
        u.availabilityStatus === 'Online' ||
        u.createdAt === '21 Dec' ||
        u.createdAt === 'Just now' ||
        u.createdAt === 'Today'
    );
    const displayedFemales = femaleTab === 'today_active' ? todayActiveFemales : verifiedFemales;
    const viewingFemale = viewingFemaleId ? femaleUsers.find((u) => u.id === viewingFemaleId) ?? null : null;

    return (
      <AdminLayout
        section="Users"
        title="Female profile directory"
        subtitle="Manage verified earning profiles"
        primaryAction={{ label: showAddFemale ? 'Close form' : '+ Add creator', onClick: () => setShowAddFemale((v) => !v) }}
      >
        {showAddFemale && (
          <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl p-4 sm:p-5 mb-4 shadow-[0_8px_24px_rgba(48,16,80,0.06)]">
            <div className="font-display font-bold text-base text-[#250842] mb-3">Add new female creator</div>
            <div className="grid sm:grid-cols-2 gap-3 mb-3">
              <FormInput label="Creator name" placeholder="e.g. Tanya" value={newFemaleName} onChange={(e) => setNewFemaleName(e.target.value)} />
              <CityAutocompleteInput
                label="City"
                value={newFemaleCity}
                onChangeText={setNewFemaleCity}
                onSelectLocation={(loc) => {
                  setNewFemaleCity(loc.city);
                  setNewFemaleLat(loc.latitude);
                  setNewFemaleLng(loc.longitude);
                }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <PrimaryButton
                fullWidth={false}
                className="px-6 py-2.5"
                onClick={async () => {
                  const name = newFemaleName.trim() || 'Tanya';
                  try {
                    await api('/api/admin/users', {
                      method: 'POST',
                      body: JSON.stringify({
                        role: 'female',
                        name,
                        city: newFemaleCity.trim() || 'Bengaluru',
                        latitude: newFemaleLat,
                        longitude: newFemaleLng,
                      }),
                    });
                    setNewFemaleName('');
                    setShowAddFemale(false);
                    notify(`Added creator ${name}`, 'success');
                  } catch (err: any) {
                    notify(err?.message || 'Unable to add creator', 'error');
                  }
                }}
              >
                Create creator
              </PrimaryButton>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setFemaleTab('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              femaleTab === 'all'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Female Profiles ({verifiedFemales.length})
          </button>
          <button
            type="button"
            onClick={() => setFemaleTab('today_active')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              femaleTab === 'today_active'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today Active Females ({todayActiveFemales.length})
          </button>
        </div>

        <AdminDataTable
          rows={displayedFemales}
          statusExtractor={(u) => u.status}
          columns={[
            { key: 'jodId', label: 'User ID', render: (u) => <span className="font-semibold">{u.jodId}</span> },
            { key: 'name', label: 'Name', render: (u) => <span className="font-bold text-[#250842]">{u.displayName}</span> },
            {
              key: 'languages',
              label: 'Languages',
              render: (u) => <span className="text-xs font-medium text-[#52356B]">{(u.languages || []).join(', ') || '—'}</span>,
            },
            { key: 'avail', label: 'Availability', render: (u) => <StatusText status={u.availabilityStatus} /> },
            { key: 'earnings', label: 'Earnings', render: (u) => <span className="tabular-nums">{formatInr(u.availableEarnings)}</span> },
            {
              key: 'action',
              label: 'Actions',
              render: (u) => (
                <button
                  type="button"
                  onClick={() => setViewingFemaleId(u.id)}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />

        {viewingFemale && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setViewingFemaleId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <img
                    src={viewingFemale.avatarUrl || '/src/assets/images/profile_ananya_1797869167398.jpg'}
                    alt={viewingFemale.displayName}
                    className="w-12 h-12 rounded-full object-cover border-2 border-white/80"
                  />
                  <div>
                    <h3 className="text-base font-extrabold leading-tight">{viewingFemale.displayName}</h3>
                    <p className="text-xs text-white/85">
                      {viewingFemale.jodId} • ★ {viewingFemale.rating.toFixed(1)} • {viewingFemale.availabilityStatus}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingFemaleId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Full Name</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingFemale.name} ({viewingFemale.displayName})</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">User ID</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingFemale.jodId}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Email</div>
                  <div className="text-[#250842] font-bold mt-0.5 break-all">{viewingFemale.email}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Mobile Number</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingFemale.mobile || '—'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Age & City</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingFemale.age} yrs • {viewingFemale.city || '—'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Rating & Calls</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    ★ {viewingFemale.rating.toFixed(1)} • {viewingFemale.ratingCount} ratings
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold">Total Earnings</div>
                  <div className="text-[#250842] text-sm font-extrabold mt-0.5">{formatInr(viewingFemale.lifetimeEarnings)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold">Today&apos;s / Daily Earnings</div>
                  <div className="text-[#250842] text-sm font-extrabold mt-0.5">
                    {formatInr(
                      Math.max(
                        viewingFemale.todayEarnings || 0,
                        db.earningLedger
                          .filter(
                            (e) =>
                              e.creatorId === viewingFemale.id &&
                              (e.createdAt.includes('21 Dec') || e.createdAt.includes('Today') || e.createdAt.includes('Just now'))
                          )
                          .reduce((sum, e) => sum + e.amountInr, 0)
                      )
                    )}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Available Balance</div>
                  <div className="text-[#250842] font-bold mt-0.5">{formatInr(viewingFemale.availableEarnings)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Verification & Status</div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <StatusText status={viewingFemale.verificationStatus} />
                    <StatusText status={viewingFemale.status} />
                  </div>
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="text-[#6B5082] font-semibold">Languages &amp; Specialties</div>
                    <span className="text-[11px] font-bold text-[#7200D7]">{(viewingFemale.languages || []).length} selected</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {JOD_LANGUAGES.map((l) => {
                      const current = normalizeLanguageList(viewingFemale.languages || [], 0);
                      const active = current.includes(l.name);
                      return (
                        <button
                          key={l.name}
                          type="button"
                          onClick={async () => {
                            const next = active
                              ? current.filter((x) => x !== l.name)
                              : [...current, l.name];
                            if (next.length === 0) {
                              notify('At least 1 language is required', 'info');
                              return;
                            }
                            try {
                              await api(`/api/admin/users/${viewingFemale.id}/languages`, {
                                method: 'PUT',
                                body: JSON.stringify({ languages: next }),
                              });
                              notify(`Updated languages for ${viewingFemale.displayName}`, 'success');
                            } catch (err: any) {
                              notify(err.message, 'error');
                            }
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                            active
                              ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white'
                              : 'bg-white border border-[#EED9F0] text-[#52356B]'
                          }`}
                        >
                          {l.name}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[#250842] font-bold text-xs">
                    {(viewingFemale.interests || []).join(', ') || 'Video & Audio Calls'}
                  </div>
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Registered Bio</div>
                  <div className="text-[#250842] font-medium mt-0.5">{viewingFemale.bio || 'No bio added'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Nick Name &amp; DOB</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {viewingFemale.nickname || viewingFemale.displayName} • {viewingFemale.dob || '—'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">PAN Number &amp; UPI ID</div>
                  <div className="text-[#250842] font-bold mt-0.5 break-all">
                    PAN: {viewingFemale.panNumber || 'Not submitted'} • UPI: {viewingFemale.upiId || 'Not provided'}
                  </div>
                </div>
                {viewingFemale.avatarUrl && (
                  <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB] flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPreviewImageUrl(withAdminMediaToken(viewingFemale.avatarUrl))}
                      className="cursor-pointer shrink-0 group"
                    >
                      <img
                        src={withAdminMediaToken(viewingFemale.avatarUrl)}
                        alt={viewingFemale.displayName}
                        className="w-14 h-14 object-cover rounded-2xl border border-[#EED9F0] group-hover:opacity-90"
                      />
                    </button>
                    <div>
                      <div className="text-[#6B5082] font-semibold">Profile Image / Avatar</div>
                      <div className="text-xs font-bold text-[#7200D7] mt-0.5">Click image to view full size</div>
                    </div>
                  </div>
                )}
                <div className="col-span-2 p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold mb-1">
                    Voice Verification Recording ({viewingFemale.voiceStatus || 'Verified'})
                  </div>
                  {viewingFemale.voiceVerificationUrl ? (
                    <>
                      {viewingFemale.voicePromptText && (
                        <div className="text-[11px] text-[#5E4E70] italic mb-1.5">&ldquo;{viewingFemale.voicePromptText}&rdquo;</div>
                      )}
                      <audio controls src={withAdminMediaToken(viewingFemale.voiceVerificationUrl)} className="w-full h-9" />
                    </>
                  ) : (
                    <div className="text-[#765C89]">No voice recording submitted</div>
                  )}
                </div>
                {(() => {
                  const fBank = db.bankAccounts.find((b) => b.userId === viewingFemale.id && b.isPrimary) || db.bankAccounts.find((b) => b.userId === viewingFemale.id);
                  return (
                    <div className="col-span-2 p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                      <div className="text-[#7200D7] font-semibold">Bank &amp; Payout Details</div>
                      <div className="text-[#250842] font-bold mt-0.5">
                        {fBank
                          ? `${fBank.accountHolder} • ${fBank.bankName} (${viewingFemale.bankAccountNumber || fBank.accountNumberMasked}) • IFSC: ${fBank.ifsc}${(fBank.upiId || viewingFemale.upiId) ? ` • UPI: ${fBank.upiId || viewingFemale.upiId}` : ''}`
                          : viewingFemale.upiId
                            ? `UPI: ${viewingFemale.upiId} (Bank details added at withdrawal)`
                            : 'Bank details added at withdrawal'}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const uid = viewingFemale.id;
                    setViewingFemaleId(null);
                    navigate('A07', { userId: uid });
                  }}
                  className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
                >
                  Edit Creator
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const uid = viewingFemale.id;
                    const name = viewingFemale.displayName;
                    try {
                      await api(`/api/admin/users/${uid}`, { method: 'DELETE' });
                      setViewingFemaleId(null);
                      notify(`Removed creator ${name}`, 'info');
                    } catch (err: any) {
                      notify(err.message, 'error');
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                >
                  Delete Creator
                </button>
                <button
                  type="button"
                  onClick={() => setViewingFemaleId(null)}
                  className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        {renderImageLightbox()}
      </AdminLayout>
    );
  }

  // A07 • Female profile detail
  if (screenId === 'A07') {
    const u = femaleUsers.find((x) => x.id === params.userId) || femaleUsers[0];
    const bank = db.bankAccounts.find((b) => b.userId === u.id && b.isPrimary) || db.bankAccounts.find((b) => b.userId === u.id);
    const hasBank = Boolean(bank?.verified);

    const cards = [
      { label: 'User ID', val: u.jodId },
      { label: 'Name & Nick Name', val: `${u.name} (${u.nickname || u.displayName})` },
      { label: 'Email & Mobile', val: `${u.email} • ${u.mobile || '—'}` },
      { label: 'Date of Birth & Age', val: `${u.dob || '—'} (${u.age} yrs • ${u.city || '—'})` },
      { label: 'Languages', val: (u.languages || []).join(', ') || '—' },
      { label: 'PAN Number', val: u.panNumber || 'Not submitted' },
      { label: 'UPI ID', val: u.upiId || bank?.upiId || 'Not provided' },
      { label: 'Verification', val: u.verificationStatus },
      { label: 'Availability', val: u.availabilityStatus },
      { label: 'Rating', val: u.rating.toFixed(1) },
      { label: 'Available earnings', val: formatInr(u.availableEarnings) },
      { label: 'Lifetime earnings', val: formatInr(u.lifetimeEarnings) },
      { label: 'Bank Account Holder', val: bank?.accountHolder || 'Added at withdrawal' },
      { label: 'Bank & Account No.', val: bank ? `${bank.bankName} (${u.bankAccountNumber || bank.accountNumberMasked})` : 'Added at withdrawal' },
      { label: 'IFSC Code', val: bank?.ifsc || 'Added at withdrawal' },
      { label: 'Payout Verification', val: hasBank ? 'Verified' : 'Pending' },
    ];

    return (
      <AdminLayout
        section="Users"
        title="Female profile detail"
        subtitle="Review profile, verification details, and creator activity"
        primaryAction={{ label: 'Manage profile', onClick: () => navigate('A09', { userId: u.id }) }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {u.voiceVerificationUrl && (
              <div className="md:col-span-2 bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#7200D7] font-bold mb-1">
                  Voice Verification Recording ({u.voiceStatus || 'Verified'})
                </div>
                {u.voicePromptText && (
                  <p className="text-xs text-[#5E4E70] italic mb-1.5">&ldquo;{u.voicePromptText}&rdquo;</p>
                )}
                <audio controls src={withAdminMediaToken(u.voiceVerificationUrl)} className="w-full h-10" />
              </div>
            )}
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89] font-medium">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <PrimaryButton
              fullWidth={false}
              onClick={() => navigate('A09', { userId: u.id })}
              className="px-7"
            >
              Review verification
            </PrimaryButton>
            <OutlineButton
              fullWidth={false}
              onClick={async () => {
                await api(`/api/admin/users/${u.id}/suspend`, { method: 'POST', body: JSON.stringify({}) });
                notify('Account restriction status updated.', 'info');
              }}
              className="px-7"
            >
              {u.status === 'Suspended' ? 'Restore account' : 'Suspend account'}
            </OutlineButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A06')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A08 • Female verification queue (Only unverified / pending / rejected profiles)
  if (screenId === 'A08') {
    const verificationQueue = femaleUsers.filter((u) => u.verificationStatus !== 'Approved');
    const reviewingApp = reviewingAppId ? femaleUsers.find((u) => u.id === reviewingAppId) ?? null : null;
    const reviewingBankVerified = reviewingApp
      ? db.bankAccounts.some((b) => b.userId === reviewingApp.id && b.verified)
      : false;

    return (
      <AdminLayout
        section="Users"
        title="Female verification queue"
        subtitle="Only unverified / pending profiles appear here. Approving moves them to Female Profiles."
        primaryAction={{
          label: 'Review queue',
          onClick: () => {
            const pending = verificationQueue.find((u) => u.verificationStatus === 'Pending') || verificationQueue[0];
            if (!pending) {
              notify('All female creator profiles are already verified!', 'info');
              return;
            }
            navigate('A09', { userId: pending.id });
          },
        }}
      >
        <AdminDataTable
          rows={verificationQueue}
          statusExtractor={(u) => u.verificationStatus}
          columns={[
            { key: 'app', label: 'Application', render: (u) => <span className="font-semibold">APP-{u.jodId.slice(-4)}</span> },
            {
              key: 'creator',
              label: 'Creator',
              render: (u) => (
                <div>
                  <div className="font-bold text-[#250842]">{u.nickname || u.displayName}</div>
                  {u.name && u.name !== (u.nickname || u.displayName) && (
                    <div className="text-[11px] text-[#6B5082]">Full name: {u.name}</div>
                  )}
                </div>
              ),
            },
            { key: 'sub', label: 'Submitted', render: (u) => u.createdAt },
            {
              key: 'action',
              label: 'Actions',
              render: (u) => (
                <button
                  type="button"
                  onClick={() => setReviewingAppId(u.id)}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  Review
                </button>
              ),
            },
          ]}
        />

        {reviewingApp && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setReviewingAppId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <img
                    src={reviewingApp.avatarUrl || '/src/assets/images/profile_ananya_1797869167398.jpg'}
                    alt={reviewingApp.displayName}
                    className="w-12 h-12 rounded-full object-cover border-2 border-white/80"
                  />
                  <div>
                    <h3 className="text-base font-extrabold leading-tight">{reviewingApp.displayName}</h3>
                    <p className="text-xs text-white/85">
                      APP-{reviewingApp.jodId.slice(-4)} • Submitted {reviewingApp.createdAt}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewingAppId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Nick Name &amp; Full Name</div>
                  <div className="text-[#250842] font-bold mt-0.5">{reviewingApp.nickname || reviewingApp.displayName} ({reviewingApp.name})</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Date of Birth &amp; Age</div>
                  <div className="text-[#250842] font-bold mt-0.5">{reviewingApp.dob || '—'} ({reviewingApp.age} yrs • 18+)</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Email</div>
                  <div className="text-[#250842] font-bold mt-0.5 break-all">{reviewingApp.email}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Mobile Number</div>
                  <div className="text-[#250842] font-bold mt-0.5">{reviewingApp.mobile || '—'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Languages</div>
                  <div className="text-[#250842] font-bold mt-0.5">{(reviewingApp.languages || []).join(', ') || '—'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">PAN Number</div>
                  <div className="text-[#250842] font-bold mt-0.5">{reviewingApp.panNumber || 'Not submitted'}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Voice Verification</div>
                  <div className="mt-0.5"><StatusText status={reviewingApp.voiceStatus || 'Pending'} /></div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Overall Status</div>
                  <div className="mt-0.5"><StatusText status={reviewingApp.verificationStatus} /></div>
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB] flex items-center gap-3">
                  {reviewingApp.avatarUrl ? (
                    <button
                      type="button"
                      onClick={() => setPreviewImageUrl(withAdminMediaToken(reviewingApp.avatarUrl))}
                      className="cursor-pointer shrink-0 group"
                    >
                      <img
                        src={withAdminMediaToken(reviewingApp.avatarUrl)}
                        alt={reviewingApp.displayName}
                        className="w-16 h-16 object-cover rounded-2xl border border-[#EED9F0] group-hover:opacity-90"
                      />
                    </button>
                  ) : null}
                  <div>
                    <div className="text-[#6B5082] font-semibold">Profile Image / Avatar</div>
                    <div className="text-xs font-bold text-[#250842] mt-0.5">
                      {reviewingApp.avatarUrl ? 'Uploaded photo or selected avatar (click to view)' : 'No profile image'}
                    </div>
                  </div>
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold mb-1">Voice Verification Recording</div>
                  {reviewingApp.voiceVerificationUrl ? (
                    <>
                      {reviewingApp.voicePromptText && (
                        <div className="text-[11px] text-[#5E4E70] italic mb-1.5">&ldquo;{reviewingApp.voicePromptText}&rdquo;</div>
                      )}
                      <audio controls src={withAdminMediaToken(reviewingApp.voiceVerificationUrl)} className="w-full h-9" />
                    </>
                  ) : (
                    <div className="text-[#765C89]">No voice recording uploaded yet</div>
                  )}
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold">PAN &amp; UPI Details</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    PAN: {reviewingApp.panNumber || 'Not submitted'} • UPI: {reviewingApp.upiId || 'Not provided'}
                  </div>
                  <div className="text-[11px] text-[#6B5082] mt-0.5">
                    Bank account details are collected later when the creator requests a withdrawal.
                  </div>
                </div>
              </div>

              <div className="px-5 pt-3 pb-2 bg-[#FDF8FC] border-t border-[#F1DCF4]">
                <label className="block">
                  <span className="text-[11px] font-bold text-[#6B5082] block mb-1">
                    Reason / Note (Required for Re-verification or Reject)
                  </span>
                  <input
                    type="text"
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder="Enter reason (e.g. Voice mismatch / Invalid PAN)"
                    className="w-full bg-white border border-[#EED9F0] focus:border-[#F10082] focus:outline-none rounded-xl px-3 py-2 text-xs text-[#301050]"
                  />
                </label>
              </div>

              <div className="px-5 py-3.5 bg-[#FDF8FC] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const uid = reviewingApp.id;
                    setReviewingAppId(null);
                    navigate('A09', { userId: uid });
                  }}
                  className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
                >
                  Open Full Review
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const uid = reviewingApp.id;
                    const name = reviewingApp.displayName;
                    try {
                      await api(`/api/admin/verification/${uid}`, {
                        method: 'POST',
                        body: JSON.stringify({ decision: 'Approved' }),
                      });
                      setDecisionNote('');
                      setReviewingAppId(null);
                      notify(`${name} approved for earning!`, 'success');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to approve creator', 'error');
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!decisionNote.trim()) {
                      notify('Please enter a reason before requesting Re-verification.', 'error');
                      return;
                    }
                    const uid = reviewingApp.id;
                    const name = reviewingApp.displayName;
                    try {
                      await api(`/api/admin/verification/${uid}`, {
                        method: 'POST',
                        body: JSON.stringify({
                          decision: 'Re-verification',
                          reason: decisionNote.trim(),
                          nextStep: 'Please update your verification details and resubmit',
                        }),
                      });
                      setDecisionNote('');
                      setReviewingAppId(null);
                      notify(`${name} sent for re-verification`, 'info');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to request re-verification', 'error');
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                >
                  Re-verification
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!decisionNote.trim()) {
                      notify('Please enter a reason before rejecting.', 'error');
                      return;
                    }
                    const uid = reviewingApp.id;
                    const name = reviewingApp.displayName;
                    try {
                      await api(`/api/admin/verification/${uid}`, {
                        method: 'POST',
                        body: JSON.stringify({ decision: 'Rejected', reason: decisionNote.trim() }),
                      });
                      setDecisionNote('');
                      setReviewingAppId(null);
                      notify(`${name} verification rejected`, 'info');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to reject creator', 'error');
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const uid = reviewingApp.id;
                    const name = reviewingApp.displayName;
                    try {
                      await api(`/api/admin/users/${uid}`, { method: 'DELETE' });
                      setDecisionNote('');
                      setReviewingAppId(null);
                      notify(`Deleted ${name} from database`, 'info');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to delete creator', 'error');
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
                >
                  Delete Creator
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDecisionNote('');
                    setReviewingAppId(null);
                  }}
                  className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        {renderImageLightbox()}
      </AdminLayout>
    );
  }

  // A09 • Verification review
  if (screenId === 'A09') {
    const applicant =
      femaleUsers.find((u) => u.id === params.userId) ||
      femaleUsers.find((u) => u.verificationStatus !== 'Approved') ||
      femaleUsers[0];
    const applicantBank = db.bankAccounts.find((b) => b.userId === applicant.id && b.isPrimary) || db.bankAccounts.find((b) => b.userId === applicant.id);
    const hasBank = Boolean(applicantBank?.verified);

    const decide = async (decision: 'Approved' | 'Rejected' | 'Re-verification') => {
      if ((decision === 'Rejected' || decision === 'Re-verification') && !decisionNote.trim()) {
        notify('Please enter a reason before rejecting or requesting re-verification.', 'error');
        return;
      }
      try {
        await api(`/api/admin/verification/${applicant.id}`, {
          method: 'POST',
          body: JSON.stringify({
            decision,
            reason: decisionNote.trim() || 'All checks passed',
            nextStep:
              decision === 'Re-verification'
                ? 'Please update your verification details and resubmit'
                : 'Update your voice recording or PAN/bank details and resubmit',
          }),
        });
        notify(
          decision === 'Approved'
            ? `${applicant.displayName} approved! Earning profile activated (Availability starts Offline).`
            : decision === 'Re-verification'
              ? `${applicant.displayName} sent for re-verification with feedback.`
              : `${applicant.displayName} verification rejected with feedback.`,
          decision === 'Approved' ? 'success' : 'info'
        );
        setDecisionNote('');
        navigate('A08');
      } catch (err: any) {
        notify(err.message || 'Unable to process verification', 'error');
      }
    };

    const cards = [
      { label: 'Nick Name', val: applicant.nickname || applicant.displayName },
      { label: 'Full Name & ID', val: `${applicant.name} (${applicant.jodId})` },
      { label: 'Date of Birth & Age', val: `${applicant.dob || '—'} (${applicant.age} yrs • 18+)` },
      { label: 'Languages', val: (applicant.languages || []).join(', ') || '—' },
      { label: 'Mobile', val: applicant.mobile || '—' },
      { label: 'Email', val: `${applicant.email || '—'} (${applicant.emailVerified ? 'Verified' : 'Pending'})` },
      { label: 'PAN Number', val: applicant.panNumber || 'Not submitted' },
      { label: 'UPI ID', val: applicant.upiId || applicantBank?.upiId || 'Not provided' },
      { label: 'Voice Verification', val: applicant.voiceStatus || 'Pending' },
      { label: 'Payout Bank Status', val: hasBank ? 'Verified (Withdrawal ready)' : 'Added at withdrawal' },
    ];

    return (
      <AdminLayout
        section="Users"
        title="Verification review"
        subtitle="Listen to voice, inspect profile image & PAN/UPI details, and approve or reject creator"
        primaryAction={{ label: 'Approve creator', onClick: () => void decide('Approved') }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <div className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4 flex items-center gap-4">
              {applicant.avatarUrl ? (
                <button
                  type="button"
                  onClick={() => setPreviewImageUrl(withAdminMediaToken(applicant.avatarUrl))}
                  className="cursor-pointer shrink-0 group"
                >
                  <img
                    src={withAdminMediaToken(applicant.avatarUrl)}
                    alt={applicant.displayName}
                    className="w-24 h-24 object-cover rounded-2xl border border-[#EED9F0] group-hover:opacity-90"
                  />
                </button>
              ) : (
                <div className="w-24 h-24 rounded-2xl border border-dashed border-[#D7B6EF] flex items-center justify-center text-xs text-[#765C89] shrink-0">
                  No image
                </div>
              )}
              <div>
                <div className="text-xs text-[#765C89] font-medium">Profile Image / Avatar</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{applicant.displayName}</div>
                <div className="text-xs text-[#6B5082] mt-0.5">
                  {applicant.avatarUrl ? 'Click photo to view full image' : 'No image uploaded'}
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0] rounded-2xl p-4">
              <div className="text-xs text-[#7200D7] font-bold mb-1">Voice Verification Recording (Verify Female Voice)</div>
              {applicant.voiceVerificationUrl ? (
                <div className="space-y-2">
                  {applicant.voicePromptText && (
                    <p className="text-xs text-[#5E4E70] italic">&ldquo;{applicant.voicePromptText}&rdquo;</p>
                  )}
                  <audio controls src={withAdminMediaToken(applicant.voiceVerificationUrl)} className="w-full h-10" />
                </div>
              ) : (
                <div className="text-xs text-[#765C89]">No voice recording submitted yet</div>
              )}
            </div>
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89] font-medium">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
            <div className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
              <label className="block">
                <span className="text-xs text-[#765C89] font-medium block mb-1">Reason / Decision note</span>
                <input
                  type="text"
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="Enter decision note (e.g. Face not fully visible)"
                  className="w-full bg-white border border-[#EED9F0] rounded-xl px-3 py-2 text-sm text-[#301050]"
                />
              </label>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void decide('Approved')} className="px-7">
              Approve
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => void decide('Re-verification')} className="px-7">
              Re-verification
            </OutlineButton>
            <OutlineButton fullWidth={false} onClick={() => void decide('Rejected')} className="px-7">
              Reject
            </OutlineButton>
            <button
              type="button"
              onClick={async () => {
                try {
                  await api(`/api/admin/users/${applicant.id}`, { method: 'DELETE' });
                  notify(`Deleted ${applicant.displayName} from database`, 'info');
                  setDecisionNote('');
                  navigate('A08');
                } catch (err: any) {
                  notify(err?.message || 'Unable to delete creator', 'error');
                }
              }}
              className="px-7 py-3 rounded-full bg-rose-600 text-white font-display font-bold text-sm hover:bg-rose-700 transition cursor-pointer"
            >
              Delete Creator
            </button>
            <OutlineButton fullWidth={false} onClick={() => navigate('A08')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
        {renderImageLightbox()}
      </AdminLayout>
    );
  }

  // A10 • Featured female profiles (Real creator names — NEVER "Configured"!)
  if (screenId === 'A10') {
    return (
      <AdminLayout
        section="Users"
        title="Featured female profiles"
        subtitle="Manage home and discovery placement"
        primaryAction={{
          label: 'Add featured profile',
          onClick: () => setShowFeaturedForm((v) => !v),
        }}
      >
        {showFeaturedForm && (
          <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5 mb-5 grid md:grid-cols-4 gap-3 items-end">
            <label className="block">
              <span className="block text-xs font-bold text-[#301050] mb-1.5">Creator</span>
              <select
                value={featUserId}
                onChange={(e) => setFeatUserId(e.target.value)}
                className="w-full bg-white border border-[#EED9F0] rounded-2xl px-3 py-3 text-sm"
              >
                {femaleUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName} ({u.jodId})
                  </option>
                ))}
              </select>
            </label>
            <SelectInput
              label="Placement"
              value={featPlacement}
              onChange={(e) => setFeatPlacement(e.target.value)}
              options={['Home hero', 'Discover', 'Live', 'Rewards', 'Account']}
            />
            <SelectInput
              label="Priority"
              value={featPriority}
              onChange={(e) => setFeatPriority(e.target.value as 'High' | 'Normal' | 'Low')}
              options={['High', 'Normal', 'Low']}
            />
            <PrimaryButton
              onClick={async () => {
                await api('/api/admin/featured', {
                  method: 'POST',
                  body: JSON.stringify({
                    userId: featUserId,
                    placement: featPlacement,
                    priority: featPriority,
                  }),
                });
                notify('Featured creator placement saved.', 'success');
                setShowFeaturedForm(false);
              }}
            >
              Save featured
            </PrimaryButton>
          </div>
        )}
        <AdminDataTable
          rows={femaleUsers}
          statusExtractor={(u) => u.status}
          columns={[
            { key: 'profile', label: 'Profile', render: (u) => <span className="font-semibold">{u.displayName}</span> },
            { key: 'rating', label: 'Rating', render: (u) => u.rating.toFixed(1) },
            { key: 'placement', label: 'Placement', render: (u) => u.featuredPlacement || 'Discover' },
            { key: 'priority', label: 'Priority', render: (u) => u.featuredPriority || 'Normal' },
            { key: 'status', label: 'Status', render: (u) => <StatusText status={u.isFeatured ? 'Active' : u.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (u) => (
                <button
                  type="button"
                  onClick={() => navigate('A07', { userId: u.id })}
                  className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A11 • Suspended accounts (Real Male/Female roles — NEVER staff roles!)
  if (screenId === 'A11') {
    const restrictedRows = db.users
      .filter((u) => u.role !== 'admin')
      .filter((u) => u.status === 'Suspended' || u.status === 'Inactive' || u.status === 'Pending');

    return (
      <AdminLayout
        section="Users"
        title="Suspended accounts"
        subtitle="Review restrictions and appeals"
        primaryAction={{
          label: 'Review appeal',
          onClick: () => {
            const first = restrictedRows[0];
            if (first) navigate(first.role === 'female' ? 'A07' : 'A05', { userId: first.id });
          },
        }}
      >
        <AdminDataTable
          rows={restrictedRows}
          statusExtractor={(u) => u.status}
          columns={[
            { key: 'user', label: 'User', render: (u) => <span className="font-semibold">{u.displayName}</span> },
            { key: 'role', label: 'Role', render: (u) => (u.role === 'female' ? 'Female' : 'Male') },
            { key: 'reason', label: 'Reason', render: (u) => u.suspensionReason || 'Account review' },
            { key: 'date', label: 'Date', render: (u) => u.createdAt },
            { key: 'status', label: 'Status', render: (u) => <StatusText status={u.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (u) => (
                <button
                  type="button"
                  onClick={() => navigate(u.role === 'female' ? 'A07' : 'A05', { userId: u.id })}
                  className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A12 • Account deletion requests
  if (screenId === 'A12') {
    return (
      <AdminLayout
        section="Users"
        title="Account deletion requests"
        subtitle="Process account deletion safely"
        primaryAction={{
          label: 'Export requests',
          onClick: () => void downloadCsv('users'),
        }}
      >
        <AdminDataTable
          rows={db.deletionRequests}
          statusExtractor={(d) => d.status}
          columns={[
            { key: 'code', label: 'Request ID', render: (d) => <span className="font-semibold">{d.code}</span> },
            { key: 'user', label: 'User', render: (d) => d.userName },
            { key: 'role', label: 'Role', render: (d) => d.role },
            { key: 'funds', label: 'Funds status', render: (d) => <StatusText status={d.fundsStatus} /> },
            { key: 'req', label: 'Requested', render: (d) => d.requestedAt },
            {
              key: 'action',
              label: 'Action',
              render: (d) => (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api(`/api/admin/deletions/${d.id}`, {
                          method: 'POST',
                          body: JSON.stringify({ status: 'Approved' }),
                        });
                        notify(`Deletion ${d.code} approved.`, 'success');
                      } catch (err: any) {
                        notify(err.message, 'error');
                      }
                    }}
                    className="px-2.5 py-1 rounded-full bg-emerald-100 text-[#117349] text-xs font-bold cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/api/admin/deletions/${d.id}`, {
                        method: 'POST',
                        body: JSON.stringify({ status: 'Blocked' }),
                      });
                      notify(`Deletion ${d.code} marked Blocked.`, 'info');
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
                  >
                    Block
                  </button>
                </div>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A13 • Service pricing
  if (screenId === 'A13') {
    const coinVal = Math.max(0.01, Number(coinValueInr) || 1);
    const sharePct = Math.min(100, Math.max(0, Number(femaleShare) || db.commissionRules.femaleSharePct || 40));
    const creatorPerCoin = coinVal * (sharePct / 100);
    const platformPerCoin = coinVal * ((100 - sharePct) / 100);

    const saveConversionAndAutoFill = async () => {
      try {
        const autoRates = draftRates.map((item) => ({
          ...item,
          femaleRupeesPerMin: Math.max(1, Number((item.maleCoinsPerMin * creatorPerCoin).toFixed(2))),
        }));
        setDraftRates(autoRates);
        await api('/api/admin/commission', {
          method: 'PUT',
          body: JSON.stringify({ coinValueInr: coinVal }),
        });
        await api('/api/admin/pricing', {
          method: 'PUT',
          body: JSON.stringify({ rates: autoRates }),
        });
        notify(`Saved 1 Coin = ₹${coinVal.toFixed(2)} and auto-calculated service payouts.`, 'success');
      } catch (err: any) {
        notify(err.message || 'Unable to save conversion rate', 'error');
      }
    };

    const savePricing = async () => {
      try {
        await api('/api/admin/pricing', {
          method: 'PUT',
          body: JSON.stringify({ rates: draftRates }),
        });
        notify('Global service pricing updated (applies to new sessions).', 'success');
      } catch (err: any) {
        notify(err.message || 'Unable to save pricing', 'error');
      }
    };

    return (
      <AdminLayout
        section="Pricing"
        title="Pricing & Commission"
        subtitle="Global charges, coin-to-rupee conversion, and earnings for eligible interactions"
        subLinks={PRICING_LINKS}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl p-4 sm:p-5 shadow-[0_8px_24px_rgba(48,16,80,0.06)] mb-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-display font-bold text-base text-[#250842]">Coins-to-Rupees Conversion</h3>
              <p className="text-xs text-[#6B5082]">
                Auto-calculates creator ₹/min and gift ₹ payouts from Male coins using your {sharePct}% creator share.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-extrabold">
              1 Coin = ₹{coinVal.toFixed(2)}
            </span>
          </div>
          <div className="grid sm:grid-cols-4 gap-3 items-end">
            <FormInput
              label="1 Coin Value (₹)"
              type="number"
              step="0.05"
              min={0.05}
              value={coinValueInr}
              onChange={(e) => setCoinValueInr(e.target.value)}
            />
            <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
              <div className="text-[11px] text-[#6B5082] font-semibold">Creator Payout / Coin ({sharePct}%)</div>
              <div className="font-display font-extrabold text-base text-[#117349] mt-0.5 tabular-nums">
                ₹{creatorPerCoin.toFixed(2)}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
              <div className="text-[11px] text-[#6B5082] font-semibold">Platform Margin / Coin ({100 - sharePct}%)</div>
              <div className="font-display font-extrabold text-base text-[#7200D7] mt-0.5 tabular-nums">
                ₹{platformPerCoin.toFixed(2)}
              </div>
            </div>
            <PrimaryButton fullWidth onClick={() => void saveConversionAndAutoFill()}>
              Apply &amp; Auto-Fill
            </PrimaryButton>
          </div>
        </div>

        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_rgba(48,16,80,0.06)]">
          <div className="overflow-x-auto rounded-2xl border border-[#EED9F0] bg-white/80">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FCE5F4]/80 text-[#7200D7] text-[11px] sm:text-xs font-bold">
                  <th className="px-2.5 py-2.5 sm:px-4 sm:py-3">Service</th>
                  <th className="px-2 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">Male coins</th>
                  <th className="px-2 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">Female ₹</th>
                  <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">Interval</th>
                  <th className="px-2.5 py-2.5 sm:px-4 sm:py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EED9F0]/70 text-xs sm:text-sm">
                {draftRates.map((r, idx) => (
                  <tr key={r.id}>
                    <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 font-bold text-[#301050]">{r.label}</td>
                    <td className="px-2 py-2 sm:px-4 sm:py-2">
                      <input
                        type="number"
                        min={1}
                        value={r.maleCoinsPerMin}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0;
                          const autoFemale = Math.max(1, Number((v * creatorPerCoin).toFixed(2)));
                          setDraftRates((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, maleCoinsPerMin: v, femaleRupeesPerMin: autoFemale } : item
                            )
                          );
                        }}
                        className="w-16 sm:w-28 bg-[#FFF5FC] border border-[#EED9F0] rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-semibold tabular-nums"
                      />
                    </td>
                    <td className="px-2 py-2 sm:px-4 sm:py-2">
                      <input
                        type="number"
                        min={1}
                        value={r.femaleRupeesPerMin}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0;
                          setDraftRates((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, femaleRupeesPerMin: v } : item))
                          );
                        }}
                        className="w-16 sm:w-28 bg-[#FFF5FC] border border-[#EED9F0] rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-semibold tabular-nums"
                      />
                    </td>
                    <td className="px-2.5 py-2 sm:px-4 sm:py-2">
                      <span className="inline-block bg-[#FFF5FC] border border-[#EED9F0] rounded-xl px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-[#765C89] whitespace-nowrap">
                        {r.billingInterval}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 sm:px-4 sm:py-3">
                      <StatusText status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[#765C89] mt-3 mb-4">
            Rate changes apply to new sessions immediately across Male and Female apps. Ongoing calls keep their connected rate.
          </p>
          <PrimaryButton fullWidth={false} onClick={() => void savePricing()} className="px-8">
            Save pricing
          </PrimaryButton>
        </div>
      </AdminLayout>
    );
  }

  // A14 • Edit service billing
  if (screenId === 'A14') {
    const handlePublishRate = async () => {
      const updated = db.serviceRates.map((r) =>
        r.id === editServiceId
          ? {
              ...r,
              maleCoinsPerMin: Number(editMaleCharge) || r.maleCoinsPerMin,
              femaleRupeesPerMin: Number(editFemaleEarn) || r.femaleRupeesPerMin,
              minimumBilled: editMinBilled,
              effectiveDate: editEffDate,
              status: editRateStatus,
            }
          : r
      );
      await api('/api/admin/pricing', { method: 'PUT', body: JSON.stringify({ rates: updated }) });
      notify('Service billing rate published.', 'success');
      navigate('A13');
    };

    return (
      <AdminLayout
        section="Pricing"
        title="Edit service billing"
        subtitle="Set effective rates before new sessions"
        subLinks={PRICING_LINKS}
        primaryAction={{ label: 'Publish rate', onClick: () => void handlePublishRate() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <label className="block">
              <span className="block text-xs font-bold text-[#301050] mb-1.5">Service</span>
              <select
                value={editServiceId}
                onChange={(e) => {
                  const id = e.target.value;
                  setEditServiceId(id);
                  const found = db.serviceRates.find((r) => r.id === id);
                  if (found) {
                    setEditMaleCharge(String(found.maleCoinsPerMin));
                    setEditFemaleEarn(String(found.femaleRupeesPerMin));
                    setEditMinBilled(found.minimumBilled);
                    setEditEffDate(found.effectiveDate);
                    setEditRateStatus(found.status);
                  }
                }}
                className="w-full bg-white border border-[#EED9F0] rounded-2xl px-4 py-3 text-sm"
              >
                {db.serviceRates.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <FormInput
              label="Male charge (coins/min)"
              type="number"
              value={editMaleCharge}
              onChange={(e) => setEditMaleCharge(e.target.value)}
            />
            <FormInput
              label="Female earning (₹/min)"
              type="number"
              value={editFemaleEarn}
              onChange={(e) => setEditFemaleEarn(e.target.value)}
            />
            <FormInput label="Billing interval" value="Per second" readOnly />
            <FormInput
              label="Minimum billed"
              value={editMinBilled}
              onChange={(e) => setEditMinBilled(e.target.value)}
            />
            <FormInput
              label="Effective date"
              value={editEffDate}
              onChange={(e) => setEditEffDate(e.target.value)}
            />
            <SelectInput
              label="Status"
              value={editRateStatus}
              onChange={(e) => setEditRateStatus(e.target.value as 'Active' | 'Inactive')}
              options={['Active', 'Inactive']}
            />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void handlePublishRate()} className="px-7">
              Publish rate
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A13')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A15 • Commission rules
  if (screenId === 'A15') {
    const saveCommission = async () => {
      const coinVal = Math.max(0.01, Number(coinValueInr) || 1);
      await api('/api/admin/commission', {
        method: 'PUT',
        body: JSON.stringify({
          model: commModel,
          coinValueInr: coinVal,
          femaleSharePct: Number(femaleShare) || 40,
          platformGrossSharePct: Number(platformShare) || 60,
          giftSharePct: Number(giftShare) || 40,
          groupPerParticipantEnabled: groupPerPart === 'Enabled',
          effectiveDate: commDate,
        }),
      });
      notify('Commission & coin-to-rupee rules saved.', 'success');
    };

    return (
      <AdminLayout
        section="Pricing"
        title="Commission rules"
        subtitle="Configure the platform share and coin-to-rupee conversion"
        subLinks={PRICING_LINKS}
        primaryAction={{ label: 'Save commission', onClick: () => void saveCommission() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <SelectInput
              label="Model"
              value={commModel}
              onChange={(e) => setCommModel(e.target.value as 'Fixed rate / Percentage' | 'Percentage')}
              options={['Fixed rate / Percentage', 'Percentage']}
            />
            <FormInput
              label="1 Coin Value (₹)"
              type="number"
              step="0.05"
              min={0.05}
              value={coinValueInr}
              onChange={(e) => setCoinValueInr(e.target.value)}
              helper={`Creator gets ₹${((Math.max(0.01, Number(coinValueInr) || 1) * (Number(femaleShare) || 40)) / 100).toFixed(2)} per coin`}
            />
            <FormInput
              label="Female share (%)"
              type="number"
              value={femaleShare}
              onChange={(e) => {
                setFemaleShare(e.target.value);
                const n = Number(e.target.value);
                if (n >= 0 && n <= 100) setPlatformShare(String(100 - n));
              }}
            />
            <FormInput
              label="Platform gross share (%)"
              type="number"
              value={platformShare}
              onChange={(e) => setPlatformShare(e.target.value)}
            />
            <FormInput
              label="Gift share (%)"
              type="number"
              value={giftShare}
              onChange={(e) => setGiftShare(e.target.value)}
            />
            <SelectInput
              label="Group per participant"
              value={groupPerPart}
              onChange={(e) => setGroupPerPart(e.target.value)}
              options={['Enabled', 'Disabled']}
            />
            <FormInput
              label="Effective date"
              value={commDate}
              onChange={(e) => setCommDate(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void saveCommission()} className="px-7">
              Save commission
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={goBack} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A16 • Profile-specific earning rates
  if (screenId === 'A16') {
    return (
      <AdminLayout
        section="Pricing"
        title="Profile-specific earning rates"
        subtitle="Approve exceptions to global earning rates"
        subLinks={PRICING_LINKS}
        primaryAction={{
          label: 'Add override',
          onClick: () => {
            setOvId(undefined);
            setShowOverrideForm((v) => !v);
          },
        }}
      >
        {showOverrideForm && (
          <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5 mb-5 grid md:grid-cols-5 gap-3 items-end">
            <SelectInput
              label="Creator"
              value={ovCreator}
              onChange={(e) => setOvCreator(e.target.value)}
              options={femaleUsers.map((u) => u.displayName)}
            />
            <SelectInput
              label="Service"
              value={ovService}
              onChange={(e) => setOvService(e.target.value)}
              options={['Video call', 'Audio call', 'Private chat', 'Live viewing', 'Group room']}
            />
            <FormInput label="Global rate" value={ovGlobal} onChange={(e) => setOvGlobal(e.target.value)} />
            <FormInput label="Override rate" value={ovRate} onChange={(e) => setOvRate(e.target.value)} />
            <PrimaryButton
              onClick={async () => {
                if (ovId) {
                  await api(`/api/admin/rate-overrides/${ovId}`, {
                    method: 'PUT',
                    body: JSON.stringify({
                      creatorName: ovCreator,
                      service: ovService,
                      globalRate: ovGlobal,
                      overrideRate: ovRate,
                    }),
                  });
                  notify('Profile rate override updated.', 'success');
                } else {
                  await api('/api/admin/rate-overrides', {
                    method: 'POST',
                    body: JSON.stringify({
                      creatorName: ovCreator,
                      service: ovService,
                      globalRate: ovGlobal,
                      overrideRate: ovRate,
                    }),
                  });
                  notify('Profile rate override added.', 'success');
                }
                setOvId(undefined);
                setShowOverrideForm(false);
              }}
            >
              {ovId ? 'Update' : 'Save'}
            </PrimaryButton>
          </div>
        )}
        <AdminDataTable
          rows={db.rateOverrides}
          statusExtractor={(r) => r.status}
          columns={[
            { key: 'creator', label: 'Creator', render: (r) => <span className="font-semibold">{r.creatorName}</span> },
            { key: 'service', label: 'Service', render: (r) => r.service },
            { key: 'global', label: 'Global rate', render: (r) => r.globalRate },
            { key: 'override', label: 'Override', render: (r) => <span className="font-bold text-[#7200D7]">{r.overrideRate}</span> },
            { key: 'date', label: 'Effective date', render: (r) => r.effectiveDate },
            { key: 'status', label: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'action',
              label: 'Actions',
              render: (r) => (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextStatus = r.status === 'Active' ? 'Inactive' : 'Active';
                      await api(`/api/admin/rate-overrides/${r.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({ status: nextStatus }),
                      });
                      notify(`Rate override ${nextStatus === 'Active' ? 'enabled' : 'disabled'}.`, 'info');
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      r.status === 'Active' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-[#117349] border border-emerald-200'
                    }`}
                  >
                    {r.status === 'Active' ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOvId(r.id);
                      setOvCreator(r.creatorName);
                      setOvService(r.service);
                      setOvGlobal(r.globalRate);
                      setOvRate(r.overrideRate);
                      setShowOverrideForm(true);
                    }}
                    className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/api/admin/rate-overrides/${r.id}`, { method: 'DELETE' });
                      notify('Rate override deleted.', 'info');
                    }}
                    className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A17 • Recharge packages
  if (screenId === 'A17') {
    const baseCoinsNum = Math.max(0, Math.round(Number(pkgCoins) || 0));
    const priceNum = Math.max(0, Math.round(Number(pkgPrice) || 0));
    const pctNum = Math.max(0, Number(pkgBonusPercent) || 0);
    const directBonusNum = Math.max(0, Math.round(Number(pkgBonus) || 0));
    const resolvedBonus = pkgBonusType === 'percent' ? Math.round((baseCoinsNum * pctNum) / 100) : directBonusNum;
    const totalCoinsPreview = baseCoinsNum + resolvedBonus;

    const resetPkgForm = () => {
      setPkgId(undefined);
      setPkgName('');
      setPkgPrice('99');
      setPkgCoins('100');
      setPkgBonusType('percent');
      setPkgBonusPercent('10');
      setPkgBonus('10');
      setPkgStatus('Active');
      setPkgOrder(String((db.coinPackages?.length || 0) + 1));
    };

    const publishPkg = async () => {
      if (priceNum <= 0 || baseCoinsNum <= 0) {
        notify('Price and Coins must be greater than 0.', 'error');
        return;
      }
      await api('/api/admin/coin-packages', {
        method: 'POST',
        body: JSON.stringify({
          id: pkgId,
          name: pkgName.trim() || `₹${priceNum} Pack`,
          priceInr: priceNum,
          coins: baseCoinsNum,
          bonusType: pkgBonusType,
          bonusPercent: pkgBonusType === 'percent' ? pctNum : undefined,
          bonusCoins: resolvedBonus,
          status: pkgStatus,
          displayOrder: Number(pkgOrder) || db.coinPackages.length + 1,
        }),
      });
      notify(`Recharge package ₹${priceNum} (${totalCoinsPreview} total coins) published!`, 'success');
      resetPkgForm();
    };

    return (
      <AdminLayout
        section="Pricing"
        title="Recharge Packages"
        subtitle="Create and publish male coin recharge packs with percentage or direct coin bonuses"
        subLinks={PRICING_LINKS}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5 mb-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base text-[#250842]">
                {pkgId ? 'Edit Recharge Package' : 'Create & Publish New Recharge Package'}
              </h3>
              <p className="text-xs text-[#6B5082]">
                Set price (₹), base coins, and choose either Bonus % or Direct Bonus Coins.
              </p>
            </div>
            <div className="flex items-center gap-1.5 bg-[#FAF1FC] p-1 rounded-full border border-[#EED9F0]">
              <button
                type="button"
                onClick={() => setPkgBonusType('percent')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition ${
                  pkgBonusType === 'percent'
                    ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-xs'
                    : 'text-[#52356B]'
                }`}
              >
                Bonus in %
              </button>
              <button
                type="button"
                onClick={() => setPkgBonusType('coins')}
                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition ${
                  pkgBonusType === 'coins'
                    ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-xs'
                    : 'text-[#52356B]'
                }`}
              >
                Direct Bonus Coins
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <FormInput
              label="Recharge Price (₹)"
              type="number"
              value={pkgPrice}
              onChange={(e) => setPkgPrice(e.target.value)}
              placeholder="99"
            />
            <FormInput
              label="Base Coins"
              type="number"
              value={pkgCoins}
              onChange={(e) => setPkgCoins(e.target.value)}
              placeholder="100"
            />
            {pkgBonusType === 'percent' ? (
              <FormInput
                label="Extra Bonus (%)"
                type="number"
                value={pkgBonusPercent}
                onChange={(e) => setPkgBonusPercent(e.target.value)}
                placeholder="10"
              />
            ) : (
              <FormInput
                label="Extra Bonus (Coins)"
                type="number"
                value={pkgBonus}
                onChange={(e) => setPkgBonus(e.target.value)}
                placeholder="10"
              />
            )}
            <FormInput
              label="Package Name (optional)"
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              placeholder={`₹${priceNum || 99} Pack`}
            />
            <SelectInput
              label="Status"
              value={pkgStatus}
              onChange={(e) => setPkgStatus(e.target.value as 'Active' | 'Inactive')}
              options={['Active', 'Inactive']}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="px-4 py-2 rounded-2xl bg-[#FFF1F8] border border-[#F3CBE7] text-xs font-bold text-[#301050]">
              Preview: <span className="text-[#7200D7]">₹{priceNum}</span> → {baseCoinsNum.toLocaleString('en-IN')} coins +{' '}
              <span className="text-[#F10082]">
                {resolvedBonus.toLocaleString('en-IN')} bonus coins
                {pkgBonusType === 'percent' ? ` (${pctNum}%)` : ''}
              </span>{' '}
              = <span className="text-[#117349]">{totalCoinsPreview.toLocaleString('en-IN')} total coins</span>
            </div>
            <div className="flex items-center gap-2">
              {pkgId && (
                <OutlineButton fullWidth={false} onClick={resetPkgForm} className="px-5">
                  Cancel edit
                </OutlineButton>
              )}
              <PrimaryButton fullWidth={false} onClick={() => void publishPkg()} className="px-6">
                {pkgId ? 'Update Package' : 'Publish Package'}
              </PrimaryButton>
            </div>
          </div>
        </div>

        <AdminDataTable
          rows={db.coinPackages}
          statusExtractor={(p) => p.status}
          columns={[
            { key: 'price', label: 'Price (₹)', render: (p) => <span className="font-bold text-[#7200D7]">{formatInr(p.priceInr)}</span> },
            { key: 'name', label: 'Package', render: (p) => <span className="font-semibold">{p.name}</span> },
            { key: 'coins', label: 'Base Coins', render: (p) => p.coins.toLocaleString('en-IN') },
            {
              key: 'bonus',
              label: 'Extra Bonus',
              render: (p) => (
                <span className="font-semibold text-[#F10082]">
                  +{p.bonusCoins.toLocaleString('en-IN')} coins
                  {p.bonusType === 'percent' && typeof p.bonusPercent === 'number' ? ` (${p.bonusPercent}%)` : ''}
                </span>
              ),
            },
            {
              key: 'total',
              label: 'Total Coins',
              render: (p) => <span className="font-bold text-[#117349]">{(p.coins + p.bonusCoins).toLocaleString('en-IN')}</span>,
            },
            { key: 'status', label: 'Status', render: (p) => <StatusText status={p.status} /> },
            {
              key: 'action',
              label: 'Actions',
              render: (p) => (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextStatus = p.status === 'Active' ? 'Inactive' : 'Active';
                      await api(`/api/admin/coin-packages/${p.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({ status: nextStatus }),
                      });
                      notify(`${p.name} ${nextStatus === 'Active' ? 'enabled' : 'disabled'}.`, 'info');
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      p.status === 'Active' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-[#117349] border border-emerald-200'
                    }`}
                  >
                    {p.status === 'Active' ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPkgId(p.id);
                      setPkgName(p.name);
                      setPkgPrice(String(p.priceInr));
                      setPkgCoins(String(p.coins));
                      setPkgBonusType(p.bonusType || 'coins');
                      setPkgBonusPercent(String(p.bonusPercent ?? 0));
                      setPkgBonus(String(p.bonusCoins));
                      setPkgStatus(p.status);
                      setPkgOrder(String(p.displayOrder));
                    }}
                    className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer hover:brightness-95"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api(`/api/admin/coin-packages/${p.id}`, { method: 'DELETE' });
                        notify(`Deleted ${p.name} package`, 'info');
                      } catch (err: any) {
                        notify(err.message, 'error');
                      }
                    }}
                    className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer hover:bg-rose-100"
                  >
                    Delete
                  </button>
                </div>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A18 • Create / edit coin package (fallback route)
  if (screenId === 'A18') {
    const baseCoinsNum = Math.max(0, Math.round(Number(pkgCoins) || 0));
    const pctNum = Math.max(0, Number(pkgBonusPercent) || 0);
    const resolvedBonus = pkgBonusType === 'percent' ? Math.round((baseCoinsNum * pctNum) / 100) : Math.max(0, Math.round(Number(pkgBonus) || 0));
    const savePkg = async () => {
      await api('/api/admin/coin-packages', {
        method: 'POST',
        body: JSON.stringify({
          id: pkgId,
          name: pkgName || `₹${pkgPrice} Pack`,
          coins: baseCoinsNum,
          bonusType: pkgBonusType,
          bonusPercent: pkgBonusType === 'percent' ? pctNum : undefined,
          bonusCoins: resolvedBonus,
          priceInr: Number(pkgPrice),
          sku: pkgSku,
          startDate: pkgStart,
          status: pkgStatus,
          displayOrder: Number(pkgOrder),
        }),
      });
      notify(`Coin package "${pkgName || `₹${pkgPrice} Pack`}" saved.`, 'success');
      navigate('A17');
    };

    return (
      <AdminLayout
        section="Pricing"
        title="Create / edit recharge package"
        subtitle="Manage coin pack and purchase value"
        subLinks={PRICING_LINKS}
        primaryAction={{ label: 'Save package', onClick: () => void savePkg() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <FormInput label="Package name" value={pkgName} onChange={(e) => setPkgName(e.target.value)} />
            <FormInput label="Selling price (₹)" type="number" value={pkgPrice} onChange={(e) => setPkgPrice(e.target.value)} />
            <FormInput label="Base coins" type="number" value={pkgCoins} onChange={(e) => setPkgCoins(e.target.value)} />
            <SelectInput
              label="Bonus mode"
              value={pkgBonusType}
              onChange={(e) => setPkgBonusType(e.target.value as 'percent' | 'coins')}
              options={['percent', 'coins']}
            />
            {pkgBonusType === 'percent' ? (
              <FormInput label="Bonus (%)" type="number" value={pkgBonusPercent} onChange={(e) => setPkgBonusPercent(e.target.value)} />
            ) : (
              <FormInput label="Bonus coins" type="number" value={pkgBonus} onChange={(e) => setPkgBonus(e.target.value)} />
            )}
            <SelectInput
              label="Status"
              value={pkgStatus}
              onChange={(e) => setPkgStatus(e.target.value as 'Active' | 'Inactive')}
              options={['Active', 'Inactive']}
            />
            <FormInput label="Display order" type="number" value={pkgOrder} onChange={(e) => setPkgOrder(e.target.value)} />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void savePkg()} className="px-7">
              Save package
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A17')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A19 • Chat sessions
  if (screenId === 'A19') {
    const chatSessions = db.sessions.filter((s) => s.serviceType.includes('chat'));
    const todayChats = chatSessions.filter(
      (s) => s.startedAt.includes('21 Dec') || s.startedAt.includes('Today') || s.startedAt.includes('Just now')
    );
    const todayChatEarnings = todayChats.filter((s) => s.femaleEarningsInr > 0);
    const todayChatTotalInr = todayChatEarnings.reduce((sum, s) => sum + s.femaleEarningsInr, 0);
    const displayedChats =
      chatFilter === 'today_chats'
        ? todayChats
        : chatFilter === 'today_earnings'
          ? [...todayChatEarnings].sort((a, b) => b.femaleEarningsInr - a.femaleEarningsInr)
          : chatSessions;

    return (
      <AdminLayout
        section="Communication"
        title="Chat sessions"
        subtitle="Track eligible paid chat usage"
        primaryAction={{ label: 'Export chats', onClick: () => void downloadCsv('sessions') }}
      >
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setChatFilter('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              chatFilter === 'all'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Total Chats ({chatSessions.length})
          </button>
          <button
            type="button"
            onClick={() => setChatFilter('today_chats')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              chatFilter === 'today_chats'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today Chats ({todayChats.length})
          </button>
          <button
            type="button"
            onClick={() => setChatFilter('today_earnings')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              chatFilter === 'today_earnings'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today Earnings ({formatInr(todayChatTotalInr)})
          </button>
        </div>

        <AdminDataTable
          rows={displayedChats}
          statusExtractor={(s) => s.status}
          columns={[
            {
              key: 'code',
              label: 'Session',
              render: (s) => (
                <button
                  type="button"
                  onClick={() => navigate('A20', { sessionId: s.id })}
                  className="font-semibold text-[#7200D7] hover:underline cursor-pointer"
                >
                  {s.code}
                </button>
              ),
            },
            { key: 'male', label: 'Male', render: (s) => s.maleName },
            { key: 'female', label: 'Female', render: (s) => s.femaleName },
            { key: 'mins', label: 'Minutes', render: (s) => formatDuration(s.durationSeconds) },
            { key: 'earn', label: 'Earnings', render: (s) => <span className="tabular-nums font-bold text-[#250842]">{formatInr(s.femaleEarningsInr)}</span> },
          ]}
        />
      </AdminLayout>
    );
  }

  // A20 • Chat session details
  if (screenId === 'A20') {
    const ses =
      db.sessions.find((s) => s.id === params.sessionId) ||
      db.sessions.find((s) => s.serviceType.includes('chat')) ||
      db.sessions[0];

    const cards = [
      { label: 'Session', val: ses.code },
      { label: 'Male', val: ses.maleName },
      { label: 'Female', val: ses.femaleName },
      { label: 'Billable minutes', val: String(Math.max(1, Math.round(ses.paidSecondsUsed / 60))) },
      { label: 'Coins deducted', val: String(ses.coinsDeducted) },
      { label: 'Female earnings', val: formatInr(ses.femaleEarningsInr) },
      { label: 'Status', val: ses.status },
      { label: 'Reported', val: ses.reported ? 'Yes' : 'No' },
    ];

    return (
      <AdminLayout
        section="Communication"
        title="Chat session details"
        subtitle="Review authorized metadata only"
        primaryAction={{ label: 'View ledger', onClick: () => navigate('A41') }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89] font-medium">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => navigate('A41')} className="px-7">
              View ledger
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A19')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A21 • Audio call records
  if (screenId === 'A21') {
    const audioSessions = db.sessions.filter((s) => s.serviceType.includes('audio'));
    const todayAudio = audioSessions.filter(
      (s) => s.startedAt.includes('21 Dec') || s.startedAt.includes('Today') || s.startedAt.includes('Just now')
    );
    const todayAudioEarnings = todayAudio.filter((s) => s.femaleEarningsInr > 0);
    const todayAudioTotalInr = todayAudioEarnings.reduce((sum, s) => sum + s.femaleEarningsInr, 0);
    const displayedAudio =
      audioFilter === 'today_calls'
        ? todayAudio
        : audioFilter === 'today_earnings'
          ? [...todayAudioEarnings].sort((a, b) => b.femaleEarningsInr - a.femaleEarningsInr)
          : audioSessions;

    return (
      <AdminLayout
        section="Communication"
        title="Audio call records"
        subtitle="Review audio call activity"
        primaryAction={{ label: 'Export audio calls', onClick: () => void downloadCsv('sessions') }}
      >
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setAudioFilter('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              audioFilter === 'all'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Audio Calls ({audioSessions.length})
          </button>
          <button
            type="button"
            onClick={() => setAudioFilter('today_calls')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              audioFilter === 'today_calls'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today Calls ({todayAudio.length})
          </button>
          <button
            type="button"
            onClick={() => setAudioFilter('today_earnings')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              audioFilter === 'today_earnings'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today Earnings ({formatInr(todayAudioTotalInr)})
          </button>
        </div>

        <AdminDataTable
          rows={displayedAudio}
          statusExtractor={(s) => s.status}
          columns={[
            {
              key: 'code',
              label: 'Call ID',
              render: (s) => (
                <button
                  type="button"
                  onClick={() => navigate('A23', { sessionId: s.id })}
                  className="font-semibold text-[#7200D7] hover:underline cursor-pointer"
                >
                  {s.code}
                </button>
              ),
            },
            { key: 'male', label: 'Male', render: (s) => s.maleName },
            { key: 'female', label: 'Female', render: (s) => s.femaleName },
            { key: 'dur', label: 'Duration', render: (s) => formatDuration(s.durationSeconds) },
            { key: 'earn', label: 'Earnings', render: (s) => <span className="tabular-nums font-bold text-[#250842]">{formatInr(s.femaleEarningsInr)}</span> },
          ]}
        />
      </AdminLayout>
    );
  }

  // A22 • Video call records
  if (screenId === 'A22') {
    const videoSessions = db.sessions.filter((s) => s.serviceType.includes('video'));
    const todayVideo = videoSessions.filter(
      (s) => s.startedAt.includes('21 Dec') || s.startedAt.includes('Today') || s.startedAt.includes('Just now')
    );
    const todayVideoEarnings = todayVideo.filter((s) => s.femaleEarningsInr > 0);
    const todayVideoTotalInr = todayVideoEarnings.reduce((sum, s) => sum + s.femaleEarningsInr, 0);
    const displayedVideo =
      videoFilter === 'today_calls'
        ? todayVideo
        : videoFilter === 'today_earnings'
          ? [...todayVideoEarnings].sort((a, b) => b.femaleEarningsInr - a.femaleEarningsInr)
          : videoSessions;

    return (
      <AdminLayout
        section="Communication"
        title="Video call records"
        subtitle="Review video call activity"
        primaryAction={{ label: 'Export video calls', onClick: () => void downloadCsv('sessions') }}
      >
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setVideoFilter('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              videoFilter === 'all'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Video Calls ({videoSessions.length})
          </button>
          <button
            type="button"
            onClick={() => setVideoFilter('today_calls')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              videoFilter === 'today_calls'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today Calls ({todayVideo.length})
          </button>
          <button
            type="button"
            onClick={() => setVideoFilter('today_earnings')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              videoFilter === 'today_earnings'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today Earnings ({formatInr(todayVideoTotalInr)})
          </button>
        </div>

        <AdminDataTable
          rows={displayedVideo}
          statusExtractor={(s) => s.status}
          columns={[
            {
              key: 'code',
              label: 'Call ID',
              render: (s) => (
                <button
                  type="button"
                  onClick={() => navigate('A23', { sessionId: s.id })}
                  className="font-semibold text-[#7200D7] hover:underline cursor-pointer"
                >
                  {s.code}
                </button>
              ),
            },
            { key: 'male', label: 'Male', render: (s) => s.maleName },
            { key: 'female', label: 'Female', render: (s) => s.femaleName },
            { key: 'dur', label: 'Duration', render: (s) => formatDuration(s.durationSeconds) },
            { key: 'earn', label: 'Earnings', render: (s) => <span className="tabular-nums font-bold text-[#250842]">{formatInr(s.femaleEarningsInr)}</span> },
          ]}
        />
      </AdminLayout>
    );
  }

  // A23 • Call session details
  if (screenId === 'A23') {
    const ses = db.sessions.find((s) => s.id === params.sessionId) || db.sessions[0];
    const cards = [
      { label: 'Call ID', val: ses.code },
      { label: 'Type', val: ses.serviceType.includes('video') ? 'Video' : 'Audio' },
      { label: 'Caller', val: ses.maleName },
      { label: 'Creator', val: ses.femaleName },
      { label: 'Connected time', val: formatDuration(ses.durationSeconds) },
      { label: 'Paid duration', val: formatDuration(ses.paidSecondsUsed) },
      { label: 'Coins', val: String(ses.coinsDeducted) },
      { label: 'Earning', val: formatInr(ses.femaleEarningsInr) },
    ];

    return (
      <AdminLayout
        section="Communication"
        title="Call session details"
        subtitle="Track usage and billing (private call recording disabled)"
        primaryAction={{ label: 'View financial ledger', onClick: () => navigate('A41') }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89] font-medium">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => navigate('A41')} className="px-7">
              View financial ledger
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A22')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A24 • Random connection log
  if (screenId === 'A24') {
    const getLinkedSession = (r: typeof db.requests[number]) =>
      r.sessionId ? db.sessions.find((s) => s.id === r.sessionId) ?? null : null;
    const getReqEarningsInr = (r: typeof db.requests[number]) => {
      const ses = getLinkedSession(r);
      return ses ? ses.femaleEarningsInr : 0;
    };
    const isTodayReq = (r: typeof db.requests[number]) =>
      r.createdAt.includes('21 Dec') || r.createdAt.includes('Today') || r.createdAt.includes('Just now');

    const todayReqEarningsInr = db.requests
      .filter(isTodayReq)
      .reduce((sum, r) => sum + getReqEarningsInr(r), 0);
    const totalReqEarningsInr = db.requests.reduce((sum, r) => sum + getReqEarningsInr(r), 0);

    const displayedRequests =
      randomFilter === 'today_earning'
        ? db.requests.filter(isTodayReq)
        : randomFilter === 'total_earning'
          ? [...db.requests].sort((a, b) => getReqEarningsInr(b) - getReqEarningsInr(a))
          : db.requests;

    const viewingReq = viewingRequestId ? db.requests.find((r) => r.id === viewingRequestId) ?? null : null;
    const linkedSession = viewingReq ? getLinkedSession(viewingReq) : null;

    return (
      <AdminLayout
        section="Communication"
        title="Random connection log"
        subtitle="Track consent-based matching requests"
      >
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setRandomFilter('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              randomFilter === 'all'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Random Logs ({db.requests.length})
          </button>
          <button
            type="button"
            onClick={() => navigate('A25')}
            className="px-4 py-2 rounded-full text-xs font-bold bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA] transition-all cursor-pointer"
          >
            Random Settings
          </button>
          <button
            type="button"
            onClick={() => setRandomFilter('today_earning')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              randomFilter === 'today_earning'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today&apos;s Earning ({formatInr(todayReqEarningsInr)})
          </button>
          <button
            type="button"
            onClick={() => setRandomFilter('total_earning')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              randomFilter === 'total_earning'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Total Earning ({formatInr(totalReqEarningsInr)})
          </button>
        </div>

        <AdminDataTable
          rows={displayedRequests}
          statusExtractor={(r) => r.status}
          columns={[
            { key: 'id', label: 'Request', render: (r) => <span className="font-semibold uppercase">{r.id}</span> },
            { key: 'male', label: 'Male', render: (r) => <span className="font-bold text-[#250842]">{r.maleName}</span> },
            { key: 'female', label: 'Female', render: (r) => <span className="font-bold text-[#250842]">{r.femaleName}</span> },
            { key: 'type', label: 'Type', render: (r) => <span className="capitalize">{r.serviceType.replace(/_/g, ' ')}</span> },
            {
              key: 'action',
              label: 'Action',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => setViewingRequestId(r.id)}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />

        {viewingReq && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setViewingRequestId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div>
                  <h3 className="text-base font-extrabold leading-tight uppercase">{viewingReq.id}</h3>
                  <p className="text-xs text-white/85 capitalize">
                    {viewingReq.serviceType.replace(/_/g, ' ')} • {viewingReq.isRandom ? 'Random Match' : 'Direct Request'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingRequestId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Request</div>
                  <div className="text-[#250842] font-bold uppercase mt-0.5">{viewingReq.id}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Result</div>
                  <div className="mt-0.5"><StatusText status={viewingReq.status} /></div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Male</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingReq.maleName}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Female</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingReq.femaleName}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Type</div>
                  <div className="text-[#250842] font-bold capitalize mt-0.5">
                    {viewingReq.serviceType.replace(/_/g, ' ')}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Time / Requested At</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {linkedSession ? `${formatDuration(linkedSession.durationSeconds)} (${viewingReq.createdAt})` : `00:00 (${viewingReq.createdAt})`}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Rate</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {viewingReq.maleCoinsPerMin} coins/min • ₹{viewingReq.femaleRupeesPerMin}/min
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Type of Earnings</div>
                  <div className="text-[#250842] font-bold capitalize mt-0.5">
                    {viewingReq.serviceType.replace(/_/g, ' ')} Share (₹{viewingReq.femaleRupeesPerMin}/min)
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold">Coins Deducted</div>
                  <div className="text-[#250842] text-sm font-extrabold mt-0.5">
                    {linkedSession ? `${linkedSession.coinsDeducted} coins` : '0 coins'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold">Earnings Earned</div>
                  <div className="text-[#250842] text-sm font-extrabold mt-0.5">
                    {linkedSession ? formatInr(linkedSession.femaleEarningsInr) : '₹0'}
                  </div>
                </div>
              </div>

              <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex items-center justify-end gap-2.5">
                {linkedSession && (
                  <button
                    type="button"
                    onClick={() => {
                      const sid = linkedSession.id;
                      setViewingRequestId(null);
                      navigate('A23', { sessionId: sid });
                    }}
                    className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
                  >
                    Open Session Details
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewingRequestId(null)}
                  className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        {renderImageLightbox()}
      </AdminLayout>
    );
  }

  // A25 • Random matching settings
  if (screenId === 'A25') {
    const RANDOM_LINKS = [
      { label: 'Random log', screen: 'A24' },
      { label: 'Random settings', screen: 'A25' },
    ];
    const saveRandom = async () => {
      await api('/api/admin/settings/random', {
        method: 'PUT',
        body: JSON.stringify({
          randomChat: rndChat === 'Enabled',
          randomAudio: rndAudio === 'Enabled',
          randomVideo: rndVideo === 'Enabled',
          requestTimeoutSec: Number(rndTimeout) || 30,
          dailyLimit: Number(rndDailyLimit) || 20,
          requireAdultVerification: rndAdult === 'Yes',
        }),
      });
      notify('Random matching settings saved.', 'success');
    };

    return (
      <AdminLayout
        section="Communication"
        title="Random matching settings"
        subtitle="Manage request availability and limits"
        subLinks={RANDOM_LINKS}
        primaryAction={{ label: 'Save settings', onClick: () => void saveRandom() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <SelectInput label="Random chat" value={rndChat} onChange={(e) => setRndChat(e.target.value)} options={['Enabled', 'Disabled']} />
            <SelectInput label="Random audio" value={rndAudio} onChange={(e) => setRndAudio(e.target.value)} options={['Enabled', 'Disabled']} />
            <SelectInput label="Random video" value={rndVideo} onChange={(e) => setRndVideo(e.target.value)} options={['Enabled', 'Disabled']} />
            <FormInput label="Request timeout (seconds)" type="number" value={rndTimeout} onChange={(e) => setRndTimeout(e.target.value)} />
            <FormInput label="Daily limit" type="number" value={rndDailyLimit} onChange={(e) => setRndDailyLimit(e.target.value)} />
            <SelectInput label="Require adult verification" value={rndAdult} onChange={(e) => setRndAdult(e.target.value)} options={['Yes', 'No']} />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void saveRandom()} className="px-7">
              Save settings
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A24')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A26 • Live streams directory (Real gift coin totals — NEVER "Configured"!)
  if (screenId === 'A26') {
    const ongoingLive = db.liveStreams.filter((l) => l.status === 'Live');
    const endedLive = db.liveStreams.filter((l) => l.status !== 'Live');
    const todayEarningStreams = ongoingLive
      .filter((l) => l.viewingEarningsInr + l.giftEarningsInr > 0)
      .sort((a, b) => (b.viewingEarningsInr + b.giftEarningsInr) - (a.viewingEarningsInr + a.giftEarningsInr));
    const totalEarningStreams = [...db.liveStreams]
      .filter((l) => l.viewingEarningsInr + l.giftEarningsInr > 0)
      .sort((a, b) => (b.viewingEarningsInr + b.giftEarningsInr) - (a.viewingEarningsInr + a.giftEarningsInr));

    const todayLiveEarningsInr = todayEarningStreams.reduce(
      (sum, l) => sum + l.viewingEarningsInr + l.giftEarningsInr,
      0
    );
    const totalLiveEarningsInr = totalEarningStreams.reduce(
      (sum, l) => sum + l.viewingEarningsInr + l.giftEarningsInr,
      0
    );

    const displayedStreams =
      liveFilter === 'live'
        ? ongoingLive
        : liveFilter === 'ended'
          ? endedLive
          : liveFilter === 'today_earning'
            ? todayEarningStreams
            : totalEarningStreams;
    const viewingLive = viewingLiveId ? db.liveStreams.find((l) => l.id === viewingLiveId) ?? null : null;

    return (
      <AdminLayout
        section="Live & Groups"
        title="Live streams directory"
        subtitle="Monitor active live broadcasts"
        subLinks={[
          { label: 'Streams', screen: 'A26' },
          { label: 'Live history', screen: 'A28' },
        ]}
      >
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setLiveFilter('live')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              liveFilter === 'live'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Ongoing Streams ({ongoingLive.length})
          </button>
          <button
            type="button"
            onClick={() => setLiveFilter('ended')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              liveFilter === 'ended'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Ended Streams ({endedLive.length})
          </button>
          <button
            type="button"
            onClick={() => setLiveFilter('today_earning')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              liveFilter === 'today_earning'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today Stream Earning ({formatInr(todayLiveEarningsInr)})
          </button>
          <button
            type="button"
            onClick={() => setLiveFilter('total_earning')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              liveFilter === 'total_earning'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Total Stream Earning ({formatInr(totalLiveEarningsInr)})
          </button>
        </div>

        <AdminDataTable
          rows={displayedStreams}
          statusExtractor={(l) => l.status}
          columns={[
            { key: 'code', label: 'Stream', render: (l) => <span className="font-semibold">{l.code}</span> },
            { key: 'host', label: 'Host', render: (l) => <span className="font-bold text-[#250842]">{l.hostName}</span> },
            { key: 'viewers', label: 'Viewers', render: (l) => l.viewerCount.toLocaleString('en-IN') },
            { key: 'gifts', label: 'Gifts', render: (l) => `${l.giftsCoins} coins` },
            { key: 'status', label: 'Status', render: (l) => <StatusText status={l.status} /> },
            {
              key: 'action',
              label: 'Actions',
              render: (l) => (
                <button
                  type="button"
                  onClick={() => setViewingLiveId(l.id)}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />

        {viewingLive && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setViewingLiveId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <img
                    src={viewingLive.hostAvatar || '/src/assets/images/profile_ananya_1797869167398.jpg'}
                    alt={viewingLive.hostName}
                    className="w-12 h-12 rounded-full object-cover border-2 border-white/80"
                  />
                  <div>
                    <h3 className="text-base font-extrabold leading-tight">{viewingLive.hostName}</h3>
                    <p className="text-xs text-white/85">
                      {viewingLive.code} • {viewingLive.language} • {viewingLive.audience}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingLiveId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Stream Title & Description</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingLive.title}</div>
                  <div className="text-[#52356B] mt-0.5">{viewingLive.description}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Stream ID</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingLive.code}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Status</div>
                  <div className="mt-0.5"><StatusText status={viewingLive.status} /></div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Viewers (Unique)</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {viewingLive.viewerCount.toLocaleString('en-IN')} ({viewingLive.uniqueViewers} unique)
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Duration</div>
                  <div className="text-[#250842] font-bold mt-0.5">{formatDuration(viewingLive.durationSeconds)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Gifts Received</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingLive.giftsCoins} coins</div>
                </div>
                <div className="p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold">Total Stream Earnings</div>
                  <div className="text-[#250842] text-sm font-extrabold mt-0.5">
                    {formatInr(viewingLive.viewingEarningsInr + viewingLive.giftEarningsInr)}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Viewing Earnings (Live Mins)</div>
                  <div className="text-[#250842] font-bold mt-0.5">{formatInr(viewingLive.viewingEarningsInr)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Gift Earnings (Virtual Gifts)</div>
                  <div className="text-[#250842] font-bold mt-0.5">{formatInr(viewingLive.giftEarningsInr)}</div>
                </div>
              </div>

              <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const lid = viewingLive.id;
                    setViewingLiveId(null);
                    navigate('A27', { liveId: lid });
                  }}
                  className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
                >
                  Moderate Stream
                </button>
                <button
                  type="button"
                  onClick={() => setViewingLiveId(null)}
                  className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        {renderImageLightbox()}
      </AdminLayout>
    );
  }

  // A27 • Live moderation
  if (screenId === 'A27') {
    const live = db.liveStreams.find((l) => l.id === params.liveId) || db.liveStreams[0];
    const modLive = async (action: 'toggle-mute-comments' | 'end') => {
      await api(`/api/live/${live.id}/moderate`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      notify(action === 'end' ? `Stream ${live.code} ended.` : `Comments moderation updated for ${live.code}.`, 'info');
    };

    return (
      <AdminLayout
        section="Live & Groups"
        title="Live moderation"
        subtitle="Review reported stream and take proportionate action"
        subLinks={[
          { label: 'Streams', screen: 'A26' },
          { label: 'Live history', screen: 'A28' },
        ]}
        primaryAction={{ label: 'Apply moderation', onClick: () => void modLive('toggle-mute-comments') }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6 grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div className="relative rounded-3xl overflow-hidden border border-[#EED9F0] aspect-[4/3]">
              <img src={live.hostAvatar} alt={live.hostName} className="w-full h-full object-cover" />
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#F10082] text-white text-xs font-bold">
                REVIEW
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <OutlineButton onClick={() => void modLive('toggle-mute-comments')}>
                {live.commentsMuted ? 'Unmute comments' : 'Mute / warn'}
              </OutlineButton>
              <PrimaryButton onClick={() => void modLive('end')}>Remove / end</PrimaryButton>
            </div>
            <p className="text-xs text-[#765C89]">
              Review reported activity only; private call recording is disabled by default.
            </p>
          </div>
          <div className="lg:col-span-6 space-y-3">
            {[
              { label: 'Host', val: live.hostName },
              { label: 'Session', val: live.code },
              { label: 'Viewers', val: live.viewerCount.toLocaleString('en-IN') },
              { label: 'Report', val: live.reportedReason || 'Abusive comment' },
              { label: 'Status', val: `${live.status}${live.commentsMuted ? ' • Comments muted' : ''}` },
            ].map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89]">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-0.5">{c.val}</div>
              </div>
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A28 • Live history & earnings
  if (screenId === 'A28') {
    return (
      <AdminLayout
        section="Live & Groups"
        title="Live history & earnings"
        subtitle="Review completed streams and creator earnings"
        subLinks={[
          { label: 'Streams', screen: 'A26' },
          { label: 'Live history', screen: 'A28' },
        ]}
        primaryAction={{ label: 'Export live report', onClick: () => void downloadCsv('earnings') }}
      >
        <AdminDataTable
          rows={db.liveStreams}
          statusExtractor={(l) => l.status}
          columns={[
            { key: 'code', label: 'Stream', render: (l) => <span className="font-semibold">{l.code}</span> },
            { key: 'host', label: 'Host', render: (l) => l.hostName },
            { key: 'dur', label: 'Duration', render: (l) => formatDuration(l.durationSeconds) },
            { key: 'viewers', label: 'Viewers', render: (l) => l.uniqueViewers },
            { key: 'gifts', label: 'Gifts', render: (l) => `${l.giftsCoins} coins` },
            { key: 'earn', label: 'Earnings', render: (l) => formatInr(l.viewingEarningsInr + l.giftEarningsInr) },
            { key: 'status', label: 'Status', render: (l) => <StatusText status={l.status} /> },
          ]}
        />
      </AdminLayout>
    );
  }

  // A29 • Groups & Community Management
  if (screenId === 'A29') {
    const GROUP_LINKS = [
      { label: 'Rooms', screen: 'A29' },
      { label: 'Group moderation', screen: 'A30' },
      { label: 'Group settings', screen: 'A31' },
    ];
    const totalGroups = db.groupRooms.length;
    const activeGroups = db.groupRooms.filter((g) => g.status === 'Active').length;
    const inactiveGroups = Math.max(0, totalGroups - activeGroups);
    const totalParticipants = db.groupRooms.reduce((s, g) => s + g.participants.length, 0);
    const totalGroupRevenue = db.groupRooms.reduce((s, g) => s + Math.max(120, g.participants.length * 45), 0);
    const totalHostEarnings = Math.round(totalGroupRevenue * (db.commissionRules.femaleSharePct / 100));
    const totalPlatformComm = totalGroupRevenue - totalHostEarnings;
    const viewingGroup = viewingGroupId ? db.groupRooms.find((g) => g.id === viewingGroupId) ?? null : null;

    return (
      <AdminLayout
        section="Live & Groups"
        title="Groups & community management"
        subtitle="Manage group interactions, privacy, revenue, moderation & reports"
        subLinks={GROUP_LINKS}
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {[
            { label: 'Total groups', value: `${totalGroups} (${activeGroups} active / ${inactiveGroups} inactive)` },
            { label: 'Total participants', value: String(totalParticipants) },
            { label: 'Group revenue', value: formatInr(totalGroupRevenue) },
            { label: 'Host / Commission', value: `${formatInr(totalHostEarnings)} / ${formatInr(totalPlatformComm)}` },
          ].map((stat) => (
            <div key={stat.label} className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-3.5 shadow-xs">
              <div className="text-xs text-[#6B5082] font-semibold">{stat.label}</div>
              <div className="font-display font-extrabold text-base sm:text-lg text-[#250842] mt-1 tabular-nums">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        <AdminDataTable
          rows={db.groupRooms}
          statusExtractor={(g) => g.status}
          columns={[
            {
              key: 'name',
              label: 'Group',
              render: (g) => (
                <div className="flex items-center gap-2.5">
                  <img src={g.hostAvatar} alt={g.name} className="w-8 h-8 rounded-full object-cover border border-[#EED9F0]" />
                  <div>
                    <div className="font-bold text-[#250842]">{g.name}</div>
                    <div className="text-[11px] text-[#6B5082]">{g.description || 'Community group'}</div>
                  </div>
                </div>
              ),
            },
            { key: 'host', label: 'Creator', render: (g) => <span className="font-bold text-[#250842]">{g.hostName}</span> },
            { key: 'type', label: 'Session', render: (g) => g.roomType },
            { key: 'status', label: 'Status', render: (g) => <StatusText status={g.status} /> },
            {
              key: 'action',
              label: 'Actions',
              render: (g) => (
                <button
                  type="button"
                  onClick={() => setViewingGroupId(g.id)}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />

        {viewingGroup && (() => {
          const rev = Math.max(120, viewingGroup.participants.length * 45);
          const hostRev = Math.round(rev * (db.commissionRules.femaleSharePct / 100));
          const adminComm = rev - hostRev;
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
              onClick={() => setViewingGroupId(null)}
            >
              <div
                className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                  <div className="flex items-center gap-3">
                    <img
                      src={viewingGroup.hostAvatar}
                      alt={viewingGroup.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-white/80"
                    />
                    <div>
                      <h3 className="text-base font-extrabold leading-tight">{viewingGroup.name}</h3>
                      <p className="text-xs text-white/85">
                        {viewingGroup.code} • {viewingGroup.roomType} Group
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingGroupId(null)}
                    className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                  <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Group & Topic</div>
                    <div className="text-[#250842] font-bold mt-0.5">{viewingGroup.name}</div>
                    <div className="text-[#52356B] mt-0.5">{viewingGroup.description || 'Community group'}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Creator</div>
                    <div className="text-[#250842] font-bold mt-0.5">{viewingGroup.hostName}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Access</div>
                    <div className="text-[#250842] font-bold mt-0.5">
                      {viewingGroup.locked ? 'Private • Paid' : 'Public'}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Session Type</div>
                    <div className="text-[#250842] font-bold mt-0.5">{viewingGroup.roomType}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Members</div>
                    <div className="text-[#250842] font-bold mt-0.5">
                      {viewingGroup.participants.length} / {viewingGroup.capacity}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Status</div>
                    <div className="mt-0.5"><StatusText status={viewingGroup.status} /></div>
                  </div>
                  <div className="p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                    <div className="text-[#7200D7] font-semibold">Total Revenue</div>
                    <div className="text-[#250842] text-sm font-extrabold mt-0.5">{formatInr(rev)}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Host Revenue (40%)</div>
                    <div className="text-[#250842] font-bold mt-0.5">{formatInr(hostRev)}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Total Commission (Admin 60%)</div>
                    <div className="text-[#250842] font-bold mt-0.5">{formatInr(adminComm)}</div>
                  </div>
                </div>

                <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const gid = viewingGroup.id;
                      setViewingGroupId(null);
                      navigate('A30', { groupId: gid });
                    }}
                    className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
                  >
                    Manage
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const gid = viewingGroup.id;
                      const gname = viewingGroup.name;
                      const nextStatus = viewingGroup.status === 'Ended' ? 'Active' : 'Ended';
                      try {
                        await api(`/api/admin/groups/${gid}/action`, {
                          method: 'POST',
                          body: JSON.stringify({ action: 'toggle-status' }),
                        });
                        notify(`Group "${gname}" set to ${nextStatus}`, 'info');
                      } catch (err: any) {
                        notify(err.message, 'error');
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-[#FAF1FC] text-[#4A0D7A] border border-[#EED9F0] text-xs font-bold hover:bg-[#F2E0F7] cursor-pointer"
                  >
                    {viewingGroup.status === 'Ended' ? 'Activate' : 'Deactivate'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const gid = viewingGroup.id;
                      const gname = viewingGroup.name;
                      try {
                        await api(`/api/admin/groups/${gid}/action`, {
                          method: 'POST',
                          body: JSON.stringify({ action: 'delete' }),
                        });
                        setViewingGroupId(null);
                        notify(`Deleted group "${gname}"`, 'info');
                      } catch (err: any) {
                        notify(err.message, 'error');
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingGroupId(null)}
                    className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </AdminLayout>
    );
  }

  // A30 • Group moderation, members & activity history
  if (screenId === 'A30') {
    const grp = db.groupRooms.find((g) => g.id === params.groupId) || db.groupRooms[0];
    const modGroup = async (action: 'toggle-lock' | 'end') => {
      await api(`/api/groups/${grp.id}/action`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      notify(action === 'end' ? `Group "${grp.name}" deactivated.` : `Group privacy/lock updated.`, 'info');
    };

    const memberRows = grp.participants.map((p, idx) => ({
      id: p.userId || `m-${idx}`,
      name: p.name,
      role: p.role,
      status: p.muted ? 'Muted' : 'Active',
    }));

    return (
      <AdminLayout
        section="Live & Groups"
        title="Group moderation & members"
        subtitle="Manage group members, reported content, chat & activity history"
        subLinks={[
          { label: 'Rooms', screen: 'A29' },
          { label: 'Group moderation', screen: 'A30' },
          { label: 'Group settings', screen: 'A31' },
        ]}
      >
        <div className="space-y-4">
          <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5 grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-3">
              <div className="relative rounded-3xl overflow-hidden border border-[#EED9F0] aspect-[4/3]">
                <img src={grp.hostAvatar} alt={grp.hostName} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#F10082] text-white text-xs font-bold">
                  {grp.locked ? 'PRIVATE' : 'PUBLIC'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <OutlineButton onClick={() => void modGroup('toggle-lock')}>
                  {grp.locked ? 'Make Public / Unlock' : 'Lock / Make Private'}
                </OutlineButton>
                <PrimaryButton onClick={() => void modGroup('end')}>Deactivate Group</PrimaryButton>
              </div>
            </div>
            <div className="lg:col-span-7 space-y-2.5">
              {[
                { label: 'Group Name & Description', val: `${grp.name} — ${grp.description || 'Community interaction room'}` },
                { label: 'Creator & Session Type', val: `${grp.hostName} • ${grp.roomType}` },
                { label: 'Participants', val: `${grp.participants.length}/${grp.capacity} active` },
                { label: 'Reported Content', val: grp.reportedReason || 'No active guideline violation reported' },
                { label: 'Status', val: `${grp.status}${grp.locked ? ' • Locked' : ''}` },
              ].map((c) => (
                <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-3.5">
                  <div className="text-xs text-[#765C89]">{c.label}</div>
                  <div className="font-display font-bold text-sm text-[#250842] mt-0.5">{c.val}</div>
                </div>
              ))}
            </div>
          </div>

          <AdminDataTable
            rows={memberRows}
            searchPlaceholder="Search group members..."
            columns={[
              { key: 'name', label: 'Member', render: (m) => <span className="font-bold">{m.name}</span> },
              { key: 'role', label: 'Role', render: (m) => m.role },
              { key: 'status', label: 'Status', render: (m) => <StatusText status={m.status} /> },
              {
                key: 'action',
                label: 'Moderation',
                render: (m) => (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api(`/api/admin/groups/${grp.id}/action`, {
                          method: 'POST',
                          body: JSON.stringify({ action: 'remove-participant', targetUserId: m.name }),
                        });
                        notify(`Removed ${m.name} from ${grp.name}`, 'info');
                      } catch (err: any) {
                        notify(err.message, 'error');
                      }
                    }}
                    className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Remove member
                  </button>
                ),
              },
            ]}
          />
        </div>
      </AdminLayout>
    );
  }

  // A31 • Group settings
  if (screenId === 'A31') {
    const saveGroups = async () => {
      await api('/api/admin/settings/groups', {
        method: 'PUT',
        body: JSON.stringify({
          audioRooms: grpAudio === 'Enabled',
          videoRooms: grpVideo === 'Enabled',
          maxParticipants: Number(grpMaxPart) || 20,
          paidEntry: grpPaidEntry,
          perParticipantBilling: grpPerPart === 'Enabled',
          speakerApproval: grpSpeakerApproval,
        }),
      });
      notify('Group room settings saved.', 'success');
    };

    return (
      <AdminLayout
        section="Live & Groups"
        title="Group settings"
        subtitle="Configure room availability and capacity"
        subLinks={[
          { label: 'Rooms', screen: 'A29' },
          { label: 'Group moderation', screen: 'A30' },
          { label: 'Group settings', screen: 'A31' },
        ]}
        primaryAction={{ label: 'Save room settings', onClick: () => void saveGroups() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <SelectInput label="Audio rooms" value={grpAudio} onChange={(e) => setGrpAudio(e.target.value)} options={['Enabled', 'Disabled']} />
            <SelectInput label="Video rooms" value={grpVideo} onChange={(e) => setGrpVideo(e.target.value)} options={['Enabled', 'Disabled']} />
            <FormInput label="Max participants" type="number" value={grpMaxPart} onChange={(e) => setGrpMaxPart(e.target.value)} />
            <SelectInput
              label="Paid entry"
              value={grpPaidEntry}
              onChange={(e) => setGrpPaidEntry(e.target.value as 'Optional' | 'Required' | 'Disabled')}
              options={['Optional', 'Required', 'Disabled']}
            />
            <SelectInput label="Per-participant billing" value={grpPerPart} onChange={(e) => setGrpPerPart(e.target.value)} options={['Enabled', 'Disabled']} />
            <SelectInput
              label="Speaker approval"
              value={grpSpeakerApproval}
              onChange={(e) => setGrpSpeakerApproval(e.target.value as 'Required' | 'Optional')}
              options={['Required', 'Optional']}
            />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void saveGroups()} className="px-7">
              Save room settings
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A29')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A32 • Gift catalogue
  if (screenId === 'A32') {
    const GIFT_ONLY_LINKS = [
      { label: 'Gifts', screen: 'A32' },
      { label: 'Transactions', screen: 'A34' },
    ];
    return (
      <AdminLayout
        section="Gifts & Rewards"
        title="Gift catalogue"
        subtitle="Set virtual gift value and creator share"
        subLinks={GIFT_ONLY_LINKS}
        primaryAction={{ label: 'Create gift', onClick: () => navigate('A33', {}) }}
      >
        <div className="grid md:grid-cols-3 gap-4">
          {db.gifts.map((g) => (
            <div
              key={g.id}
              className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6 flex flex-col items-center text-center"
            >
              <div className="w-14 h-14 rounded-full bg-[#FCE5F4] flex items-center justify-center mb-3 overflow-hidden">
                {g.icon && (g.icon.startsWith('data:image') || g.icon.startsWith('/') || g.icon.startsWith('http')) ? (
                  <img src={g.icon} alt={g.name} className="w-full h-full object-cover" />
                ) : (
                  <GiftIcon icon={g.icon} className="w-7 h-7" />
                )}
              </div>
              <div className="font-display font-bold text-lg text-[#301050]">{g.name}</div>
              <div className="text-sm text-[#765C89] mt-1 tabular-nums">
                {g.coins} coins • ₹{g.creatorRupees}
              </div>
              <div className="mt-1.5">
                <StatusText status={g.status} />
              </div>
              <div className="flex items-center gap-1.5 mt-3">
                <button
                  type="button"
                  onClick={async () => {
                    const nextStatus = g.status === 'Active' ? 'Inactive' : 'Active';
                    await api(`/api/admin/gifts/${g.id}`, {
                      method: 'PUT',
                      body: JSON.stringify({ status: nextStatus }),
                    });
                    notify(`${g.name} ${nextStatus === 'Active' ? 'enabled' : 'disabled'}.`, 'info');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                    g.status === 'Active' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-[#117349] border border-emerald-200'
                  }`}
                >
                  {g.status === 'Active' ? 'Disable' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('A33', { gift: g })}
                  className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api(`/api/admin/gifts/${g.id}`, { method: 'DELETE' });
                      notify(`Deleted ${g.name} gift`, 'info');
                    } catch (err: any) {
                      notify(err.message, 'error');
                    }
                  }}
                  className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminLayout>
    );
  }

  // A33 • Create / edit gift
  if (screenId === 'A33') {
    const GIFT_ONLY_LINKS = [
      { label: 'Gifts', screen: 'A32' },
      { label: 'Transactions', screen: 'A34' },
    ];
    const handleGiftImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        notify('Uploading image...', 'info');
        const url = await uploadMedia(file, 'gifts', 'admin');
        setGiftImage(url);
        notify('Image uploaded', 'success');
      } catch (err: any) {
        notify(err?.message || 'Unable to upload image', 'error');
      }
    };

    const saveGift = async () => {
      await api('/api/admin/gifts', {
        method: 'POST',
        body: JSON.stringify({
          id: giftId,
          name: giftName,
          category: giftCat,
          icon: giftImage || 'gift',
          coins: Number(giftCoins),
          creatorRupees: Number(giftCreatorVal),
          status: giftStatus,
          sortOrder: Number(giftOrder),
        }),
      });
      if (giftImage) {
        updateDb((prev) => ({
          ...prev,
          gifts: prev.gifts.map((g) =>
            g.id === giftId || g.name === giftName ? { ...g, icon: giftImage as any } : g
          ),
        }));
      }
      notify(`Gift "${giftName}" saved.`, 'success');
      navigate('A32');
    };

    return (
      <AdminLayout
        section="Gifts & Rewards"
        title="Create / edit gift"
        subtitle="Configure catalogued digital gifts"
        subLinks={GIFT_ONLY_LINKS}
        primaryAction={{ label: 'Save gift', onClick: () => void saveGift() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <FormInput label="Gift name" value={giftName} onChange={(e) => setGiftName(e.target.value)} />
            <div>
              <label className="block text-xs font-bold text-[#52356B] mb-1.5">Gift image</label>
              <div className="flex items-center gap-3 p-2.5 rounded-2xl border border-[#EED9F0] bg-white">
                <div className="w-11 h-11 rounded-xl bg-[#FCE5F4] flex items-center justify-center overflow-hidden shrink-0">
                  {giftImage && (giftImage.startsWith('data:image') || giftImage.startsWith('/') || giftImage.startsWith('http')) ? (
                    <img src={giftImage} alt={giftName} className="w-full h-full object-cover" />
                  ) : (
                    <GiftIcon icon={giftImage || 'gift'} className="w-6 h-6" />
                  )}
                </div>
                <label className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold cursor-pointer hover:opacity-95">
                  Upload image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleGiftImageUpload}
                    className="hidden"
                  />
                </label>
                {giftImage && (
                  <button
                    type="button"
                    onClick={() => setGiftImage('')}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <FormInput
              label="Male cost (coins)"
              type="number"
              value={giftCoins}
              onChange={(e) => {
                const v = e.target.value;
                setGiftCoins(v);
                const cVal = Math.max(0.01, Number(db.commissionRules.coinValueInr ?? 1));
                const gPct = Math.min(100, Math.max(0, Number(db.commissionRules.giftSharePct ?? 40)));
                setGiftCreatorVal(String(Math.max(1, Number(((Number(v) || 0) * cVal * (gPct / 100)).toFixed(2)))));
              }}
            />
            <FormInput
              label="Creator value (₹)"
              type="number"
              value={giftCreatorVal}
              onChange={(e) => setGiftCreatorVal(e.target.value)}
              helper={`Auto-calculated at ₹${(db.commissionRules.coinValueInr ?? 1).toFixed(2)}/coin × ${db.commissionRules.giftSharePct}% gift share`}
            />
            <SelectInput
              label="Status"
              value={giftStatus}
              onChange={(e) => setGiftStatus(e.target.value as 'Active' | 'Inactive')}
              options={['Active', 'Inactive']}
            />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void saveGift()} className="px-7">
              Save gift
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A32')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A34 • Gift transactions (Creator ₹ shows monetary ₹ value — NEVER creator name!)
  if (screenId === 'A34') {
    const GIFT_ONLY_LINKS = [
      { label: 'Gifts', screen: 'A32' },
      { label: 'Transactions', screen: 'A34' },
    ];
    return (
      <AdminLayout
        section="Gifts & Rewards"
        title="Gift transactions"
        subtitle="Monitor gifts and monetary conversion"
        subLinks={GIFT_ONLY_LINKS}
        primaryAction={{ label: 'Export gifts', onClick: () => void downloadCsv('gifts') }}
      >
        <AdminDataTable
          rows={db.giftTransactions}
          statusExtractor={(g) => g.status}
          columns={[
            { key: 'code', label: 'Gift ID', render: (g) => <span className="font-semibold">{g.code}</span> },
            { key: 'sender', label: 'Sender', render: (g) => g.senderName },
            { key: 'receiver', label: 'Receiver', render: (g) => g.receiverName },
            { key: 'gift', label: 'Gift', render: (g) => g.giftName },
            { key: 'coins', label: 'Coins', render: (g) => g.coins },
            { key: 'rupees', label: 'Creator ₹', render: (g) => <span className="font-bold text-[#117349]">₹{g.creatorRupees}</span> },
            { key: 'status', label: 'Status', render: (g) => <StatusText status={g.status} /> },
          ]}
        />
      </AdminLayout>
    );
  }

  // A35 • Free coin campaigns
  if (screenId === 'A35') {
    return (
      <AdminLayout
        section="Gifts & Rewards"
        title="Free coin campaigns"
        subtitle="Manage daily and promotional coin offers"
        subLinks={GIFT_LINKS}
        primaryAction={{
          label: 'Create campaign',
          onClick: () => {
            setFcId(undefined);
            setFcName('Daily check-in');
            setFcReward('25');
            setFcAudience('Male users');
            setFcLimit('1/day');
            setFcElig('Verified accounts');
            setFcExpiry('24 hours');
            setFcStatus('Active');
            navigate('A36');
          },
        }}
      >
        <AdminDataTable
          rows={db.freeCoinCampaigns}
          statusExtractor={(c) => c.status}
          columns={[
            { key: 'name', label: 'Campaign', render: (c) => <span className="font-semibold">{c.name}</span> },
            { key: 'reward', label: 'Reward', render: (c) => `${c.rewardCoins} coins` },
            { key: 'elig', label: 'Eligibility', render: (c) => c.eligibility },
            { key: 'limit', label: 'Claim limit', render: (c) => c.claimLimit },
            { key: 'exp', label: 'Expiry', render: (c) => c.expiry },
            { key: 'status', label: 'Status', render: (c) => <StatusText status={c.status} /> },
            {
              key: 'action',
              label: 'Actions',
              render: (c) => (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextStatus = c.status === 'Active' ? 'Inactive' : 'Active';
                      await api(`/api/admin/campaigns/coins/${c.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({ status: nextStatus }),
                      });
                      notify(`${c.name} ${nextStatus === 'Active' ? 'enabled' : 'disabled'}.`, 'info');
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      c.status === 'Active' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-[#117349] border border-emerald-200'
                    }`}
                  >
                    {c.status === 'Active' ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFcId(c.id);
                      setFcName(c.name);
                      setFcReward(String(c.rewardCoins));
                      setFcAudience(c.audience);
                      setFcLimit(c.claimLimit);
                      setFcElig(c.eligibility);
                      setFcExpiry(c.expiry);
                      setFcStatus(c.status === 'Completed' ? 'Inactive' : c.status);
                      navigate('A36');
                    }}
                    className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/api/admin/campaigns/coins/${c.id}`, { method: 'DELETE' });
                      notify(`Deleted ${c.name}`, 'info');
                    }}
                    className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A36 • Create / edit free coin offer
  if (screenId === 'A36') {
    const publishCoinOffer = async () => {
      if (fcId) {
        await api(`/api/admin/campaigns/coins/${fcId}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: fcName,
            rewardCoins: Number(fcReward) || 25,
            audience: fcAudience,
            claimLimit: fcLimit,
            eligibility: fcElig,
            expiry: fcExpiry,
            status: fcStatus,
          }),
        });
        notify(`Free coin campaign "${fcName}" updated.`, 'success');
      } else {
        await api('/api/admin/campaigns/coins', {
          method: 'POST',
          body: JSON.stringify({
            name: fcName,
            rewardCoins: Number(fcReward) || 25,
            audience: fcAudience,
            claimLimit: fcLimit,
            eligibility: fcElig,
            expiry: fcExpiry,
            status: fcStatus,
          }),
        });
        notify(`Free coin campaign "${fcName}" published.`, 'success');
      }
      setFcId(undefined);
      navigate('A35');
    };

    return (
      <AdminLayout
        section="Gifts & Rewards"
        title="Create free coin offer"
        subtitle="Configure reward eligibility and expiry"
        subLinks={GIFT_LINKS}
        primaryAction={{ label: 'Publish offer', onClick: () => void publishCoinOffer() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <FormInput label="Campaign" value={fcName} onChange={(e) => setFcName(e.target.value)} />
            <FormInput label="Reward (coins)" type="number" value={fcReward} onChange={(e) => setFcReward(e.target.value)} />
            <FormInput label="Audience" value={fcAudience} onChange={(e) => setFcAudience(e.target.value)} />
            <FormInput label="Limit" value={fcLimit} onChange={(e) => setFcLimit(e.target.value)} />
            <FormInput label="Eligibility" value={fcElig} onChange={(e) => setFcElig(e.target.value)} />
            <FormInput label="Expiry" value={fcExpiry} onChange={(e) => setFcExpiry(e.target.value)} />
            <SelectInput
              label="Status"
              value={fcStatus}
              onChange={(e) => setFcStatus(e.target.value as 'Active' | 'Pending' | 'Inactive')}
              options={['Active', 'Pending', 'Inactive']}
            />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void publishCoinOffer()} className="px-7">
              Publish offer
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A35')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A37 • Free talk time offers
  if (screenId === 'A37') {
    const saveSignupFreeTalk = async () => {
      try {
        await api('/api/admin/settings/app', {
          method: 'PUT',
          body: JSON.stringify({
            signupFreeTalkEnabled: signupFreeEnabled,
            signupFreeAudioMinutes: Math.max(0, Number(signupFreeAudioMin) || 0),
            signupFreeVideoMinutes: Math.max(0, Number(signupFreeVideoMin) || 0),
            signupFreeChatMessages: Math.max(0, Number(signupFreeChatMsgs) || 0),
            signupBonusCoins: Math.max(0, Number(signupBonusCoins) || 0),
            signupFreeTalkExpiryDays: Math.max(1, Number(signupExpiryDays) || 7),
          }),
        });
        notify('Signup free talk time & welcome bonus settings saved!', 'success');
      } catch (err: any) {
        notify(err?.message || 'Unable to save free talk settings', 'error');
      }
    };

    return (
      <AdminLayout
        section="Gifts & Rewards"
        title="Free talk time offers"
        subtitle="Control new male signup free talk time, welcome bonus & promotional offers"
        subLinks={GIFT_LINKS}
        primaryAction={{
          label: 'Create offer',
          onClick: () => {
            setFtId(undefined);
            setFtName('Welcome talk time');
            setFtType('Audio');
            setFtAllowance('3 min');
            setFtAudience('New males');
            setFtLimit('Once');
            setFtExpiry('7 days');
            navigate('A38');
          },
        }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5 mb-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display font-bold text-base text-[#250842]">New Male Signup Free Talk Time &amp; Welcome Bonus</h3>
              <p className="text-xs text-[#6B5082]">
                Applied automatically when a new male user registers on JOD.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSignupFreeEnabled((v) => !v)}
              className={`px-4 py-1.5 rounded-full text-xs font-extrabold cursor-pointer transition ${
                signupFreeEnabled
                  ? 'bg-emerald-100 text-[#117349] border border-emerald-300'
                  : 'bg-rose-100 text-rose-700 border border-rose-300'
              }`}
            >
              {signupFreeEnabled ? 'Enabled (ON)' : 'Disabled (OFF)'}
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
            <FormInput
              label="Free Audio (mins)"
              inputMode="numeric"
              value={signupFreeAudioMin}
              onChange={(e) => setSignupFreeAudioMin(e.target.value.replace(/\D/g, ''))}
              disabled={!signupFreeEnabled}
            />
            <FormInput
              label="Free Video (mins)"
              inputMode="numeric"
              value={signupFreeVideoMin}
              onChange={(e) => setSignupFreeVideoMin(e.target.value.replace(/\D/g, ''))}
              disabled={!signupFreeEnabled}
            />
            <FormInput
              label="Free Chat Messages"
              inputMode="numeric"
              value={signupFreeChatMsgs}
              onChange={(e) => setSignupFreeChatMsgs(e.target.value.replace(/\D/g, ''))}
              disabled={!signupFreeEnabled}
            />
            <FormInput
              label="Expiry (Days)"
              inputMode="numeric"
              value={signupExpiryDays}
              onChange={(e) => setSignupExpiryDays(e.target.value.replace(/\D/g, ''))}
              disabled={!signupFreeEnabled}
            />
            <FormInput
              label="Welcome Bonus Coins"
              inputMode="numeric"
              value={signupBonusCoins}
              onChange={(e) => setSignupBonusCoins(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <div className="flex justify-end">
            <PrimaryButton fullWidth={false} onClick={() => void saveSignupFreeTalk()} className="px-6">
              Save Signup Settings
            </PrimaryButton>
          </div>
        </div>
        <AdminDataTable
          rows={db.freeTalkOffers}
          statusExtractor={(o) => o.status}
          columns={[
            { key: 'name', label: 'Offer', render: (o) => <span className="font-semibold">{o.name}</span> },
            { key: 'service', label: 'Service', render: (o) => o.service },
            { key: 'allow', label: 'Allowance', render: (o) => o.allowanceLabel },
            { key: 'aud', label: 'Audience', render: (o) => o.audience },
            { key: 'paid', label: 'Creator paid', render: (o) => <span className="text-[#7200D7] font-semibold">{o.creatorPaid}</span> },
            { key: 'exp', label: 'Expiry', render: (o) => o.expiry },
            { key: 'status', label: 'Status', render: (o) => <StatusText status={o.status} /> },
            {
              key: 'action',
              label: 'Actions',
              render: (o) => (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextStatus = o.status === 'Active' ? 'Inactive' : 'Active';
                      await api(`/api/admin/campaigns/talk/${o.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({ status: nextStatus }),
                      });
                      notify(`${o.name} ${nextStatus === 'Active' ? 'enabled' : 'disabled'}.`, 'info');
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      o.status === 'Active' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-[#117349] border border-emerald-200'
                    }`}
                  >
                    {o.status === 'Active' ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFtId(o.id);
                      setFtName(o.name);
                      setFtType(o.service);
                      setFtAllowance(o.allowanceLabel);
                      setFtAudience(o.audience);
                      setFtLimit(o.claimLimit);
                      setFtExpiry(o.expiry);
                      navigate('A38');
                    }}
                    className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/api/admin/campaigns/talk/${o.id}`, { method: 'DELETE' });
                      notify(`Deleted ${o.name}`, 'info');
                    }}
                    className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A38 • Create / edit free talk offer
  if (screenId === 'A38') {
    const publishTalkOffer = async () => {
      if (ftId) {
        await api(`/api/admin/campaigns/talk/${ftId}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: ftName,
            service: ftType,
            allowanceLabel: ftAllowance,
            allowanceSeconds: (parseInt(ftAllowance, 10) || 3) * 60,
            audience: ftAudience,
            claimLimit: ftLimit,
            expiry: ftExpiry,
          }),
        });
        notify(`Free talk time offer "${ftName}" updated.`, 'success');
      } else {
        await api('/api/admin/campaigns/talk', {
          method: 'POST',
          body: JSON.stringify({
            name: ftName,
            service: ftType,
            allowanceLabel: ftAllowance,
            allowanceSeconds: (parseInt(ftAllowance, 10) || 3) * 60,
            audience: ftAudience,
            claimLimit: ftLimit,
            expiry: ftExpiry,
          }),
        });
        notify(`Free talk time offer "${ftName}" published (Platform funded).`, 'success');
      }
      setFtId(undefined);
      navigate('A37');
    };

    return (
      <AdminLayout
        section="Gifts & Rewards"
        title="Create free talk offer"
        subtitle="Set free usage and funding policy"
        subLinks={GIFT_LINKS}
        primaryAction={{ label: 'Publish offer', onClick: () => void publishTalkOffer() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <FormInput label="Offer" value={ftName} onChange={(e) => setFtName(e.target.value)} />
            <SelectInput
              label="Type"
              value={ftType}
              onChange={(e) => setFtType(e.target.value as 'Audio' | 'Video' | 'Chat')}
              options={['Audio', 'Video', 'Chat']}
            />
            <FormInput label="Allowance" value={ftAllowance} onChange={(e) => setFtAllowance(e.target.value)} />
            <FormInput label="Eligible users" value={ftAudience} onChange={(e) => setFtAudience(e.target.value)} />
            <FormInput label="Creator earnings" value="Platform funded" readOnly />
            <FormInput label="Claim limit" value={ftLimit} onChange={(e) => setFtLimit(e.target.value)} />
            <FormInput label="Expiry" value={ftExpiry} onChange={(e) => setFtExpiry(e.target.value)} />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void publishTalkOffer()} className="px-7">
              Publish offer
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A37')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A39 • Reward distribution log
  return (
    <AdminLayout
      section="Gifts & Rewards"
      title="Reward distribution log"
      subtitle="Review reward claims and prevent abuse"
      subLinks={GIFT_LINKS}
      primaryAction={{ label: 'Export claims', onClick: () => void downloadCsv('coins') }}
    >
      <AdminDataTable
        rows={db.rewardClaims}
        statusExtractor={(r) => r.status}
        columns={[
          { key: 'code', label: 'Claim', render: (r) => <span className="font-semibold">{r.code}</span> },
          { key: 'user', label: 'User', render: (r) => r.userName },
          { key: 'camp', label: 'Campaign', render: (r) => r.campaign },
          { key: 'amt', label: 'Amount', render: (r) => r.amountLabel },
          { key: 'time', label: 'Time', render: (r) => r.claimedAt },
          { key: 'status', label: 'Status', render: (r) => <StatusText status={r.status} /> },
          {
            key: 'action',
            label: 'Action',
            render: (r) => (
              <button
                type="button"
                onClick={() => navigate('A05', { userId: r.userId })}
                className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
              >
                View
              </button>
            ),
          },
        ]}
      />
    </AdminLayout>
  );
};
