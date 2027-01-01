export type UserRole = 'male' | 'female' | 'admin';

export type AdminRoleType = 'Super admin' | 'Moderator' | 'Finance' | 'Support' | 'Marketing';

export type VerificationStatus = 'Pending' | 'Approved' | 'Rejected';

export type MembershipTier = 'Standard Member' | 'Gold Member' | 'Premium Member';

export type AvailabilityStatus = 'Online' | 'Busy' | 'Offline';

export type ServiceType =
  | 'private_chat'
  | 'audio_call'
  | 'video_call'
  | 'random_chat'
  | 'random_audio'
  | 'random_video'
  | 'live_viewing'
  | 'group_participant';

export type WithdrawalStatus = 'Pending' | 'Under review' | 'Approved' | 'Processing' | 'Paid' | 'Rejected';

export type PortalType = 'onboarding' | 'male' | 'female' | 'admin';

export interface UserAvailability {
  online: boolean;
  acceptChat: boolean;
  audioCalls: boolean;
  videoCalls: boolean;
  randomMatching: boolean;
  groupRequests: boolean;
}

export interface PrivacySettings {
  onlineVisibility: boolean;
  randomRequests: boolean;
  profileDiscovery: boolean;
  readReceipts: boolean;
  showGeneralLocation: boolean;
}

export interface NotificationSettings {
  newChats: boolean;
  incomingCalls: boolean;
  liveInvitations: boolean;
  giftsEarnings: boolean;
  promotions: boolean;
}

export interface BankAccount {
  id: string;
  userId: string;
  accountHolder: string;
  bankName: string;
  accountNumberMasked: string;
  ifsc: string;
  upiId?: string;
  verified: boolean;
  isPrimary: boolean;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  jodId: string;
  role: UserRole;
  adminRole?: AdminRoleType;
  name: string;
  displayName: string;
  email: string;
  mobile: string;
  passwordHash: string;
  dob: string;
  age: number;
  city: string;
  latitude?: number;
  longitude?: number;
  locationLabel?: string;
  languages: string[];
  interests: string[];
  bio: string;
  avatarUrl: string;
  photos: string[];
  aiAvatarUrl?: string;
  aiAvatarStyle?: string;
  isAiAvatarActive?: boolean;
  mobileVerified: boolean;
  emailVerified: boolean;
  ageConsentAccepted: boolean;
  status: 'Active' | 'Suspended' | 'Pending' | 'Inactive';
  suspensionReason?: string;
  createdAt: string;

  // Male fields
  membershipTier?: MembershipTier;
  totalRechargedInr?: number;
  purchasedCoins: number;
  bonusCoins: number;
  freeAudioSeconds: number;
  freeVideoSeconds: number;
  freeChatMessages: number;
  freeTalkExpiry: string;
  dailyCheckInDay: number;
  lastCheckInDate?: string;
  favourites: string[];

  // Female fields
  nickname?: string;
  verificationStatus: VerificationStatus;
  verificationRejectionReason?: string;
  verificationNextStep?: string;
  selfieStatus: 'Verified' | 'Pending' | 'Rejected';
  identityStatus: 'Verified' | 'Pending' | 'Rejected';
  voiceStatus?: 'Verified' | 'Pending' | 'Rejected';
  selfieUrl?: string;
  idDocumentUrl?: string;
  kycDocType?: string;
  voiceVerificationUrl?: string;
  voicePromptText?: string;
  panNumber?: string;
  bankAccountNumber?: string;
  upiId?: string;
  customDesignation?: string;
  assignedShift?: string;
  allowedPages?: string[];
  availabilityStatus: AvailabilityStatus;
  availability: UserAvailability;
  rating: number;
  ratingCount: number;
  availableEarnings: number;
  pendingEarnings: number;
  lifetimeEarnings: number;
  totalPaid: number;
  todayEarnings: number;
  featuredPlacement?: string;
  featuredPriority?: 'High' | 'Normal' | 'Low';
  isFeatured?: boolean;

  // Shared settings
  privacy: PrivacySettings;
  notificationSettings: NotificationSettings;
  blockedUserIds: string[];
  twoFactorEnabled?: boolean;
}

export interface ServiceRateConfig {
  id: ServiceType;
  label: string;
  maleCoinsPerMin: number;
  femaleRupeesPerMin: number;
  billingInterval: 'Per second';
  minimumBilled: string;
  effectiveDate: string;
  status: 'Active' | 'Inactive';
}

export interface CommissionRules {
  model: 'Fixed rate / Percentage' | 'Percentage';
  coinValueInr?: number;
  femaleSharePct: number;
  platformGrossSharePct: number;
  giftSharePct: number;
  groupPerParticipantEnabled: boolean;
  effectiveDate: string;
}

