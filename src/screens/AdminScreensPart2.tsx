import React, { useEffect, useState } from 'react';
import {
  FileBarChart,
  Gift,
  MessageCircle,
  Phone,
  Radio,
  Sparkles,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import { formatDuration, formatInr, useJod } from '../client/JodContext';
import {
  ADMIN_PERMISSION_SECTIONS,
  AdminDataTable,
  AdminLayout,
  FormInput,
  OutlineButton,
  PrimaryButton,
  SelectInput,
  StatusText,
  WeeklyBarChart,
} from '../components/ui';
import type { RolePermissionRow, UserAccount } from '../shared/types';

const FINANCE_LINKS = [
  { label: 'Earnings', screen: 'A40' },
  { label: 'Ledger', screen: 'A41' },
  { label: 'Withdrawals', screen: 'A43' },
  { label: 'Paid history', screen: 'A46' },
  { label: 'Revenue', screen: 'A47' },
  { label: 'Payments', screen: 'A48' },
  { label: 'Refunds', screen: 'A50' },
  { label: 'Coin ledger', screen: 'A51' },
];

const SAFETY_LINKS = [
  { label: 'Ratings', screen: 'A52' },
  { label: 'AI styles', screen: 'A54' },
  { label: 'AI review', screen: 'A55' },
  { label: 'AI settings', screen: 'A56' },
  { label: 'Complaints', screen: 'A57' },
  { label: 'Support', screen: 'A59' },
  { label: 'Blocked matrix', screen: 'A75' },
];

const MARKETING_LINKS = [
  { label: 'Banners', screen: 'A61' },
  { label: 'Create banner', screen: 'A62' },
  { label: 'Notifications', screen: 'A63' },
  { label: 'Compose', screen: 'A64' },
];

const SETTINGS_LINKS = [
  { label: 'Staff', screen: 'A66' },
  { label: 'Permissions', screen: 'A68' },
  { label: 'Audit log', screen: 'A69' },
  { label: 'App settings', screen: 'A70' },
  { label: 'Policies', screen: 'A71' },
  { label: 'Security', screen: 'A72' },
];

export const AdminScreensPart2: React.FC = () => {
  const { db, screenId, params, navigate, api, notify, downloadCsv, updateDb, uploadMedia } = useJod();

  // A51 • Wallet Management & Coin Ledger
  const todayIso = new Date().toISOString().slice(0, 10);
  const monthStartIso = `${todayIso.slice(0, 8)}01`;
  const [adjUserId, setAdjUserId] = useState('');
  const [adjDelta, setAdjDelta] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [reportPeriod, setReportPeriod] = useState<'Today' | 'Yesterday' | 'This Week' | 'This Month' | 'This Year' | 'Custom'>('This Month');
  const [customFromDate, setCustomFromDate] = useState(monthStartIso);
  const [customToDate, setCustomToDate] = useState(todayIso);
  const [allUsersTab, setAllUsersTab] = useState<'all' | 'today'>('all');
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const [walletFilter, setWalletFilter] = useState<'all' | 'today' | 'recharged' | 'spent'>('all');
  const [viewingLedgerId, setViewingLedgerId] = useState<string | null>(null);
  const [revDayIdx, setRevDayIdx] = useState<number>(5);
  const [reviewingWithdrawalId, setReviewingWithdrawalId] = useState<string | null>(null);

  // A44 withdrawal decision note
  const [wdNote, setWdNote] = useState('');

  // A45 payout confirmation
  const [utrInput, setUtrInput] = useState('');
  const [paidDate, setPaidDate] = useState('21 Dec 2026');

  // A54 add AI style
  const [showStyleForm, setShowStyleForm] = useState(false);
  const [newStyleName, setNewStyleName] = useState('');

  // A56 AI settings
  const [aiProvider, setAiProvider] = useState('Configured API');
  const [aiLimit, setAiLimit] = useState('3');
  const [aiCost, setAiCost] = useState('Free');
  const [aiLabelReq, setAiLabelReq] = useState('Yes');
  const [aiFilter, setAiFilter] = useState('Enabled');
  const [aiStatus, setAiStatus] = useState<'Enabled' | 'Disabled'>('Enabled');

  // A58 complaint note
  const [compNote, setCompNote] = useState('');
  const [viewingReportId, setViewingReportId] = useState<string | null>(null);
  const [contactMsg, setContactMsg] = useState('');

  // A60 support reply
  const [supportReply, setSupportReply] = useState('');

  // A62 banner form
  const [bnId, setBnId] = useState<string | undefined>(undefined);
  const [bnTitle, setBnTitle] = useState('Free talk time');
  const [bnAudience, setBnAudience] = useState('Male');
  const [bnPlacement, setBnPlacement] = useState('Home');
  const [bnAction, setBnAction] = useState('Free talk time');
  const [bnStart, setBnStart] = useState('21 Dec');
  const [bnExpiry, setBnExpiry] = useState('31 Dec');
  const [bnStatus, setBnStatus] = useState<'Active' | 'Pending' | 'Inactive'>('Active');
  const [bnImage, setBnImage] = useState<string>('');

  // A64 compose notification
  const [ncTitle, setNcTitle] = useState('');
  const [ncMsg, setNcMsg] = useState('');
  const [ncAud, setNcAud] = useState('Male');
  const [ncChannel, setNcChannel] = useState<'Push' | 'In-app' | 'Push + in-app'>('Push + in-app');
  const [ncRedirect, setNcRedirect] = useState('Rewards');
  const [ncSchedule, setNcSchedule] = useState('Send now');
  const [ncCustomDate, setNcCustomDate] = useState(todayIso);
  const [ncCustomTime, setNcCustomTime] = useState('12:00');
  const [ncCustomText, setNcCustomText] = useState('');

  // A66-A69 staff management
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffMobile, setStaffMobile] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffOtp, setStaffOtp] = useState('');
  const [staffOtpSent, setStaffOtpSent] = useState(false);
  const [sendingStaffOtp, setSendingStaffOtp] = useState(false);
  const [staffRole, setStaffRole] = useState<string>('Staff Manager');
  const [customDesignation, setCustomDesignation] = useState('');
  const [staffShift, setStaffShift] = useState('09:00 AM – 06:00 PM');
  const [staffPages, setStaffPages] = useState<string[]>(['All Users', 'Male Profiles', 'Female Profiles']);
  const [openPermSections, setOpenPermSections] = useState<Record<string, boolean>>({
    'User Management': true,
    'Service Management': false,
    'Finance Management': false,
    'Platform Management': false,
  });
  const [viewingStaffId, setViewingStaffId] = useState<string | null>(null);
  const [draftStaffPages, setDraftStaffPages] = useState<string[]>([]);
  const [savingStaffPerms, setSavingStaffPerms] = useState(false);
  const [selectedPermStaffId, setSelectedPermStaffId] = useState<string>('');
  const [staffLogTab, setStaffLogTab] = useState<'attendance' | 'logs'>('attendance');
  const [attendanceMap, setAttendanceMap] = useState<
    Record<string, { shift: string; checkIn: string; checkOut: string; status: 'Present' | 'On Shift' | 'Half Day' | 'On Leave' }>
  >({});
  const [salaryMap, setSalaryMap] = useState<
    Record<string, { base: number; bonus: number; deduction: number; mode: string; status: 'Paid' | 'Pending'; paidDate: string }>
  >({});
  const [editingSalaryId, setEditingSalaryId] = useState<string | null>(null);
  const [salaryMonth, setSalaryMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [settlementDateInput, setSettlementDateInput] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [settlementDay, setSettlementDay] = useState<string>(() => String(db?.payrollSettlementDay || 1));

  // A68 permissions
  const [permRows, setPermRows] = useState<RolePermissionRow[]>([]);

  // A70 app settings
  const [appName, setAppName] = useState('JOD');
  const [minAge, setMinAge] = useState('18');
  const [supportEmail, setSupportEmail] = useState('support@jod.example');
  const [maintenance, setMaintenance] = useState('Off');
  const [minVersion, setMinVersion] = useState('1.0.0');
  const [femaleVerReq, setFemaleVerReq] = useState('Required');

  // A71 policy edit
  const [editingPolicyId, setEditingPolicyId] = useState<string | null>(null);
  const [editingPolicyText, setEditingPolicyText] = useState('');

  // A72 security settings
  const [secOtp, setSecOtp] = useState('Enabled');
  const [secDup, setSecDup] = useState('Enabled');
  const [secTimeout, setSecTimeout] = useState('30');
  const [secRateLimit, setSecRateLimit] = useState('Enabled');
  const [secBackups, setSecBackups] = useState('Enabled');

  useEffect(() => {
    if (db) {
      setAiProvider(db.aiSettings.provider);
      setAiLimit(String(db.aiSettings.dailyLimit));
      setAiCost(db.aiSettings.cost);
      setAiLabelReq(db.aiSettings.labelRequired ? 'Yes' : 'No');
      setAiFilter(db.aiSettings.contentFilter ? 'Enabled' : 'Disabled');
      setAiStatus(db.aiSettings.status);

      setPermRows(db.rolePermissions);

      setAppName(db.appSettings.appName);
      setMinAge(String(db.appSettings.minAge));
      setSupportEmail(db.appSettings.supportEmail);
      setMaintenance(db.appSettings.maintenanceMode ? 'On' : 'Off');
      setMinVersion(db.appSettings.minimumVersion);
      setFemaleVerReq(db.appSettings.femaleVerificationRequired ? 'Required' : 'Optional');

      setSecOtp(db.securitySettings.otpVerification ? 'Enabled' : 'Disabled');
      setSecDup(db.securitySettings.duplicateDetection ? 'Enabled' : 'Disabled');
      setSecTimeout(String(db.securitySettings.adminTimeoutMin));
      setSecRateLimit(db.securitySettings.apiRateLimit ? 'Enabled' : 'Disabled');
      setSecBackups(db.securitySettings.backupsEnabled ? 'Enabled' : 'Disabled');
    }
  }, [db, screenId]);

  if (!db) return null;

  const femaleUsers = db.users.filter((u) => u.role === 'female');
  const adminUsers = db.users.filter((u) => u.role === 'admin');

  // A40 • Female earning dashboard
  if (screenId === 'A40') {
    const avail = femaleUsers.reduce((s, u) => s + u.availableEarnings, 0);
    const today = femaleUsers.reduce((s, u) => s + u.todayEarnings, 0);
    const pending = femaleUsers.reduce((s, u) => s + u.pendingEarnings, 0);
    const paid = femaleUsers.reduce((s, u) => s + u.totalPaid, 0);
    const sumSvc = (svc: string) =>
      db.earningLedger.filter((e) => e.service === svc).reduce((s, e) => s + e.amountInr, 0);

    const kpis = [
      { label: 'Available balance', value: formatInr(avail), icon: Users },
      { label: 'Today', value: formatInr(today), icon: Wallet },
      { label: 'Pending', value: formatInr(pending), icon: Radio },
      { label: 'Paid', value: formatInr(paid), icon: Wallet },
      { label: 'Chat', value: formatInr(sumSvc('Chat')), icon: Gift },
      { label: 'Audio', value: formatInr(sumSvc('Audio')), icon: Wallet },
      { label: 'Video', value: formatInr(sumSvc('Video')), icon: Phone },
      { label: 'Gifts & rooms', value: formatInr(sumSvc('Gift') + sumSvc('Group') + sumSvc('Live')), icon: Wallet },
    ];

    return (
      <AdminLayout
        section="Finance"
        title="Female earning dashboard"
        subtitle="Monitor all creator earning liabilities"
        subLinks={[
          { label: 'Earnings', screen: 'A40' },
          { label: 'Ledger', screen: 'A41' },
        ]}
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="bg-white border border-[#EED9F0] rounded-2xl p-4">
                <Icon className="w-4 h-4 text-[#F10082] mb-2" />
                <div className="text-xs text-[#765C89]">{k.label}</div>
                <div className="font-display font-extrabold text-2xl text-[#301050] mt-1 tabular-nums">
                  {k.value}
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5">
            <h2 className="font-display font-bold text-base text-[#301050] mb-2">
              Activity trend • Last 7 days
            </h2>
            <WeeklyBarChart labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} height={150} />
          </div>
          <div className="lg:col-span-4 jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5">
            <h2 className="font-display font-bold text-base text-[#301050] mb-3">Recent activity</h2>
            <div className="space-y-3">
              {db.earningLedger.slice(0, 4).map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => navigate('A42', { entryId: e.id })}
                  className="w-full text-left flex items-start gap-3 p-2 rounded-xl hover:bg-[#FFF5FC] cursor-pointer"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F10082] mt-1.5 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-[#301050]">
                      {e.creatorName} • {e.service}
                    </div>
                    <div className="text-xs text-[#765C89]">
                      {e.settlementStatus} • {formatInr(e.amountInr)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A41 • Female earning ledger
  if (screenId === 'A41') {
    return (
      <AdminLayout
        section="Finance"
        title="Female earning ledger"
        subtitle="Transaction-level earning and settlement status"
        subLinks={[
          { label: 'Earnings', screen: 'A40' },
          { label: 'Ledger', screen: 'A41' },
        ]}
        primaryAction={{ label: 'Export ledger', onClick: () => void downloadCsv('earnings') }}
      >
        <AdminDataTable
          rows={db.earningLedger}
          statusExtractor={(e) => e.settlementStatus}
          columns={[
            { key: 'code', label: 'Entry', render: (e) => <span className="font-semibold">{e.code}</span> },
            { key: 'creator', label: 'Creator', render: (e) => e.creatorName },
            { key: 'svc', label: 'Service', render: (e) => e.service },
            { key: 'amt', label: 'Amount', render: (e) => formatInr(e.amountInr) },
            { key: 'status', label: 'Settlement', render: (e) => <StatusText status={e.settlementStatus} /> },
            { key: 'date', label: 'Date', render: (e) => e.createdAt },
            {
              key: 'action',
              label: 'Action',
              render: (e) => (
                <button
                  type="button"
                  onClick={() => navigate('A42', { entryId: e.id })}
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

  // A42 • Earning transaction detail
  if (screenId === 'A42') {
    const entry = db.earningLedger.find((e) => e.id === params.entryId) || db.earningLedger[0];
    const cards = [
      { label: 'Entry', val: entry.code },
      { label: 'Creator', val: entry.creatorName },
      { label: 'Source', val: entry.service },
      { label: 'Paid time', val: entry.billableMinutes ? `${entry.billableMinutes} min` : 'Instant gift' },
      { label: 'Rate', val: entry.rateLabel },
      { label: 'Earning', val: formatInr(entry.amountInr) },
      { label: 'Status', val: entry.settlementStatus },
      { label: 'Session', val: entry.sessionCode || 'N/A' },
    ];

    return (
      <AdminLayout
        section="Finance"
        title="Earning transaction detail"
        subtitle="Audit a creator earning entry"
        subLinks={[
          { label: 'Earnings', screen: 'A40' },
          { label: 'Ledger', screen: 'A41' },
        ]}
        primaryAction={{ label: 'View session', onClick: () => navigate('A23') }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89]">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => navigate('A23')} className="px-7">
              View session
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A41')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const getWithdrawalBankDetails = (wd: typeof db.withdrawals[number]) => {
    const creator = db.users.find((u) => u.id === wd.creatorId) ?? null;
    const bank =
      db.bankAccounts.find((b) => b.userId === wd.creatorId && b.isPrimary) ||
      db.bankAccounts.find((b) => b.userId === wd.creatorId) ||
      null;
    return {
      creator,
      bank,
      accountHolder: wd.accountHolder || bank?.accountHolder || creator?.name || wd.creatorName,
      bankName: wd.bankName || bank?.bankName || 'Primary Bank',
      accountNumber: wd.accountNumber || creator?.bankAccountNumber || bank?.accountNumberMasked || wd.bankLabel,
      ifsc: wd.ifsc || bank?.ifsc || '—',
      upiId: wd.upiId || bank?.upiId || creator?.upiId || '—',
      panNumber: wd.panNumber || creator?.panNumber || '—',
    };
  };

  // A43 • Withdrawal queue
  if (screenId === 'A43') {
    const WITHDRAWAL_LINKS = [
      { label: 'Withdrawals', screen: 'A43' },
      { label: 'Paid history', screen: 'A46' },
    ];
    const reviewingWd = reviewingWithdrawalId
      ? db.withdrawals.find((w) => w.id === reviewingWithdrawalId) ?? null
      : null;
    const reviewingDetails = reviewingWd ? getWithdrawalBankDetails(reviewingWd) : null;
    const reviewingCreator = reviewingDetails?.creator ?? null;

    return (
      <AdminLayout
        section="Finance"
        title="Withdrawal queue"
        subtitle="Manage creator withdrawal requests and view bank payout details"
        subLinks={WITHDRAWAL_LINKS}
      >
        <AdminDataTable
          rows={db.withdrawals}
          statusExtractor={(w) => w.status}
          columns={[
            { key: 'code', label: 'Request', render: (w) => <span className="font-semibold">{w.code}</span> },
            { key: 'creator', label: 'Creator', render: (w) => <span className="font-bold text-[#250842]">{w.creatorName}</span> },
            { key: 'amt', label: 'Amount', render: (w) => <span className="font-bold tabular-nums">{formatInr(w.amountInr)}</span> },
            {
              key: 'bank',
              label: 'Bank Details',
              render: (w) => {
                const bd = getWithdrawalBankDetails(w);
                return (
                  <div className="text-[11px] leading-snug">
                    <div className="font-bold text-[#250842]">{bd.accountHolder}</div>
                    <div className="text-[#6B5082]">
                      A/C: <span className="font-semibold text-[#301050]">{bd.accountNumber}</span> • IFSC: {bd.ifsc}
                    </div>
                    {bd.upiId !== '—' && <div className="text-[#7200D7] font-semibold">UPI: {bd.upiId}</div>}
                  </div>
                );
              },
            },
            { key: 'req', label: 'Requested Time', render: (w) => w.requestedAt },
            {
              key: 'action',
              label: 'Actions',
              render: (w) => (
                <button
                  type="button"
                  onClick={() => setReviewingWithdrawalId(w.id)}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  Review
                </button>
              ),
            },
          ]}
        />

        {reviewingWd && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setReviewingWithdrawalId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div>
                  <h3 className="text-base font-extrabold leading-tight">{reviewingWd.code}</h3>
                  <p className="text-xs text-white/85">
                    {reviewingWd.creatorName} • Requested {reviewingWd.requestedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewingWithdrawalId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Request ID</div>
                  <div className="text-[#250842] font-bold mt-0.5">{reviewingWd.code}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Status</div>
                  <div className="mt-0.5"><StatusText status={reviewingWd.status} /></div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Creator</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {reviewingWd.creatorName} {reviewingCreator ? `(${reviewingCreator.jodId})` : ''}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold">Withdrawal Amount</div>
                  <div className="text-[#250842] text-sm font-extrabold mt-0.5 tabular-nums">
                    {formatInr(reviewingWd.amountInr)}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Requested Time</div>
                  <div className="text-[#250842] font-bold mt-0.5">{reviewingWd.requestedAt}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Creator Available Balance</div>
                  <div className="text-[#250842] font-bold mt-0.5 tabular-nums">
                    {formatInr(reviewingCreator?.availableEarnings || 0)}
                  </div>
                </div>

                <div className="col-span-2 pt-1">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7200D7]">
                    Bank &amp; Payout Details (For Transfer)
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Account Holder</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {reviewingDetails?.accountHolder || reviewingWd.creatorName}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Bank Name</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {reviewingDetails?.bankName || reviewingWd.bankLabel}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Account Number</div>
                  <div className="text-[#250842] font-bold mt-0.5 break-all">
                    {reviewingDetails?.accountNumber || reviewingWd.bankLabel}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">IFSC Code</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {reviewingDetails?.ifsc || '—'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">UPI ID</div>
                  <div className="text-[#250842] font-bold mt-0.5 break-all">
                    {reviewingDetails?.upiId || '—'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">PAN Number &amp; Bank Status</div>
                  <div className="text-[#250842] font-bold mt-0.5 flex items-center gap-2">
                    <span>{reviewingDetails?.panNumber || '—'}</span>
                    <StatusText status={reviewingWd.bankVerified ? 'Verified' : 'Pending'} />
                  </div>
                </div>
                {reviewingWd.transferId && (
                  <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Transfer ID (UTR) &amp; Paid Date</div>
                    <div className="text-[#250842] font-bold mt-0.5">
                      {reviewingWd.transferId} {reviewingWd.paidAt ? `• Paid on ${reviewingWd.paidAt}` : ''}
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const wid = reviewingWd.id;
                    const target = reviewingWd.status === 'Approved' ? 'A45' : 'A44';
                    setReviewingWithdrawalId(null);
                    navigate(target, { withdrawalId: wid });
                  }}
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                >
                  {reviewingWd.status === 'Approved' ? 'Confirm Paid (UTR)' : 'Approve / Reject'}
                </button>
                <button
                  type="button"
                  onClick={() => setReviewingWithdrawalId(null)}
                  className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminLayout>
    );
  }

  // A44 • Withdrawal review
  if (screenId === 'A44') {
    const wd =
      db.withdrawals.find((w) => w.id === params.withdrawalId) ||
      db.withdrawals.find((w) => w.status === 'Under review' || w.status === 'Pending') ||
      db.withdrawals[0];
    const creator = db.users.find((u) => u.id === wd.creatorId);

    const handleDecision = async (decision: 'Approved' | 'Rejected') => {
      try {
        await api(`/api/admin/withdrawals/${wd.id}/review`, {
          method: 'POST',
          body: JSON.stringify({ decision, note: wdNote }),
        });
        setWdNote('');
        if (decision === 'Approved') {
          notify(`Withdrawal ${wd.code} approved. Proceed to enter UTR.`, 'success');
          navigate('A45', { withdrawalId: wd.id });
        } else {
          notify(`Withdrawal ${wd.code} rejected and funds returned to ${wd.creatorName}.`, 'info');
          navigate('A43');
        }
      } catch (err: any) {
        notify(err.message || 'Unable to process withdrawal', 'error');
      }
    };

    const bd = getWithdrawalBankDetails(wd);
    const cards = [
      { label: 'Request', val: wd.code },
      { label: 'Creator', val: wd.creatorName },
      { label: 'Amount', val: formatInr(wd.amountInr) },
      { label: 'Available balance', val: formatInr(creator?.availableEarnings || 0) },
      { label: 'Account Holder', val: bd.accountHolder },
      { label: 'Bank Name', val: bd.bankName },
      { label: 'Account Number', val: bd.accountNumber },
      { label: 'IFSC Code', val: bd.ifsc },
      { label: 'UPI ID', val: bd.upiId },
      { label: 'PAN Number', val: bd.panNumber },
      { label: 'Identity', val: creator?.verificationStatus === 'Approved' ? 'Verified' : 'Pending' },
      {
        label: 'Risk check',
        val: wd.bankVerified && creator?.verificationStatus === 'Approved' ? 'Passed (Verified)' : 'Review Bank / KYC',
      },
    ];

    return (
      <AdminLayout
        section="Finance"
        title="Withdrawal review"
        subtitle="Review account and available settled earnings"
        subLinks={[
          { label: 'Withdrawals', screen: 'A43' },
          { label: 'Paid history', screen: 'A46' },
        ]}
        primaryAction={{ label: 'Approve payout', onClick: () => void handleDecision('Approved') }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89]">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
            <div className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
              <label className="block">
                <span className="text-xs text-[#765C89] block mb-1">Decision note</span>
                <input
                  type="text"
                  value={wdNote}
                  onChange={(e) => setWdNote(e.target.value)}
                  placeholder="Enter note (or rejection reason)"
                  className="w-full bg-white border border-[#EED9F0] rounded-xl px-3 py-2 text-sm"
                />
              </label>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void handleDecision('Approved')} className="px-7">
              Approve
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => void handleDecision('Rejected')} className="px-7">
              Reject (Return funds)
            </OutlineButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A43')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A45 • Payout confirmation
  if (screenId === 'A45') {
    const wd =
      db.withdrawals.find((w) => w.id === params.withdrawalId) ||
      db.withdrawals.find((w) => w.status === 'Approved') ||
      db.withdrawals[0];

    const confirmPaid = async () => {
      const utr = utrInput.trim() || `UTR-HDFC-${Date.now().toString().slice(-6)}`;
      try {
        await api(`/api/admin/withdrawals/${wd.id}/confirm-paid`, {
          method: 'POST',
          body: JSON.stringify({ transferId: utr, paidDate }),
        });
        setUtrInput('');
        notify(`Payout ${wd.code} marked Paid (${utr}). Creator notified.`, 'success');
        navigate('A46');
      } catch (err: any) {
        notify(err.message || 'Unable to confirm payout', 'error');
      }
    };

    return (
      <AdminLayout
        section="Finance"
        title="Payout confirmation"
        subtitle="Record successful transfer and notify creator"
        subLinks={[
          { label: 'Withdrawals', screen: 'A43' },
          { label: 'Paid history', screen: 'A46' },
        ]}
        primaryAction={{ label: 'Confirm payment', onClick: () => void confirmPaid() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {(() => {
              const bd = getWithdrawalBankDetails(wd);
              return (
                <>
                  <FormInput label="Request ID" value={wd.code} readOnly />
                  <FormInput label="Amount" value={formatInr(wd.amountInr)} readOnly />
                  <FormInput label="Account Holder / Payee" value={bd.accountHolder} readOnly />
                  <FormInput label="Bank Name" value={bd.bankName} readOnly />
                  <FormInput label="Account Number" value={bd.accountNumber} readOnly />
                  <FormInput label="IFSC Code" value={bd.ifsc} readOnly />
                  <FormInput label="UPI ID" value={bd.upiId} readOnly />
                </>
              );
            })()}
            <FormInput
              label="Transaction ID (UTR)"
              placeholder="Enter UTR (e.g. UTR-HDFC-2026-1042)"
              value={utrInput}
              onChange={(e) => setUtrInput(e.target.value)}
            />
            <FormInput label="Proof" value="Bank transfer receipt attached" readOnly />
            <FormInput label="Payment date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void confirmPaid()} className="px-7">
              Confirm payment
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A43')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A46 • Paid payout history
  if (screenId === 'A46') {
    return (
      <AdminLayout
        section="Finance"
        title="Paid payout history"
        subtitle="Track completed and failed transfers"
        subLinks={[
          { label: 'Withdrawals', screen: 'A43' },
          { label: 'Paid history', screen: 'A46' },
        ]}
        primaryAction={{ label: 'Export payouts', onClick: () => void downloadCsv('withdrawals') }}
      >
        <AdminDataTable
          rows={db.withdrawals}
          statusExtractor={(w) => w.status}
          columns={[
            { key: 'code', label: 'Request', render: (w) => <span className="font-semibold">{w.code}</span> },
            { key: 'creator', label: 'Creator', render: (w) => w.creatorName },
            { key: 'amt', label: 'Amount', render: (w) => formatInr(w.amountInr) },
            { key: 'utr', label: 'Transfer ID', render: (w) => w.transferId || 'Pending UTR' },
            { key: 'paid', label: 'Paid date', render: (w) => w.paidAt || '—' },
            { key: 'status', label: 'Status', render: (w) => <StatusText status={w.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (w) => (
                <button
                  type="button"
                  onClick={() => navigate('A44', { withdrawalId: w.id })}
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

  // A47 • Revenue dashboard
  if (screenId === 'A47') {
    const collections = db.payments
      .filter((p) => p.status === 'Success')
      .reduce((s, p) => s + p.amountInr, 0);
    const grossShare = Math.round(collections * (db.commissionRules.platformGrossSharePct / 100));
    const creatorAlloc = Math.round(collections * (db.commissionRules.femaleSharePct / 100));
    const refundsTotal = db.refunds
      .filter((r) => r.status === 'Approved')
      .reduce((s, r) => s + r.amountInr, 0);

    const audioEarnings = db.sessions
      .filter((s) => s.serviceType === 'audio_call')
      .reduce((sum, s) => sum + s.femaleEarningsInr, 0);
    const videoEarnings = db.sessions
      .filter((s) => s.serviceType === 'video_call')
      .reduce((sum, s) => sum + s.femaleEarningsInr, 0);
    const chatEarnings = db.sessions
      .filter((s) => s.serviceType.includes('chat'))
      .reduce((sum, s) => sum + s.femaleEarningsInr, 0);
    const randomEarnings = db.sessions
      .filter((s) => s.serviceType.startsWith('random_'))
      .reduce((sum, s) => sum + s.femaleEarningsInr, 0) ||
      db.requests
        .filter((r) => r.isRandom)
        .reduce((sum, r) => sum + r.femaleRupeesPerMin * 3, 0);
    const liveEarnings = db.liveStreams.reduce(
      (sum, l) => sum + l.viewingEarningsInr + l.giftEarningsInr,
      0
    );
    const giftEarnings = db.giftTransactions.reduce((sum, g) => sum + g.creatorRupees, 0);
    const groupEarnings = db.groupRooms.reduce(
      (sum, g) => sum + Math.max(120, g.participants.length * 45),
      0
    );
    const totalAdminToday = Math.round(collections * 0.18);

    // 12 KPI cards (even count: 6 rows x 2 cols on mobile, 3 rows x 4 cols on desktop)
    const kpis = [
      { label: 'Recharge Collections', value: formatInr(collections), icon: Users },
      { label: 'Admin Share (60%)', value: formatInr(grossShare), icon: Wallet },
      { label: 'Creator Share (40%)', value: formatInr(creatorAlloc), icon: Radio },
      { label: 'Approved Refunds', value: formatInr(refundsTotal), icon: Wallet },
      { label: 'Audio Call Earnings', value: formatInr(audioEarnings), icon: Phone },
      { label: 'Video Call Earnings', value: formatInr(videoEarnings), icon: Radio },
      { label: 'Live Stream Earnings', value: formatInr(liveEarnings), icon: Radio },
      { label: 'Virtual Gift Earnings', value: formatInr(giftEarnings), icon: Gift },
      { label: 'Chat Earnings', value: formatInr(chatEarnings), icon: MessageCircle },
      { label: 'Group & Community Earnings', value: formatInr(groupEarnings), icon: Users },
      { label: 'Random Connect Earnings', value: formatInr(randomEarnings), icon: Phone },
      { label: "Today's Admin Earnings", value: formatInr(totalAdminToday), icon: Wallet },
    ];

    const REVENUE_NAV_LINKS = [
      { label: 'Revenue', screen: 'A47' },
      { label: 'Payments', screen: 'A48' },
      { label: 'Refunds', screen: 'A50' },
    ];

    const platformPct = db.commissionRules.platformGrossSharePct;
    const creatorPct = db.commissionRules.femaleSharePct;
    const adminDailyTrend = [
      { day: 'Mon', adminInr: Math.round(grossShare * 0.64), grossInr: Math.round(collections * 0.64), creatorInr: Math.round(creatorAlloc * 0.64), top: 'Video Calls' },
      { day: 'Tue', adminInr: Math.round(grossShare * 0.84), grossInr: Math.round(collections * 0.84), creatorInr: Math.round(creatorAlloc * 0.84), top: 'Live Streams' },
      { day: 'Wed', adminInr: Math.round(grossShare * 0.72), grossInr: Math.round(collections * 0.72), creatorInr: Math.round(creatorAlloc * 0.72), top: 'Audio Calls' },
      { day: 'Thu', adminInr: Math.round(grossShare * 0.96), grossInr: Math.round(collections * 0.96), creatorInr: Math.round(creatorAlloc * 0.96), top: 'Video Calls' },
      { day: 'Fri', adminInr: Math.round(grossShare * 0.89), grossInr: Math.round(collections * 0.89), creatorInr: Math.round(creatorAlloc * 0.89), top: 'Virtual Gifts' },
      { day: 'Sat', adminInr: grossShare, grossInr: collections, creatorInr: creatorAlloc, top: `Live & Video (${platformPct}/${creatorPct})` },
      { day: 'Sun', adminInr: Math.round(grossShare * 0.92), grossInr: Math.round(collections * 0.92), creatorInr: Math.round(creatorAlloc * 0.92), top: 'Group Rooms' },
    ];
    const maxAdminDay = Math.max(...adminDailyTrend.map((d) => d.adminInr), 1);
    const activeDay = adminDailyTrend[revDayIdx] || adminDailyTrend[5];

    return (
      <AdminLayout
        section="Finance"
        title="Revenue dashboard"
        subtitle="Reconcile actual revenue and allocation"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="bg-white border border-[#EED9F0] rounded-2xl p-4">
                <Icon className="w-4 h-4 text-[#F10082] mb-2" />
                <div className="text-xs text-[#765C89]">{k.label}</div>
                <div className="font-display font-extrabold text-2xl text-[#301050] mt-1 tabular-nums">
                  {k.value}
                </div>
              </div>
            );
          })}
        </div>

        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display font-bold text-base text-[#301050]">
                Admin Daily Earnings • Last 7 days
              </h2>
              <p className="text-xs text-[#6B5082]">Tap any day candle to view admin earnings breakdown</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold tabular-nums">
              {activeDay.day}: {formatInr(activeDay.adminInr)}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-6 pb-2">
            {adminDailyTrend.map((d, idx) => {
              const pct = Math.max(24, Math.round((d.adminInr / maxAdminDay) * 100));
              const isSel = idx === revDayIdx;
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setRevDayIdx(idx)}
                  className="flex flex-col items-center justify-end h-full group cursor-pointer focus:outline-none"
                >
                  <span
                    className={`text-[10px] font-bold mb-1 tabular-nums transition-colors ${
                      isSel ? 'text-[#F10082]' : 'text-[#6B5082] group-hover:text-[#250842]'
                    }`}
                  >
                    ₹{d.adminInr.toLocaleString('en-IN')}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end justify-center">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-xl rounded-b-md transition-all ${
                        isSel
                          ? 'bg-gradient-to-t from-[#7200D7] via-[#C800B0] to-[#FF0084] shadow-[0_6px_16px_rgba(255,0,132,0.38)] ring-2 ring-[#FF0084]/40'
                          : 'bg-gradient-to-t from-[#7200D7]/80 to-[#FF0084]/80 opacity-75 group-hover:opacity-100'
                      }`}
                    />
                  </div>
                  <span className={`text-[11px] mt-1.5 font-bold ${isSel ? 'text-[#7200D7]' : 'text-[#6B5082]'}`}>
                    {d.day}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 p-3.5 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <div className="text-[#6B5082] font-semibold">Admin Net ({activeDay.day})</div>
              <div className="text-[#250842] font-extrabold text-sm mt-0.5 tabular-nums">{formatInr(activeDay.adminInr)}</div>
            </div>
            <div>
              <div className="text-[#6B5082] font-semibold">Gross Collections</div>
              <div className="text-[#250842] font-bold text-sm mt-0.5 tabular-nums">{formatInr(activeDay.grossInr)}</div>
            </div>
            <div>
              <div className="text-[#6B5082] font-semibold">Creator Share (40%)</div>
              <div className="text-[#250842] font-bold text-sm mt-0.5 tabular-nums">{formatInr(activeDay.creatorInr)}</div>
            </div>
            <div>
              <div className="text-[#6B5082] font-semibold">Top Earning Source</div>
              <div className="text-[#7200D7] font-bold text-sm mt-0.5">{activeDay.top}</div>
            </div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A48 • Payment transactions
  if (screenId === 'A48') {
    return (
      <AdminLayout
        section="Finance"
        title="Payment transactions"
        subtitle="Review store and gateway collections"
        subLinks={[
          { label: 'Payments', screen: 'A48' },
          { label: 'Refunds', screen: 'A50' },
        ]}
      >
        <AdminDataTable
          rows={db.payments}
          statusExtractor={(p) => p.status}
          columns={[
            { key: 'code', label: 'Payment ID', render: (p) => <span className="font-semibold">{p.code}</span> },
            { key: 'user', label: 'User', render: (p) => p.userName },
            { key: 'pkg', label: 'Package', render: (p) => p.packageName },
            { key: 'amt', label: 'Amount', render: (p) => formatInr(p.amountInr) },
            { key: 'ref', label: 'Reference', render: (p) => p.reference },
            { key: 'status', label: 'Status', render: (p) => <StatusText status={p.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (p) => (
                <button
                  type="button"
                  onClick={() => navigate('A49', { paymentId: p.id })}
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

  // A49 • Payment detail
  if (screenId === 'A49') {
    const pay = db.payments.find((p) => p.id === params.paymentId) || db.payments[0];
    const cards = [
      { label: 'Payment', val: pay.code },
      { label: 'User', val: pay.userName },
      { label: 'Package', val: pay.packageName },
      { label: 'Amount', val: formatInr(pay.amountInr) },
      { label: 'Coins', val: String(pay.coinsCredited + pay.bonusCoins) },
      { label: 'Reference', val: pay.reference },
      { label: 'Status', val: pay.status },
      { label: 'Credit', val: pay.status === 'Success' ? 'Complete' : 'Not credited' },
    ];

    return (
      <AdminLayout
        section="Finance"
        title="Payment detail"
        subtitle="Inspect payment and coin credit"
        subLinks={[
          { label: 'Payments', screen: 'A48' },
          { label: 'Refunds', screen: 'A50' },
        ]}
        primaryAction={{ label: 'Review refund', onClick: () => navigate('A50') }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89]">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => navigate('A50')} className="px-7">
              Review refund
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A48')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A50 • Refund requests
  if (screenId === 'A50') {
    return (
      <AdminLayout
        section="Finance"
        title="Refund requests"
        subtitle="Review refunds and ledger reversals"
        subLinks={[
          { label: 'Payments', screen: 'A48' },
          { label: 'Refunds', screen: 'A50' },
        ]}
      >
        <AdminDataTable
          rows={db.refunds}
          statusExtractor={(r) => r.status}
          columns={[
            { key: 'code', label: 'Refund ID', render: (r) => <span className="font-semibold">{r.code}</span> },
            { key: 'user', label: 'User', render: (r) => r.userName },
            { key: 'pay', label: 'Payment', render: (r) => r.paymentCode },
            { key: 'amt', label: 'Amount', render: (r) => formatInr(r.amountInr) },
            { key: 'reason', label: 'Reason', render: (r) => r.reason },
            { key: 'status', label: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (r) => (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/api/admin/refunds/${r.id}`, {
                        method: 'POST',
                        body: JSON.stringify({ decision: 'Approved' }),
                      });
                      notify(`Refund ${r.code} approved.`, 'success');
                    }}
                    className="px-2.5 py-1 rounded-full bg-emerald-100 text-[#117349] text-xs font-bold cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/api/admin/refunds/${r.id}`, {
                        method: 'POST',
                        body: JSON.stringify({ decision: 'Rejected' }),
                      });
                      notify(`Refund ${r.code} rejected.`, 'info');
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A51 • Male Wallet Management
  if (screenId === 'A51') {
    const isTodayEntry = (createdAt: string) =>
      createdAt.includes('21 Dec') || createdAt.includes('Today') || createdAt.includes('Just now');

    const todayEntries = db.coinLedger.filter((c) => isTodayEntry(c.createdAt));
    const rechargedEntries = db.coinLedger.filter((c) => c.delta > 0);
    const spentEntries = db.coinLedger.filter((c) => c.delta < 0);

    const totalRechargedCoins = rechargedEntries.reduce((sum, c) => sum + c.delta, 0);
    const totalSpentCoins = spentEntries.reduce((sum, c) => sum + Math.abs(c.delta), 0);

    const displayedLedger =
      walletFilter === 'today'
        ? todayEntries
        : walletFilter === 'recharged'
          ? rechargedEntries
          : walletFilter === 'spent'
            ? spentEntries
            : db.coinLedger;

    const viewingEntry = viewingLedgerId
      ? db.coinLedger.find((c) => c.id === viewingLedgerId) ?? null
      : null;
    const viewingEntryUser = viewingEntry
      ? db.users.find((u) => u.id === viewingEntry.userId) ?? null
      : null;

    return (
      <AdminLayout
        section="Finance"
        title="Male Wallet Management"
        subtitle="Track male wallet balances, coin recharges, and spending activity"
      >
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setWalletFilter('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              walletFilter === 'all'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            All Wallet Logs ({db.coinLedger.length})
          </button>
          <button
            type="button"
            onClick={() => setWalletFilter('today')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              walletFilter === 'today'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Today ({todayEntries.length})
          </button>
          <button
            type="button"
            onClick={() => setWalletFilter('recharged')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              walletFilter === 'recharged'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Recharged (+{totalRechargedCoins.toLocaleString('en-IN')} coins)
          </button>
          <button
            type="button"
            onClick={() => setWalletFilter('spent')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              walletFilter === 'spent'
                ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
            }`}
          >
            Spent (-{totalSpentCoins.toLocaleString('en-IN')} coins)
          </button>
        </div>

        <AdminDataTable
          rows={displayedLedger}
          statusExtractor={(c) => c.type}
          columns={[
            { key: 'user', label: 'User', render: (c) => <span className="font-bold text-[#250842]">{c.userName}</span> },
            { key: 'type', label: 'Type', render: (c) => c.type },
            { key: 'bal', label: 'Balance', render: (c) => <span className="tabular-nums font-semibold">{c.balanceAfter.toLocaleString('en-IN')}</span> },
            { key: 'date', label: 'Date', render: (c) => c.createdAt },
            {
              key: 'action',
              label: 'Action',
              render: (c) => (
                <button
                  type="button"
                  onClick={() => setViewingLedgerId(c.id)}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />

        {viewingEntry && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setViewingLedgerId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div>
                  <h3 className="text-base font-extrabold leading-tight">{viewingEntry.userName}</h3>
                  <p className="text-xs text-white/85">
                    {viewingEntry.code} • {viewingEntry.type} • {viewingEntry.createdAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingLedgerId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Entry ID</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingEntry.code}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">User</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {viewingEntry.userName} {viewingEntryUser ? `(${viewingEntryUser.jodId})` : ''}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Transaction Type</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingEntry.type}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Delta (Coins)</div>
                  <div className={`text-sm font-extrabold mt-0.5 ${viewingEntry.delta >= 0 ? 'text-[#117349]' : 'text-[#F10082]'}`}>
                    {viewingEntry.delta >= 0 ? `+${viewingEntry.delta}` : viewingEntry.delta} coins
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-semibold">Balance After</div>
                  <div className="text-[#250842] text-sm font-extrabold mt-0.5">
                    {viewingEntry.balanceAfter.toLocaleString('en-IN')} coins
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Date & Time</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingEntry.createdAt}</div>
                </div>
                {viewingEntryUser && (
                  <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Current Wallet Breakdown</div>
                    <div className="text-[#250842] font-bold mt-0.5">
                      {Math.floor(viewingEntryUser.purchasedCoins)} Purchased + {Math.floor(viewingEntryUser.bonusCoins)} Bonus ={' '}
                      {Math.floor(viewingEntryUser.purchasedCoins + viewingEntryUser.bonusCoins).toLocaleString('en-IN')} total coins
                    </div>
                  </div>
                )}
                <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Description & Reference</div>
                  <div className="text-[#250842] font-medium mt-0.5">
                    {viewingEntry.description || `${viewingEntry.type} wallet entry`}
                    {viewingEntry.referenceId ? ` • Ref: ${viewingEntry.referenceId}` : ''}
                  </div>
                </div>
              </div>

              <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const uid = viewingEntry.userId;
                    setViewingLedgerId(null);
                    navigate('A05', { userId: uid });
                  }}
                  className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
                >
                  Open Male Profile
                </button>
                <button
                  type="button"
                  onClick={() => setViewingLedgerId(null)}
                  className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminLayout>
    );
  }

  // A52 • Rating moderation
  if (screenId === 'A52') {
    return (
      <AdminLayout
        section="Safety"
        title="Rating moderation"
        subtitle="Review flagged and abusive profile ratings"
        subLinks={SAFETY_LINKS}
        primaryAction={{
          label: 'Review ratings',
          onClick: () => navigate('A53', { ratingId: db.ratings[0]?.id }),
        }}
      >
        <AdminDataTable
          rows={db.ratings}
          statusExtractor={(r) => r.status}
          columns={[
            { key: 'code', label: 'Rating ID', render: (r) => <span className="font-semibold">{r.code}</span> },
            { key: 'author', label: 'Author', render: (r) => r.authorName },
            { key: 'creator', label: 'Creator', render: (r) => r.creatorName },
            { key: 'stars', label: 'Rating', render: (r) => `${r.stars}.0 ★` },
            { key: 'reason', label: 'Reason', render: (r) => r.flagReason || r.comment },
            { key: 'status', label: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => navigate('A53', { ratingId: r.id })}
                  className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
                >
                  Review
                </button>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A53 • Rating review
  if (screenId === 'A53') {
    const rt = db.ratings.find((r) => r.id === params.ratingId) || db.ratings[0];
    const decideRating = async (decision: 'Approved' | 'Removed') => {
      await api(`/api/admin/ratings/${rt.id}`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      notify(`Rating ${rt.code} marked ${decision}.`, 'success');
      navigate('A52');
    };

    const cards = [
      { label: 'Rating ID', val: rt.code },
      { label: 'Author', val: rt.authorName },
      { label: 'Creator', val: rt.creatorName },
      { label: 'Rating', val: `${rt.stars} stars` },
      { label: 'Reason / Comment', val: rt.flagReason || rt.comment },
      { label: 'Interaction', val: rt.interactionType },
      { label: 'Status', val: rt.status },
    ];

    return (
      <AdminLayout
        section="Safety"
        title="Rating review"
        subtitle="Review context and take action"
        subLinks={SAFETY_LINKS}
        primaryAction={{ label: 'Keep rating', onClick: () => void decideRating('Approved') }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89]">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void decideRating('Approved')} className="px-7">
              Keep rating
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => void decideRating('Removed')} className="px-7">
              Remove rating
            </OutlineButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A52')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A54 • AI avatar styles
  if (screenId === 'A54') {
    return (
      <AdminLayout
        section="Safety"
        title="AI avatar styles"
        subtitle="Manage avatar style availability"
        subLinks={SAFETY_LINKS}
        primaryAction={{ label: 'Add style', onClick: () => setShowStyleForm((v) => !v) }}
      >
        {showStyleForm && (
          <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5 mb-5 flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px]">
              <FormInput
                label="Style name"
                placeholder="e.g. Watercolor Glow"
                value={newStyleName}
                onChange={(e) => setNewStyleName(e.target.value)}
              />
            </div>
            <PrimaryButton
              fullWidth={false}
              className="px-7"
              onClick={async () => {
                if (!newStyleName.trim()) return;
                await api('/api/admin/settings/ai-style', {
                  method: 'PUT',
                  body: JSON.stringify({ name: newStyleName }),
                });
                setNewStyleName('');
                setShowStyleForm(false);
                notify('AI avatar style added.', 'success');
              }}
            >
              Save style
            </PrimaryButton>
          </div>
        )}
        <div className="grid md:grid-cols-3 gap-4">
          {db.aiAvatarStyles.map((st) => (
            <div
              key={st.id}
              className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6 flex flex-col items-center text-center"
            >
              <div className="w-14 h-14 rounded-full bg-[#FCE5F4] text-[#F10082] flex items-center justify-center mb-3">
                {st.enabled ? <Sparkles className="w-7 h-7" /> : <Star className="w-7 h-7" />}
              </div>
              <div className="font-display font-bold text-lg text-[#301050]">{st.name}</div>
              <div className="text-sm text-[#765C89] mt-1">
                {st.enabled ? 'Enabled' : 'Disabled'} • {st.cost}
              </div>
              <div className="flex items-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={async () => {
                    await api('/api/admin/settings/ai-style', {
                      method: 'PUT',
                      body: JSON.stringify({ id: st.id, enabled: !st.enabled }),
                    });
                    notify(`${st.name} ${st.enabled ? 'disabled' : 'enabled'}.`, 'info');
                  }}
                  className="px-3.5 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer"
                >
                  {st.enabled ? 'Disable' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await api(`/api/admin/settings/ai-style/${st.id}`, { method: 'DELETE' });
                    notify(`Deleted ${st.name}.`, 'info');
                  }}
                  className="px-3.5 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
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

  // A55 • AI avatar review
  if (screenId === 'A55') {
    const rev = db.aiAvatarReviews[0];
    const decideAi = async (status: 'Approved' | 'Removed') => {
      if (!rev) return;
      await api('/api/admin/settings/ai-review', {
        method: 'PUT',
        body: JSON.stringify({ id: rev.id, status }),
      });
      notify(`AI avatar review marked ${status}.`, 'success');
    };

    return (
      <AdminLayout
        section="Safety"
        title="AI avatar review"
        subtitle="Review misleading or inappropriate images"
        subLinks={SAFETY_LINKS}
        primaryAction={{ label: 'Save review', onClick: () => void decideAi('Approved') }}
      >
        {rev && (
          <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6 grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div className="relative rounded-3xl overflow-hidden border border-[#EED9F0] aspect-[4/3]">
                <img src={rev.avatarUrl} alt={rev.creatorName} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#F10082] text-white text-xs font-bold">
                  REVIEW • AI-generated
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <OutlineButton onClick={() => void decideAi('Approved')}>Approve / Keep</OutlineButton>
                <PrimaryButton onClick={() => void decideAi('Removed')}>Remove avatar</PrimaryButton>
              </div>
              <p className="text-xs text-[#765C89]">
                Review reported activity only; private call recording is disabled by default.
              </p>
            </div>
            <div className="lg:col-span-6 space-y-3">
              {[
                { label: 'Creator', val: rev.creatorName },
                { label: 'Avatar', val: rev.aiLabelled ? 'AI-generated label visible' : 'Unlabelled' },
                { label: 'Report', val: rev.reportReason },
                { label: 'Decision', val: rev.status },
              ].map((c) => (
                <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                  <div className="text-xs text-[#765C89]">{c.label}</div>
                  <div className="font-display font-bold text-base text-[#301050] mt-0.5">{c.val}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </AdminLayout>
    );
  }

  // A56 • AI generation settings
  if (screenId === 'A56') {
    const saveAi = async () => {
      await api('/api/admin/settings/ai', {
        method: 'PUT',
        body: JSON.stringify({
          provider: aiProvider,
          dailyLimit: Number(aiLimit) || 3,
          cost: aiCost,
          labelRequired: aiLabelReq === 'Yes',
          contentFilter: aiFilter === 'Enabled',
          status: aiStatus,
        }),
      });
      notify('AI generation settings saved.', 'success');
    };

    return (
      <AdminLayout
        section="Safety"
        title="AI generation settings"
        subtitle="Manage AI generation limits"
        subLinks={SAFETY_LINKS}
        primaryAction={{ label: 'Save AI settings', onClick: () => void saveAi() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <FormInput label="Provider" value={aiProvider} onChange={(e) => setAiProvider(e.target.value)} />
            <FormInput label="Daily generation limit" type="number" value={aiLimit} onChange={(e) => setAiLimit(e.target.value)} />
            <FormInput label="Cost" value={aiCost} onChange={(e) => setAiCost(e.target.value)} />
            <SelectInput label="Label required" value={aiLabelReq} onChange={(e) => setAiLabelReq(e.target.value)} options={['Yes', 'No']} />
            <SelectInput label="Content filter" value={aiFilter} onChange={(e) => setAiFilter(e.target.value)} options={['Enabled', 'Disabled']} />
            <SelectInput
              label="Status"
              value={aiStatus}
              onChange={(e) => setAiStatus(e.target.value as 'Enabled' | 'Disabled')}
              options={['Enabled', 'Disabled']}
            />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void saveAi()} className="px-7">
              Save AI settings
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A54')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A57 • Complaint queue (Reporter != Target!)
  if (screenId === 'A57') {
    const viewingReport = viewingReportId
      ? db.reports.find((r) => r.id === viewingReportId) ?? null
      : null;

    const updateReportStatus = async (
      reportId: string,
      status: 'Investigating' | 'Waiting' | 'Resolved' | 'Dismissed',
      note?: string
    ) => {
      try {
        await api(`/api/admin/complaints/${reportId}`, {
          method: 'POST',
          body: JSON.stringify({ status, decisionNote: note || `${status} by moderator` }),
        });
      } catch {
        // fallback local update if status is intermediate
      }
      updateDb((prev) => ({
        ...prev,
        reports: prev.reports.map((r) =>
          r.id === reportId ? { ...r, status: status as any } : r
        ),
      }));
      notify(`Case updated to ${status}`, 'success');
      if (status === 'Resolved' || status === 'Dismissed') {
        setViewingReportId(null);
      }
    };

    return (
      <AdminLayout
        section="Safety"
        title="Complaint queue"
        subtitle="Respond to reported people and interactions"
      >
        <AdminDataTable
          rows={db.reports}
          statusExtractor={(r) => r.status}
          columns={[
            { key: 'code', label: 'Case', render: (r) => <span className="font-semibold">{r.code}</span> },
            { key: 'reporter', label: 'Reporter', render: (r) => r.reporterName },
            { key: 'target', label: 'Target', render: (r) => r.targetName },
            { key: 'cat', label: 'Category', render: (r) => r.category },
            { key: 'status', label: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => setViewingReportId(r.id)}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />

        {viewingReport && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setViewingReportId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div>
                  <h3 className="text-base font-extrabold leading-tight">{viewingReport.code}</h3>
                  <p className="text-xs text-white/85">
                    {viewingReport.category} • Priority: {viewingReport.priority}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingReportId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Reporter</div>
                    <div className="text-[#250842] font-bold mt-0.5">{viewingReport.reporterName}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Reported Target</div>
                    <div className="text-[#250842] font-bold mt-0.5">{viewingReport.targetName}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Current Status</div>
                    <div className="mt-0.5"><StatusText status={viewingReport.status} /></div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                    <div className="text-[#6B5082] font-semibold">Assigned Moderator</div>
                    <div className="text-[#250842] font-bold mt-0.5">{viewingReport.assignedTo}</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0]">
                  <div className="text-[#7200D7] font-bold mb-1">Submitted Evidence (Audio / Video / Chat)</div>
                  <div className="text-[#250842] font-medium">
                    {viewingReport.evidence || 'Authorized interaction metadata & safety attachment'}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => notify(`Opened evidence media for ${viewingReport.code}`, 'info')}
                      className="px-3 py-1 rounded-full bg-white border border-[#EED9F0] text-[#7200D7] font-bold hover:bg-[#FFF5FA] cursor-pointer"
                    >
                      Inspect Media / Clip
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB] space-y-2">
                  <div className="text-[#6B5082] font-bold">Contact / Moderation Note</div>
                  <input
                    type="text"
                    value={contactMsg}
                    onChange={(e) => setContactMsg(e.target.value)}
                    placeholder="Write message to reporter/target or moderation note..."
                    className="w-full bg-white border border-[#EED9F0] rounded-xl px-3 py-2 text-xs text-[#250842]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        notify(`Sent message to ${viewingReport.reporterName} (Reporter)`, 'success');
                        setContactMsg('');
                      }}
                      className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] font-bold cursor-pointer"
                    >
                      Contact Reporter
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        notify(`Sent warning/inquiry to ${viewingReport.targetName} (Target)`, 'info');
                        setContactMsg('');
                      }}
                      className="px-3 py-1 rounded-full bg-white border border-[#EED9F0] text-[#52356B] font-bold cursor-pointer"
                    >
                      Contact Target
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => void updateReportStatus(viewingReport.id, 'Investigating', contactMsg)}
                  className="px-3.5 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
                >
                  Mark Investigating
                </button>
                <button
                  type="button"
                  onClick={() => void updateReportStatus(viewingReport.id, 'Waiting', contactMsg)}
                  className="px-3.5 py-2 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                >
                  Waiting Reply
                </button>
                <button
                  type="button"
                  onClick={() => void updateReportStatus(viewingReport.id, 'Resolved', contactMsg)}
                  className="px-3.5 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                >
                  Resolve Case
                </button>
                <button
                  type="button"
                  onClick={() => void updateReportStatus(viewingReport.id, 'Dismissed', contactMsg)}
                  className="px-3.5 py-2 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  onClick={() => setViewingReportId(null)}
                  className="px-3.5 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminLayout>
    );
  }

  // A58 • Complaint investigation
  if (screenId === 'A58') {
    const rp = db.reports.find((r) => r.id === params.reportId) || db.reports[0];
    const resolveCase = async (status: 'Resolved' | 'Dismissed') => {
      await api(`/api/admin/complaints/${rp.id}`, {
        method: 'POST',
        body: JSON.stringify({ status, decisionNote: compNote || `${status} by moderator` }),
      });
      setCompNote('');
      notify(`Complaint ${rp.code} marked ${status}.`, 'success');
      navigate('A57');
    };

    const cards = [
      { label: 'Case', val: rp.code },
      { label: 'Reporter', val: rp.reporterName },
      { label: 'Reported user', val: rp.targetName },
      { label: 'Category', val: rp.category },
      { label: 'Evidence', val: rp.evidence || 'Authorized attachment' },
      { label: 'Priority', val: rp.priority },
      { label: 'Assigned', val: rp.assignedTo },
    ];

    return (
      <AdminLayout
        section="Safety"
        title="Complaint investigation"
        subtitle="Review user-provided evidence"
        primaryAction={{ label: 'Resolve case', onClick: () => void resolveCase('Resolved') }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {cards.map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89]">{c.label}</div>
                <div className="font-display font-bold text-base text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
            <div className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
              <label className="block">
                <span className="text-xs text-[#765C89] block mb-1">Decision note</span>
                <input
                  type="text"
                  value={compNote}
                  onChange={(e) => setCompNote(e.target.value)}
                  placeholder="Enter moderation note"
                  className="w-full bg-white border border-[#EED9F0] rounded-xl px-3 py-2 text-sm"
                />
              </label>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void resolveCase('Resolved')} className="px-7">
              Resolve case
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => void resolveCase('Dismissed')} className="px-7">
              Dismiss
            </OutlineButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A57')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A59 • Support ticket queue
  if (screenId === 'A59') {
    return (
      <AdminLayout
        section="Safety"
        title="Support ticket queue"
        subtitle="Manage user and payout enquiries (free support)"
        primaryAction={{
          label: 'Open latest ticket',
          onClick: () => navigate('A60', { ticketId: db.tickets[0]?.id }),
        }}
      >
        <AdminDataTable
          rows={db.tickets}
          statusExtractor={(t) => t.status}
          columns={[
            { key: 'code', label: 'Ticket', render: (t) => <span className="font-semibold">{t.code}</span> },
            { key: 'user', label: 'User', render: (t) => `${t.userName} (${t.userRole})` },
            { key: 'cat', label: 'Category', render: (t) => t.category },
            { key: 'prio', label: 'Priority', render: (t) => t.priority },
            { key: 'assg', label: 'Assigned', render: (t) => t.assignedTo },
            { key: 'status', label: 'Status', render: (t) => <StatusText status={t.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (t) => (
                <button
                  type="button"
                  onClick={() => navigate('A60', { ticketId: t.id })}
                  className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
                >
                  Review
                </button>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A60 • Support ticket detail (live sync to M62 / F66)
  if (screenId === 'A60') {
    const tk = db.tickets.find((t) => t.id === params.ticketId) || db.tickets[0];
    const sendReply = async () => {
      if (!supportReply.trim()) return;
      await api(`/api/tickets/${tk.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ text: supportReply }),
      });
      setSupportReply('');
      notify(`Support reply sent to ${tk.userName} (${tk.code}).`, 'success');
    };

    return (
      <AdminLayout
        section="Safety"
        title="Support ticket detail"
        subtitle="Respond and track support resolution"
        primaryAction={{ label: 'Send reply', onClick: () => void sendReply() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6 space-y-5">
          <div className="grid md:grid-cols-2 gap-4">
            {[
              { label: 'Ticket', val: tk.code },
              { label: 'User', val: `${tk.userName} (${tk.userRole})` },
              { label: 'Subject', val: tk.subject },
              { label: 'Status', val: tk.status },
              { label: 'Assigned', val: tk.assignedTo },
              { label: 'Latest message', val: tk.messages[tk.messages.length - 1]?.text || '—' },
            ].map((c) => (
              <div key={c.label} className="bg-[#FFF5FC]/70 border border-[#EED9F0] rounded-2xl p-4">
                <div className="text-xs text-[#765C89]">{c.label}</div>
                <div className="font-display font-bold text-sm text-[#301050] mt-1">{c.val}</div>
              </div>
            ))}
          </div>

          <div className="bg-[#FFF5FC] border border-[#EED9F0] rounded-2xl p-4 space-y-2 max-h-56 overflow-y-auto">
            {tk.messages.map((m) => (
              <div key={m.id} className="text-sm">
                <span className="font-bold text-[#7200D7]">{m.senderName}: </span>
                <span className="text-[#301050]">{m.text}</span>
                <span className="text-[11px] text-[#765C89] ml-2">{m.createdAt}</span>
              </div>
            ))}
          </div>

          <FormInput
            label="Reply"
            placeholder="Enter response (syncs live to user's free support ticket)"
            value={supportReply}
            onChange={(e) => setSupportReply(e.target.value)}
          />

          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void sendReply()} className="px-7">
              Send reply
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A59')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A61 • Home banners
  if (screenId === 'A61') {
    return (
      <AdminLayout
        section="Marketing"
        title="Home banners"
        subtitle="Manage male and female promotional placements"
        subLinks={[
          { label: 'Banners', screen: 'A61' },
          { label: 'New banner', screen: 'A62' },
        ]}
      >
        <AdminDataTable
          rows={db.banners}
          statusExtractor={(b) => b.status}
          columns={[
            {
              key: 'title',
              label: 'Banner',
              render: (b) => (
                <div className="flex items-center gap-2.5">
                  {b.imageUrl ? (
                    <img src={b.imageUrl} alt={b.title} className="w-12 h-8 rounded-lg object-cover border border-[#EED9F0] shrink-0" />
                  ) : (
                    <div className="w-12 h-8 rounded-lg bg-gradient-to-r from-[#FF0084] to-[#7200D7] shrink-0" />
                  )}
                  <span className="font-semibold">{b.title}</span>
                </div>
              ),
            },
            { key: 'aud', label: 'Audience', render: (b) => b.audience },
            { key: 'place', label: 'Placement', render: (b) => b.placement },
            { key: 'start', label: 'Start', render: (b) => b.startDate },
            { key: 'exp', label: 'Expiry', render: (b) => b.expiryDate },
            { key: 'status', label: 'Status', render: (b) => <StatusText status={b.status} /> },
            {
              key: 'action',
              label: 'Actions',
              render: (b) => (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextStatus = b.status === 'Active' ? 'Inactive' : 'Active';
                      await api(`/api/admin/banners/${b.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({ status: nextStatus }),
                      });
                      notify(`Banner "${b.title}" ${nextStatus === 'Active' ? 'enabled' : 'disabled'}.`, 'info');
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      b.status === 'Active' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-[#117349] border border-emerald-200'
                    }`}
                  >
                    {b.status === 'Active' ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBnId(b.id);
                      setBnTitle(b.title);
                      setBnImage(b.imageUrl || '');
                      setBnAudience(b.audience);
                      setBnPlacement(b.placement);
                      setBnAction(b.actionTarget);
                      setBnStart(b.startDate);
                      setBnExpiry(b.expiryDate);
                      setBnStatus(b.status === 'Completed' ? 'Inactive' : b.status);
                      navigate('A62');
                    }}
                    className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer hover:brightness-95"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api(`/api/admin/banners/${b.id}`, { method: 'DELETE' });
                        notify(`Deleted banner "${b.title}"`, 'info');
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

  // A62 • Create banner
  if (screenId === 'A62') {
    const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        notify('Uploading image...', 'info');
        const url = await uploadMedia(file, 'banners', 'admin');
        setBnImage(url);
        notify('Image uploaded', 'success');
      } catch (err: any) {
        notify(err?.message || 'Unable to upload image', 'error');
      }
    };

    const publishBanner = async () => {
      if (bnId) {
        await api(`/api/admin/banners/${bnId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: bnTitle,
            imageUrl: bnImage || undefined,
            audience: bnAudience,
            placement: bnPlacement,
            actionTarget: bnAction,
            startDate: bnStart,
            expiryDate: bnExpiry,
            status: bnStatus,
          }),
        });
        notify(`Banner "${bnTitle}" updated.`, 'success');
      } else {
        await api('/api/admin/banners', {
          method: 'POST',
          body: JSON.stringify({
            title: bnTitle,
            imageUrl: bnImage || undefined,
            audience: bnAudience,
            placement: bnPlacement,
            actionTarget: bnAction,
            startDate: bnStart,
            expiryDate: bnExpiry,
            status: bnStatus,
          }),
        });
        notify(`Banner "${bnTitle}" published.`, 'success');
      }
      setBnId(undefined);
      navigate('A61');
    };

    return (
      <AdminLayout
        section="Marketing"
        title="Create banner"
        subtitle="Configure target audience and navigation"
        subLinks={[
          { label: 'Banners', screen: 'A61' },
          { label: 'New banner', screen: 'A62' },
        ]}
        primaryAction={{ label: 'Publish banner', onClick: () => void publishBanner() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <FormInput label="Title" value={bnTitle} onChange={(e) => setBnTitle(e.target.value)} />
            <div>
              <label className="block text-xs font-bold text-[#52356B] mb-1.5">Banner image</label>
              <div className="flex items-center gap-3 p-2.5 rounded-2xl border border-[#EED9F0] bg-white">
                {bnImage ? (
                  <img src={bnImage} alt={bnTitle} className="w-16 h-10 rounded-xl object-cover border border-[#EED9F0] shrink-0" />
                ) : (
                  <div className="w-16 h-10 rounded-xl bg-gradient-to-r from-[#FF0084] to-[#7200D7] shrink-0" />
                )}
                <label className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold cursor-pointer hover:opacity-95">
                  Upload image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBannerImageUpload}
                    className="hidden"
                  />
                </label>
                {bnImage && (
                  <button
                    type="button"
                    onClick={() => setBnImage('')}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <SelectInput label="Audience" value={bnAudience} onChange={(e) => setBnAudience(e.target.value)} options={['Male', 'Female', 'All users']} />
            <SelectInput label="Placement" value={bnPlacement} onChange={(e) => setBnPlacement(e.target.value)} options={['Home', 'Home hero', 'Rewards', 'Discover', 'Live']} />
            <FormInput label="Action" value={bnAction} onChange={(e) => setBnAction(e.target.value)} />
            <FormInput label="Start date" value={bnStart} onChange={(e) => setBnStart(e.target.value)} />
            <FormInput label="Expiry" value={bnExpiry} onChange={(e) => setBnExpiry(e.target.value)} />
            <SelectInput
              label="Status"
              value={bnStatus}
              onChange={(e) => setBnStatus(e.target.value as 'Active' | 'Pending' | 'Inactive')}
              options={['Active', 'Pending', 'Inactive']}
            />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void publishBanner()} className="px-7">
              Publish banner
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A61')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A63 • Notifications
  if (screenId === 'A63') {
    return (
      <AdminLayout
        section="Marketing"
        title="Notifications"
        subtitle="View scheduled and sent campaigns"
        subLinks={[
          { label: 'Notifications', screen: 'A63' },
          { label: 'Compose', screen: 'A64' },
        ]}
      >
        <AdminDataTable
          rows={db.notificationCampaigns}
          statusExtractor={(n) => n.status}
          columns={[
            { key: 'title', label: 'Campaign', render: (n) => <span className="font-semibold">{n.title}</span> },
            { key: 'aud', label: 'Audience', render: (n) => n.audience },
            { key: 'ch', label: 'Channel', render: (n) => n.channel },
            { key: 'sched', label: 'Scheduled', render: (n) => n.scheduledAt },
            { key: 'status', label: 'Status', render: (n) => <StatusText status={n.status} /> },
            {
              key: 'action',
              label: 'Actions',
              render: (n) => (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigate('A64')}
                    className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer hover:brightness-95"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api(`/api/admin/notifications/${n.id}`, { method: 'DELETE' });
                        notify(`Deleted campaign "${n.title}"`, 'info');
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

  // A64 • Compose notification
  if (screenId === 'A64') {
    const resolvedSchedule =
      ncSchedule === 'Particular Date & Time'
        ? `${ncCustomDate} ${ncCustomTime}`
        : ncSchedule === 'Custom'
          ? ncCustomText.trim() || 'Custom schedule'
          : ncSchedule;

    const sendNotif = async () => {
      await api('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: ncTitle,
          message: ncMsg,
          audience: ncAud,
          channel: ncChannel,
          redirect: ncRedirect,
          scheduledAt: resolvedSchedule,
        }),
      });
      notify(`Notification "${ncTitle}" scheduled (${resolvedSchedule}) for ${ncAud} users!`, 'success');
      navigate('A63');
    };

    return (
      <AdminLayout
        section="Marketing"
        title="Compose notification"
        subtitle="Send targeted app alerts"
        subLinks={[
          { label: 'Notifications', screen: 'A63' },
          { label: 'Compose', screen: 'A64' },
        ]}
        primaryAction={{ label: 'Send / schedule', onClick: () => void sendNotif() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <FormInput label="Title" value={ncTitle} onChange={(e) => setNcTitle(e.target.value)} />
            <FormInput label="Message" value={ncMsg} onChange={(e) => setNcMsg(e.target.value)} />
            <SelectInput label="Audience" value={ncAud} onChange={(e) => setNcAud(e.target.value)} options={['Male', 'Female', 'All users']} />
            <SelectInput
              label="Channel"
              value={ncChannel}
              onChange={(e) => setNcChannel(e.target.value as 'Push' | 'In-app' | 'Push + in-app')}
              options={['Push + in-app', 'Push', 'In-app']}
            />
            <SelectInput
              label="Redirect"
              value={ncRedirect}
              onChange={(e) => setNcRedirect(e.target.value)}
              options={[
                'Rewards',
                'Home',
                'Discover',
                'Live',
                'Wallet / Recharge',
                'Random Connect',
                'Creator Earnings',
                'Profile',
              ]}
            />
            <SelectInput
              label="Schedule"
              value={ncSchedule}
              onChange={(e) => setNcSchedule(e.target.value)}
              options={[
                'Send now',
                'Today 12:00 PM',
                'Today 06:00 PM',
                'Today 09:00 PM',
                'Tonight 12:00 AM',
                'Tomorrow 09:00 AM',
                'Particular Date & Time',
                'Custom',
              ]}
            />
            {ncSchedule === 'Particular Date & Time' && (
              <>
                <FormInput
                  label="Select Date"
                  type="date"
                  value={ncCustomDate}
                  onChange={(e) => setNcCustomDate(e.target.value)}
                />
                <FormInput
                  label="Select Time"
                  type="time"
                  value={ncCustomTime}
                  onChange={(e) => setNcCustomTime(e.target.value)}
                />
              </>
            )}
            {ncSchedule === 'Custom' && (
              <div className="md:col-span-2">
                <FormInput
                  label="Custom Schedule"
                  placeholder="e.g. Every Friday 8:00 PM or 28 Dec 11:30 AM"
                  value={ncCustomText}
                  onChange={(e) => setNcCustomText(e.target.value)}
                />
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void sendNotif()} className="px-7">
              Send / schedule
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A63')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A65 • Reports & analytics (16 PDF/Excel reports from Scope of Work)
  if (screenId === 'A65') {
    const periodLabel =
      reportPeriod === 'Custom' ? `${customFromDate} to ${customToDate}` : reportPeriod;

    const matchesPeriod = (dateStr?: string) => {
      if (!dateStr || reportPeriod === 'This Week' || reportPeriod === 'This Month' || reportPeriod === 'This Year') {
        return true;
      }
      if (reportPeriod === 'Today') {
        return dateStr.includes('21 Dec') || dateStr.includes('Today') || dateStr.includes('Just now');
      }
      if (reportPeriod === 'Yesterday') {
        return dateStr.includes('20 Dec') || dateStr.includes('Yesterday');
      }
      return true;
    };

    const getReportDataset = (id: string): { headers: string[]; rows: Array<Array<string | number>> } => {
      const males = db.users.filter((u) => u.role === 'male' && matchesPeriod(u.createdAt));
      const females = db.users.filter((u) => u.role === 'female' && matchesPeriod(u.createdAt));
      const allUsers = db.users.filter((u) => (u.role === 'male' || u.role === 'female') && matchesPeriod(u.createdAt));
      const payments = db.payments.filter((p) => matchesPeriod(p.createdAt));
      const ledger = db.earningLedger.filter((e) => matchesPeriod(e.createdAt));
      const withdrawals = db.withdrawals.filter((w) => matchesPeriod(w.requestedAt));
      const refunds = db.refunds.filter((r) => matchesPeriod(r.createdAt));
      const gifts = db.giftTransactions.filter((g) => matchesPeriod(g.createdAt));

      switch (id) {
        case 'r1':
          return {
            headers: ['User ID', 'Name', 'Role', 'Email', 'Mobile', 'City', 'Balance / Earnings', 'Verification', 'Status', 'Registered'],
            rows: allUsers.map((u) => [
              u.jodId,
              u.displayName,
              u.role === 'female' ? 'Female' : 'Male',
              u.email,
              u.mobile || '-',
              u.city || '-',
              u.role === 'female' ? `₹${u.availableEarnings}` : `${Math.floor(u.purchasedCoins + u.bonusCoins)} coins`,
              u.verificationStatus,
              u.status,
              u.createdAt,
            ]),
          };
        case 'r2':
          return {
            headers: ['User ID', 'Name', 'Email', 'Mobile', 'Age', 'City', 'Purchased Coins', 'Bonus Coins', 'Total Coins', 'Status', 'Registered'],
            rows: males.map((u) => [
              u.jodId,
              u.displayName,
              u.email,
              u.mobile || '-',
              u.age,
              u.city || '-',
              Math.floor(u.purchasedCoins),
              Math.floor(u.bonusCoins),
              Math.floor(u.purchasedCoins + u.bonusCoins),
              u.status,
              u.createdAt,
            ]),
          };
        case 'r3':
          return {
            headers: ['User ID', 'Name', 'Email', 'Mobile', 'City', 'Availability', 'Rating', 'Available Earnings (₹)', 'Total Earnings (₹)', 'Verification', 'Status'],
            rows: females.map((u) => [
              u.jodId,
              u.displayName,
              u.email,
              u.mobile || '-',
              u.city || '-',
              u.availabilityStatus,
              u.rating.toFixed(1),
              u.availableEarnings,
              u.lifetimeEarnings,
              u.verificationStatus,
              u.status,
            ]),
          };
        case 'r4': {
          const totalPay = payments.filter((p) => p.status === 'Success').reduce((s, p) => s + p.amountInr, 0);
          return {
            headers: ['Metric', 'Amount (₹)', 'Period'],
            rows: [
              ['Total Recharge Collections', totalPay, periodLabel],
              [`Admin Gross Share (${db.commissionRules.platformGrossSharePct}%)`, Math.round(totalPay * (db.commissionRules.platformGrossSharePct / 100)), periodLabel],
              [`Creator Allocation (${db.commissionRules.femaleSharePct}%)`, Math.round(totalPay * (db.commissionRules.femaleSharePct / 100)), periodLabel],
              ['Approved Refunds', refunds.filter((r) => r.status === 'Approved').reduce((s, r) => s + r.amountInr, 0), periodLabel],
            ],
          };
        }
        case 'r5':
          return {
            headers: ['Payment ID', 'User', 'Package', 'Amount (₹)', 'Coins Credited', 'Bonus Coins', 'Reference', 'Status', 'Date'],
            rows: payments.map((p) => [p.code, p.userName, p.packageName, p.amountInr, p.coinsCredited, p.bonusCoins, p.reference, p.status, p.createdAt]),
          };
        case 'r6':
          return {
            headers: ['Call ID', 'Male', 'Female', 'Duration', 'Coins Deducted', 'Female Earnings (₹)', 'Status', 'Started At'],
            rows: db.sessions
              .filter((s) => s.serviceType.includes('audio') && matchesPeriod(s.startedAt))
              .map((s) => [s.code, s.maleName, s.femaleName, formatDuration(s.durationSeconds), s.coinsDeducted, s.femaleEarningsInr, s.status, s.startedAt]),
          };
        case 'r7':
          return {
            headers: ['Call ID', 'Male', 'Female', 'Duration', 'Coins Deducted', 'Female Earnings (₹)', 'Status', 'Started At'],
            rows: db.sessions
              .filter((s) => s.serviceType.includes('video') && matchesPeriod(s.startedAt))
              .map((s) => [s.code, s.maleName, s.femaleName, formatDuration(s.durationSeconds), s.coinsDeducted, s.femaleEarningsInr, s.status, s.startedAt]),
          };
        case 'r8':
          return {
            headers: ['Session ID', 'Male', 'Female', 'Duration', 'Coins Deducted', 'Female Earnings (₹)', 'Status', 'Started At'],
            rows: db.sessions
              .filter((s) => s.serviceType.includes('chat') && matchesPeriod(s.startedAt))
              .map((s) => [s.code, s.maleName, s.femaleName, formatDuration(s.durationSeconds), s.coinsDeducted, s.femaleEarningsInr, s.status, s.startedAt]),
          };
        case 'r9':
          return {
            headers: ['Stream ID', 'Host', 'Title', 'Viewers', 'Gifts (Coins)', 'Viewing Earnings (₹)', 'Gift Earnings (₹)', 'Total Earnings (₹)', 'Status'],
            rows: db.liveStreams.map((l) => [
              l.code,
              l.hostName,
              l.title,
              l.viewerCount,
              l.giftsCoins,
              l.viewingEarningsInr,
              l.giftEarningsInr,
              l.viewingEarningsInr + l.giftEarningsInr,
              l.status,
            ]),
          };
        case 'r10':
          return {
            headers: ['Gift ID', 'Sender', 'Receiver', 'Gift', 'Coins', 'Creator ₹', 'Context', 'Status', 'Date'],
            rows: gifts.map((g) => [g.code, g.senderName, g.receiverName, g.giftName, g.coins, g.creatorRupees, g.context, g.status, g.createdAt]),
          };
        case 'r11':
          return {
            headers: ['Entry ID', 'Creator', 'Counterparty', 'Service', 'Minutes', 'Rate', 'Amount (₹)', 'Status', 'Date'],
            rows: ledger.map((e) => [e.code, e.creatorName, e.counterpartyName, e.service, e.billableMinutes, e.rateLabel, e.amountInr, e.settlementStatus, e.createdAt]),
          };
        case 'r12':
          return {
            headers: ['Request ID', 'Creator', 'Amount (₹)', 'Bank', 'Requested At', 'Transfer ID (UTR)', 'Paid At', 'Status'],
            rows: withdrawals.map((w) => [w.code, w.creatorName, w.amountInr, w.bankLabel, w.requestedAt, w.transferId || '-', w.paidAt || '-', w.status]),
          };
        case 'r13':
          return {
            headers: ['Service', 'Male Coins/Min', 'Female ₹/Min', 'Platform Share %', 'Creator Share %'],
            rows: db.serviceRates.map((sr) => [
              sr.label,
              sr.maleCoinsPerMin,
              sr.femaleRupeesPerMin,
              db.commissionRules.platformGrossSharePct,
              db.commissionRules.femaleSharePct,
            ]),
          };
        case 'r14':
          return {
            headers: ['Refund ID', 'User', 'Payment Code', 'Amount (₹)', 'Reason', 'Status', 'Date'],
            rows: refunds.map((r) => [r.code, r.userName, r.paymentCode, r.amountInr, r.reason, r.status, r.createdAt]),
          };
        case 'r15': {
          const gross = payments.filter((p) => p.status === 'Success').reduce((s, p) => s + p.amountInr, 0);
          const creatorShare = Math.round(gross * (db.commissionRules.femaleSharePct / 100));
          const adminShare = gross - creatorShare;
          const refAmt = refunds.filter((r) => r.status === 'Approved').reduce((s, r) => s + r.amountInr, 0);
          return {
            headers: ['Line Item', 'Amount (₹)', 'Period'],
            rows: [
              ['Gross Collections', gross, periodLabel],
              ['Creator Payout Allocation (40%)', creatorShare, periodLabel],
              ['Admin Gross Share (60%)', adminShare, periodLabel],
              ['Approved Refunds', refAmt, periodLabel],
              ['Net Admin Profit', Math.max(0, adminShare - refAmt), periodLabel],
            ],
          };
        }
        case 'r16':
        default:
          return {
            headers: ['Case ID', 'Reporter', 'Target', 'Category', 'Priority', 'Assigned To', 'Status'],
            rows: db.reports.map((c) => [c.code, c.reporterName, c.targetName, c.category, c.priority, c.assignedTo, c.status]),
          };
      }
    };

    const escapeCsv = (val: string | number) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };

    const downloadReportCsv = (id: string, title: string) => {
      const { headers, rows } = getReportDataset(id);
      const csvLines = [
        [`JOD Report: ${title}`, `Period: ${periodLabel}`].map(escapeCsv).join(','),
        headers.map(escapeCsv).join(','),
        ...rows.map((row) => row.map(escapeCsv).join(',')),
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jod-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${reportPeriod.toLowerCase()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify(`Downloaded ${title} (${periodLabel}) Excel/CSV (${rows.length} rows)`, 'success');
    };

    const downloadAllReportsCsv = () => {
      const sections = reports.map((rep) => {
        const { headers, rows } = getReportDataset(rep.id);
        return [
          `=== ${rep.title} (${periodLabel}) ===`,
          headers.map(escapeCsv).join(','),
          ...rows.map((row) => row.map(escapeCsv).join(',')),
          '',
        ].join('\n');
      });
      const blob = new Blob([sections.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jod-all-reports-${reportPeriod.toLowerCase()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify(`Exported all 16 reports (${periodLabel}) to Excel/CSV`, 'success');
    };

    const openReportPdf = (id: string, title: string) => {
      const { headers, rows } = getReportDataset(id);
      const win = window.open('', '_blank', 'width=960,height=720');
      if (!win) {
        notify('Please allow pop-ups to open the PDF report view', 'error');
        return;
      }
      const ths = headers.map((h) => `<th>${h}</th>`).join('');
      const trs = rows.length
        ? rows.map((r) => `<tr>${r.map((c) => `<td>${String(c ?? '')}</td>`).join('')}</tr>`).join('')
        : `<tr><td colspan="${headers.length}" style="text-align:center;color:#666;">No records found for ${periodLabel}</td></tr>`;
      win.document.write(`<!doctype html>
<html>
<head>
  <title>JOD ${title} Report (${periodLabel})</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 24px; color: #250842; }
    h1 { color: #7200D7; margin: 0 0 6px; font-size: 22px; }
    p { margin: 0 0 18px; color: #52356B; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #FCE5F4; color: #7200D7; text-align: left; padding: 8px 10px; border: 1px solid #EED9F0; }
    td { padding: 7px 10px; border: 1px solid #EED9F0; }
    tr:nth-child(even) td { background: #FFF8FC; }
  </style>
</head>
<body>
  <h1>JOD — ${title} Report</h1>
  <p>Period: <strong>${periodLabel}</strong> &bull; Total Records: <strong>${rows.length}</strong> &bull; Generated: ${new Date().toLocaleString()}</p>
  <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
      win.document.close();
      notify(`Opened ${title} (${periodLabel}) PDF with ${rows.length} records`, 'success');
    };

    const reports = [
      { id: 'r1', title: 'All users', sub: 'Complete male & female directory' },
      { id: 'r2', title: 'Male users', sub: 'Registered male accounts & balances' },
      { id: 'r3', title: 'Female users', sub: 'Verified creators & earnings' },
      { id: 'r4', title: 'Revenue', sub: 'Gross service consumption breakdown' },
      { id: 'r5', title: 'Wallet recharge', sub: 'Gateway collections & coin packs' },
      { id: 'r6', title: 'Audio calls', sub: 'Audio call minutes & charges' },
      { id: 'r7', title: 'Video calls', sub: 'Video call minutes & charges' },
      { id: 'r8', title: 'Chat revenue', sub: 'Paid private chat earnings' },
      { id: 'r9', title: 'Live streaming', sub: 'Live broadcasts & viewer metrics' },
      { id: 'r10', title: 'Gift transactions', sub: 'Virtual gifts sent & creator share' },
      { id: 'r11', title: 'Female earnings', sub: 'Creator earning ledger' },
      { id: 'r12', title: 'Withdrawals', sub: 'Payouts, pending & UTR records' },
      { id: 'r13', title: 'Commission', sub: 'Platform share vs creator payout' },
      { id: 'r14', title: 'Refunds', sub: 'Payment reversals & adjustments' },
      { id: 'r15', title: 'Profit & loss', sub: 'Net platform income summary' },
      { id: 'r16', title: 'Complaints', sub: 'Safety reports & audit log' },
    ];

    return (
      <AdminLayout
        section="Reports"
        title="Reports & analytics"
        subtitle="Download filtered PDF and Excel reports across all platform modules"
        primaryAction={{ label: 'Export all (Excel)', onClick: downloadAllReportsCsv }}
      >
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {(['Today', 'Yesterday', 'This Week', 'This Month', 'This Year', 'Custom'] as const).map((period) => (
            <button
              key={period}
              type="button"
              onClick={() => setReportPeriod(period)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                reportPeriod === period
                  ? 'jod-gradient text-white shadow-xs'
                  : 'bg-white border border-[#EED9F0] text-[#4A0D7A] hover:border-[#F10082]'
              }`}
            >
              {period}
            </button>
          ))}
        </div>

        {reportPeriod === 'Custom' && (
          <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              label="From Date"
              type="date"
              value={customFromDate}
              onChange={(e) => setCustomFromDate(e.target.value)}
            />
            <FormInput
              label="To Date"
              type="date"
              value={customToDate}
              onChange={(e) => setCustomToDate(e.target.value)}
            />
          </div>
        )}

        <AdminDataTable
          rows={reports}
          searchPlaceholder="Search reports..."
          pageSize={8}
          columns={[
            { key: 'title', label: 'Report', render: (r) => <span className="font-bold">{r.title}</span> },
            { key: 'sub', label: 'Description', render: (r) => <span className="text-[#6B5082]">{r.sub}</span> },
            {
              key: 'count',
              label: 'Records',
              render: (r) => (
                <span className="text-xs font-bold text-[#7200D7] tabular-nums">
                  {getReportDataset(r.id).rows.length}
                </span>
              ),
            },
            {
              key: 'pdf',
              label: 'PDF',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => openReportPdf(r.id, r.title)}
                  className="px-3 py-1 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
                >
                  PDF
                </button>
              ),
            },
            {
              key: 'excel',
              label: 'Excel',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => downloadReportCsv(r.id, r.title)}
                  className="px-3 py-1 rounded-full bg-[#F3E8FF] text-[#7200D7] text-xs font-bold cursor-pointer"
                >
                  Excel / CSV
                </button>
              ),
            },
          ]}
        />
      </AdminLayout>
    );
  }

  // A66 • Staff accounts
  if (screenId === 'A66') {
    const STAFF_LINKS = [
      { label: 'Staff accounts', screen: 'A66' },
      { label: 'Add staff', screen: 'A67' },
      { label: 'Staff salary', screen: 'A77' },
      { label: 'Activity logs', screen: 'A69' },
    ];
    const viewingStaff = viewingStaffId
      ? adminUsers.find((u) => u.id === viewingStaffId) ?? null
      : null;

    return (
      <AdminLayout
        section="Settings"
        title="Staff accounts"
        subtitle="Manage staff members, custom designations, and page access"
        subLinks={STAFF_LINKS}
      >
        <AdminDataTable
          rows={adminUsers}
          statusExtractor={(u) => u.status}
          columns={[
            { key: 'name', label: 'Name', render: (u) => <span className="font-bold text-[#250842]">{u.displayName}</span> },
            { key: 'email', label: 'Email', render: (u) => u.email },
            { key: 'role', label: 'Designation', render: (u) => (u as any).customDesignation || u.adminRole || 'Staff Manager' },
            { key: 'status', label: 'Status', render: (u) => <StatusText status={u.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (u) => (
                <button
                  type="button"
                  onClick={() => {
                    setViewingStaffId(u.id);
                    setDraftStaffPages(((u as any).allowedPages as string[] | undefined) || []);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  View
                </button>
              ),
            },
          ]}
        />

        {viewingStaff && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setViewingStaffId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div>
                  <h3 className="text-base font-extrabold leading-tight">{viewingStaff.displayName}</h3>
                  <p className="text-xs text-white/85">
                    {(viewingStaff as any).customDesignation || viewingStaff.adminRole || 'Staff Manager'} • {viewingStaff.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingStaffId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Staff Name</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingStaff.displayName}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Designation</div>
                  <div className="text-[#250842] font-bold mt-0.5">
                    {(viewingStaff as any).customDesignation || viewingStaff.adminRole || 'Staff Manager'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Email</div>
                  <div className="text-[#250842] font-bold mt-0.5 break-all">{viewingStaff.email}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Mobile</div>
                  <div className="text-[#250842] font-bold mt-0.5">{viewingStaff.mobile || '—'}</div>
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                  <div className="text-[#6B5082] font-semibold">Account Status</div>
                  <div className="mt-0.5"><StatusText status={viewingStaff.status} /></div>
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[#7200D7] font-bold">Page &amp; Data Access Permissions</div>
                    <span className="text-[11px] font-bold text-[#52356B]">
                      {viewingStaff.adminRole === 'Super admin'
                        ? 'Full Access (Locked)'
                        : `${draftStaffPages.length} selected`}
                    </span>
                  </div>
                  {viewingStaff.adminRole === 'Super admin' ? (
                    <div className="rounded-xl bg-white border border-[#EED9F0] px-3.5 py-3 text-xs font-semibold text-[#301050]">
                      Super Admin has unrestricted full access to all Admin Panel sections and settings. Permissions cannot be modified.
                    </div>
                  ) : (
                    (() => {
                      const toggleMemberPage = (pg: string) => {
                        setDraftStaffPages((prev) =>
                          prev.includes(pg) ? prev.filter((p) => p !== pg) : [...prev, pg]
                        );
                      };
                      const toggleMemberSectionAll = (pages: string[]) => {
                        setDraftStaffPages((prev) => {
                          const allSel = pages.every((p) => prev.includes(p));
                          return allSel
                            ? prev.filter((p) => !pages.includes(p))
                            : Array.from(new Set([...prev, ...pages]));
                        });
                      };
                      return (
                        <div className="space-y-2">
                          {ADMIN_PERMISSION_SECTIONS.map((sec, idx) => {
                            const isOpen = Boolean(openPermSections[sec.section]);
                            const selectedInSec = sec.pages.filter((p) => draftStaffPages.includes(p)).length;
                            const allInSec = selectedInSec === sec.pages.length;
                            const accentGradients = [
                              'from-[#FF0F80] to-[#C600A8]',
                              'from-[#7200D7] to-[#4A0096]',
                              'from-[#10B981] to-[#059669]',
                              'from-[#F59E0B] to-[#D97706]',
                            ];
                            return (
                              <div key={sec.section} className="rounded-xl border border-[#EED9F0] bg-white overflow-hidden">
                                <div className="px-3 py-2 bg-[#FAF1FC] flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenPermSections((prev) => ({ ...prev, [sec.section]: !prev[sec.section] }))
                                    }
                                    className="flex items-center gap-2 text-left flex-1 cursor-pointer min-w-0"
                                  >
                                    <span
                                      className={`w-5 h-5 rounded-lg bg-gradient-to-br ${accentGradients[idx % accentGradients.length]} text-white font-bold text-[10px] flex items-center justify-center shrink-0`}
                                    >
                                      {idx + 1}
                                    </span>
                                    <span className="font-bold text-[11.5px] text-[#250842] truncate">{sec.section}</span>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#7200D7] border border-[#EED9F0] ml-auto shrink-0">
                                      {selectedInSec}/{sec.pages.length} {isOpen ? '▲' : '▼'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleMemberSectionAll(sec.pages)}
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer shrink-0 ${
                                      allInSec
                                        ? 'bg-[#7200D7] text-white'
                                        : 'bg-white border border-[#EED9F0] text-[#52356B]'
                                    }`}
                                  >
                                    {allInSec ? 'Clear' : 'All'}
                                  </button>
                                </div>
                                {isOpen && (
                                  <div className="p-2.5 flex flex-wrap gap-1.5 border-t border-[#F4E6F8]">
                                    {sec.pages.map((pg) => {
                                      const hasAccess = draftStaffPages.includes(pg);
                                      return (
                                        <button
                                          key={pg}
                                          type="button"
                                          onClick={() => toggleMemberPage(pg)}
                                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold transition cursor-pointer ${
                                            hasAccess
                                              ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-xs'
                                              : 'bg-[#FFF5FA] border border-[#EED9F0] text-[#52356B]'
                                          }`}
                                        >
                                          {hasAccess ? '✓ ' : '+ '}
                                          {pg}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()
                  )}
                </div>
              </div>

              <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex flex-wrap items-center justify-end gap-2">
                {viewingStaff.adminRole !== 'Super admin' && (
                  <>
                    <button
                      type="button"
                      disabled={savingStaffPerms}
                      onClick={async () => {
                        setSavingStaffPerms(true);
                        try {
                          await api(`/api/admin/staff/${viewingStaff.id}/permissions`, {
                            method: 'PUT',
                            body: JSON.stringify({ allowedPages: draftStaffPages }),
                          });
                          notify(`Saved permissions for ${viewingStaff.displayName}`, 'success');
                          setViewingStaffId(null);
                        } catch (err: any) {
                          notify(err.message, 'error');
                        } finally {
                          setSavingStaffPerms(false);
                        }
                      }}
                      className="px-4 py-2 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      {savingStaffPerms ? 'Saving...' : 'Save Permissions'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const sid = viewingStaff.id;
                        const nextStatus = viewingStaff.status === 'Active' ? 'Suspended' : 'Active';
                        try {
                          await api(`/api/admin/users/${sid}/suspend`, {
                            method: 'POST',
                            body: JSON.stringify({ suspended: nextStatus === 'Suspended' }),
                          });
                          notify(`${viewingStaff.displayName} set to ${nextStatus}`, 'info');
                        } catch (err: any) {
                          notify(err.message, 'error');
                        }
                      }}
                      className="px-4 py-2 rounded-full bg-[#FAF1FC] text-[#4A0D7A] border border-[#EED9F0] text-xs font-bold cursor-pointer"
                    >
                      {viewingStaff.status === 'Active' ? 'Suspend' : 'Activate'}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setViewingStaffId(null)}
                  className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminLayout>
    );
  }

  // A67 • Add staff
  if (screenId === 'A67') {
    const STAFF_LINKS = [
      { label: 'Staff accounts', screen: 'A66' },
      { label: 'Add staff', screen: 'A67' },
      { label: 'Staff salary', screen: 'A77' },
      { label: 'Activity logs', screen: 'A69' },
    ];
    const ALL_ADMIN_PAGES = [
      'Dashboard',
      'User Management',
      'Audio / Video / Chats',
      'Live & Groups',
      'Virtual Gifts',
      'Wallet & Revenue',
      'Withdrawals & Earnings',
      'Reports & Complaints',
      'Customer Support',
      'Banners & Notifications',
      'Download Reports',
    ];
    const toggleStaffPage = (pg: string) => {
      setStaffPages((prev) => (prev.includes(pg) ? prev.filter((x) => x !== pg) : [...prev, pg]));
    };

    const toggleSectionAll = (pages: string[]) => {
      const allSelected = pages.every((p) => staffPages.includes(p));
      if (allSelected) {
        setStaffPages((prev) => prev.filter((p) => !pages.includes(p)));
      } else {
        setStaffPages((prev) => Array.from(new Set([...prev, ...pages])));
      }
    };

    const inviteStaff = async () => {
      if (!staffName.trim() || !staffEmail.trim()) {
        notify('Please enter full name and email.', 'error');
        return;
      }
      if (!staffPassword.trim() || staffPassword.trim().length < 6) {
        notify('Please enter a password (at least 6 characters).', 'error');
        return;
      }
      const finalDesignation =
        staffRole === 'Custom'
          ? customDesignation.trim() || 'Custom Staff'
          : staffRole;

      const mappedRole: UserAccount['adminRole'] =
        staffRole === 'Finance Officer'
          ? 'Finance'
          : staffRole === 'Support Executive'
            ? 'Support'
            : staffRole === 'Marketing Lead'
              ? 'Marketing'
              : 'Moderator';

      let createdId = '';
      try {
        const res = await api('/api/admin/staff', {
          method: 'POST',
          body: JSON.stringify({
            name: staffName,
            email: staffEmail,
            mobile: staffMobile,
            password: staffPassword.trim(),
            otp: staffOtp.trim() || undefined,
            role: mappedRole,
            customDesignation: finalDesignation,
            assignedShift: staffShift,
            allowedPages: staffPages,
          }),
        });
        createdId = res?.staff?.id || '';
      } catch (err: any) {
        notify(err?.message || 'Unable to create staff account', 'error');
        return;
      }
      if (createdId) {
        setAttendanceMap((prev) => ({
          ...prev,
          [createdId]: { shift: staffShift, checkIn: '09:00 AM', checkOut: '—', status: 'On Shift' },
        }));
      }

      setStaffName('');
      setStaffEmail('');
      setStaffMobile('');
      setStaffPassword('');
      setStaffOtp('');
      setStaffOtpSent(false);
      setCustomDesignation('');
      notify(`Staff account created for "${staffName}"!`, 'success');
      navigate('A66');
    };

    return (
      <AdminLayout
        section="Settings"
        title="Add staff"
        subtitle="Create a staff account with email, password, and section-wise page access"
        subLinks={STAFF_LINKS}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6 space-y-5">
          <div className="grid md:grid-cols-2 gap-4">
            <FormInput label="Full name" placeholder="Enter staff name" value={staffName} onChange={(e) => setStaffName(e.target.value)} />
            <FormInput label="Email" type="email" autoComplete="off" placeholder="staff@jod.example" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} />
            <FormInput
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              value={staffPassword}
              onChange={(e) => setStaffPassword(e.target.value)}
              helper="Staff can only reset password later via Email OTP; profile details stay locked."
            />
            <FormInput
              label="Mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={staffMobile}
              onChange={(e) => setStaffMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
            />
            <SelectInput
              label="Designation"
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value)}
              options={[
                'Staff Manager',
                'Moderator',
                'Finance Officer',
                'Support Executive',
                'Marketing Lead',
                'Operations Lead',
                'Custom',
              ]}
            />
            {staffRole === 'Custom' && (
              <FormInput
                label="Custom Designation Name"
                placeholder="e.g. Senior Verification Lead"
                value={customDesignation}
                onChange={(e) => setCustomDesignation(e.target.value)}
              />
            )}
            <SelectInput
              label="Assigned Shift"
              value={staffShift}
              onChange={(e) => setStaffShift(e.target.value)}
              options={['09:00 AM – 06:00 PM', '02:00 PM – 11:00 PM', '10:00 PM – 07:00 AM', 'Flexible']}
            />
            <div>
              <span className="block text-xs font-bold text-[#301050] mb-1.5">Email OTP Verification</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit Email OTP"
                  value={staffOtp}
                  onChange={(e) => setStaffOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="flex-1 bg-white border border-[#EED9F0] rounded-2xl px-4 py-3 text-sm text-[#301050] placeholder:text-[#765C89]/70 shadow-[0_2px_8px_rgba(48,16,80,0.03)] focus:outline-none focus:border-[#F10082] focus:ring-2 focus:ring-[#F10082]/15 transition"
                />
                <button
                  type="button"
                  disabled={sendingStaffOtp}
                  onClick={async () => {
                    if (!staffEmail.trim() || !staffEmail.includes('@')) {
                      notify('Enter a valid staff email first.', 'error');
                      return;
                    }
                    setSendingStaffOtp(true);
                    try {
                      await api('/api/admin/staff/send-otp', {
                        method: 'POST',
                        body: JSON.stringify({ email: staffEmail.trim() }),
                      });
                      setStaffOtpSent(true);
                      notify(`OTP sent to ${staffEmail.trim()}`, 'success');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to send OTP', 'error');
                    } finally {
                      setSendingStaffOtp(false);
                    }
                  }}
                  className="px-4 py-3 rounded-2xl bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  {sendingStaffOtp ? 'Sending...' : staffOtpSent ? 'Resend OTP' : 'Send OTP'}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-bold text-[#301050]">
              Allowed Pages &amp; Data Access ({staffPages.length} selected)
            </div>
            <div className="space-y-2.5">
              {ADMIN_PERMISSION_SECTIONS.map((sec, idx) => {
                const isOpen = Boolean(openPermSections[sec.section]);
                const selectedInSec = sec.pages.filter((p) => staffPages.includes(p)).length;
                const allInSec = selectedInSec === sec.pages.length;
                const accentGradients = [
                  'from-[#FF0F80] to-[#C600A8]',
                  'from-[#7200D7] to-[#4A0096]',
                  'from-[#10B981] to-[#059669]',
                  'from-[#F59E0B] to-[#D97706]',
                ];
                return (
                  <div
                    key={sec.section}
                    className="rounded-2xl border border-[#EED9F0] bg-white shadow-[0_4px_14px_rgba(48,16,80,0.04)] overflow-hidden transition"
                  >
                    <div className="px-4 py-3 bg-gradient-to-r from-[#FFF6FC] via-[#FAF1FC] to-white flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenPermSections((prev) => ({ ...prev, [sec.section]: !prev[sec.section] }))
                        }
                        className="flex items-center gap-2.5 text-left flex-1 cursor-pointer min-w-0"
                      >
                        <span
                          className={`w-7 h-7 rounded-xl bg-gradient-to-br ${accentGradients[idx % accentGradients.length]} text-white font-display font-extrabold text-xs flex items-center justify-center shadow-xs shrink-0`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[13px] text-[#250842] truncate">{sec.section}</div>
                          <div className="text-[10.5px] text-[#765C89]">
                            {selectedInSec} of {sec.pages.length} pages enabled
                          </div>
                        </div>
                        <span className="ml-auto px-2.5 py-0.5 rounded-full bg-white border border-[#EED9F0] text-[11px] font-bold text-[#7200D7] shrink-0">
                          {isOpen ? 'Hide ▲' : 'Pages ▼'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSectionAll(sec.pages)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer shrink-0 transition ${
                          allInSec
                            ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-xs'
                            : 'bg-white border border-[#EED9F0] text-[#52356B] hover:border-[#F10082]'
                        }`}
                      >
                        {allInSec ? 'Clear all' : 'Select all'}
                      </button>
                    </div>
                    {isOpen && (
                      <div className="p-3.5 border-t border-[#F4E6F8] bg-[#FFFDFE] flex flex-wrap gap-2">
                        {sec.pages.map((pg) => {
                          const active = staffPages.includes(pg);
                          return (
                            <button
                              key={pg}
                              type="button"
                              onClick={() => toggleStaffPage(pg)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                                active
                                  ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-sm'
                                  : 'bg-white border border-[#EED9F0] text-[#52356B] hover:border-[#F10082]/60'
                              }`}
                            >
                              {active ? '✓ ' : '+ '}
                              {pg}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <PrimaryButton fullWidth={false} onClick={() => void inviteStaff()} className="px-7">
              Create staff account
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A66')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A68 • Staff permissions (Page & Data Access)
  if (screenId === 'A68') {
    const STAFF_LINKS = [
      { label: 'Staff accounts', screen: 'A66' },
      { label: 'Add staff', screen: 'A67' },
      { label: 'Staff salary', screen: 'A77' },
      { label: 'Activity logs', screen: 'A69' },
    ];
    const ALL_ADMIN_PAGES = ADMIN_PERMISSION_SECTIONS.flatMap((s) => s.pages);
    const targetStaff =
      adminUsers.find((u) => u.id === selectedPermStaffId) || adminUsers[0];
    const currentAllowed: string[] =
      ((targetStaff as any)?.allowedPages as string[] | undefined) ||
      (targetStaff?.adminRole === 'Super admin' ? ALL_ADMIN_PAGES : ['Dashboard', 'User Management', 'Customer Support']);

    const toggleMemberPage = async (pg: string) => {
      if (!targetStaff) return;
      const next = currentAllowed.includes(pg)
        ? currentAllowed.filter((p) => p !== pg)
        : [...currentAllowed, pg];
      try {
        await api(`/api/admin/staff/${targetStaff.id}/permissions`, {
          method: 'PUT',
          body: JSON.stringify({ allowedPages: next }),
        });
      } catch (err: any) {
        notify(err.message, 'error');
      }
    };

    const cycle = (val: RolePermissionRow['moderator']): RolePermissionRow['moderator'] => {
      const order: RolePermissionRow['moderator'][] = ['None', 'View', 'Manage', 'Full'];
      return order[(order.indexOf(val) + 1) % order.length];
    };

    const savePerms = async () => {
      await api('/api/admin/settings/permissions', {
        method: 'PUT',
        body: JSON.stringify({ rows: permRows }),
      });
      notify('Staff page & data permissions saved.', 'success');
    };

    return (
      <AdminLayout
        section="Settings"
        title="Staff permissions"
        subtitle="Control which pages and data each staff member or role can access"
        subLinks={STAFF_LINKS}
      >
        <div className="space-y-5">
          {targetStaff && (
            <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-base text-[#250842]">Individual Staff Page Access</h3>
                  <p className="text-xs text-[#6B5082]">Select a staff member to toggle which Admin Panel pages they can open</p>
                </div>
                <select
                  value={targetStaff.id}
                  onChange={(e) => setSelectedPermStaffId(e.target.value)}
                  className="bg-white border border-[#EED9F0] rounded-full px-4 py-2 text-xs font-bold text-[#301050]"
                >
                  {adminUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.displayName} ({(u as any).customDesignation || u.adminRole || 'Staff'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2.5">
                {ADMIN_PERMISSION_SECTIONS.map((sec, idx) => {
                  const isOpen = Boolean(openPermSections[sec.section]);
                  const selectedInSec = sec.pages.filter((p) => currentAllowed.includes(p)).length;
                  const accentGradients = [
                    'from-[#FF0F80] to-[#C600A8]',
                    'from-[#7200D7] to-[#4A0096]',
                    'from-[#10B981] to-[#059669]',
                    'from-[#F59E0B] to-[#D97706]',
                  ];
                  return (
                    <div
                      key={sec.section}
                      className="rounded-2xl border border-[#EED9F0] bg-white shadow-[0_4px_14px_rgba(48,16,80,0.04)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenPermSections((prev) => ({ ...prev, [sec.section]: !prev[sec.section] }))
                        }
                        className="w-full px-4 py-3 bg-gradient-to-r from-[#FFF6FC] via-[#FAF1FC] to-white flex items-center justify-between gap-2.5 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-xl bg-gradient-to-br ${accentGradients[idx % accentGradients.length]} text-white font-display font-extrabold text-xs flex items-center justify-center shadow-xs shrink-0`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[13px] text-[#250842] truncate">{sec.section}</div>
                            <div className="text-[10.5px] text-[#765C89]">
                              {selectedInSec} of {sec.pages.length} pages enabled
                            </div>
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#EED9F0] text-[11px] font-bold text-[#7200D7] shrink-0">
                          {isOpen ? 'Hide ▲' : 'Pages ▼'}
                        </span>
                      </button>
                      {isOpen && (
                        <div className="p-3.5 border-t border-[#F4E6F8] bg-[#FFFDFE] flex flex-wrap gap-2">
                          {sec.pages.map((pg) => {
                            const hasAccess = currentAllowed.includes(pg);
                            return (
                              <button
                                key={pg}
                                type="button"
                                onClick={() => toggleMemberPage(pg)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                                  hasAccess
                                    ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-sm'
                                    : 'bg-white border border-[#EED9F0] text-[#52356B] hover:border-[#F10082]/60'
                                }`}
                              >
                                {hasAccess ? '✓ ' : '+ '}
                                {pg}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5">
            <div className="mb-3">
              <h3 className="font-display font-bold text-base text-[#250842]">Role Data Access Matrix</h3>
              <p className="text-xs text-[#6B5082]">Click any role cell to cycle data access (None → View → Manage → Full)</p>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[#EED9F0] mb-5">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FCE5F4]/80 text-[#7200D7] text-xs font-bold">
                    <th className="px-4 py-3">Module / Data</th>
                    <th className="px-4 py-3">Staff Manager</th>
                    <th className="px-4 py-3">Moderator</th>
                    <th className="px-4 py-3">Finance</th>
                    <th className="px-4 py-3">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EED9F0]/70 text-sm">
                  {permRows.map((row, idx) => (
                    <tr key={row.module}>
                      <td className="px-4 py-3 font-bold text-[#301050]">{row.module}</td>
                      <td className="px-4 py-3">
                        <StatusText status={row.superAdmin} />
                      </td>
                      {(['moderator', 'finance', 'support'] as const).map((col) => (
                        <td key={col} className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              setPermRows((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, [col]: cycle(r[col]) } : r))
                              )
                            }
                            className="px-2.5 py-1 rounded-lg hover:bg-[#FCE5F4]/60 transition cursor-pointer"
                          >
                            <StatusText status={row[col]} />
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PrimaryButton fullWidth={false} onClick={() => void savePerms()} className="px-8">
              Save permissions
            </PrimaryButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A69 • Activity logs
  if (screenId === 'A69') {
    const STAFF_LINKS = [
      { label: 'Staff accounts', screen: 'A66' },
      { label: 'Add staff', screen: 'A67' },
      { label: 'Staff salary', screen: 'A77' },
      { label: 'Activity logs', screen: 'A69' },
    ];

    return (
      <AdminLayout
        section="Settings"
        title="Activity logs"
        subtitle="Track admin & staff logins and every change made in the admin panel"
        subLinks={STAFF_LINKS}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-[0_6px_16px_rgba(255,0,132,0.28)]">
            Activity Logs ({db.auditLogs.length})
          </div>
        </div>

        <AdminDataTable
          rows={db.auditLogs}
          statusExtractor={(a) => a.result}
          columns={[
            { key: 'code', label: 'Event', render: (a) => <span className="font-semibold">{a.code}</span> },
            { key: 'admin', label: 'Staff Member', render: (a) => <span className="font-bold text-[#250842]">{a.adminName}</span> },
            { key: 'mod', label: 'Module', render: (a) => a.module },
            { key: 'act', label: 'Action', render: (a) => a.action },
            { key: 'ts', label: 'Timestamp', render: (a) => a.timestamp },
            { key: 'res', label: 'Result', render: (a) => <StatusText status={a.result} /> },
          ]}
        />
      </AdminLayout>
    );
  }

  // A77 • Staff salary & payroll
  if (screenId === 'A77') {
    const STAFF_LINKS = [
      { label: 'Staff accounts', screen: 'A66' },
      { label: 'Add staff', screen: 'A67' },
      { label: 'Staff salary', screen: 'A77' },
      { label: 'Activity logs', screen: 'A69' },
    ];
    const defaultSalaryFor = (role: string | undefined) => {
      const base =
        role === 'Super admin'
          ? 65000
          : role === 'Finance'
            ? 42000
            : role === 'Moderator'
              ? 35000
              : 30000;
      return {
        base,
        bonus: 0,
        deduction: 0,
        mode: 'Bank Transfer',
        status: 'Pending' as 'Paid' | 'Pending',
        paidDate: '—',
      };
    };

    const salaryRows = adminUsers.map((u) => {
      const persisted = (db.staffSalaries || []).find(
        (x) => x.staffId === u.id && (x.month || salaryMonth) === salaryMonth
      );
      const localKey = `${u.id}:${salaryMonth}`;
      const s = salaryMap[localKey] || persisted || defaultSalaryFor(u.adminRole);
      const net = Math.max(0, s.base + s.bonus - s.deduction);
      return {
        id: u.id,
        name: u.displayName,
        designation: (u as any).customDesignation || u.adminRole || 'Staff Manager',
        ...s,
        net,
      };
    });

    const activeStaffCount = adminUsers.filter((u) => u.status === 'Active').length;
    const totalPayroll = salaryRows.reduce((sum, r) => sum + r.net, 0);
    const paidPayroll = salaryRows.filter((r) => r.status === 'Paid').reduce((sum, r) => sum + r.net, 0);
    const pendingPayroll = totalPayroll - paidPayroll;
    const editingRow = editingSalaryId ? salaryRows.find((r) => r.id === editingSalaryId) ?? null : null;
    const monthHistory = (db.staffSalaries || []).filter(
      (x) => x.status === 'Paid' && (x.month || salaryMonth) === salaryMonth
    );

    const updateSalaryField = (
      id: string,
      cur: typeof salaryRows[number],
      patch: Partial<{ base: number; bonus: number; deduction: number; mode: string; status: 'Paid' | 'Pending'; paidDate: string }>
    ) => {
      const next = {
        base: cur.base,
        bonus: cur.bonus,
        deduction: cur.deduction,
        mode: cur.mode,
        status: cur.status,
        paidDate: cur.paidDate,
        ...patch,
      };
      const localKey = `${id}:${salaryMonth}`;
      setSalaryMap((prev) => ({
        ...prev,
        [localKey]: next,
      }));
      void api('/api/admin/staff-salaries', {
        method: 'POST',
        body: JSON.stringify({ staffId: id, month: salaryMonth, ...next }),
      });
    };

    return (
      <AdminLayout
        section="Settings"
        title="Staff salary"
        subtitle="Manage monthly staff payroll, settlement date, and monthly payout history"
        subLinks={STAFF_LINKS}
      >
        {/* Month Selector & Settlement Day Bar */}
        <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="block text-xs font-bold text-[#301050] mb-1">Payroll Month</span>
              <input
                type="month"
                value={salaryMonth}
                onChange={(e) => setSalaryMonth(e.target.value)}
                className="bg-white border border-[#EED9F0] rounded-2xl px-3.5 py-2 text-xs font-bold text-[#301050]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-[#301050] mb-1">Monthly Settlement Day (1–28)</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={settlementDay}
                  onChange={(e) => setSettlementDay(e.target.value)}
                  className="w-20 bg-white border border-[#EED9F0] rounded-2xl px-3 py-2 text-xs font-bold text-[#301050]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const dayNum = Math.min(28, Math.max(1, Math.round(Number(settlementDay) || 1)));
                    setSettlementDay(String(dayNum));
                    await api('/api/admin/staff-salaries', {
                      method: 'POST',
                      body: JSON.stringify({ settlementDay: dayNum }),
                    });
                    notify(`Monthly settlement day set to ${dayNum} of every month.`, 'success');
                  }}
                  className="px-3.5 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold cursor-pointer hover:brightness-95"
                >
                  Save Day
                </button>
              </div>
            </label>
          </div>
          <div className="text-xs text-[#6B5082] font-semibold">
            Next settlement: <strong className="text-[#301050]">{settlementDay} of each month</strong>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {[
            { label: 'Total Monthly Payroll', value: formatInr(totalPayroll) },
            { label: 'Paid This Month', value: formatInr(paidPayroll) },
            { label: 'Pending Payroll', value: formatInr(pendingPayroll) },
            { label: 'Active Staff', value: String(activeStaffCount) },
          ].map((stat) => (
            <div key={stat.label} className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-3.5 shadow-xs">
              <div className="text-xs text-[#6B5082] font-semibold">{stat.label}</div>
              <div className="font-display font-extrabold text-lg text-[#250842] mt-1 tabular-nums">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        <AdminDataTable
          rows={salaryRows}
          statusExtractor={(r) => r.status}
          columns={[
            { key: 'name', label: 'Staff Member', render: (r) => <span className="font-bold text-[#250842]">{r.name}</span> },
            { key: 'desig', label: 'Designation', render: (r) => r.designation },
            { key: 'base', label: 'Base Salary', render: (r) => <span className="tabular-nums">{formatInr(r.base)}</span> },
            { key: 'net', label: 'Net Payable', render: (r) => <span className="font-bold tabular-nums text-[#250842]">{formatInr(r.net)}</span> },
            { key: 'paid', label: 'Paid Date', render: (r) => r.paidDate || '—' },
            { key: 'status', label: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSalaryId(r.id);
                    setSettlementDateInput(new Date().toISOString().slice(0, 10));
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  Manage
                </button>
              ),
            },
          ]}
        />

        {/* Monthly Payout History */}
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#250842]">
              Monthly Payout History ({salaryMonth})
            </h3>
            <span className="text-xs font-semibold text-[#6B5082]">
              {monthHistory.length} settled payout{monthHistory.length === 1 ? '' : 's'}
            </span>
          </div>
          {monthHistory.length === 0 ? (
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-5 text-center text-xs text-[#765C89]">
              No salary payouts settled for {salaryMonth} yet.
            </div>
          ) : (
            <AdminDataTable
              rows={monthHistory}
              statusExtractor={(h) => h.status}
              columns={[
                { key: 'name', label: 'Staff Member', render: (h) => <span className="font-bold text-[#250842]">{h.staffName || h.staffId}</span> },
                { key: 'desig', label: 'Designation', render: (h) => h.designation || 'Staff' },
                { key: 'month', label: 'Month', render: (h) => h.month || salaryMonth },
                { key: 'amt', label: 'Amount Paid', render: (h) => <span className="font-bold text-[#117349] tabular-nums">{formatInr(h.netPayable ?? (h.base + h.bonus - h.deduction))}</span> },
                { key: 'mode', label: 'Mode', render: (h) => h.mode },
                { key: 'date', label: 'Paid Date', render: (h) => h.paidDate },
              ]}
            />
          )}
        </div>

        {editingRow && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setEditingSalaryId(null)}
          >
            <div
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
                <div>
                  <h3 className="text-base font-extrabold leading-tight">{editingRow.name}</h3>
                  <p className="text-xs text-white/85">{editingRow.designation} • {salaryMonth} • Net Payable: {formatInr(editingRow.net)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingSalaryId(null)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <FormInput
                  label="Base Salary (₹)"
                  type="number"
                  value={String(editingRow.base)}
                  onChange={(e) => updateSalaryField(editingRow.id, editingRow, { base: Number(e.target.value) || 0 })}
                />
                <FormInput
                  label="Bonus (₹)"
                  type="number"
                  value={String(editingRow.bonus)}
                  onChange={(e) => updateSalaryField(editingRow.id, editingRow, { bonus: Number(e.target.value) || 0 })}
                />
                <FormInput
                  label="Deductions (₹)"
                  type="number"
                  value={String(editingRow.deduction)}
                  onChange={(e) => updateSalaryField(editingRow.id, editingRow, { deduction: Number(e.target.value) || 0 })}
                />
                <SelectInput
                  label="Payment Mode"
                  value={editingRow.mode}
                  onChange={(e) => updateSalaryField(editingRow.id, editingRow, { mode: e.target.value })}
                  options={['Bank Transfer', 'UPI', 'NEFT / IMPS']}
                />
                <div className="col-span-2">
                  <FormInput
                    label="Settlement Date"
                    type="date"
                    value={settlementDateInput}
                    onChange={(e) => setSettlementDateInput(e.target.value)}
                  />
                </div>
                <div className="col-span-2 p-3 rounded-2xl bg-gradient-to-br from-[#FFF1F8] to-[#F7EEFF] border border-[#EED9F0] flex items-center justify-between">
                  <div>
                    <div className="text-[#7200D7] font-semibold">Net Payable Salary</div>
                    <div className="text-[#250842] text-base font-extrabold mt-0.5 tabular-nums">{formatInr(editingRow.net)}</div>
                  </div>
                  <StatusText status={editingRow.status} />
                </div>
              </div>

              <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateSalaryField(editingRow.id, editingRow, {
                      status: 'Paid',
                      paidDate: settlementDateInput || new Date().toISOString().slice(0, 10),
                    });
                    notify(`Marked ${editingRow.name} salary (${formatInr(editingRow.net)}) as Paid for ${salaryMonth}`, 'success');
                    setEditingSalaryId(null);
                  }}
                  className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                >
                  Mark Salary Paid
                </button>
                <button
                  type="button"
                  onClick={() => {
                    notify(`Saved salary settings for ${editingRow.name}`, 'success');
                    setEditingSalaryId(null);
                  }}
                  className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingSalaryId(null)}
                  className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminLayout>
    );
  }

  // A70 • App settings
  if (screenId === 'A70') {
    const saveApp = async () => {
      await api('/api/admin/settings/app', {
        method: 'PUT',
        body: JSON.stringify({
          appName,
          minAge: Math.max(18, Number(minAge) || 18),
          supportEmail,
          maintenanceMode: maintenance === 'On',
          minimumVersion: minVersion,
          femaleVerificationRequired: femaleVerReq === 'Required',
        }),
      });
      notify('Shared app settings saved.', 'success');
    };

    return (
      <AdminLayout
        section="Settings"
        title="App settings"
        subtitle="Manage shared app configuration"
        subLinks={[
          { label: 'App settings', screen: 'A70' },
          { label: 'Policies', screen: 'A71' },
          { label: 'Security', screen: 'A72' },
        ]}
        primaryAction={{ label: 'Save settings', onClick: () => void saveApp() }}
      >
        <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <FormInput label="App name" value={appName} onChange={(e) => setAppName(e.target.value)} />
            <FormInput label="Logo" value="Current brand (JOD transparent PNG)" readOnly />
            <FormInput label="Min age (18+ enforced)" type="number" min={18} value={minAge} onChange={(e) => setMinAge(e.target.value)} />
            <FormInput label="Support email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
            <SelectInput label="Maintenance" value={maintenance} onChange={(e) => setMaintenance(e.target.value)} options={['Off', 'On']} />
            <FormInput label="Minimum version" value={minVersion} onChange={(e) => setMinVersion(e.target.value)} />
            <SelectInput label="Female verification" value={femaleVerReq} onChange={(e) => setFemaleVerReq(e.target.value)} options={['Required', 'Optional']} />
          </div>
          <div className="flex gap-3">
            <PrimaryButton fullWidth={false} onClick={() => void saveApp()} className="px-7">
              Save settings
            </PrimaryButton>
            <OutlineButton fullWidth={false} onClick={() => navigate('A66')} className="px-7">
              Cancel / Back
            </OutlineButton>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // A71 • Policy management
  if (screenId === 'A71') {
    const publishPolicy = async () => {
      if (!editingPolicyId) {
        notify('Select a policy to edit and publish.', 'info');
        return;
      }
      await api('/api/admin/settings/policy', {
        method: 'PUT',
        body: JSON.stringify({ id: editingPolicyId, content: editingPolicyText }),
      });
      setEditingPolicyId(null);
      notify('Policy published across Male, Female, and Onboarding apps.', 'success');
    };

    return (
      <AdminLayout
        section="Settings"
        title="Policy management"
        subtitle="Publish user-facing policies"
        subLinks={[
          { label: 'App settings', screen: 'A70' },
          { label: 'Policies', screen: 'A71' },
          { label: 'Security', screen: 'A72' },
        ]}
        primaryAction={{ label: 'Publish update', onClick: () => void publishPolicy() }}
      >
        <div className="grid md:grid-cols-2 gap-4 mb-5">
          {db.policies.map((pol) => (
            <div
              key={pol.id}
              className="bg-white border border-[#EED9F0] rounded-2xl p-5 flex items-center justify-between gap-4"
            >
              <div>
                <div className="font-display font-bold text-base text-[#301050]">{pol.title}</div>
                <div className="text-xs text-[#765C89] mt-0.5">
                  <StatusText status={pol.status} /> • Updated {pol.updatedAt}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingPolicyId(pol.id);
                  setEditingPolicyText(pol.content);
                }}
                className="px-4 py-1.5 rounded-full bg-[#FCE5F4] text-[#F10082] text-xs font-bold cursor-pointer"
              >
                Open
              </button>
            </div>
          ))}
        </div>

        {editingPolicyId && (
          <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-5 space-y-3 mb-5">
            <div className="font-display font-bold text-sm text-[#301050]">
              Editing: {db.policies.find((p) => p.id === editingPolicyId)?.title}
            </div>
            <textarea
              rows={4}
              value={editingPolicyText}
              onChange={(e) => setEditingPolicyText(e.target.value)}
              className="w-full bg-[#FFF5FC] border border-[#EED9F0] rounded-2xl p-3.5 text-sm text-[#301050] focus:outline-none focus:border-[#F10082]"
            />
            <div className="flex gap-3">
              <PrimaryButton fullWidth={false} onClick={() => void publishPolicy()} className="px-7">
                Publish update
              </PrimaryButton>
              <OutlineButton fullWidth={false} onClick={() => setEditingPolicyId(null)} className="px-7">
                Close editor
              </OutlineButton>
            </div>
          </div>
        )}
      </AdminLayout>
    );
  }

  // A72 • Security & integration settings
  if (screenId === 'A72') {
    const saveSecurity = async () => {
    await api('/api/admin/settings/security', {
      method: 'PUT',
      body: JSON.stringify({
        otpVerification: secOtp === 'Enabled',
        duplicateDetection: secDup === 'Enabled',
        adminTimeoutMin: Number(secTimeout) || 30,
        apiRateLimit: secRateLimit === 'Enabled',
        backupsEnabled: secBackups === 'Enabled',
      }),
    });
    notify('Security settings saved. Private call recording remains permanently disabled.', 'success');
  };

  return (
    <AdminLayout
      section="Settings"
      title="Security & integration settings"
      subtitle="Manage security and provider configuration"
      subLinks={[
        { label: 'App settings', screen: 'A70' },
        { label: 'Policies', screen: 'A71' },
        { label: 'Security', screen: 'A72' },
      ]}
      primaryAction={{ label: 'Save security settings', onClick: () => void saveSecurity() }}
    >
      <div className="jod-gloss-card border border-[#EED9F0] rounded-[22px] sm:rounded-3xl shadow-[0_8px_24px_rgba(48,16,80,0.06)] p-6">
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <SelectInput label="OTP verification" value={secOtp} onChange={(e) => setSecOtp(e.target.value)} options={['Enabled', 'Disabled']} />
          <SelectInput label="Duplicate detection" value={secDup} onChange={(e) => setSecDup(e.target.value)} options={['Enabled', 'Disabled']} />
          <FormInput
            label="Private call recording"
            value="Disabled (Locked by privacy policy)"
            readOnly
            className="bg-[#FFF5FC] text-[#765C89]"
          />
          <FormInput label="Admin timeout (min)" type="number" value={secTimeout} onChange={(e) => setSecTimeout(e.target.value)} />
          <SelectInput label="API rate limit" value={secRateLimit} onChange={(e) => setSecRateLimit(e.target.value)} options={['Enabled', 'Disabled']} />
          <SelectInput label="Backups" value={secBackups} onChange={(e) => setSecBackups(e.target.value)} options={['Enabled', 'Disabled']} />
          <FormInput
            label="Provider keys"
            value="Masked (Server-side environment only)"
            readOnly
            className="bg-[#FFF5FC] text-[#765C89]"
          />
        </div>
        <div className="flex gap-3">
          <PrimaryButton fullWidth={false} onClick={() => void saveSecurity()} className="px-7">
            Save security settings
          </PrimaryButton>
          <OutlineButton fullWidth={false} onClick={() => navigate('A66')} className="px-7">
            Cancel / Back
          </OutlineButton>
        </div>
      </div>
    </AdminLayout>
  );
  }

  // A73 • Onboarding & KYC Funnel
  if (screenId === 'A73') {
    const onboardingRows = db.users
      .filter((u) => u.role === 'male' || u.role === 'female')
      .map((u) => ({
        id: u.id,
        jodId: u.jodId,
        name: u.displayName,
        role: u.role === 'female' ? 'Female Creator' : 'Male User',
        otp: u.mobileVerified ? 'Verified' : 'Pending',
        consent: u.ageConsentAccepted ? 'Accepted' : 'Pending',
        kyc: u.verificationStatus,
        createdAt: u.createdAt,
      }));
    return (
      <AdminLayout
        section="Users"
        title="Onboarding & KYC funnel"
        subtitle="Track registration, OTP, 18+ consent & KYC status"
        subLinks={[
          { label: 'Male users', screen: 'A04' },
          { label: 'Female profiles', screen: 'A06' },
          { label: 'Onboarding funnel', screen: 'A73' },
          { label: 'Leaderboard', screen: 'A74' },
        ]}
        primaryAction={{ label: 'Export funnel', onClick: () => void downloadCsv('users') }}
      >
        <AdminDataTable
          rows={onboardingRows}
          statusExtractor={(r) => r.kyc}
          columns={[
            { key: 'jodId', label: 'JOD ID', render: (r) => <span className="font-semibold">{r.jodId}</span> },
            { key: 'name', label: 'Name', render: (r) => r.name },
            { key: 'role', label: 'Portal', render: (r) => r.role },
            { key: 'otp', label: 'OTP', render: (r) => <StatusText status={r.otp} /> },
            { key: 'consent', label: '18+ Consent', render: (r) => <StatusText status={r.consent} /> },
            { key: 'kyc', label: 'KYC Status', render: (r) => <StatusText status={r.kyc} /> },
            { key: 'date', label: 'Joined', render: (r) => r.createdAt },
          ]}
        />
      </AdminLayout>
    );
  }

  // A74 • Creator Leaderboard
  if (screenId === 'A74') {
    const creators = db.users
      .filter((u) => u.role === 'female')
      .sort((a, b) => b.lifetimeEarnings - a.lifetimeEarnings);
    return (
      <AdminLayout
        section="Users"
        title="Creator leaderboard"
        subtitle="Top earning creators, ratings & availability"
        subLinks={[
          { label: 'Male users', screen: 'A04' },
          { label: 'Female profiles', screen: 'A06' },
          { label: 'Onboarding funnel', screen: 'A73' },
          { label: 'Leaderboard', screen: 'A74' },
        ]}
        primaryAction={{ label: 'Export creators', onClick: () => void downloadCsv('earnings') }}
      >
        <AdminDataTable
          rows={creators}
          statusExtractor={(u) => u.availabilityStatus}
          columns={[
            { key: 'jodId', label: 'Creator ID', render: (u) => <span className="font-semibold">{u.jodId}</span> },
            { key: 'name', label: 'Creator', render: (u) => u.displayName },
            { key: 'rating', label: 'Rating', render: (u) => `${u.rating.toFixed(1)} ★ (${u.ratingCount})` },
            { key: 'avail', label: 'Status', render: (u) => <StatusText status={u.availabilityStatus} /> },
            { key: 'today', label: 'Today', render: (u) => formatInr(u.todayEarnings) },
            { key: 'life', label: 'Lifetime', render: (u) => formatInr(u.lifetimeEarnings) },
          ]}
        />
      </AdminLayout>
    );
  }

  // A75 • Blocked Users Matrix
  if (screenId === 'A75') {
    const blockRows = db.users.flatMap((u) =>
      (u.blockedUserIds || []).map((targetId, idx) => ({
        id: `${u.id}-${targetId}-${idx}`,
        blockerId: u.jodId,
        blockerName: u.displayName,
        blockedId: targetId,
        portal: u.role === 'female' ? 'Female Creator' : 'Male App',
        status: 'Blocked',
      }))
    );
    return (
      <AdminLayout
        section="Safety"
        title="Blocked users matrix"
        subtitle="Review user-to-user blocks across Male & Female panels"
        subLinks={SAFETY_LINKS}
        primaryAction={{ label: 'View complaints', onClick: () => navigate('A57') }}
      >
        <AdminDataTable
          rows={blockRows}
          columns={[
            { key: 'blocker', label: 'Blocked By', render: (b) => `${b.blockerName} (${b.blockerId})` },
            { key: 'portal', label: 'Portal', render: (b) => b.portal },
            { key: 'target', label: 'Blocked ID', render: (b) => <span className="font-semibold">{b.blockedId}</span> },
            { key: 'status', label: 'Status', render: (b) => <StatusText status={b.status} /> },
          ]}
        />
      </AdminLayout>
    );
  }

  // A76 • All Users Master Directory (Section 3 of Scope of Work)
  const allUsers = db.users.filter((u) => u.role === 'male' || u.role === 'female');
  const displayedUsers =
    allUsersTab === 'today'
      ? allUsers.filter((u) => u.createdAt === '21 Dec' || u.createdAt === 'Just now' || u.createdAt === 'Today')
      : allUsers;
  const viewingUser = viewingUserId ? allUsers.find((u) => u.id === viewingUserId) ?? null : null;

  return (
    <AdminLayout
      section="Users"
      title="All users management"
      subtitle="Searchable master directory for every registered male & female user"
    >
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button
          type="button"
          onClick={() => setAllUsersTab('all')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
            allUsersTab === 'all'
              ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
              : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
          }`}
        >
          All Users ({allUsers.length})
        </button>
        <button
          type="button"
          onClick={() => setAllUsersTab('today')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
            allUsersTab === 'today'
              ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
              : 'bg-white text-[#52356B] border border-[#EED9F0] hover:bg-[#FFF5FA]'
          }`}
        >
          Today Registered Users (
          {allUsers.filter((u) => u.createdAt === '21 Dec' || u.createdAt === 'Just now' || u.createdAt === 'Today').length})
        </button>
      </div>

      <AdminDataTable
        rows={displayedUsers}
        statusExtractor={(u) => u.status}
        columns={[
          { key: 'jodId', label: 'User ID', render: (u) => <span className="font-semibold">{u.jodId}</span> },
          {
            key: 'name',
            label: 'User',
            render: (u) => (
              <div className="flex items-center gap-2">
                {u.avatarUrl ? (
                  <img
                    src={u.avatarUrl}
                    alt={u.displayName}
                    className="w-7 h-7 rounded-full object-cover border border-[#EED9F0]"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#FCE5F4] text-[#7200D7] font-bold text-xs flex items-center justify-center border border-[#EED9F0]">
                    {(u.displayName || 'U')[0]}
                  </div>
                )}
                <div>
                  <div className="font-bold text-[#250842]">{u.displayName}</div>
                  <div className="text-[11px] text-[#6B5082]">{u.email}</div>
                </div>
              </div>
            ),
          },
          { key: 'gender', label: 'Gender', render: (u) => (u.role === 'female' ? 'Female' : 'Male') },
          {
            key: 'kyc',
            label: 'Verification Status',
            render: (u) => <StatusText status={u.verificationStatus} />,
          },
          {
            key: 'action',
            label: 'Actions',
            render: (u) => (
              <button
                type="button"
                onClick={() => setViewingUserId(u.id)}
                className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
              >
                View
              </button>
            ),
          },
        ]}
      />

      {viewingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setViewingUserId(null)}
        >
          <div
            className="w-full max-w-lg rounded-[26px] bg-white border border-[#EED9F0] shadow-[0_24px_60px_rgba(37,8,66,0.28)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#FF0084] to-[#7200D7] px-5 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <img
                  src={viewingUser.avatarUrl || '/src/assets/images/profile_male_onboarding.jpg'}
                  alt={viewingUser.displayName}
                  className="w-12 h-12 rounded-full object-cover border-2 border-white/80"
                />
                <div>
                  <h3 className="text-base font-extrabold leading-tight">{viewingUser.displayName}</h3>
                  <p className="text-xs text-white/85">{viewingUser.jodId} • {viewingUser.role === 'female' ? 'Female Creator' : 'Male User'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingUserId(null)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-sm flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                <div className="text-[#6B5082] font-semibold">User ID</div>
                <div className="text-[#250842] font-bold mt-0.5">{viewingUser.jodId}</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                <div className="text-[#6B5082] font-semibold">Gender & Age</div>
                <div className="text-[#250842] font-bold mt-0.5">
                  {viewingUser.role === 'female' ? 'Female' : 'Male'} • {viewingUser.age} yrs
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                <div className="text-[#6B5082] font-semibold">Email</div>
                <div className="text-[#250842] font-bold mt-0.5 break-all">{viewingUser.email}</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                <div className="text-[#6B5082] font-semibold">Mobile</div>
                <div className="text-[#250842] font-bold mt-0.5">{viewingUser.mobile || '—'}</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                <div className="text-[#6B5082] font-semibold">City</div>
                <div className="text-[#250842] font-bold mt-0.5">{viewingUser.city || '—'}</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                <div className="text-[#6B5082] font-semibold">Wallet / Earnings</div>
                <div className="text-[#250842] font-bold mt-0.5">
                  {viewingUser.role === 'female'
                    ? formatInr(viewingUser.availableEarnings)
                    : `${Math.floor(viewingUser.purchasedCoins + viewingUser.bonusCoins)} coins`}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                <div className="text-[#6B5082] font-semibold">Verification Status</div>
                <div className="mt-0.5">
                  <StatusText status={viewingUser.verificationStatus} />
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                <div className="text-[#6B5082] font-semibold">Account Status</div>
                <div className="mt-0.5">
                  <StatusText status={viewingUser.status} />
                </div>
              </div>
              <div className="col-span-2 p-3 rounded-2xl bg-[#FFF6FB] border border-[#F5D8EB]">
                <div className="text-[#6B5082] font-semibold">Registered On</div>
                <div className="text-[#250842] font-bold mt-0.5">{viewingUser.createdAt}</div>
              </div>
            </div>

            <div className="px-5 py-4 bg-[#FDF8FC] border-t border-[#F1DCF4] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = viewingUser.role === 'female' ? 'A07' : 'A05';
                  const uid = viewingUser.id;
                  setViewingUserId(null);
                  navigate(target, { userId: uid });
                }}
                className="px-4 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs font-bold hover:bg-[#F7D1EA] cursor-pointer"
              >
                Edit User
              </button>
              <button
                type="button"
                onClick={async () => {
                  const uid = viewingUser.id;
                  const name = viewingUser.displayName;
                  try {
                    await api(`/api/admin/users/${uid}`, { method: 'DELETE' });
                    setViewingUserId(null);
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
                onClick={() => setViewingUserId(null)}
                className="px-4 py-2 rounded-full bg-white border border-[#EED9F0] text-[#52356B] text-xs font-bold hover:bg-[#FFF5FA] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
