import React, { useMemo, useState } from 'react';
import { AvatarPickerGrid } from '../components/AvatarPickerGrid';
import { FEMALE_AVATAR_PRESETS } from '../shared/avatars';
import {
  AlarmClock,
  BadgeCheck,
  Bell,
  Check,
  ChevronRight,
  Crown,
  Gift,
  Headphones,
  Heart,
  HelpCircle,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Radio,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Phone,
  User,
  UserCheck,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { formatInr, useJod } from '../client/JodContext';
import { CityAutocompleteInput } from '../components/CityAutocompleteInput';
import {
  CardRow,
  formatNotificationTime,
  FemaleBottomNav,
  FormInput,
  GiftIcon,
  KeyValueRow,
  MobileHeader,
  MobileShell,
  OutlineButton,
  PrimaryButton,
  SelectInput,
  SparkleBadge,
  StatusCircle,
  ToggleSwitch,
} from '../components/ui';
import { LanguagePickerGrid } from '../components/LanguagePickerGrid';
import { normalizeLanguageList } from '../shared/languages';

export const FemaleScreensPart2: React.FC = () => {
  const {
    db,
    screenId,
    params,
    femaleUser,
    navigate,
    switchPortal,
    goBack,
    api,
    notify,
    setActivePolicy,
    setPortalAuth,
    uploadMedia,
  } = useJod();

  const [busy, setBusy] = useState(false);

  // F41 add bank form
  const [accountHolder, setAccountHolder] = useState(femaleUser?.name || '');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [confirmNumber, setConfirmNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [upiId, setUpiId] = useState(femaleUser?.upiId || '');

  // F42 withdrawal request
  const [withdrawAmount, setWithdrawAmount] = useState('100');
  const [selectedBankId, setSelectedBankId] = useState('');
  const [payoutMode, setPayoutMode] = useState<'bank' | 'upi'>('bank');

  // F50 profile editor
  const [editName, setEditName] = useState(femaleUser?.displayName || '');
  const [editBio, setEditBio] = useState(femaleUser?.bio || '');
  const [editLanguages, setEditLanguages] = useState<string[]>(normalizeLanguageList(femaleUser?.languages || [], 0));
  const [editInterests, setEditInterests] = useState((femaleUser?.interests || []).join(', '));
  const [editCity, setEditCity] = useState(femaleUser?.city || '');
  const [editLat, setEditLat] = useState<number | undefined>(femaleUser?.latitude);
  const [editLng, setEditLng] = useState<number | undefined>(femaleUser?.longitude);
  const [editLocationLabel, setEditLocationLabel] = useState<string | undefined>(femaleUser?.locationLabel);

  // F54 notification settings
  const [notifSettings, setNotifSettings] = useState(
    femaleUser?.notificationSettings || {
      newChats: true,
      incomingCalls: true,
      liveInvitations: true,
      giftsEarnings: true,
      promotions: false,
    }
  );

  // F55 AI avatar
  const [selectedAiStyle, setSelectedAiStyle] = useState(
    params.style || femaleUser?.aiAvatarStyle || 'Natural portrait'
  );

  // F57 manage photos
  const [localPhotos, setLocalPhotos] = useState<string[]>(femaleUser?.photos || []);

  // F58 privacy settings
  const [privacy, setPrivacy] = useState(
    femaleUser?.privacy || {
      onlineVisibility: true,
      randomRequests: false,
      profileDiscovery: true,
      readReceipts: true,
      showGeneralLocation: false,
    }
  );

  // F61 report user
  const [reportReason, setReportReason] = useState('Harassment or abusive language');
  const [reportDesc, setReportDesc] = useState('');
  const [reportEvidence, setReportEvidence] = useState('');
  const [reportRef, setReportRef] = useState(params.interactionRef || '');

  // F64 support ticket
  const [ticketCat, setTicketCat] = useState(params.category || 'Payment or payout');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketAttachmentUrl, setTicketAttachmentUrl] = useState('');

  // F66 ticket reply
  const [ticketReply, setTicketReply] = useState('');

  const creatorBanks = useMemo(
    () => (db && femaleUser ? db.bankAccounts.filter((b) => b.userId === femaleUser.id) : []),
    [db, femaleUser]
  );

  const creatorWithdrawals = useMemo(
    () => (db && femaleUser ? db.withdrawals.filter((w) => w.creatorId === femaleUser.id) : []),
    [db, femaleUser]
  );

  const creatorGifts = useMemo(
    () => (db && femaleUser ? db.giftTransactions.filter((g) => g.receiverId === femaleUser.id) : []),
    [db, femaleUser]
  );

  const creatorRatings = useMemo(
    () => (db && femaleUser ? db.ratings.filter((r) => r.creatorId === femaleUser.id && r.status !== 'Removed') : []),
    [db, femaleUser]
  );

  const creatorNotifs = useMemo(
    () => (db && femaleUser ? db.notifications.filter((n) => n.userId === femaleUser.id) : []),
    [db, femaleUser]
  );

  const creatorTickets = useMemo(
    () => (db && femaleUser ? db.tickets.filter((t) => t.userId === femaleUser.id) : []),
    [db, femaleUser]
  );

  if (!db) return null;
  if (!femaleUser) {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Creator Sign In" />
        <div className="p-6 flex-1 flex flex-col items-center justify-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#FCE5F4] text-[#F10082] flex items-center justify-center">
            <User size={28} />
          </div>
          <div>
            <h2 className="font-display font-extrabold text-xl text-[#250842]">Sign in required</h2>
            <p className="text-xs text-[#6B5082] mt-1">
              Please sign in with your Female Creator account to view your profile, earnings, and requests.
            </p>
          </div>
          <PrimaryButton onClick={() => switchPortal('onboarding', 'O04')}>
            Sign in as Female Creator
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F36 • Earning rates
  if (screenId === 'F36') {
    const rate = (id: string) => db.serviceRates.find((r) => r.id === id);
    const rows = [
      { label: 'Chat', val: `₹${rate('private_chat')?.femaleRupeesPerMin ?? 2}/min` },
      { label: 'Audio', val: `₹${rate('audio_call')?.femaleRupeesPerMin ?? 4}/min` },
      { label: 'Video', val: `₹${rate('video_call')?.femaleRupeesPerMin ?? 8}/min` },
      { label: 'Random video', val: `₹${rate('random_video')?.femaleRupeesPerMin ?? 8}/min` },
      { label: 'Live viewer', val: `₹${rate('live_viewing')?.femaleRupeesPerMin ?? 2}/min` },
      { label: 'Group participant', val: `₹${rate('group_participant')?.femaleRupeesPerMin ?? 2}/min`, highlight: true },
    ];
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Earning rates" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Current admin rates</h2>
            {rows.map((r) => (
              <KeyValueRow key={r.label} label={r.label} value={r.val} highlight={r.highlight} />
            ))}
            <p className="text-xs text-[#765C89] px-1">
              Rates are managed by JOD Admin ({db.commissionRules.femaleSharePct}% creator share). Updates apply to new sessions.
            </p>
          </div>
          <PrimaryButton onClick={goBack}>Got it</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F37 • Received gifts
  if (screenId === 'F37') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Received gifts" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050] mb-3">Your received gifts</h2>
            <div className="grid grid-cols-3 gap-3">
              {db.gifts.map((g) => {
                const count = creatorGifts.filter((tx) => tx.giftId === g.id || tx.giftName === g.name).length;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => navigate('F38')}
                    className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-3 flex flex-col items-center text-center hover:border-[#F10082] hover:shadow-[0_6px_18px_rgba(241,0,130,0.1)] transition cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FFE4F3] to-[#F3E8FF] border border-white shadow-xs flex items-center justify-center mb-2">
                      <GiftIcon icon={g.icon} className="w-5 h-5" />
                    </div>
                    <div className="font-display font-bold text-xs text-[#250842]">{g.name}</div>
                    <div className="text-xs font-semibold text-[#6B5082] tabular-nums mt-0.5">₹{g.creatorRupees}</div>
                    {count > 0 && (
                      <span className="mt-1 text-[10px] font-bold text-[#F10082] bg-[#FCE5F4] px-2 py-0.5 rounded-full">
                        {count} received
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <PrimaryButton onClick={() => navigate('F38')}>View gift history</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F38 • Gift earning history
  if (screenId === 'F38') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Gift earning history" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Gift transactions</h2>
            {creatorGifts.length === 0 ? (
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#6B5082]">
                No gifts received yet.
              </div>
            ) : (
              creatorGifts.map((tx) => (
                <CardRow
                  key={tx.id}
                  icon={<Gift className="w-4 h-4" />}
                  title={`${tx.giftName} from ${tx.senderName}`}
                  subtitle={`+₹${tx.creatorRupees} • ${tx.createdAt} • ${tx.context}`}
                  onClick={() => navigate('F34')}
                />
              ))
            )}
          </div>
          <PrimaryButton onClick={() => navigate('F34')}>View details</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F39 • Payout wallet
  if (screenId === 'F39') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Payout wallet" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Available payout balance</h2>
            <div className="jod-gradient rounded-3xl p-5 text-white shadow-md">
              <div className="text-xs font-medium text-white/85">Available balance</div>
              <div className="font-display font-extrabold text-3xl mt-1 tabular-nums">
                {formatInr(femaleUser.availableEarnings)}
              </div>
              <div className="text-xs text-white/85 mt-2">JOD wallet • Secure transactions</div>
            </div>
            <CardRow
              icon={<Wallet className="w-4 h-4" />}
              title="Pending settlement"
              subtitle={formatInr(femaleUser.pendingEarnings)}
              onClick={() => navigate('F34')}
            />
            <CardRow
              icon={<Check className="w-4 h-4" />}
              title="Total paid"
              subtitle={formatInr(femaleUser.totalPaid)}
              onClick={() => navigate('F45')}
            />
            <CardRow
              icon={<Shield className="w-4 h-4" />}
              title="Minimum withdrawal"
              subtitle="₹100 • ₹0 transfer fee"
              onClick={() => navigate('F40')}
            />
          </div>
          <div className="space-y-2.5">
            <PrimaryButton onClick={() => navigate('F42')}>Request withdrawal</PrimaryButton>
            <div className="grid grid-cols-2 gap-2.5">
              <OutlineButton onClick={() => navigate('F40')}>Bank / UPI</OutlineButton>
              <OutlineButton onClick={() => navigate('F45')}>History</OutlineButton>
            </div>
          </div>
        </div>
      </MobileShell>
    );
  }

  // F40 • Bank / UPI accounts
  if (screenId === 'F40') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Bank / UPI accounts" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your payout methods</h2>
            {creatorBanks.map((b) => (
              <React.Fragment key={b.id}>
                <CardRow
                  icon={<Wallet className="w-4 h-4" />}
                  title={`${b.bankName} ${b.accountNumberMasked}`}
                  subtitle={`${b.verified ? 'Verified' : 'Pending'}${b.isPrimary ? ' • Primary' : ''} • ${b.ifsc}`}
                  onClick={() => navigate('F42', { bankAccountId: b.id })}
                />
                {b.upiId && (
                  <CardRow
                    icon={<Check className="w-4 h-4" />}
                    title={b.upiId}
                    subtitle="Verified UPI"
                    onClick={() => navigate('F42', { bankAccountId: b.id })}
                  />
                )}
              </React.Fragment>
            ))}
            <CardRow
              icon={<Plus className="w-4 h-4" />}
              title="Add new account"
              subtitle="Available"
              onClick={() => navigate('F41')}
            />
          </div>
          <PrimaryButton onClick={() => navigate('F41')}>Add payout method</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F41 • Add payout method
  if (screenId === 'F41') {
    const handleSaveBank = async () => {
      if (!accountHolder.trim() || !accountNumber.trim() || !ifsc.trim()) {
        notify('Please fill Account holder, Account number, and IFSC.', 'error');
        return;
      }
      if (accountNumber.trim() !== confirmNumber.trim()) {
        notify('Account number and confirmation do not match.', 'error');
        return;
      }
      setBusy(true);
      try {
        await api('/api/payouts/accounts', {
          method: 'POST',
          body: JSON.stringify({
            accountHolder,
            bankName,
            accountNumber,
            ifsc,
            upiId,
          }),
        });
        notify('Bank / UPI payout method verified and saved.', 'success');
        setAccountNumber('');
        setConfirmNumber('');
        setIfsc('');
        setUpiId('');
        navigate('F40');
      } catch (err: any) {
        notify(err.message || 'Unable to save bank details', 'error');
      } finally {
        setBusy(false);
      }
    };

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Add payout method" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Set up bank details</h2>
            <FormInput
              label="Account holder"
              placeholder="Verified legal name"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
            />
            <SelectInput
              label="Bank name"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              options={['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank']}
            />
            <FormInput
              label="Account number"
              placeholder="Enter number"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
            />
            <FormInput
              label="Confirm number"
              placeholder="Re-enter number"
              value={confirmNumber}
              onChange={(e) => setConfirmNumber(e.target.value)}
            />
            <FormInput
              label="IFSC"
              placeholder="Enter IFSC (e.g. HDFC0001042)"
              value={ifsc}
              onChange={(e) => setIfsc(e.target.value.toUpperCase())}
            />
            <FormInput
              label="UPI ID"
              placeholder="Optional (e.g. ananya@upi)"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
            />
          </div>
          <PrimaryButton disabled={busy} onClick={handleSaveBank}>
            {busy ? 'Saving...' : 'Verify and save'}
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F42 • Withdrawal request
  if (screenId === 'F42') {
    const activeBank =
      creatorBanks.find((b) => b.id === (selectedBankId || params.bankAccountId)) || creatorBanks[0];
    const resolvedUpi = activeBank?.upiId || femaleUser.upiId || '';
    const effectiveMode: 'bank' | 'upi' =
      params.method === 'upi' && resolvedUpi && payoutMode === 'bank'
        ? 'upi'
        : payoutMode;
    const displayAmount = params.amountInr && withdrawAmount === '100' ? String(params.amountInr) : withdrawAmount;

    const handleReview = async () => {
      const amt = Number(displayAmount);
      if (!Number.isFinite(amt) || amt < 100) {
        notify('Minimum withdrawal amount is ₹100.', 'error');
        return;
      }
      if (amt > femaleUser.availableEarnings) {
        notify('Amount exceeds your available balance.', 'error');
        return;
      }
      let targetBank = activeBank;
      if (!targetBank) {
        if (!accountHolder.trim() || !accountNumber.trim() || !ifsc.trim()) {
          notify('Please fill Account holder, Account number, and IFSC to withdraw.', 'error');
          return;
        }
        if (accountNumber.trim().length < 9 || accountNumber.trim().length > 18) {
          notify('Please enter a valid 9–18 digit bank account number.', 'error');
          return;
        }
        if (accountNumber.trim() !== confirmNumber.trim()) {
          notify('Account number and confirmation do not match.', 'error');
          return;
        }
        setBusy(true);
        try {
          const res = await api<{ account: { id: string; accountNumberMasked: string; upiId?: string } }>('/api/payouts/accounts', {
            method: 'POST',
            body: JSON.stringify({
              accountHolder,
              bankName,
              accountNumber,
              ifsc,
              upiId: upiId || femaleUser.upiId || '',
            }),
          });
          targetBank = res.account as typeof activeBank;
          notify('Bank & UPI details saved for future withdrawals!', 'success');
        } catch (err: any) {
          notify(err?.message || 'Unable to save bank details', 'error');
          return;
        } finally {
          setBusy(false);
        }
      }
      const chosenUpi = targetBank.upiId || upiId || femaleUser.upiId || '';
      const chosenLabel =
        effectiveMode === 'upi' && chosenUpi
          ? `UPI (${chosenUpi})`
          : `${targetBank.bankName || 'Bank'} ${targetBank.accountNumberMasked}`;
      navigate('F43', {
        amountInr: amt,
        bankAccountId: targetBank.id,
        bankLabel: chosenLabel,
      });
    };

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Withdrawal request" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Withdraw your earnings</h2>
            <FormInput label="Available" value={formatInr(femaleUser.availableEarnings)} readOnly />
            <FormInput
              label="Amount (₹)"
              type="number"
              min={100}
              max={Math.floor(femaleUser.availableEarnings)}
              value={displayAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder="100"
            />
            {creatorBanks.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#301050]">Choose payout method</span>
                  <button
                    type="button"
                    onClick={() => navigate('F41')}
                    className="text-[11px] font-bold text-[#F10082] hover:underline cursor-pointer"
                  >
                    + Add new bank
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPayoutMode('bank')}
                    className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                      effectiveMode === 'bank'
                        ? 'bg-[#FFF3FA] border-[#F10082] shadow-xs'
                        : 'bg-white border-[#EED9F0]'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#250842]">Bank Account</div>
                    <div className="text-[11px] text-[#6B5082] truncate mt-0.5">
                      {activeBank?.bankName} {activeBank?.accountNumberMasked}
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={!resolvedUpi}
                    onClick={() => setPayoutMode('upi')}
                    className={`p-3 rounded-2xl border text-left transition ${
                      !resolvedUpi
                        ? 'bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed'
                        : effectiveMode === 'upi'
                          ? 'bg-[#FFF3FA] border-[#F10082] shadow-xs cursor-pointer'
                          : 'bg-white border-[#EED9F0] cursor-pointer'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#250842]">UPI ID</div>
                    <div className="text-[11px] text-[#6B5082] truncate mt-0.5">
                      {resolvedUpi || 'No UPI saved'}
                    </div>
                  </button>
                </div>
                <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-3 text-xs space-y-1">
                  <div className="font-bold text-[#7200D7]">Saved Payout Details (Auto-fetched)</div>
                  <div className="text-[#301050]">
                    <span className="font-semibold">Holder:</span> {activeBank?.accountHolder}
                  </div>
                  <div className="text-[#301050]">
                    <span className="font-semibold">Bank:</span> {activeBank?.bankName} ({activeBank?.accountNumberMasked}) • IFSC: {activeBank?.ifsc}
                  </div>
                  {resolvedUpi && (
                    <div className="text-[#301050]">
                      <span className="font-semibold">UPI ID:</span> {resolvedUpi}
                    </div>
                  )}
                </div>
                {creatorBanks.length > 1 && (
                  <select
                    value={activeBank?.id || ''}
                    onChange={(e) => setSelectedBankId(e.target.value)}
                    className="w-full bg-white border border-[#EED9F0] rounded-2xl px-4 py-3 text-sm text-[#301050]"
                  >
                    {creatorBanks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bankName} {b.accountNumberMasked}{b.upiId ? ` • ${b.upiId}` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : (
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-3.5 space-y-3">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#7200D7]">
                    Bank Account Details (Required for Withdrawal)
                  </div>
                  <p className="text-[11px] text-[#6B5082] mt-0.5">
                    Add your bank details once to receive payouts.
                  </p>
                </div>
                <FormInput
                  label="Account holder"
                  placeholder="Verified legal name"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                />
                <SelectInput
                  label="Bank name"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  options={['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank']}
                />
                <FormInput
                  label="Account number"
                  placeholder="9 to 18 digit account number"
                  inputMode="numeric"
                  maxLength={18}
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                />
                <FormInput
                  label="Confirm account number"
                  placeholder="Re-enter account number"
                  inputMode="numeric"
                  maxLength={18}
                  value={confirmNumber}
                  onChange={(e) => setConfirmNumber(e.target.value.replace(/\D/g, ''))}
                />
                <FormInput
                  label="IFSC code"
                  placeholder="e.g. HDFC0001042"
                  maxLength={11}
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                />
                <FormInput
                  label="UPI ID (Optional)"
                  placeholder="e.g. yourname@okaxis"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value.trim())}
                />
              </div>
            )}
            <FormInput label="Minimum" value="₹100" readOnly />
            <FormInput label="Transfer fee" value="₹0" readOnly />
          </div>
          <PrimaryButton disabled={busy} onClick={() => void handleReview()}>
            {busy ? 'Saving bank details...' : 'Review withdrawal'}
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F43 • Confirm withdrawal
  if (screenId === 'F43') {
    const amountInr = Number(params.amountInr || 5000);
    const bankLabel = params.bankLabel || creatorBanks[0]?.accountNumberMasked || '•••• 4821';
    const bankAccountId = params.bankAccountId || creatorBanks[0]?.id;
    const remaining = Math.max(0, femaleUser.availableEarnings - amountInr);

    const handleSubmit = async () => {
      setBusy(true);
      try {
        const res = await api('/api/payouts/withdraw', {
          method: 'POST',
          body: JSON.stringify({ amountInr, bankAccountId }),
        });
        notify(`Withdrawal ${res.withdrawal.code} submitted for admin review.`, 'success');
        navigate('F44', { withdrawalId: res.withdrawal.id, withdrawal: res.withdrawal });
      } catch (err: any) {
        notify(err.message || 'Unable to submit withdrawal', 'error');
      } finally {
        setBusy(false);
      }
    };

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Confirm withdrawal" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Review withdrawal</h2>
            <KeyValueRow label="Requested amount" value={formatInr(amountInr)} />
            <KeyValueRow label="Bank account" value={bankLabel} />
            <KeyValueRow label="Fee" value="₹0" />
            <KeyValueRow label="Net payout" value={formatInr(amountInr)} />
            <KeyValueRow label="Remaining" value={formatInr(remaining)} highlight />
          </div>
          <PrimaryButton disabled={busy} onClick={handleSubmit}>
            {busy ? 'Submitting...' : 'Submit request'}
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F44 • Withdrawal submitted
  if (screenId === 'F44') {
    const wd =
      db.withdrawals.find((w) => w.id === params.withdrawalId) ||
      params.withdrawal ||
      creatorWithdrawals[0];

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Withdrawal submitted" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Request submitted</h2>
            <StatusCircle variant="success" />
            <CardRow title="Amount" subtitle={formatInr(wd?.amountInr || 5000)} showChevron={false} />
            <CardRow title="Reference" subtitle={wd?.code || 'JOD-WD-1042'} showChevron={false} />
            <CardRow title="Status" subtitle={wd?.status || 'Under review'} showChevron={false} />
          </div>
          <PrimaryButton onClick={() => navigate('F46', { withdrawalId: wd?.id })}>
            Track withdrawal
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F45 • Withdrawal history
  if (screenId === 'F45') {
    const openWd = (wd: (typeof creatorWithdrawals)[number]) => {
      if (wd.status === 'Paid') navigate('F47', { withdrawalId: wd.id });
      else if (wd.status === 'Rejected') navigate('F48', { withdrawalId: wd.id });
      else navigate('F46', { withdrawalId: wd.id });
    };

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Withdrawal history" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Payout history</h2>
            {creatorWithdrawals.length === 0 ? (
              <div className="bg-white border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#765C89]">
                No withdrawals yet.
              </div>
            ) : (
              creatorWithdrawals.map((wd) => (
                <CardRow
                  key={wd.id}
                  icon={<Wallet className="w-4 h-4" />}
                  title={wd.code}
                  subtitle={`${formatInr(wd.amountInr)} • ${wd.status}`}
                  onClick={() => openWd(wd)}
                />
              ))
            )}
          </div>
          <PrimaryButton
            onClick={() => {
              if (creatorWithdrawals[0]) openWd(creatorWithdrawals[0]);
              else navigate('F42');
            }}
          >
            View details
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F46 • Withdrawal tracking
  if (screenId === 'F46') {
    const wd =
      db.withdrawals.find((w) => w.id === params.withdrawalId) ||
      creatorWithdrawals.find((w) => w.status === 'Under review' || w.status === 'Pending' || w.status === 'Approved') ||
      creatorWithdrawals[0];
    const isApproved = wd?.status === 'Approved' || wd?.status === 'Processing' || wd?.status === 'Paid';
    const isPaid = wd?.status === 'Paid';

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Withdrawal tracking" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">
              Withdrawal {wd?.code || 'JOD-WD-1042'}
            </h2>
            <KeyValueRow label="Submitted" value={wd?.requestedAt || '21 Dec'} />
            <KeyValueRow label="Review" value={isApproved ? 'Complete' : 'In progress'} />
            <KeyValueRow label="Approval" value={isApproved ? 'Approved' : 'Pending'} />
            <KeyValueRow label="Transfer" value={isPaid ? 'Paid' : wd?.status === 'Processing' ? 'Processing' : 'Pending'} />
            <KeyValueRow label="Amount" value={formatInr(wd?.amountInr || 5000)} highlight />
          </div>
          <PrimaryButton onClick={() => navigate('F64', { category: 'Payment or payout' })}>
            Need help?
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F47 • Withdrawal paid
  if (screenId === 'F47') {
    const wd =
      db.withdrawals.find((w) => w.id === params.withdrawalId) ||
      creatorWithdrawals.find((w) => w.status === 'Paid') ||
      creatorWithdrawals[0];

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Withdrawal paid" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Payout completed</h2>
            <StatusCircle variant="success" />
            <CardRow title="Amount" subtitle={formatInr(wd?.amountInr || 3500)} showChevron={false} />
            <CardRow title="Bank" subtitle={wd?.bankLabel || '•••• 4821'} showChevron={false} />
            <CardRow title="Transfer ID" subtitle={wd?.transferId || 'UTR-HDFC-2026-0998'} showChevron={false} />
            <CardRow title="Status" subtitle="Paid" showChevron={false} />
          </div>
          <PrimaryButton
            onClick={() =>
              notify(`Receipt verified: ${wd?.code || 'JOD-WD'} • UTR ${wd?.transferId || 'Paid'}`, 'success')
            }
          >
            View receipt
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F48 • Withdrawal rejected
  if (screenId === 'F48') {
    const wd =
      db.withdrawals.find((w) => w.id === params.withdrawalId) ||
      creatorWithdrawals.find((w) => w.status === 'Rejected') ||
      creatorWithdrawals[0];

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="earnings" />}>
        <MobileHeader title="Withdrawal rejected" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Payout needs attention</h2>
            <StatusCircle variant="danger" />
            <CardRow title="Amount" subtitle={formatInr(wd?.amountInr || 1000)} showChevron={false} />
            <CardRow
              title="Reason"
              subtitle={wd?.rejectionReason || 'Bank details mismatch'}
              showChevron={false}
            />
            <CardRow title="Balance" subtitle="Returned to available funds" showChevron={false} />
          </div>
          <PrimaryButton onClick={() => navigate('F40')}>Update bank details</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F49 • Female account
  if (screenId === 'F49') {
    const unreadNotifs =
      (db.notifications || []).filter((n) => n.userId === femaleUser.id && !n.read).length || 2;
    const avatarSrc = femaleUser.avatarUrl || femaleUser.photos?.[0] || '';
    const walletBal = femaleUser.availableEarnings ?? 0;
    const isVerified = femaleUser.verificationStatus === 'Approved';

    const menuItems: Array<{
      title: string;
      subtitle: string;
      icon: React.ReactNode;
      iconBg: string;
      badge?: React.ReactNode;
      onClick: () => void;
    }> = [
      {
        title: 'My Profile',
        subtitle: 'View and edit your profile details',
        icon: <User size={18} className="text-white fill-white/25" />,
        iconBg: 'from-[#FF1B8D] to-[#E6007A]',
        onClick: () => navigate('F51'),
      },
      {
        title: 'Verification',
        subtitle: 'ID & Profile Verification',
        icon: <ShieldCheck size={18} className="text-white" />,
        iconBg: 'from-[#10B981] to-[#059669]',
        badge: (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#16A34A] text-white text-[11px] font-bold shadow-sm">
            <Check size={11} strokeWidth={3} />
            <span>{isVerified ? 'Verified' : femaleUser.verificationStatus || 'Verified'}</span>
          </span>
        ),
        onClick: () => navigate('F52'),
      },
      {
        title: 'Earnings & Wallet',
        subtitle: 'View earnings, wallet and withdrawal',
        icon: <Wallet size={18} className="text-white" />,
        iconBg: 'from-[#9333EA] to-[#6B21A8]',
        badge: (
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F3E8FF] border border-[#E2C8FF] text-[#3B0764] text-[12px] font-extrabold tabular-nums">
            {formatInr(walletBal)}
          </span>
        ),
        onClick: () => navigate('F33'),
      },
      {
        title: 'My Live Rooms',
        subtitle: 'Manage your live sessions',
        icon: <Radio size={18} className="text-white" />,
        iconBg: 'from-[#FF0F7B] to-[#C8007A]',
        onClick: () => navigate('F16'),
      },
      {
        title: 'My Fans',
        subtitle: 'View your fans and top supporters',
        icon: <Users size={18} className="text-white" />,
        iconBg: 'from-[#A855F7] to-[#7200D7]',
        onClick: () => navigate('F19'),
      },
      {
        title: 'Call & Chat History',
        subtitle: 'View video, audio, chat & missed calls',
        icon: <Phone size={18} className="text-white" />,
        iconBg: 'from-[#EC4899] to-[#9B00D7]',
        onClick: () => navigate('F15'),
      },
      {
        title: 'Leaderboard',
        subtitle: 'Check your ranking and performance',
        icon: <Crown size={18} className="text-white fill-white/30" />,
        iconBg: 'from-[#FBBF24] to-[#F59E0B]',
        onClick: () => navigate('F23'),
      },
      {
        title: 'Settings',
        subtitle: 'App, privacy and notification settings',
        icon: <Settings size={18} className="text-white" />,
        iconBg: 'from-[#8B5CF6] to-[#6D28D9]',
        onClick: () => navigate('F58'),
      },
      {
        title: 'Help & Support',
        subtitle: 'Get help, contact support or raise a request',
        icon: <Headphones size={18} className="text-white" />,
        iconBg: 'from-[#F43F5E] to-[#E11D48]',
        onClick: () => navigate('F63'),
      },
    ];

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader
          brandMode="female"
          onlineStatus={femaleUser.availabilityStatus || 'Online'}
          unreadCount={unreadNotifs}
          onStatusClick={() => navigate('F02')}
          onBellClick={() => navigate('F53')}
        />
        <div className="pb-6 space-y-3">
          {/* Curvy Full-Bleed Hero Profile Banner + Overlapping Stats Card */}
          <div>
            <div
              className="relative bg-gradient-to-br from-[#FF1482] via-[#C400A8] to-[#4A0096] px-4 pt-4 pb-10 text-white shadow-[0_16px_34px_rgba(196,0,168,0.32)] overflow-hidden"
              style={{ borderRadius: '0 0 34px 34px / 0 0 22px 22px' }}
            >
              <div className="jod-holo-sweep" />
              <div className="absolute -left-10 -top-10 w-36 h-36 rounded-full bg-white/15 blur-2xl pointer-events-none" />
              <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-[#38BDF8]/20 blur-2xl pointer-events-none" />
              <Crown
                size={52}
                className="absolute right-3 top-2 text-white/10 rotate-12 pointer-events-none"
              />
              <Heart
                size={44}
                className="absolute right-20 bottom-6 text-white/10 fill-white/10 -rotate-12 pointer-events-none"
              />

              <div className="relative flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <div className="w-[84px] h-[84px] rounded-full p-[3px] bg-white shadow-[0_8px_20px_rgba(0,0,0,0.22)]">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={femaleUser.displayName}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full rounded-full bg-[#FCE5F4] text-[#7200D7] font-display font-bold text-2xl flex items-center justify-center">
                        {(femaleUser.displayName || 'C')[0]}
                      </div>
                    )}
                  </div>
                  <div className="absolute -bottom-1 -right-0.5 w-7 h-7 rounded-full bg-gradient-to-br from-[#FFD84D] to-[#F59E0B] border-2 border-white flex items-center justify-center shadow-md">
                    <Crown size={13} className="text-white fill-white" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h1 className="font-display font-extrabold text-[22px] leading-tight text-white truncate">
                          {femaleUser.displayName}
                        </h1>
                        <BadgeCheck size={18} className="text-white fill-[#FF1E8A] shrink-0" />
                      </div>

                      <div className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FF1B8D] to-[#D6009A] border border-white/30 text-[11px] font-bold shadow-sm">
                        <Video size={11} className="text-white fill-white" />
                        <span>Live Host</span>
                      </div>

                      <div className="text-[11.5px] text-white/90 font-medium mt-1 tracking-wide">
                        ID: JOD482736
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate('F02')}
                        className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#16A34A] text-white text-[11px] font-bold shadow-sm cursor-pointer"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#86EFAC] animate-pulse" />
                        <span>{femaleUser.availabilityStatus || 'Online'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate('F50')}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/45 backdrop-blur-sm text-white text-[11.5px] font-bold shadow-sm active:scale-[0.97] transition cursor-pointer mt-2"
                    >
                      <Pencil size={12} />
                      <span>Edit Profile</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Column Floating Stats Card */}
            {(() => {
              const followerCount = (db.users || []).filter(
                (u) => u.role === 'male' && (u.favourites || []).includes(femaleUser.id)
              ).length;
              const sessionsCount = (db.sessions || []).filter((s) => s.femaleId === femaleUser.id).length;
              const giftsCount = (db.giftTransactions || []).filter((g) => g.receiverId === femaleUser.id).length;
              return (
                <div className="relative z-10 -mt-6 mx-3.5 rounded-[20px] bg-white/95 border border-[#F0DCF5] shadow-[0_10px_24px_rgba(114,0,215,0.12)] py-3 px-2 grid grid-cols-4 divide-x divide-[#F1E2F6]">
                  <div className="flex flex-col items-center text-center px-1">
                    <Video size={17} className="text-[#9333EA] fill-[#9333EA] mb-1" />
                    <div className="font-display font-extrabold text-[15px] leading-tight text-[#1E0836] tabular-nums">
                      {followerCount}
                    </div>
                    <div className="text-[10.5px] font-medium text-[#6B5082]">Followers</div>
                  </div>
                  <div className="flex flex-col items-center text-center px-1">
                    <Users size={17} className="text-[#7C3AED] fill-[#7C3AED] mb-1" />
                    <div className="font-display font-extrabold text-[15px] leading-tight text-[#1E0836] tabular-nums">
                      {sessionsCount}
                    </div>
                    <div className="text-[10.5px] font-medium text-[#6B5082]">Sessions</div>
                  </div>
                  <div className="flex flex-col items-center text-center px-1">
                    <Heart size={17} className="text-[#FF1E8A] fill-[#FF1E8A] mb-1" />
                    <div className="font-display font-extrabold text-[15px] leading-tight text-[#1E0836] tabular-nums">
                      {giftsCount}
                    </div>
                    <div className="text-[10.5px] font-medium text-[#6B5082]">Gifts</div>
                  </div>
                  <div className="flex flex-col items-center text-center px-1">
                    <Star size={17} className="text-[#F59E0B] fill-[#F59E0B] mb-1" />
                    <div className="font-display font-extrabold text-[15px] leading-tight text-[#1E0836] tabular-nums">
                      {(femaleUser.rating ?? 0).toFixed(1)}
                    </div>
                    <div className="text-[10.5px] font-medium text-[#6B5082]">Rating</div>
                  </div>
                </div>
              );
            })()}
            {/* Payout Duration Note Card */}
            <div className="mx-3.5 mt-3 rounded-[18px] bg-white/95 border border-[#EFE0F5] px-3.5 py-3 text-[#1E0836] shadow-[0_6px_16px_rgba(48,16,80,0.05)]">
              <div className="inline-block px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#7200D7] text-white text-[11px] font-extrabold mb-2 shadow-xs">
                Note:
              </div>
              <div className="flex items-center justify-between gap-3">
                <ul className="space-y-1 text-[11.5px] leading-snug text-[#4A2B66]">
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F10082] shrink-0" />
                    <span>
                      <strong className="font-bold text-[#1E0836]">Under 30 sec</strong> → no payout
                    </span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F10082] shrink-0" />
                    <span>
                      <strong className="font-bold text-[#1E0836]">30 sec – 1 min 20 sec</strong> →{' '}
                      <span className="text-[#F10082] font-bold">half-minute pay</span>
                    </span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F10082] shrink-0" />
                    <span>
                      <strong className="font-bold text-[#1E0836]">Above 1 min 20 sec</strong> →{' '}
                      <span className="text-[#7200D7] font-bold">full payout</span> as usual
                    </span>
                  </li>
                </ul>
                <div className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-[#FF0F80] to-[#7200D7] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(241,0,130,0.22)] shrink-0">
                  <AlarmClock className="w-6 h-6" />
                </div>
              </div>
            </div>
          </div>

          {/* Glossy Menu List */}
          <div className="px-3.5 space-y-2">
            {menuItems.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={item.onClick}
                className="w-full rounded-[18px] bg-white/95 hover:bg-white border border-[#EFE0F5] px-3 py-2.5 shadow-[0_6px_16px_rgba(48,16,80,0.05)] flex items-center justify-between gap-2.5 text-left active:scale-[0.99] transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-[13px] bg-gradient-to-br ${item.iconBg} flex items-center justify-center shadow-[0_4px_10px_rgba(114,0,215,0.18)] shrink-0`}
                  >
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[14px] leading-tight text-[#1E0836] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#6B5082] truncate mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.badge}
                  <ChevronRight size={17} className="text-[#4B2B66]" />
                </div>
              </button>
            ))}
          </div>

          {/* Logout Button */}
          <div className="px-3.5">
            <button
              type="button"
              onClick={() => navigate('F69')}
              className="w-full py-3 rounded-[18px] bg-gradient-to-r from-[#FFE5F1] via-[#FFD8EC] to-[#FFE5F1] border border-[#F7B9DA] text-[#C81E68] font-display font-bold text-[15px] shadow-[0_6px_14px_rgba(241,0,130,0.1)] hover:brightness-95 active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut size={17} className="text-[#C81E68]" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </MobileShell>
    );
  }

  // F50 • Female profile editor
  if (screenId === 'F50') {
    const handleSave = async () => {
      setBusy(true);
      try {
        await api('/api/users/profile', {
          method: 'PATCH',
          body: JSON.stringify({
            displayName: editName.trim() || femaleUser.displayName,
            bio: editBio.trim(),
            languages: normalizeLanguageList(editLanguages, 0),
            interests: editInterests
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            city: editCity.trim() || femaleUser.city,
            latitude: editLat,
            longitude: editLng,
            locationLabel: editLocationLabel,
          }),
        });
        notify('Public creator profile updated.', 'success');
        navigate('F51');
      } catch (err: any) {
        notify(err.message || 'Unable to update profile', 'error');
      } finally {
        setBusy(false);
      }
    };

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Female profile editor" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Edit your public profile</h2>
            <FormInput label="Display name" value={editName} onChange={(e) => setEditName(e.target.value)} />
            <div>
              <span className="block text-xs font-bold text-[#301050] mb-1.5">Photos</span>
              <CardRow title="Manage photos" subtitle={`${femaleUser.photos.length || 1} uploaded`} onClick={() => navigate('F57')} />
            </div>
            <FormInput label="Bio" value={editBio} onChange={(e) => setEditBio(e.target.value)} />
            <LanguagePickerGrid
              selected={editLanguages}
              onChange={setEditLanguages}
              maxSelect={0}
              title="Languages you prefer (select multiple)"
              subtitle="Stream, talk & chat with users in these languages"
            />
            <FormInput label="Interests" value={editInterests} onChange={(e) => setEditInterests(e.target.value)} />
            <CityAutocompleteInput
              label="City"
              value={editCity}
              onChangeText={setEditCity}
              onSelectLocation={(loc) => {
                setEditCity(loc.city);
                setEditLat(loc.latitude);
                setEditLng(loc.longitude);
                setEditLocationLabel(loc.label);
              }}
            />
          </div>
          <PrimaryButton disabled={busy} onClick={handleSave}>
            {busy ? 'Saving...' : 'Save changes'}
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F51 • My profile preview
  if (screenId === 'F51') {
    const chatRate = db.serviceRates.find((r) => r.id === 'private_chat')?.maleCoinsPerMin ?? 5;
    const audioRate = db.serviceRates.find((r) => r.id === 'audio_call')?.maleCoinsPerMin ?? 10;
    const videoRate = db.serviceRates.find((r) => r.id === 'video_call')?.maleCoinsPerMin ?? 20;
    const previewPhoto = femaleUser.avatarUrl || femaleUser.photos?.[0] || '';

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader
          title="My profile preview"
          rightSlot={
            <button
              type="button"
              onClick={() => navigate('F57')}
              className="px-3 py-1.5 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer"
            >
              Photos
            </button>
          }
        />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">
              {femaleUser.displayName}, {femaleUser.age}
            </h2>
            <div className="relative rounded-3xl overflow-hidden border border-[#EED9F0] aspect-[4/3] bg-gradient-to-br from-[#FF0F80] via-[#9B00D7] to-[#301050]">
              {previewPhoto ? (
                <img
                  src={previewPhoto}
                  alt={femaleUser.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white gap-2">
                  <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center font-display font-extrabold text-3xl">
                    {(femaleUser.displayName || 'C')[0]}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('F57')}
                    className="px-4 py-1.5 rounded-full bg-white text-[#7200D7] text-xs font-extrabold shadow cursor-pointer"
                  >
                    Choose profile avatar
                  </button>
                </div>
              )}
              <div className="absolute top-3 left-3 flex items-center gap-2">
                {femaleUser.verificationStatus === 'Approved' && (
                  <span className="px-3 py-1 rounded-full bg-white/95 text-[#301050] text-xs font-bold shadow">
                    Verified
                  </span>
                )}
                {femaleUser.isAiAvatarActive && <SparkleBadge label="AI-generated" />}
              </div>
            </div>
            <div className="text-sm font-bold text-[#301050]">
              {femaleUser.verificationStatus === 'Approved' ? 'Verified' : femaleUser.verificationStatus} •{' '}
              {femaleUser.availabilityStatus}
            </div>
            <p className="text-sm text-[#765C89]">{femaleUser.bio || 'Your public creator profile'}</p>
            <KeyValueRow label="Chat" value={`${chatRate} coins/min`} />
            <KeyValueRow label="Audio" value={`${audioRate} coins/min`} />
            <KeyValueRow label="Video" value={`${videoRate} coins/min`} />
          </div>
          <PrimaryButton onClick={() => navigate('F50')}>Edit profile</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F52 • My received ratings
  if (screenId === 'F52') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="My received ratings" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your ratings & feedback</h2>
            <CardRow
              icon={<Star className="w-4 h-4 fill-amber-400 text-amber-500" />}
              title="Average rating"
              subtitle={`${femaleUser.rating.toFixed(1)} / 5`}
              showChevron={false}
            />
            {creatorRatings.map((r) => (
              <CardRow
                key={r.id}
                icon={r.authorName[0]}
                title={r.authorName}
                subtitle={`${r.stars} stars • ${r.comment}`}
                onClick={() => navigate('F61', { interactionRef: r.code })}
              />
            ))}
          </div>
          <PrimaryButton onClick={() => navigate('F61')}>Report abusive feedback</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F53 • Notifications
  if (screenId === 'F53') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader
          title="Notifications"
          rightSlot={
            <button
              type="button"
              onClick={() => navigate('F54')}
              className="text-xs font-bold text-[#F10082] cursor-pointer"
            >
              Settings
            </button>
          }
        />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your notifications</h2>
            {creatorNotifs.length === 0 ? (
              <div className="bg-white border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#765C89]">
                You are all caught up.
              </div>
            ) : (
              creatorNotifs.map((n) => {
                const nAny = n as typeof n & { createdAtMs?: number; conversationId?: string; liveId?: string };
                const timeText = formatNotificationTime(nAny, db?.liveStreams || []);
                return (
                  <CardRow
                    key={n.id}
                    icon={<Bell className="w-4 h-4" />}
                    title={n.title}
                    subtitle={`${timeText} • ${n.body}`}
                    badge={!n.read ? 'New' : undefined}
                    onClick={() =>
                      n.targetScreen &&
                      navigate(n.targetScreen, {
                        ...(nAny.conversationId ? { conversationId: nAny.conversationId } : {}),
                        ...(nAny.liveId ? { liveId: nAny.liveId } : {}),
                      })
                    }
                  />
                );
              })
            )}
          </div>
          <PrimaryButton
            onClick={async () => {
              await api('/api/notifications/mark-read', { method: 'POST' });
              notify('All notifications marked as read.', 'success');
            }}
          >
            Mark all read
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F54 • Notification settings
  if (screenId === 'F54') {
    const items = [
      { key: 'newChats', label: 'New chats' },
      { key: 'incomingCalls', label: 'Incoming calls' },
      { key: 'liveInvitations', label: 'Live invitations' },
      { key: 'giftsEarnings', label: 'Gifts & earnings' },
      { key: 'promotions', label: 'Promotions' },
    ] as const;

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Notification settings" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Manage alerts</h2>
            {items.map((it) => (
              <CardRow
                key={it.key}
                icon={<Check className="w-4 h-4" />}
                title={it.label}
                subtitle={notifSettings[it.key] ? 'On' : 'Off'}
                showChevron={false}
                rightSlot={
                  <ToggleSwitch
                    checked={notifSettings[it.key]}
                    onChange={(v) => setNotifSettings((prev) => ({ ...prev, [it.key]: v }))}
                  />
                }
              />
            ))}
          </div>
          <PrimaryButton
            onClick={async () => {
              await api('/api/users/notification-settings', {
                method: 'PATCH',
                body: JSON.stringify(notifSettings),
              });
              notify('Notification preferences saved.', 'success');
              goBack();
            }}
          >
            Save preferences
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F55 • AI avatar studio
  if (screenId === 'F55') {
    const enabledStyles = db.aiAvatarStyles.filter((s) => s.enabled);
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="AI avatar studio" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#301050] mb-3">Create your AI avatar</h2>
            <div className="grid grid-cols-2 gap-3">
              {enabledStyles.map((st) => {
                const active = selectedAiStyle === st.name;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedAiStyle(st.name)}
                    className={`jod-gloss-card rounded-3xl overflow-hidden border text-left transition cursor-pointer ${
                      active
                        ? 'border-[#F10082] ring-2 ring-[#FCE5F4] shadow-[0_8px_20px_rgba(241,0,130,0.14)]'
                        : 'border-[#EED9F0] hover:border-[#D7B6EF]'
                    }`}
                  >
                    <img src={st.previewUrl} alt={st.name} className="w-full h-32 object-cover" />
                    <div className="p-2.5 text-center">
                      <div className="font-display font-bold text-xs text-[#250842]">{st.name}</div>
                      <div className="text-[11px] font-semibold text-[#6B5082]">{active ? 'Selected' : 'Select'}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <PrimaryButton
            onClick={async () => {
              const res = await api('/api/users/ai-avatar', {
                method: 'POST',
                body: JSON.stringify({ styleName: selectedAiStyle, apply: false }),
              });
              navigate('F56', { style: res.style, avatarUrl: res.avatarUrl });
            }}
          >
            Generate avatar
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F56 • AI avatar preview
  if (screenId === 'F56') {
    const styleObj =
      db.aiAvatarStyles.find((s) => s.name === (params.style || selectedAiStyle)) || db.aiAvatarStyles[0];
    const previewUrl = params.avatarUrl || styleObj?.previewUrl || femaleUser.avatarUrl;

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="AI avatar preview" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Preview avatar</h2>
            <div className="relative rounded-3xl overflow-hidden border border-[#EED9F0] aspect-[4/3]">
              <img src={previewUrl} alt="AI Avatar Preview" className="w-full h-full object-cover" />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-white/95 text-[#301050] text-xs font-bold shadow">
                  Verified
                </span>
                <SparkleBadge label="AI-generated" />
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#301050]">
              <Sparkles className="w-4 h-4 text-[#F10082]" />
              AI-generated image • Label visible
            </div>
            <KeyValueRow label="Style" value={styleObj?.name || 'Natural portrait'} />
            <KeyValueRow label="Usage" value="Optional profile image" />
          </div>
          <PrimaryButton
            onClick={async () => {
              await api('/api/users/ai-avatar', {
                method: 'POST',
                body: JSON.stringify({ styleName: styleObj?.name, apply: true }),
              });
              notify('AI-generated avatar applied with mandatory label.', 'success');
              navigate('F49');
            }}
          >
            Use avatar
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F57 • Choose profile avatar
  if (screenId === 'F57') {
    const currentAvatar = localPhotos[0] || femaleUser.avatarUrl || FEMALE_AVATAR_PRESETS[0].url;
    const saveFemaleAvatar = async (url: string, msg: string) => {
      setLocalPhotos([url]);
      await api('/api/users/profile', {
        method: 'PATCH',
        portalOverride: 'female',
        body: JSON.stringify({ photos: [url], avatarUrl: url }),
      });
      notify(msg, 'success');
    };

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Profile picture" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <label className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3 flex items-center justify-between cursor-pointer hover:border-[#F10082] transition">
              <div className="flex items-center gap-3">
                {currentAvatar ? (
                  <img
                    src={currentAvatar}
                    alt="Profile"
                    className="w-11 h-11 rounded-xl object-cover border border-[#EED9F0]"
                  />
                ) : null}
                <div>
                  <div className="text-xs font-bold text-[#301050]">Upload your own profile image</div>
                  <div className="text-[11px] text-[#6B5082]">Or select an AI-generated avatar below</div>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#9B00D7] text-white text-[11px] font-bold shrink-0">
                Upload
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  try {
                    setBusy(true);
                    notify('Uploading profile image...', 'info');
                    const url = await uploadMedia(file, 'avatars', 'female');
                    await saveFemaleAvatar(url, 'Profile image uploaded!');
                  } catch (err: any) {
                    notify(err?.message || 'Unable to upload image', 'error');
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
            <div className="jod-gloss-card border border-[#EED9F0] rounded-3xl p-4">
              <AvatarPickerGrid
                role="female"
                selectedUrl={currentAvatar}
                onSelect={(url) => void saveFemaleAvatar(url, 'Creator avatar updated!')}
                title="Or choose an AI avatar"
                subtitle="Select one of our AI-generated avatars visible to users and admin"
              />
            </div>
          </div>
          <PrimaryButton
            disabled={busy}
            onClick={async () => {
              await api('/api/users/profile', {
                method: 'PATCH',
                portalOverride: 'female',
                body: JSON.stringify({ photos: [currentAvatar], avatarUrl: currentAvatar }),
              });
              notify('Profile photos saved.', 'success');
              goBack();
            }}
          >
            {busy ? 'Saving...' : 'Save photos'}
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F58 • Privacy settings
  if (screenId === 'F58') {
    const items = [
      { key: 'onlineVisibility', label: 'Online visibility' },
      { key: 'randomRequests', label: 'Random requests' },
      { key: 'profileDiscovery', label: 'Profile discovery' },
      { key: 'readReceipts', label: 'Read receipts' },
      { key: 'showGeneralLocation', label: 'Show general location' },
    ] as const;

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Privacy settings" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Your privacy</h2>
            {items.map((it) => (
              <CardRow
                key={it.key}
                icon={<Check className="w-4 h-4" />}
                title={it.label}
                subtitle={privacy[it.key] ? 'On' : 'Off'}
                showChevron={false}
                rightSlot={
                  <ToggleSwitch
                    checked={privacy[it.key]}
                    onChange={(v) => setPrivacy((prev) => ({ ...prev, [it.key]: v }))}
                  />
                }
              />
            ))}
            <CardRow
              icon={<Shield className="w-4 h-4" />}
              title="Blocked users"
              subtitle={`${femaleUser.blockedUserIds.length} blocked`}
              onClick={() => navigate('F60')}
            />
          </div>
          <PrimaryButton
            onClick={async () => {
              await api('/api/users/privacy', { method: 'PATCH', body: JSON.stringify(privacy) });
              notify('Privacy settings saved.', 'success');
              goBack();
            }}
          >
            Save settings
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F59 • Block confirmation
  if (screenId === 'F59') {
    const targetJodId = params.targetJodId || 'JOD-M1088';
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Block confirmation" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Block this user?</h2>
            <StatusCircle variant="danger" />
            <CardRow title="They cannot contact you again." showChevron={false} />
            <CardRow title="You can unblock later in settings." showChevron={false} />
          </div>
          <PrimaryButton
            onClick={async () => {
              await api('/api/users/block', { method: 'POST', body: JSON.stringify({ targetJodId }) });
              notify(`${targetJodId} blocked.`, 'info');
              navigate('F60');
            }}
          >
            Confirm block
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F60 • Blocked users
  if (screenId === 'F60') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Blocked users" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Blocked profiles</h2>
            {femaleUser.blockedUserIds.length === 0 ? (
              <div className="bg-white border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#765C89]">
                No blocked profiles.
              </div>
            ) : (
              femaleUser.blockedUserIds.map((jid) => (
                <CardRow
                  key={jid}
                  icon={<UserCheck className="w-4 h-4" />}
                  title={jid}
                  subtitle="Blocked"
                  showChevron={false}
                  rightSlot={
                    <button
                      type="button"
                      onClick={async () => {
                        await api('/api/users/unblock', {
                          method: 'POST',
                          body: JSON.stringify({ targetJodId: jid }),
                        });
                        notify(`${jid} unblocked.`, 'success');
                      }}
                      className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
                    >
                      Unblock
                    </button>
                  }
                />
              ))
            )}
          </div>
          <PrimaryButton onClick={() => navigate('F58')}>Manage blocked users</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F61 • Report user
  if (screenId === 'F61') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Report user" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Report a problem</h2>
            <SelectInput
              label="Reason"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              options={[
                'Harassment or abusive language',
                'Abusive rating feedback',
                'Inappropriate behavior in call',
                'Spam or scam attempt',
              ]}
            />
            <FormInput
              label="Description"
              placeholder="Explain what happened"
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
            />
            <FormInput
              label="Evidence"
              placeholder="Optional attachment note"
              value={reportEvidence}
              onChange={(e) => setReportEvidence(e.target.value)}
            />
            <FormInput
              label="Reference"
              placeholder="Interaction ID"
              value={reportRef}
              onChange={(e) => setReportRef(e.target.value)}
            />
          </div>
          <PrimaryButton
            onClick={async () => {
              const res = await api('/api/reports', {
                method: 'POST',
                body: JSON.stringify({
                  targetId: params.targetId || db.users.find((u) => u.role === 'male')?.id || '',
                  reason: reportReason,
                  description: reportDesc || reportReason,
                  evidence: reportEvidence,
                  interactionRef: reportRef,
                }),
              });
              notify(`Report ${res.report.code} submitted to safety moderators.`, 'success');
              navigate('F62', { report: res.report });
            }}
          >
            Submit report
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F62 • Report submitted
  if (screenId === 'F62') {
    const rp = params.report || db.reports[0];
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Report submitted" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Report received</h2>
            <StatusCircle variant="success" />
            <CardRow title="Case" subtitle={rp?.code || 'JOD-RP-1042'} showChevron={false} />
            <CardRow title="Status" subtitle={rp?.status || 'Under review'} showChevron={false} />
            <CardRow
              title="You can block the user immediately."
              onClick={() => navigate('F59', { targetJodId: 'JOD-M1042' })}
            />
          </div>
          <PrimaryButton onClick={() => navigate('F63')}>View support</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F63 • Help & support
  if (screenId === 'F63') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader
          title="Help & support"
          rightSlot={
            <button
              type="button"
              onClick={() => navigate('F65')}
              className="text-xs font-bold text-[#F10082] cursor-pointer"
            >
              My tickets
            </button>
          }
        />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <h2 className="font-display font-bold text-xl text-[#301050]">How can we help?</h2>
            <CardRow
              icon={<Check className="w-4 h-4" />}
              title="Contact support"
              subtitle="Create ticket (Free)"
              onClick={() => navigate('F64')}
            />
            <div className="jod-gloss-card border border-[#EED9F0] rounded-3xl p-4 space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#7200D7]">
                Tell us the issue
              </div>
              <SelectInput
                label="Category"
                value={ticketCat}
                onChange={(e) => setTicketCat(e.target.value)}
                options={['Payment or payout', 'Account & verification', 'Calls & chats', 'Safety & privacy']}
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
          </div>
          <PrimaryButton
            disabled={busy}
            onClick={async () => {
              if (!ticketSubject.trim()) {
                notify('Please enter a ticket subject.', 'error');
                return;
              }
              const res = await api('/api/tickets', {
                method: 'POST',
                body: JSON.stringify({
                  category: ticketCat,
                  subject: ticketSubject,
                  description: ticketDesc || ticketSubject,
                  attachmentUrl: ticketAttachmentUrl || undefined,
                }),
              });
              setTicketSubject('');
              setTicketDesc('');
              setTicketAttachmentUrl('');
              notify(`Free support ticket ${res.ticket.code} created.`, 'success');
              navigate('F66', { ticketId: res.ticket.id });
            }}
          >
            Create ticket
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F64 • Create support ticket
  if (screenId === 'F64') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Create support ticket" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Tell us the issue</h2>
            <SelectInput
              label="Category"
              value={ticketCat}
              onChange={(e) => setTicketCat(e.target.value)}
              options={['Payment or payout', 'Account & verification', 'Calls & chats', 'Safety & privacy']}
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
            <div>
              <span className="block text-xs font-bold text-[#301050] mb-1.5">Attachment (optional)</span>
              <label className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3 flex items-center justify-between cursor-pointer hover:border-[#F10082] transition">
                <span className="text-xs text-[#6B5082]">
                  {ticketAttachmentUrl ? 'Attachment uploaded ✓' : 'Upload screenshot / file'}
                </span>
                <span className="text-xs font-bold text-[#F10082]">Choose file</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      setBusy(true);
                      notify('Uploading attachment...', 'info');
                      const url = await uploadMedia(file, 'chat', 'female');
                      setTicketAttachmentUrl(url);
                      notify('Attachment uploaded!', 'success');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to upload attachment', 'error');
                    } finally {
                      setBusy(false);
                    }
                  }}
                />
              </label>
            </div>
          </div>
          <PrimaryButton
            disabled={busy}
            onClick={async () => {
              if (!ticketSubject.trim()) {
                notify('Please enter a ticket subject.', 'error');
                return;
              }
              const res = await api('/api/tickets', {
                method: 'POST',
                body: JSON.stringify({
                  category: ticketCat,
                  subject: ticketSubject,
                  description: ticketDesc || ticketSubject,
                  attachmentUrl: ticketAttachmentUrl || undefined,
                }),
              });
              setTicketSubject('');
              setTicketDesc('');
              setTicketAttachmentUrl('');
              notify(`Free support ticket ${res.ticket.code} created.`, 'success');
              navigate('F66', { ticketId: res.ticket.id });
            }}
          >
            Submit ticket
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F65 • Support tickets
  if (screenId === 'F65') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Support tickets" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">My support tickets</h2>
            {creatorTickets.length === 0 ? (
              <div className="bg-white border border-[#EED9F0] rounded-2xl p-6 text-center text-sm text-[#765C89]">
                No support tickets yet.
              </div>
            ) : (
              creatorTickets.map((t) => (
                <CardRow
                  key={t.id}
                  icon={<MessageCircle className="w-4 h-4" />}
                  title={t.code}
                  subtitle={`${t.subject} • ${t.status}`}
                  onClick={() => navigate('F66', { ticketId: t.id })}
                />
              ))
            )}
          </div>
          <PrimaryButton onClick={() => navigate('F64')}>New ticket</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F66 • Ticket detail — STRICT SECTION 7.1 CORRECTION: FREE SUPPORT CHAT (NO rate label, NO paid notice, NO call buttons)
  if (screenId === 'F66') {
    const ticket =
      db.tickets.find((t) => t.id === params.ticketId) || creatorTickets[0] || db.tickets[0];

    const sendSupportMsg = async () => {
      if (!ticket || !ticketReply.trim()) return;
      try {
        await api(`/api/tickets/${ticket.id}/reply`, {
          method: 'POST',
          body: JSON.stringify({ text: ticketReply }),
        });
        setTicketReply('');
      } catch (err: any) {
        notify(err.message || 'Unable to send message', 'error');
      }
    };

    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Ticket detail" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-lg text-[#301050]">
              Support • {ticket?.code || 'JOD-ST-1042'}
            </h2>
            <div className="bg-white border border-[#EED9F0] rounded-2xl px-4 py-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FCE5F4] text-[#7200D7] font-bold flex items-center justify-center">
                S
              </div>
              <div>
                <div className="font-bold text-sm text-[#301050]">JOD Support Team</div>
                <div className="text-xs text-[#117349] font-semibold">
                  Free support • {ticket?.status || 'Under review'}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {(ticket?.messages || []).map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.senderRole === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      m.senderRole === 'user'
                        ? 'bg-[#FCE5F4] text-[#301050]'
                        : 'bg-white border border-[#EED9F0] text-[#301050]'
                    }`}
                  >
                    <p>{m.text}</p>
                    <div className="text-[10px] text-[#765C89] mt-1">{m.createdAt}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={ticketReply}
              onChange={(e) => setTicketReply(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void sendSupportMsg()}
              placeholder="Type a message..."
              className="flex-1 bg-white border border-[#EED9F0] rounded-2xl px-4 py-3 text-sm text-[#301050] focus:outline-none focus:border-[#F10082]"
            />
            <button
              type="button"
              onClick={() => void sendSupportMsg()}
              className="w-12 h-12 rounded-2xl jod-gradient text-white flex items-center justify-center shadow cursor-pointer shrink-0"
              aria-label="Send support message"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </MobileShell>
    );
  }

  // F67 • Legal & guidelines
  if (screenId === 'F67') {
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Legal & guidelines" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Policies and guidelines</h2>
            {db.policies.map((p) => (
              <CardRow
                key={p.id}
                icon={<Check className="w-4 h-4" />}
                title={p.title}
                subtitle={p.subtitle}
                onClick={() => setActivePolicy(p)}
              />
            ))}
          </div>
          <PrimaryButton onClick={goBack}>Done</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F68 • Delete account
  if (screenId === 'F68') {
    const hasUnsettled = femaleUser.availableEarnings > 0 || femaleUser.pendingEarnings > 0;
    return (
      <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
        <MobileHeader title="Delete account" />
        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-xl text-[#301050]">Delete your account?</h2>
            <StatusCircle variant="danger" />
            <CardRow title="Review loss of access and data." showChevron={false} />
            <CardRow
              title="Unsettled funds"
              subtitle={
                hasUnsettled
                  ? `${formatInr(femaleUser.availableEarnings + femaleUser.pendingEarnings)} must be settled before deletion`
                  : 'No unsettled balance'
              }
              showChevron={false}
            />
            <CardRow title="This action requires confirmation." showChevron={false} />
          </div>
          <PrimaryButton
            onClick={async () => {
              const res = await api('/api/users/delete-request', { method: 'POST' });
              if (res.unsettled) {
                notify('Deletion request logged as Blocked until unsettled earnings are withdrawn.', 'info');
              } else {
                notify('Deletion request submitted for admin review.', 'success');
              }
              navigate('F49');
            }}
          >
            Request deletion
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // F69 • Sign out
  return (
    <MobileShell bottomNav={<FemaleBottomNav active="account" />}>
      <MobileHeader title="Sign out" />
      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <h2 className="font-display font-bold text-xl text-[#301050]">Sign out of JOD?</h2>
          <StatusCircle variant="success" />
          <CardRow title="Your account remains active." showChevron={false} />
          <CardRow title="You can log in again at any time." showChevron={false} />
          <CardRow title="Delete account" subtitle="Request permanent removal" onClick={() => navigate('F68')} />
        </div>
        <PrimaryButton
          onClick={() => {
            setPortalAuth('female', null, null);
            notify('Signed out of Female Creator App.', 'info');
            navigate('O01');
          }}
        >
          Sign out
        </PrimaryButton>
      </div>
    </MobileShell>
  );
};