export interface ProfileRateOverride {
  id: string;
  creatorId: string;
  creatorName: string;
  service: string;
  globalRate: string;
  overrideRate: string;
  effectiveDate: string;
  status: 'Active' | 'Pending' | 'Inactive';
}

export interface CoinPackage {
  id: string;
  name: string;
  coins: number;
  bonusCoins: number;
  bonusType?: 'coins' | 'percent';
  bonusPercent?: number;
  priceInr: number;
  sku: string;
  startDate: string;
  displayOrder: number;
  status: 'Active' | 'Inactive';
}

export interface GiftItem {
  id: string;
  name: string;
  category: string;
  coins: number;
  creatorRupees: number;
  icon: 'rose' | 'heart' | 'teddy' | 'diamond' | 'crown' | 'star';
  status: 'Active' | 'Inactive';
  sortOrder: number;
}

export interface ConnectionRequest {
  id: string;
  maleId: string;
  maleName: string;
  femaleId: string;
  femaleName: string;
  serviceType: ServiceType;
  isRandom: boolean;
  maleCoinsPerMin: number;
  femaleRupeesPerMin: number;
  status: 'Pending' | 'Accepted' | 'Declined' | 'Cancelled' | 'Timed out' | 'Ended';
  createdAt: string;
  acceptedAt?: string;
  endedAt?: string;
  sessionId?: string;
}

export interface ActiveSession {
  id: string;
  code: string;
  serviceType: ServiceType;
  maleId: string;
  maleName: string;
  femaleId: string;
  femaleName: string;
  maleCoinsPerMin: number;
  femaleRupeesPerMin: number;
  startedAt: string;
  endedAt?: string;
  durationSeconds: number;
  freeSecondsUsed: number;
  paidSecondsUsed: number;
  coinsDeducted: number;
  femaleEarningsInr: number;
  status: 'Active' | 'Completed' | 'Settled' | 'Declined';
  reported: boolean;
  recordingDisabled: true;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  kind: 'text' | 'gift' | 'photo';
  giftName?: string;
  giftCoins?: number;
  createdAt: string;
}

export interface Conversation {
  id: string;
  maleId: string;
  femaleId: string;
  status: 'Active' | 'Pending' | 'Muted';
  mutedBy: string[];
  lastMessage: string;
  lastMessageAt: string;
  unreadMale: number;
  unreadFemale: number;
  activeSessionId?: string;
}

export interface LiveStream {
  id: string;
  code: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  title: string;
  description: string;
  language: string;
  audience: 'Public' | 'Followers';
  viewerCount: number;
  uniqueViewers: number;
  durationSeconds: number;
  giftsCoins: number;
  viewingEarningsInr: number;
  giftEarningsInr: number;
  status: 'Live' | 'Ended' | 'Moderated';
  commentsMuted: boolean;
  startedAt: string;
  endedAt?: string;
  viewers: Array<{
    userId: string;
    name: string;
    activity: string;
    minutes: number;
    blocked?: boolean;
  }>;
  comments: Array<{
    id: string;
    userId: string;
    userName: string;
    text: string;
    createdAt: string;
  }>;
  reportedReason?: string;
}

export interface GroupRoom {
  id: string;
  code: string;
  name: string;
  description: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  roomType: 'Audio' | 'Video';
  language: string;
  capacity: number;
  visibility: 'Public' | 'Private';
  entryChargeCoins: number;
  participantRateCoins: number;
  hostEarningPerParticipant: number;
  durationSeconds: number;
  billableParticipantMinutes: number;
  roomIncomeInr: number;
  giftIncomeInr: number;
  status: 'Active' | 'Scheduled' | 'Ended';
  locked: boolean;
  participants: Array<{
    userId: string;
    name: string;
    initial: string;
    avatar?: string;
    role: 'Host' | 'Speaker' | 'Listener';
    muted: boolean;
  }>;
  speakerRequests: Array<{
    userId: string;
    name: string;
    initial: string;
    requestedAt: string;
  }>;
  messages?: Array<{
    id: string;
    userId: string;
    userName: string;
    text: string;
    createdAt: string;
  }>;
  reportedReason?: string;
  createdAt: string;
}

export interface CoinLedgerEntry {
  id: string;
  code: string;
  userId: string;
  userName: string;
  type: 'Recharge' | 'Video' | 'Audio' | 'Chat' | 'Live' | 'Group' | 'Gift' | 'Free reward' | 'Refund';
  delta: number;
  balanceAfter: number;
  description: string;
  referenceId?: string;
  createdAt: string;
}

