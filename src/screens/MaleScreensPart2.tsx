import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  BadgeCheck,
  Ban,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Check,
  ChefHat,
  ChevronRight,
  Clapperboard,
  Clock,
  Coins,
  Crown,
  Dumbbell,
  Gift,
  GraduationCap,
  Heart,
  HelpCircle,
  IndianRupee,
  Info,
  MapPin,
  MessageCircle,
  Music,
  Phone,
  Plane,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  SquarePen,
  Upload,
  User,
  Video,
} from 'lucide-react';
import { useJod } from '../client/JodContext';
import { CityAutocompleteInput } from '../components/CityAutocompleteInput';
import {
  CardRow,
  formatNotificationTime,
  FormInput,
  GiftIcon,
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
import { LanguagePickerGrid } from '../components/LanguagePickerGrid';
import { normalizeLanguageList } from '../shared/languages';

export const MaleScreensPart2: React.FC = () => {
  const {
    db,
    screenId,
    params,
    navigate,
    switchPortal,
    setPortalAuth,
    uploadMedia,
    api,
    notify,
    maleUser,
    setActivePolicy,
  } = useJod();

  const [selectedGiftId, setSelectedGiftId] = useState<string>(params.giftId || 'g-rose');
  const [selectedPkgId, setSelectedPkgId] = useState<string>(params.packageId || 'pkg-gold');
  const [ledgerFilter, setLedgerFilter] = useState<string>('All');
  const [selectedStyle, setSelectedStyle] = useState<string>('Natural portrait');
  const [reportReason, setReportReason] = useState('Harassment or abusive language');
  const [reportDesc, setReportDesc] = useState('');
  const [reportRef, setReportRef] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Payment or payout');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketReply, setTicketReply] = useState('');
  const [editName, setEditName] = useState(maleUser?.displayName || '');
  const [editBio, setEditBio] = useState(maleUser?.bio || '');
  const [editCity, setEditCity] = useState(maleUser?.city || '');
  const [editLat, setEditLat] = useState<number | undefined>(maleUser?.latitude);
  const [editLng, setEditLng] = useState<number | undefined>(maleUser?.longitude);
  const [editLocationLabel, setEditLocationLabel] = useState(maleUser?.locationLabel || '');
  const [editLanguages, setEditLanguages] = useState<string[]>(normalizeLanguageList(maleUser?.languages || [], 3));
  const [editInterests, setEditInterests] = useState((maleUser?.interests || []).join(', '));
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!maleUser) return;
    setEditName(maleUser.displayName || '');
    setEditBio(maleUser.bio || '');
    setEditCity(maleUser.city || '');
    setEditLat(maleUser.latitude);
    setEditLng(maleUser.longitude);
    setEditLocationLabel(maleUser.locationLabel || '');
    setEditLanguages(normalizeLanguageList(maleUser.languages || [], 3));
    setEditInterests((maleUser.interests || []).join(', '));
  }, [maleUser?.id, screenId]);

  const coinBalance = maleUser ? Math.floor(maleUser.purchasedCoins + maleUser.bonusCoins) : 0;
  const approvedCreators = useMemo(
    () => (db?.users || []).filter((u) => u.role === 'female' && u.verificationStatus === 'Approved'),
    [db]
  );

  // ============== M35–M38 • Gifts ==============
  if (screenId === 'M35') {
    const gifts = db?.gifts || [];
    const targetCreator =
      approvedCreators.find((c) => c.id === params.creatorId) || approvedCreators[0];
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MaleBrandHeader />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050] mb-4">Choose a virtual gift</h2>
            <div className="grid grid-cols-3 gap-2.5">
              {gifts.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGiftId(g.id)}
                  className={`jod-gloss-card rounded-2xl p-3.5 border text-center transition cursor-pointer ${
                    selectedGiftId === g.id
                      ? 'border-[#F10082] ring-2 ring-[#FCE5F4] shadow-[0_8px_20px_rgba(241,0,130,0.14)]'
                      : 'border-[#EED9F0] hover:border-[#D7B6EF]'
                  }`}
                >
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FFE4F3] to-[#F3E8FF] border border-white shadow-xs flex items-center justify-center mx-auto mb-2">
                    <GiftIcon icon={g.icon} className="w-5 h-5" />
                  </div>
                  <div className="font-display font-bold text-xs text-[#250842]">{g.name}</div>
                  <div className="text-[11px] font-semibold text-[#765C89] mt-0.5">{g.coins} coins</div>
                </button>
              ))}
            </div>
          </div>
          <PrimaryButton
            onClick={() =>
              navigate('M36', {
                giftId: selectedGiftId,
                creatorId: targetCreator?.id,
                context: params.context || 'Chat',
                liveId: params.liveId,
                groupId: params.groupId,
              })
            }
          >
            Continue
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M36') {
    const gift = db?.gifts.find((g) => g.id === (params.giftId || selectedGiftId)) || db?.gifts[0];
    const targetCreator =
      approvedCreators.find((c) => c.id === params.creatorId) || approvedCreators[0];
    const after = coinBalance - (gift?.coins || 0);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MaleBrandHeader />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">
              Send {gift?.name} to {targetCreator?.displayName}
            </h2>
            <KeyValueRow label="Gift" value={gift?.name} />
            <KeyValueRow label="Cost" value={`${gift?.coins} coins`} />
            <KeyValueRow label="Balance before" value={coinBalance.toLocaleString('en-IN')} />
            <KeyValueRow
              label="Balance after"
              value={after >= 0 ? after.toLocaleString('en-IN') : 'Insufficient coins'}
              highlight
            />
          </div>
          <PrimaryButton
            onClick={async () => {
              if (!gift || !targetCreator) return;
              try {
                await api('/api/gifts/send', {
                  method: 'POST',
                  body: JSON.stringify({
                    giftId: gift.id,
                    receiverId: targetCreator.id,
                    context: params.context || 'Chat',
                    liveId: params.liveId,
                    groupId: params.groupId,
                  }),
                });
                notify(`${gift.name} delivered to ${targetCreator.displayName}!`, 'success');
                navigate('M37', {
                  creatorName: targetCreator.displayName,
                  giftName: gift.name,
                  coins: gift.coins,
                });
              } catch (err: any) {
                if (err.data?.lowCoins) navigate('M24');
                else notify(err.message, 'error');
              }
            }}
          >
            Confirm gift
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M37') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MaleBrandHeader />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">Gift delivered!</h2>
            <StatusCircle variant="success" />
            <div className="space-y-3">
              <CardRow title="To" subtitle={params.creatorName || 'Creator'} showChevron={false} />
              <CardRow title="Gift" subtitle={params.giftName || 'Rose'} showChevron={false} />
              <CardRow title="Coins deducted" subtitle={String(params.coins || 10)} showChevron={false} />
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M14')}>Back to chat</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M38') {
    const history = (db?.giftTransactions || []).filter((g) => g.senderId === maleUser?.id);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Gift history" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your sent gifts</h2>
            {history.map((g) => (
              <CardRow
                key={g.id}
                title={`${g.giftName} to ${g.receiverName}`}
                subtitle={`${g.coins} coins • ${g.createdAt}`}
                icon={g.giftName[0]}
                onClick={() => navigate('M44')}
              />
            ))}
          </div>
          <PrimaryButton onClick={() => navigate('M44')}>View details</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M39–M44 • Coin Wallet & Recharge ==============
  if (screenId === 'M39') {
    const recentPay = (db?.payments || []).find((p) => p.userId === maleUser?.id && p.status === 'Success');
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Coin wallet" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your coin balance</h2>
            <div className="rounded-3xl jod-gradient p-5 text-white shadow-[0_10px_28px_rgba(241,0,130,0.24)] border border-white/20">
              <div className="text-xs text-white/85">Available balance</div>
              <div className="font-display font-bold text-4xl tabular-nums mt-1">
                {coinBalance.toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-white/80 mt-2">JOD wallet • Secure transactions</div>
            </div>
            <CardRow
              title="Purchased coins"
              subtitle={Math.floor(maleUser?.purchasedCoins || 0).toLocaleString('en-IN')}
              icon={<Coins className="w-4.5 h-4.5" />}
              onClick={() => navigate('M44')}
            />
            <CardRow
              title="Bonus coins"
              subtitle={Math.floor(maleUser?.bonusCoins || 0).toLocaleString('en-IN')}
              icon={<Sparkles className="w-4.5 h-4.5" />}
              onClick={() => navigate('M45')}
            />
            <CardRow
              title="Recent recharge"
              subtitle={recentPay ? `₹${recentPay.amountInr}` : 'None yet'}
              icon={<IndianRupee className="w-4.5 h-4.5" />}
              onClick={() => navigate('M44')}
            />
          </div>
          <PrimaryButton onClick={() => navigate('M40')}>Recharge coins</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M40') {
    const packs = (db?.coinPackages || [])
      .filter((p) => p.status === 'Active')
      .slice()
      .sort((a, b) => (a.displayOrder - b.displayOrder) || (a.priceInr - b.priceInr));
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Recharge packages" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Choose your coin pack</h2>
            {packs.map((p) => {
              const active = selectedPkgId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPkgId(p.id)}
                  className={`w-full jod-gloss-card rounded-2xl px-4 py-3.5 flex items-center justify-between border transition cursor-pointer ${
                    active ? 'border-[#F10082] ring-2 ring-[#FCE5F4] shadow-[0_6px_18px_rgba(241,0,130,0.12)]' : 'border-[#EED9F0]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 text-[#301050] font-extrabold text-xs flex items-center justify-center shadow-xs">
                      S
                    </span>
                    <div className="text-left">
                      <div className="font-bold text-sm text-[#301050]">
                        {p.coins.toLocaleString('en-IN')} coins
                      </div>
                      {p.bonusCoins > 0 && (
                        <div className="text-[11px] font-bold text-[#F10082]">
                          +{p.bonusCoins} bonus coins
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="font-display font-bold text-base text-[#7200D7] tabular-nums">
                    ₹{p.priceInr.toLocaleString('en-IN')}
                  </span>
                </button>
              );
            })}
          </div>
          <PrimaryButton onClick={() => navigate('M41', { packageId: selectedPkgId })}>
            Buy selected pack
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M41') {
    const pkg = db?.coinPackages.find((p) => p.id === (params.packageId || selectedPkgId)) || db?.coinPackages[2];
    const purchase = async (simulateFail: boolean) => {
      if (!pkg) return;
      try {
        const res = await api<{ payment: any }>('/api/wallet/recharge', {
          method: 'POST',
          body: JSON.stringify({ packageId: pkg.id, simulateFail }),
        });
        notify('Coins added to your wallet!', 'success');
        navigate('M42', { payment: res.payment });
      } catch (err: any) {
        navigate('M43', { amountInr: pkg.priceInr });
      }
    };
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Recharge checkout" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Review purchase</h2>
            <KeyValueRow label="Package" value={`${pkg?.coins.toLocaleString('en-IN')} coins`} />
            <KeyValueRow label="Bonus" value={`${pkg?.bonusCoins || 0} coins`} />
            <KeyValueRow label="Total" value={`₹${pkg?.priceInr.toLocaleString('en-IN')}`} />
            <KeyValueRow label="Payment method" value="Store billing" highlight />
          </div>
          <div className="space-y-2.5">
            <PrimaryButton onClick={() => purchase(false)}>Confirm purchase</PrimaryButton>
            <OutlineButton onClick={() => purchase(true)}>Simulate failed payment</OutlineButton>
          </div>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M42') {
    const pay = params.payment || db?.payments.find((p) => p.userId === maleUser?.id && p.status === 'Success');
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Recharge success" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">Coins added!</h2>
            <StatusCircle variant="success" />
            <div className="space-y-3">
              <div className="bg-white border border-[#EED9F0] rounded-2xl p-4 font-bold text-sm text-[#301050]">
                {pay?.coinsCredited || 600} coins{pay?.bonusCoins ? ` + ${pay.bonusCoins} bonus` : ''}
              </div>
              <CardRow title="Payment" subtitle={`₹${pay?.amountInr || 499}`} showChevron={false} />
              <CardRow title="Reference" subtitle={pay?.code || 'JOD-RC-1042'} showChevron={false} />
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M39')}>Open wallet</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M43') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Recharge failed" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">Payment unsuccessful</h2>
            <StatusCircle variant="danger" />
            <div className="space-y-3">
              <div className="bg-white border border-[#EED9F0] rounded-2xl p-4 font-bold text-sm">
                No coins were credited.
              </div>
              <CardRow title="Payment" subtitle={`₹${params.amountInr || 499}`} showChevron={false} />
              <CardRow title="Status" subtitle="Failed" showChevron={false} />
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M40')}>Try again</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M44') {
    const entries = (db?.coinLedger || []).filter(
      (e) => e.userId === maleUser?.id && (ledgerFilter === 'All' || e.type === ledgerFilter)
    );
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Coin ledger" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Coin transactions</h2>
            <div className="flex gap-1.5 flex-wrap">
              {['All', 'Recharge', 'Video', 'Audio', 'Gift', 'Free reward'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setLedgerFilter(t)}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                    ledgerFilter === t ? 'jod-gradient text-white' : 'bg-[#FCE5F4] text-[#7200D7]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            {entries.map((e) => (
              <CardRow
                key={e.id}
                title={e.type}
                subtitle={`${e.delta > 0 ? `+${e.delta}` : e.delta} coins • ${e.createdAt}`}
                icon={e.type[0]}
                showChevron={false}
              />
            ))}
          </div>
          <PrimaryButton onClick={() => setLedgerFilter('All')}>Filter transactions</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M45–M47 • Daily Rewards & Free Talk Time ==============
  if (screenId === 'M45') {
    const dailyCampaign = db?.freeCoinCampaigns.find((c) => c.name.toLowerCase().includes('daily'));
    const rewardCoins = dailyCampaign?.rewardCoins || 25;
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MaleBrandHeader />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Claim your daily reward</h2>
            <div className="rounded-3xl jod-gradient p-5 text-white shadow-[0_10px_28px_rgba(241,0,130,0.24)] border border-white/20">
              <div className="text-xs text-white/85">Available reward</div>
              <div className="font-display font-bold text-4xl tabular-nums mt-1">{rewardCoins}</div>
              <div className="text-xs text-white/80 mt-2">JOD wallet • Secure transactions</div>
            </div>
            <CardRow
              title="Daily check-in"
              subtitle={`Day ${maleUser?.dailyCheckInDay || 3} of 7`}
              icon={<Gift className="w-4.5 h-4.5" />}
              showChevron={false}
            />
            <CardRow title="Claim limit" subtitle="Once per day" icon={<Check className="w-4.5 h-4.5" />} showChevron={false} />
            <CardRow title="Expires" subtitle="Tonight" icon={<Clock className="w-4.5 h-4.5" />} showChevron={false} />
          </div>
          <PrimaryButton
            onClick={async () => {
              try {
                const res = await api<{ rewardCoins: number; newBalance: number }>('/api/rewards/daily-checkin', {
                  method: 'POST',
                });
                notify(`${res.rewardCoins} free coins credited!`, 'success');
                navigate('M46', { rewardCoins: res.rewardCoins, newBalance: res.newBalance });
              } catch (err: any) {
                notify(err.message, 'error');
              }
            }}
          >
            Claim free coins
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M46') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="home" />}>
        <MaleBrandHeader />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">
              {params.rewardCoins || 25} coins credited!
            </h2>
            <StatusCircle variant="success" />
            <div className="space-y-3">
              <CardRow title="Daily reward" subtitle="Claimed" showChevron={false} />
              <CardRow
                title="New balance"
                subtitle={`${(params.newBalance || coinBalance).toLocaleString('en-IN')} coins`}
                showChevron={false}
              />
              <CardRow title="Next claim" subtitle="Tomorrow" showChevron={false} />
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M01')}>Back to home</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M47') {
    const audioMin = Math.floor((maleUser?.freeAudioSeconds || 0) / 60);
    const videoMin = Math.floor((maleUser?.freeVideoSeconds || 0) / 60);
    const totalMin = audioMin + videoMin;
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Free talk time" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your free talk time</h2>
            <div className="rounded-3xl jod-gradient p-5 text-white shadow-[0_10px_28px_rgba(241,0,130,0.24)] border border-white/20">
              <div className="text-xs text-white/85">Available balance</div>
              <div className="font-display font-bold text-4xl tabular-nums mt-1">{totalMin} min</div>
              <div className="text-xs text-white/80 mt-2">Platform funded • Creators still paid</div>
            </div>
            <CardRow title="Audio" subtitle={`${audioMin} minutes`} icon={<Phone className="w-4.5 h-4.5" />} onClick={() => navigate('M02')} />
            <CardRow title="Video" subtitle={`${videoMin} minutes`} icon={<Video className="w-4.5 h-4.5" />} onClick={() => navigate('M02')} />
            <CardRow
              title="Chat"
              subtitle={`${maleUser?.freeChatMessages || 0} messages`}
              icon={<MessageCircle className="w-4.5 h-4.5" />}
              onClick={() => navigate('M14')}
            />
            <CardRow title="Expires" subtitle={maleUser?.freeTalkExpiry || '24 Dec'} icon={<Clock className="w-4.5 h-4.5" />} showChevron={false} />
          </div>
          <PrimaryButton onClick={() => navigate('M02')}>Use free talk time</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M48–M65 • Account, AI Avatar, Safety, FREE Support & Legal ==============
  if (screenId === 'M48') {
    const interests = maleUser?.interests?.length
      ? maleUser.interests
      : ['Travel', 'Movies', 'Fitness', 'Music', 'Food'];
    const interestIcon = (tag: string) => {
      const t = tag.toLowerCase();
      if (t.includes('travel')) return Plane;
      if (t.includes('movie')) return Clapperboard;
      if (t.includes('fit')) return Dumbbell;
      if (t.includes('music')) return Music;
      if (t.includes('food')) return ChefHat;
      return Sparkles;
    };
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MaleBrandHeader />
        <div className="px-3.5 pt-1 pb-6 space-y-3.5">
          {/* Sub-header */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('M01')}
              className="flex items-center gap-1.5 font-display font-extrabold text-[19px] text-[#5B0F8C] cursor-pointer tracking-tight"
            >
              <ArrowLeft className="w-5 h-5 text-[#F10082] stroke-[2.5]" />
              <span>My Profile</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('M52')}
              className="px-3.5 py-1.5 rounded-full bg-white border border-[#E9CBE5] shadow-[0_2px_8px_rgba(48,16,80,0.06)] text-xs font-bold text-[#301050] flex items-center gap-1.5 cursor-pointer hover:border-[#F10082] transition"
            >
              <SquarePen className="w-3.5 h-3.5 text-[#7200D7]" /> Edit Profile
            </button>
          </div>

          {/* Glossy Gradient Profile Hero Card */}
          <div className="rounded-[24px] bg-gradient-to-r from-[#FF1485] via-[#C900B0] to-[#4A0096] p-4 text-white shadow-[0_14px_30px_rgba(198,0,176,0.34)] flex items-center justify-between gap-3 relative overflow-hidden">
            <div className="flex items-center gap-3.5 min-w-0 relative z-10">
              <div className="relative shrink-0">
                <div className="w-[78px] h-[78px] rounded-full p-[2.5px] bg-white shadow-[0_8px_20px_rgba(0,0,0,0.22)]">
                  {maleUser?.avatarUrl ? (
                    <img
                      src={maleUser.avatarUrl}
                      alt={maleUser.displayName}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-[#FCE5F4] text-[#7200D7] font-display font-bold text-2xl flex items-center justify-center">
                      {(maleUser?.displayName || 'U')[0]}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => navigate('M53')}
                  className="absolute -bottom-0.5 -right-0.5 w-6.5 h-6.5 rounded-full bg-white text-[#F10082] flex items-center justify-center shadow-[0_4px_10px_rgba(0,0,0,0.2)] hover:scale-105 transition cursor-pointer"
                  aria-label="Update photo"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="min-w-0">
                <div className="font-display font-extrabold text-[19px] leading-tight flex items-center gap-1.5 truncate">
                  <span>{maleUser?.displayName || 'User'}{maleUser?.age ? `, ${maleUser.age}` : ''}</span>
                  <BadgeCheck className="w-4.5 h-4.5 fill-[#1DA1F2] text-white shrink-0" />
                </div>
                <div className="text-xs text-white/90 font-medium truncate mt-0.5">
                  @{(maleUser?.displayName || 'user').toLowerCase().replace(/\s+/g, '')}{maleUser?.age || ''}
                </div>
                <div className="flex items-center gap-1.5 text-[11.5px] text-white font-semibold mt-1">
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                  <span>Online</span>
                </div>
                <div className="mt-1.5">
                  <div className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FFE066] via-[#FFC837] to-[#FFB300] text-[#2D0A4E] text-[10.5px] font-extrabold shadow-[0_4px_12px_rgba(255,184,0,0.35)]">
                    <span className="w-4 h-4 rounded-full bg-[#D97706]/25 flex items-center justify-center">
                      <Crown className="w-2.5 h-2.5 fill-[#92400E] text-[#92400E]" />
                    </span>
                    <span>Premium Member</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative shrink-0 flex items-center pr-1">
              <Heart className="w-11 h-11 text-[#FF80DC] stroke-[1.7] drop-shadow-[0_0_10px_rgba(255,80,200,0.95)]" />
              <Heart className="w-6 h-6 text-[#FF80DC] stroke-[1.8] mt-7 -ml-1.5 drop-shadow-[0_0_8px_rgba(255,80,200,0.9)]" />
            </div>
          </div>

          {/* Profile Completeness */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#301050]">
              <span>Profile Completeness</span>
              <span className="font-extrabold">90%</span>
            </div>
            <div className="h-2 rounded-full bg-[#F7D9EE] overflow-hidden">
              <div className="h-full w-[90%] bg-gradient-to-r from-[#FF0F80] to-[#D400A5] rounded-full" />
            </div>
            <button
              type="button"
              onClick={() => navigate('M53')}
              className="w-full bg-gradient-to-r from-[#FFF0FA] to-[#FCE2F4] border border-[#F3CBE7] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:border-[#F10082] shadow-[0_3px_10px_rgba(241,0,130,0.06)] transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-white/80 text-[#F10082] flex items-center justify-center shrink-0 shadow-xs">
                  <BadgeCheck className="w-5 h-5 fill-[#F10082] text-white" />
                </span>
                <span className="text-[11.5px] font-semibold text-[#301050] leading-snug">
                  Complete your profile to get more matches and better visibility.
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#5B0F8C] shrink-0" />
            </button>
          </div>

          {/* About Me */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#301050]">
              <User className="w-4 h-4 text-[#F10082]" /> About Me
            </div>
            <div className="bg-white/95 border border-[#F0DDF4] rounded-2xl p-3.5 text-xs text-[#301050] leading-relaxed shadow-[0_4px_16px_rgba(48,16,80,0.05)]">
              {maleUser?.bio ||
                "I'm a friendly, positive and open-minded person. I enjoy traveling, movies and meaningful conversations."}
            </div>
          </div>

          {/* Basic Information */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#301050]">
              <Info className="w-4 h-4 text-[#F10082]" /> Basic Information
            </div>
            <div className="bg-white/95 border border-[#F0DDF4] rounded-2xl divide-y divide-[#F5E6F7] px-3.5 shadow-[0_4px_16px_rgba(48,16,80,0.05)]">
              {[
                { label: 'Gender', value: 'Male', icon: User },
                { label: 'Age', value: `${maleUser?.age || 28} Years`, icon: Calendar },
                { label: 'Location', value: `${maleUser?.city || 'Hyderabad'}, India`, icon: MapPin },
                { label: 'Height', value: '5\'11" (180 cm)', icon: ArrowUpDown },
                { label: 'Relationship Goal', value: 'Long Term', icon: Heart },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.label} className="py-2.5 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#5E4E70] font-semibold">
                      <Icon className="w-4 h-4 text-[#7200D7]" /> {row.label}
                    </span>
                    <span className="font-bold text-[#301050]">{row.value}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Personal Details */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#301050]">
              <Briefcase className="w-4 h-4 text-[#7200D7] fill-[#7200D7]/15" /> Personal Details
            </div>
            <div className="bg-white/95 border border-[#F0DDF4] rounded-2xl divide-y divide-[#F5E6F7] px-3.5 shadow-[0_4px_16px_rgba(48,16,80,0.05)]">
              {[
                { label: 'Education', value: 'B.Tech', icon: GraduationCap },
                { label: 'Profession', value: 'Software Engineer', icon: Briefcase },
                { label: 'Company', value: 'IT Solutions Pvt. Ltd.', icon: Building2 },
                { label: 'Annual Income', value: '₹12,00,000+', icon: IndianRupee },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.label} className="py-2.5 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#5E4E70] font-semibold">
                      <Icon className="w-4 h-4 text-[#7200D7]" /> {row.label}
                    </span>
                    <span className="font-bold text-[#301050]">{row.value}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interests */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#301050]">
              <Star className="w-4 h-4 text-[#F10082]" /> Interests
            </div>
            <div className="flex flex-wrap gap-1.5">
              {interests.map((tag) => {
                const TagIcon = interestIcon(tag);
                return (
                  <span
                    key={tag}
                    className="px-2.5 py-1.5 rounded-full bg-white border border-[#F3CBE7] text-[11.5px] font-bold text-[#250842] shadow-[0_2px_8px_rgba(48,16,80,0.04)] inline-flex items-center gap-1"
                  >
                    <TagIcon className="w-3.5 h-3.5 text-[#F10082]" />
                    <span>{tag}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* Quick Account & Wallet Links */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <OutlineButton className="py-2.5 text-xs" onClick={() => navigate('M39')}>
              Coin wallet
            </OutlineButton>
            <OutlineButton className="py-2.5 text-xs" onClick={() => navigate('M26')}>
              Call &amp; gift history
            </OutlineButton>
            <OutlineButton className="py-2.5 text-xs" onClick={() => navigate('M47')}>
              Free talk time
            </OutlineButton>
            <OutlineButton className="py-2.5 text-xs" onClick={() => navigate('M51')}>
              AI avatar
            </OutlineButton>
            <OutlineButton className="py-2.5 text-xs" onClick={() => navigate('M59')}>
              Help &amp; support
            </OutlineButton>
            <OutlineButton className="py-2.5 text-xs" onClick={() => navigate('M65')}>
              Sign out
            </OutlineButton>
          </div>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M49') {
    const items = (db?.notifications || []).filter((n) => n.userId === maleUser?.id);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader
          title="Notifications"
          rightSlot={
            <button
              type="button"
              onClick={() => navigate('M50')}
              className="text-xs font-bold text-[#7200D7] cursor-pointer"
            >
              Settings
            </button>
          }
        />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your notifications</h2>
            {items.map((n) => {
              const nAny = n as typeof n & { createdAtMs?: number; creatorId?: string; liveId?: string; conversationId?: string };
              const timeText = formatNotificationTime(nAny, db?.liveStreams || []);
              return (
                <CardRow
                  key={n.id}
                  title={n.title}
                  subtitle={`${timeText} • ${n.body}`}
                  badge={!n.read ? 'New' : undefined}
                  icon="!"
                  onClick={() =>
                    n.targetScreen &&
                    navigate(n.targetScreen, {
                      ...(nAny.creatorId ? { creatorId: nAny.creatorId } : {}),
                      ...(nAny.liveId ? { liveId: nAny.liveId } : {}),
                      ...(nAny.conversationId ? { conversationId: nAny.conversationId } : {}),
                    })
                  }
                />
              );
            })}
          </div>
          <PrimaryButton
            onClick={async () => {
              await api('/api/notifications/mark-read', { method: 'POST' });
              notify('All notifications marked read', 'success');
            }}
          >
            Mark all read
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M50') {
    const ns = maleUser?.notificationSettings || {
      newChats: true,
      incomingCalls: true,
      liveInvitations: true,
      giftsEarnings: true,
      promotions: false,
    };
    const toggle = async (k: keyof typeof ns, val: boolean) => {
      await api('/api/users/notification-settings', { method: 'PATCH', body: JSON.stringify({ [k]: val }) });
    };
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Notification settings" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Manage alerts</h2>
            {(
              [
                ['newChats', 'New chats'],
                ['incomingCalls', 'Incoming calls'],
                ['liveInvitations', 'Live invitations'],
                ['giftsEarnings', 'Gifts & rewards'],
                ['promotions', 'Promotions'],
              ] as const
            ).map(([k, label]) => (
              <div
                key={k}
                className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3.5 flex items-center justify-between"
              >
                <div>
                  <div className="font-display font-bold text-sm text-[#250842]">{label}</div>
                  <div className="text-xs text-[#6B5082]">{ns[k] ? 'On' : 'Off'}</div>
                </div>
                <ToggleSwitch checked={ns[k]} onChange={(v) => toggle(k, v)} />
              </div>
            ))}
          </div>
          <PrimaryButton
            onClick={() => {
              notify('Notification preferences saved', 'success');
              navigate('M49');
            }}
          >
            Save preferences
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M51') {
    const styles = db?.aiAvatarStyles || [];
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="AI avatar studio" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050] mb-3">Create your AI avatar</h2>
            <div className="grid grid-cols-2 gap-3">
              {styles.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStyle(st.name)}
                  className={`jod-gloss-card rounded-3xl overflow-hidden border text-center transition cursor-pointer ${
                    selectedStyle === st.name
                      ? 'border-[#F10082] ring-2 ring-[#FCE5F4] shadow-[0_8px_20px_rgba(241,0,130,0.14)]'
                      : 'border-[#EED9F0] hover:border-[#D7B6EF]'
                  }`}
                >
                  <img src={st.previewUrl} alt={st.name} className="w-full h-28 object-cover" />
                  <div className="p-2.5">
                    <div className="font-display font-bold text-xs text-[#250842]">{st.name}</div>
                    <div className="text-[11px] font-semibold text-[#6B5082]">
                      {selectedStyle === st.name ? 'Selected' : 'Select'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
          <PrimaryButton
            onClick={async () => {
              const res = await api<{ avatarUrl: string; style: string }>('/api/users/ai-avatar', {
                method: 'POST',
                body: JSON.stringify({ styleName: selectedStyle, apply: false }),
              });
              navigate('M52', { avatarUrl: res.avatarUrl, style: res.style });
            }}
          >
            Generate avatar
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M52') {
    const profileImg = maleUser?.avatarUrl || maleUser?.photos?.[0] || '';
    const handleSaveProfile = async () => {
      setSavingProfile(true);
      try {
        await api('/api/users/profile', {
          method: 'PATCH',
          portalOverride: 'male',
          body: JSON.stringify({
            displayName: editName.trim() || maleUser?.displayName,
            bio: editBio.trim(),
            city: editCity.trim() || maleUser?.city,
            latitude: editLat,
            longitude: editLng,
            locationLabel: editLocationLabel,
            languages: normalizeLanguageList(editLanguages, 3),
            interests: editInterests
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          }),
        });
        notify('Profile updated!', 'success');
        navigate('M48');
      } catch (err: any) {
        notify(err?.message || 'Unable to update profile', 'error');
      } finally {
        setSavingProfile(false);
      }
    };

    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Edit profile" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            {/* Profile Photo */}
            <div className="jod-gloss-card border border-[#EED9F0] rounded-3xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {profileImg ? (
                  <img
                    src={profileImg}
                    alt={maleUser?.displayName || 'Profile'}
                    className="w-16 h-16 rounded-full object-cover border-2 border-[#EED9F0] shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#7200D7] text-white font-display font-bold text-2xl flex items-center justify-center shrink-0">
                    {(maleUser?.displayName || 'U')[0]}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-[#250842]">Profile Photo</div>
                  <div className="text-[11px] text-[#6B5082]">
                    {maleUser?.photos?.length ? `${maleUser.photos.length} photo(s) uploaded` : 'No photo uploaded'}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-1.5 shrink-0">
                <label className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#9B00D7] text-white text-[11px] font-bold text-center cursor-pointer shadow-xs">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      try {
                        notify('Uploading photo...', 'info');
                        const url = await uploadMedia(file, 'avatars', 'male');
                        const nextPhotos = [url, ...(maleUser?.photos || []).filter((p) => p !== url)];
                        await api('/api/users/profile', {
                          method: 'PATCH',
                          portalOverride: 'male',
                          body: JSON.stringify({ avatarUrl: url, photos: nextPhotos }),
                        });
                        notify('Profile photo updated!', 'success');
                      } catch (err: any) {
                        notify(err?.message || 'Unable to upload photo', 'error');
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => navigate('M53')}
                  className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-[10px] font-bold cursor-pointer"
                >
                  All Photos
                </button>
              </div>
            </div>

            <FormInput
              label="Full name / Display name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Enter your name"
            />

            <CityAutocompleteInput
              label="City / Location"
              value={editCity}
              onChangeText={setEditCity}
              onSelectLocation={(loc) => {
                setEditCity(loc.city || '');
                setEditLat(loc.latitude);
                setEditLng(loc.longitude);
                setEditLocationLabel(loc.label || '');
              }}
            />

            <div>
              <label className="block text-xs font-bold text-[#301050] mb-1.5">Bio</label>
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="Tell people a bit about yourself..."
                className="w-full bg-white border border-[#EED9F0] focus:border-[#F10082] focus:outline-none rounded-2xl px-4 py-3 text-sm text-[#301050] transition"
              />
            </div>

            <LanguagePickerGrid
              selected={editLanguages}
              onChange={setEditLanguages}
              maxSelect={3}
              title="Preferred languages (up to 3)"
              subtitle="Only creators speaking these languages will be shown to you"
              onLimitReached={() => notify('You can select up to 3 languages', 'info')}
            />

            <FormInput
              label="Interests (comma separated)"
              value={editInterests}
              onChange={(e) => setEditInterests(e.target.value)}
              placeholder="Music, Travel, Movies"
            />
          </div>
          <PrimaryButton disabled={savingProfile} onClick={handleSaveProfile}>
            {savingProfile ? 'Saving...' : 'Save profile'}
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M53') {
    const malePhotos = maleUser?.photos?.length
      ? maleUser.photos
      : maleUser?.avatarUrl
        ? [maleUser.avatarUrl]
        : [];
    const saveMalePhotos = async (nextPhotos: string[], msg: string) => {
      await api('/api/users/profile', {
        method: 'PATCH',
        portalOverride: 'male',
        body: JSON.stringify({ photos: nextPhotos, avatarUrl: nextPhotos[0] || '' }),
      });
      notify(msg, 'success');
    };
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Manage photos" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050] mb-3">Your profile photos</h2>
            <div className="grid grid-cols-2 gap-3">
              {malePhotos.map((img, idx) => (
                <div key={`${img}-${idx}`} className="jod-gloss-card border border-[#EED9F0] rounded-3xl overflow-hidden text-center shadow-[0_6px_16px_rgba(48,16,80,0.05)] flex flex-col">
                  <img src={img} alt={`Photo ${idx + 1}`} className="w-full h-28 object-cover" />
                  <div className="p-2.5 space-y-2">
                    <div>
                      <div className="font-display font-bold text-xs text-[#250842]">
                        {idx === 0 ? 'Primary photo' : `Photo ${idx + 1}`}
                      </div>
                      <div className="text-[11px] text-[#6B5082]">{idx === 0 ? 'Shown on profile' : 'Visible'}</div>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      {idx !== 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            const next = [img, ...malePhotos.filter((_, i) => i !== idx)];
                            await saveMalePhotos(next, 'Primary photo updated!');
                          }}
                          className="px-2 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-[10px] font-bold cursor-pointer"
                        >
                          Set Primary
                        </button>
                      )}
                      <label className="px-2 py-1 rounded-full bg-[#F3E8FF] text-[#7200D7] text-[10px] font-bold cursor-pointer">
                        Change
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            try {
                              notify('Uploading new photo...', 'info');
                              const url = await uploadMedia(file, 'avatars', 'male');
                              const next = malePhotos.map((p, i) => (i === idx ? url : p));
                              await saveMalePhotos(next, 'Photo changed!');
                            } catch (err: any) {
                              notify(err?.message || 'Unable to change photo', 'error');
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = malePhotos.filter((_, i) => i !== idx);
                          await saveMalePhotos(next, 'Photo removed');
                        }}
                        className="px-2 py-1 rounded-full bg-rose-50 text-rose-600 text-[10px] font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <label className="jod-tile-gloss border-2 border-dashed border-[#D7B6EF] rounded-3xl flex flex-col items-center justify-center p-4 gap-2 cursor-pointer hover:border-[#F10082] transition min-h-[160px]">
                <Upload className="w-6 h-6 text-[#F10082]" />
                <div className="font-bold text-xs text-[#301050]">Add photo</div>
                <div className="text-[11px] text-[#765C89]">Upload</div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    try {
                      notify('Uploading photo...', 'info');
                      const url = await uploadMedia(file, 'avatars', 'male');
                      const nextPhotos = [...malePhotos, url];
                      await saveMalePhotos(nextPhotos, 'Photo uploaded and saved!');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to upload photo', 'error');
                    }
                  }}
                />
              </label>
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M48')}>
            Done
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M54') {
    const pr = maleUser?.privacy || {
      onlineVisibility: true,
      randomRequests: false,
      profileDiscovery: true,
      readReceipts: true,
      showGeneralLocation: false,
    };
    const update = async (k: keyof typeof pr, val: boolean) => {
      await api('/api/users/privacy', { method: 'PATCH', body: JSON.stringify({ [k]: val }) });
    };
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Privacy settings" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your privacy</h2>
            {(
              [
                ['onlineVisibility', 'Online visibility'],
                ['randomRequests', 'Random requests'],
                ['profileDiscovery', 'Profile discovery'],
                ['readReceipts', 'Read receipts'],
                ['showGeneralLocation', 'Show general location'],
              ] as const
            ).map(([k, label]) => (
              <div
                key={k}
                className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3.5 flex items-center justify-between"
              >
                <div>
                  <div className="font-display font-bold text-sm text-[#250842]">{label}</div>
                  <div className="text-xs text-[#6B5082]">{pr[k] ? 'On' : 'Off'}</div>
                </div>
                <ToggleSwitch checked={pr[k]} onChange={(v) => update(k, v)} />
              </div>
            ))}
            <div className="flex justify-between text-xs font-bold pt-2">
              <button type="button" onClick={() => navigate('M56')} className="text-[#7200D7] cursor-pointer">
                Blocked users →
              </button>
              <button type="button" onClick={() => navigate('M64')} className="text-rose-600 cursor-pointer">
                Delete account
              </button>
            </div>
          </div>
          <PrimaryButton
            onClick={() => {
              notify('Privacy settings saved', 'success');
              navigate('M48');
            }}
          >
            Save settings
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M55') {
    const target = db?.users.find((u) => u.id === params.targetId);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Block confirmation" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">
              Block {target?.displayName || 'this user'}?
            </h2>
            <StatusCircle variant="danger" />
            <div className="space-y-3">
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold text-[#250842]">
                They cannot contact you again.
              </div>
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold text-[#250842]">
                You can unblock later in settings.
              </div>
            </div>
          </div>
          <PrimaryButton
            onClick={async () => {
              await api('/api/users/block', {
                method: 'POST',
                body: JSON.stringify({ targetJodId: target?.jodId || 'JOD-F1088' }),
              });
              notify('User blocked', 'success');
              navigate('M56');
            }}
          >
            Confirm block
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M56') {
    const blocked = maleUser?.blockedUserIds || [];
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Blocked users" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Blocked profiles</h2>
            {blocked.map((id) => (
              <CardRow
                key={id}
                title={id}
                subtitle="Blocked"
                icon={<Ban className="w-4.5 h-4.5" />}
                badge="Unblock"
                showChevron={false}
                onClick={async () => {
                  await api('/api/users/unblock', { method: 'POST', body: JSON.stringify({ targetJodId: id }) });
                  notify(`Unblocked ${id}`, 'success');
                }}
              />
            ))}
            {blocked.length === 0 && (
              <div className="bg-white border border-[#EED9F0] rounded-2xl p-5 text-center text-sm text-[#765C89]">
                No blocked accounts.
              </div>
            )}
          </div>
          <PrimaryButton onClick={() => navigate('M54')}>Manage blocked users</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M57') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Report user" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <h2 className="font-display font-bold text-xl text-[#301050]">Report a problem</h2>
            <SelectInput
              label="Reason"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              options={[
                'Harassment or abusive language',
                'Spam or scam',
                'Inappropriate media',
                'Fake profile',
              ]}
            />
            <FormInput
              label="Description"
              placeholder="Explain what happened"
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
            />
            <FormInput
              label="Reference"
              placeholder="Interaction ID (optional)"
              value={reportRef}
              onChange={(e) => setReportRef(e.target.value)}
            />
          </div>
          <PrimaryButton
            onClick={async () => {
              const res = await api<{ report: any }>('/api/reports', {
                method: 'POST',
                body: JSON.stringify({
                  targetId: params.targetId || approvedCreators[0]?.id,
                  reason: reportReason,
                  description: reportDesc,
                  interactionRef: reportRef,
                }),
              });
              notify('Safety report submitted', 'success');
              navigate('M58', { reportCode: res.report.code });
            }}
          >
            Submit report
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M58') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Report submitted" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">Report received</h2>
            <StatusCircle variant="success" />
            <div className="space-y-3">
              <CardRow title="Case" subtitle={params.reportCode || 'JOD-RP-1042'} showChevron={false} />
              <CardRow title="Status" subtitle="Under review" showChevron={false} />
              <div className="bg-white border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold">
                You can block the user immediately.
              </div>
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('M59')}>View support</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M59') {
    const topics = [
      'Account & verification',
      'Payment or payout',
      'Calls & chats',
      'Safety & privacy',
      'Contact support',
    ];
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader
          title="Help & support"
          rightSlot={
            <button
              type="button"
              onClick={() => navigate('M61')}
              className="text-xs font-bold text-[#F10082] cursor-pointer"
            >
              My tickets
            </button>
          }
        />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">How can we help?</h2>
            {topics.map((t) => (
              <CardRow
                key={t}
                title={t}
                subtitle={t === 'Contact support' ? 'Create ticket (Free)' : 'Open'}
                icon={<Check className="w-4 h-4" />}
                onClick={() => navigate('M60', { category: t })}
              />
            ))}
          </div>
          <PrimaryButton onClick={() => navigate('M60')}>Create ticket</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M60') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Create support ticket" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <h2 className="font-display font-bold text-xl text-[#301050]">Tell us the issue</h2>
            <SelectInput
              label="Category"
              value={ticketCategory}
              onChange={(e) => setTicketCategory(e.target.value)}
              options={['Account & verification', 'Payment or payout', 'Calls & chats', 'Safety & privacy']}
            />
            <FormInput
              label="Subject"
              placeholder="Enter title"
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
            />
            <FormInput
              label="Description"
              placeholder="Explain issue"
              value={ticketDesc}
              onChange={(e) => setTicketDesc(e.target.value)}
            />
          </div>
          <PrimaryButton
            onClick={async () => {
              try {
                const res = await api<{ ticket: any }>('/api/tickets', {
                  method: 'POST',
                  body: JSON.stringify({
                    category: ticketCategory,
                    subject: ticketSubject || 'Account & wallet assistance',
                    description: ticketDesc || 'Please assist with my request.',
                  }),
                });
                notify('Free support ticket created!', 'success');
                navigate('M62', { ticketId: res.ticket.id });
              } catch (err: any) {
                notify(err.message, 'error');
              }
            }}
          >
            Submit ticket
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M61') {
    const myTickets = (db?.tickets || []).filter((t) => t.userId === maleUser?.id);
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Support tickets" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">My support tickets</h2>
            {myTickets.map((t) => (
              <CardRow
                key={t.id}
                title={t.code}
                subtitle={`${t.status} • ${t.subject}`}
                icon={<HelpCircle className="w-4.5 h-4.5" />}
                onClick={() => navigate('M62', { ticketId: t.id })}
              />
            ))}
          </div>
          <PrimaryButton onClick={() => navigate('M60')}>New ticket</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // ============== M62 • Ticket detail (STRICT SECTION 7.1 CORRECTION: FREE SUPPORT, NO RATES, NO CALL BUTTONS) ==============
  if (screenId === 'M62') {
    const ticket =
      db?.tickets.find((t) => t.id === params.ticketId) ||
      db?.tickets.find((t) => t.userId === maleUser?.id) ||
      db?.tickets[0];
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Ticket detail" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#301050] mb-2">
              Support • {ticket?.code || 'JOD-ST-1042'}
            </h2>
            {/* FREE Support banner — NO call icons, NO rate labels */}
            <div className="bg-white border border-[#EED9F0] rounded-2xl p-3 flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#FCE5F4] text-[#7200D7] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-xs text-[#301050]">JOD Support Team</div>
                  <div className="text-[11px] text-[#117349] font-semibold">
                    Free support • Status: {ticket?.status || 'Under review'}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#117349] text-[11px] font-bold">
                FREE
              </span>
            </div>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto">
              {(ticket?.messages || []).map((m) => {
                const isUser = m.senderRole === 'user';
                return (
                  <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm ${
                        isUser
                          ? 'bg-[#FCE5F4] text-[#301050]'
                          : 'bg-white border border-[#EED9F0] text-[#301050]'
                      }`}
                    >
                      <div className="text-[10px] font-bold text-[#765C89] mb-0.5">{m.senderName}</div>
                      <div>{m.text}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!ticketReply.trim() || !ticket) return;
              await api(`/api/tickets/${ticket.id}/reply`, {
                method: 'POST',
                body: JSON.stringify({ text: ticketReply }),
              });
              setTicketReply('');
            }}
            className="flex items-center gap-2 pt-2"
          >
            <input
              type="text"
              value={ticketReply}
              onChange={(e) => setTicketReply(e.target.value)}
              placeholder="Write a free support message..."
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
      </MobileShell>
    );
  }

  if (screenId === 'M63') {
    const policies = db?.policies || [];
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Legal & guidelines" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Policies and guidelines</h2>
            {policies.map((pol) => (
              <CardRow
                key={pol.id}
                title={pol.title}
                subtitle={pol.subtitle}
                icon={<Check className="w-4 h-4" />}
                onClick={() => setActivePolicy(pol)}
              />
            ))}
          </div>
          <PrimaryButton onClick={() => navigate('M48')}>Done</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  if (screenId === 'M64') {
    return (
      <MobileShell bottomNav={<MaleBottomNav active="account" />}>
        <MobileHeader title="Delete account" />
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050]">Delete your account?</h2>
            <StatusCircle variant="danger" />
            <div className="space-y-3">
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold text-[#250842]">
                Review loss of access and data.
              </div>
              <CardRow
                title="Unsettled funds"
                subtitle={
                  (maleUser?.purchasedCoins || 0) > 0
                    ? `${Math.floor(maleUser?.purchasedCoins || 0)} coins remaining — resolve before deletion`
                    : 'No pending balance'
                }
                showChevron={false}
              />
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold text-[#250842]">
                This action requires confirmation.
              </div>
            </div>
          </div>
          <PrimaryButton
            onClick={async () => {
              const res = await api<{ unsettled: boolean }>('/api/users/delete-request', { method: 'POST' });
              notify(
                res.unsettled
                  ? 'Deletion queued as Blocked until remaining balance is settled (visible in Admin A12).'
                  : 'Deletion request submitted to Admin (A12).',
                'info'
              );
              navigate('M48');
            }}
          >
            Request deletion
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // M65 • Sign out
  return (
    <MobileShell bottomNav={<MaleBottomNav active="account" />}>
      <MobileHeader title="Sign out" />
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-[#301050]">Sign out of JOD?</h2>
          <StatusCircle variant="success" />
          <div className="space-y-3">
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold text-[#250842]">
              Your account remains active.
            </div>
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold text-[#250842]">
              You can log in again at any time.
            </div>
          </div>
        </div>
        <PrimaryButton
          onClick={() => {
            setPortalAuth('male', null, null);
            notify('Signed out safely', 'info');
            switchPortal('onboarding', 'O03');
          }}
        >
          Sign out
        </PrimaryButton>
      </div>
    </MobileShell>
  );
};