export interface EarningLedgerEntry {
  id: string;
  code: string;
  creatorId: string;
  creatorName: string;
  counterpartyName: string;
  service: 'Video' | 'Audio' | 'Chat' | 'Live' | 'Group' | 'Gift';
  billableMinutes: number;
  rateLabel: string;
  amountInr: number;
  settlementStatus: 'Settled' | 'Pending';
  sessionCode?: string;
  createdAt: string;
}

export interface GiftTransaction {
  id: string;
  code: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  giftId: string;
  giftName: string;
  coins: number;
  creatorRupees: number;
  context: 'Chat' | 'Call' | 'Live' | 'Group';
  status: 'Settled' | 'Completed';
  createdAt: string;
}

export interface PaymentTransaction {
  id: string;
  code: string;
  userId: string;
  userName: string;
  packageName: string;
  coinsCredited: number;
  bonusCoins: number;
  amountInr: number;
  reference: string;
  status: 'Success' | 'Failed' | 'Refunded';
  createdAt: string;
}

export interface RefundRequest {
  id: string;
  code: string;
  userId: string;
  userName: string;
  paymentCode: string;
  amountInr: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
}

export interface WithdrawalRequest {
  id: string;
  code: string;
  creatorId: string;
  creatorName: string;
  amountInr: number;
  feeInr: number;
  netPayoutInr: number;
  bankLabel: string;
  bankVerified: boolean;
  accountHolder?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  upiId?: string;
  panNumber?: string;
  status: WithdrawalStatus;
  transferId?: string;
  decisionNote?: string;
  rejectionReason?: string;
  requestedAt: string;
  paidAt?: string;
}

export interface ProfileRating {
  id: string;
  code: string;
  authorId: string;
  authorName: string;
  creatorId: string;
  creatorName: string;
  stars: number;
  interactionType: string;
  comment: string;
  flagReason?: string;
  status: 'Submitted' | 'Approved' | 'Flagged' | 'Removed';
  createdAt: string;
}

export interface SafetyReport {
  id: string;
  code: string;
  reporterId: string;
  reporterName: string;
  targetId: string;
  targetName: string;
  category: string;
  description: string;
  evidence?: string;
  interactionRef?: string;
  priority: 'High' | 'Normal' | 'Low';
  assignedTo: string;
  status: 'Under review' | 'Investigating' | 'Resolved' | 'Dismissed';
  decisionNote?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  code: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  category: string;
  subject: string;
  priority: 'High' | 'Normal' | 'Low';
  assignedTo: string;
  status: 'Under review' | 'Open' | 'Resolved' | 'Closed';
  attachmentUrl?: string;
  createdAt: string;
  messages: Array<{
    id: string;
    senderRole: 'user' | 'support';
    senderName: string;
    text: string;
    createdAt: string;
  }>;
}

export interface DeletionRequest {
  id: string;
  code: string;
  userId: string;
  userName: string;
  role: 'Male' | 'Female';
  fundsStatus: 'Settled' | 'Pending' | 'No balance';
  requestedAt: string;
  status: 'Pending' | 'Approved' | 'Blocked';
}

export interface FreeCoinCampaign {
  id: string;
  name: string;
  rewardCoins: number;
  audience: string;
  eligibility: string;
  claimLimit: string;
  expiry: string;
  status: 'Active' | 'Pending' | 'Completed' | 'Inactive';
}

export interface FreeTalkOffer {
  id: string;
  name: string;
  service: 'Audio' | 'Video' | 'Chat';
  allowanceLabel: string;
  allowanceSeconds: number;
  audience: string;
  creatorPaid: 'Platform funded';
  claimLimit: string;
  expiry: string;
  status: 'Active' | 'Pending' | 'Completed' | 'Inactive';
}

export interface RewardClaimLog {
  id: string;
  code: string;
  userId: string;
  userName: string;
  campaign: string;
  amountLabel: string;
  claimedAt: string;
  status: 'Credited' | 'Expired';
}

export interface HomeBanner {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  audience: string;
  placement: string;
  actionTarget: string;
  startDate: string;
  expiryDate: string;
  status: 'Active' | 'Pending' | 'Completed' | 'Inactive';
}

export interface NotificationCampaign {
  id: string;
  title: string;
  message: string;
  audience: string;
  channel: 'Push' | 'In-app' | 'Push + in-app';
  redirect: string;
  scheduledAt: string;
  status: 'Sent' | 'Scheduled' | 'Draft';
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  timeLabel: string;
  createdAtMs?: number;
  read: boolean;
  targetScreen?: string;
  creatorId?: string;
  liveId?: string;
  conversationId?: string;
}

export interface AiAvatarStyle {
  id: string;
  name: string;
  enabled: boolean;
  cost: 'Free' | string;
  previewUrl: string;
}

export interface AiAvatarReviewItem {
  id: string;
  creatorId: string;
  creatorName: string;
  avatarUrl: string;
  aiLabelled: boolean;
  reportReason: string;
  status: 'Pending' | 'Approved' | 'Removed';
}

export interface AiGenerationSettings {
  provider: string;
  dailyLimit: number;
  cost: string;
  labelRequired: boolean;
  contentFilter: boolean;
  status: 'Enabled' | 'Disabled';
}

export interface RandomMatchingSettings {
  randomChat: boolean;
  randomAudio: boolean;
  randomVideo: boolean;
  requestTimeoutSec: number;
  dailyLimit: number;
  requireAdultVerification: boolean;
}

export interface GroupRoomSettings {
  audioRooms: boolean;
  videoRooms: boolean;
  maxParticipants: number;
  paidEntry: 'Optional' | 'Required' | 'Disabled';
  perParticipantBilling: boolean;
  speakerApproval: 'Required' | 'Optional';
}

export interface RolePermissionRow {
  module: string;
  superAdmin: 'Full' | 'Manage' | 'View' | 'None';
  moderator: 'Full' | 'Manage' | 'View' | 'None';
  finance: 'Full' | 'Manage' | 'View' | 'None';
  support: 'Full' | 'Manage' | 'View' | 'None';
}

export interface AuditLogEntry {
  id: string;
  code: string;
  adminName: string;
  module: string;
  action: string;
  timestamp: string;
  result: 'Success' | 'Pending' | 'Denied';
}

export interface AppSettingsConfig {
  appName: string;
  logo: string;
  minAge: number;
  supportEmail: string;
  maintenanceMode: boolean;
  minimumVersion: string;
  femaleVerificationRequired: boolean;
  signupFreeTalkEnabled?: boolean;
  signupFreeAudioMinutes?: number;
  signupFreeVideoMinutes?: number;
  signupFreeChatMessages?: number;
  signupBonusCoins?: number;
  signupFreeTalkExpiryDays?: number;
}

export interface PolicyDocument {
  id: string;
  title: string;
  subtitle: string;
  status: 'Published' | 'Draft';
  content: string;
  updatedAt: string;
}

export interface SecuritySettingsConfig {
  otpVerification: boolean;
  duplicateDetection: boolean;
  privateCallRecording: false; // Strictly disabled
  adminTimeoutMin: number;
  apiRateLimit: boolean;
  backupsEnabled: boolean;
  providerKeysStatus: 'Masked';
}

export interface StaffSalaryRecord {
  id: string;
  staffId: string;
  staffName?: string;
  designation?: string;
  month?: string;
  base: number;
  bonus: number;
  deduction: number;
  netPayable?: number;
  mode: string;
  status: 'Paid' | 'Pending';
  paidDate: string;
}

export interface DatabaseState {
  users: UserAccount[];
  bankAccounts: BankAccount[];
  serviceRates: ServiceRateConfig[];
  commissionRules: CommissionRules;
  rateOverrides: ProfileRateOverride[];
  coinPackages: CoinPackage[];
  gifts: GiftItem[];
  requests: ConnectionRequest[];
  sessions: ActiveSession[];
  conversations: Conversation[];
  messages: ChatMessage[];
  liveStreams: LiveStream[];
  groupRooms: GroupRoom[];
  coinLedger: CoinLedgerEntry[];
  earningLedger: EarningLedgerEntry[];
  giftTransactions: GiftTransaction[];
  payments: PaymentTransaction[];
  refunds: RefundRequest[];
  withdrawals: WithdrawalRequest[];
  ratings: ProfileRating[];
  reports: SafetyReport[];
  tickets: SupportTicket[];
  deletionRequests: DeletionRequest[];
  freeCoinCampaigns: FreeCoinCampaign[];
  freeTalkOffers: FreeTalkOffer[];
  rewardClaims: RewardClaimLog[];
  banners: HomeBanner[];
  notificationCampaigns: NotificationCampaign[];
  notifications: UserNotification[];
  aiAvatarStyles: AiAvatarStyle[];
  aiAvatarReviews: AiAvatarReviewItem[];
  aiSettings: AiGenerationSettings;
  randomSettings: RandomMatchingSettings;
  groupSettings: GroupRoomSettings;
  rolePermissions: RolePermissionRow[];
  auditLogs: AuditLogEntry[];
  appSettings: AppSettingsConfig;
  policies: PolicyDocument[];
  securitySettings: SecuritySettingsConfig;
  staffSalaries?: StaffSalaryRecord[];
  payrollSettlementDay?: number;
  counters: Record<string, number>;
}
