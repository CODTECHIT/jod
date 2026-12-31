import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  ActiveSession,
  AuditLogEntry,
  BankAccount,
  CoinLedgerEntry,
  DatabaseState,
  EarningLedgerEntry,
  ServiceType,
  UserAccount,
  UserRole,
} from '../shared/types.ts';
import { pool, withTransaction } from './db/pool.ts';
import { createProductionConfigState } from './db/bootstrap.ts';
import { languagesOverlap } from '../shared/languages.ts';

const SESSION_SECRET =
  process.env.JWT_ACCESS_SECRET ||
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(process.env.DATABASE_URL || 'jod-dev-secret').digest('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export interface AuthTokenPayload {
  userId: string;
  role: UserRole;
  adminRole?: string;
  exp: number;
}

export function signToken(payload: Omit<AuthTokenPayload, 'exp'>, ttlMs = 1000 * 60 * 60 * 24 * 7): string {
  const full: AuthTokenPayload = {
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token: string): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (!parsed.userId || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function formatShortDate(date = new Date()): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

export function formatDateTime(date = new Date()): string {
  const d = formatShortDate(date);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${d} ${hh}:${mm}`;
}

export function computeAgeFromDob(dob: string): number {
  const clean = dob.trim();
  let parsed: Date | null = null;
  if (/^\d{2}\s*\/\s*\d{2}\s*\/\s*\d{4}$/.test(clean)) {
    const [dd, mm, yyyy] = clean.split('/').map((s) => Number(s.trim()));
    parsed = new Date(yyyy, mm - 1, dd);
  } else {
    const dt = new Date(clean);
    if (!Number.isNaN(dt.getTime())) parsed = dt;
  }
  if (!parsed || Number.isNaN(parsed.getTime())) return 0;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const m = now.getMonth() - parsed.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < parsed.getDate())) age--;
  return age;
}

const COLLECTION_KEYS = [
  'serviceRates',
  'rateOverrides',
  'coinPackages',
  'gifts',
  'requests',
  'sessions',
  'conversations',
  'messages',
  'liveStreams',
  'groupRooms',
  'giftTransactions',
  'payments',
  'refunds',
  'withdrawals',
  'ratings',
  'reports',
  'tickets',
  'deletionRequests',
  'freeCoinCampaigns',
  'freeTalkOffers',
  'rewardClaims',
  'banners',
  'notificationCampaigns',
  'notifications',
  'aiAvatarStyles',
  'aiAvatarReviews',
  'policies',
  'staffSalaries',
] as const;

const SINGLETON_KEYS = [
  'commissionRules',
  'aiSettings',
  'randomSettings',
  'groupSettings',
  'rolePermissions',
  'appSettings',
  'securitySettings',
  'counters',
] as const;

function rowToUser(r: any): UserAccount {
  return {
    id: r.id,
    jodId: r.jod_id,
    role: r.role,
    adminRole: r.admin_role || undefined,
    name: r.name,
    displayName: r.display_name,
    email: r.email || '',
    mobile: r.mobile || '',
    passwordHash: r.password_hash,
    dob: r.dob || '',
    age: Number(r.age || 18),
    city: r.city || '',
    latitude: r.latitude !== null && r.latitude !== undefined ? Number(r.latitude) : undefined,
    longitude: r.longitude !== null && r.longitude !== undefined ? Number(r.longitude) : undefined,
    locationLabel: r.location_label || undefined,
    languages: Array.isArray(r.languages) ? r.languages : [],
    interests: Array.isArray(r.interests) ? r.interests : [],
    bio: r.bio || '',
    avatarUrl: r.avatar_url || '',
    photos: Array.isArray(r.photos) ? r.photos : [],
    aiAvatarUrl: r.ai_avatar_url || undefined,
    aiAvatarStyle: r.ai_avatar_style || undefined,
    isAiAvatarActive: Boolean(r.is_ai_avatar_active),
    mobileVerified: Boolean(r.mobile_verified),
    emailVerified: Boolean(r.email_verified),
    ageConsentAccepted: Boolean(r.age_consent_accepted),
    status: r.status,
    suspensionReason: r.suspension_reason || undefined,
    createdAt: r.created_at,
    purchasedCoins: Number(r.purchased_coins || 0),
    bonusCoins: Number(r.bonus_coins || 0),
    freeAudioSeconds: Number(r.free_audio_seconds || 0),
    freeVideoSeconds: Number(r.free_video_seconds || 0),
    freeChatMessages: Number(r.free_chat_messages || 0),
    freeTalkExpiry: r.free_talk_expiry || '',
    dailyCheckInDay: Number(r.daily_check_in_day || 0),
    lastCheckInDate: r.last_check_in_date || undefined,
    favourites: Array.isArray(r.favourites) ? r.favourites : [],
    verificationStatus: r.verification_status,
    verificationRejectionReason: r.verification_rejection_reason || undefined,
    verificationNextStep: r.verification_next_step || undefined,
    selfieStatus: r.selfie_status,
    identityStatus: r.identity_status,
    selfieUrl: r.selfie_url || undefined,
    idDocumentUrl: r.id_document_url || undefined,
    nickname: r.nickname || undefined,
    kycDocType: r.kyc_doc_type || undefined,
    voiceVerificationUrl: r.voice_verification_url || undefined,
    voicePromptText: r.voice_prompt_text || undefined,
    voiceStatus: r.voice_status || undefined,
    panNumber: r.pan_number || undefined,
    bankAccountNumber: r.bank_account_number || undefined,
    upiId: r.upi_id || undefined,
    customDesignation: r.custom_designation || undefined,
    assignedShift: r.assigned_shift || undefined,
    allowedPages: Array.isArray(r.allowed_pages) ? r.allowed_pages : [],
    availabilityStatus: r.availability_status,
    availability: r.availability || {
      online: false,
      acceptChat: true,
      audioCalls: true,
      videoCalls: true,
      randomMatching: true,
      groupRequests: true,
    },
    rating: Number(r.rating || 0),
    ratingCount: Number(r.rating_count || 0),
    availableEarnings: Number(r.available_earnings || 0),
    pendingEarnings: Number(r.pending_earnings || 0),
    lifetimeEarnings: Number(r.lifetime_earnings || 0),
    totalPaid: Number(r.total_paid || 0),
    todayEarnings: Number(r.today_earnings || 0),
    featuredPlacement: r.featured_placement || undefined,
    featuredPriority: r.featured_priority || undefined,
    isFeatured: Boolean(r.is_featured),
    privacy: r.privacy || {
      onlineVisibility: true,
      randomRequests: true,
      profileDiscovery: true,
      readReceipts: true,
      showGeneralLocation: true,
    },
    notificationSettings: r.notification_settings || {
      newChats: true,
      incomingCalls: true,
      liveInvitations: true,
      giftsEarnings: true,
      promotions: true,
    },
    blockedUserIds: Array.isArray(r.blocked_user_ids) ? r.blocked_user_ids : [],
    twoFactorEnabled: Boolean(r.two_factor_enabled),
  };
}

export function computeCreatorPayoutInr(durationSeconds: number, femaleRupeesPerMin: number): number {
  if (durationSeconds < 30) return 0;
  if (durationSeconds <= 80) return Number((femaleRupeesPerMin * 0.5).toFixed(2));
  return Number(((durationSeconds / 60) * femaleRupeesPerMin).toFixed(2));
}

class JodPgStore {
  private state: DatabaseState;
  private listeners: Set<(event: string, payload: unknown) => void> = new Set();
  private persistQueue: Promise<void> = Promise.resolve();
  private initialized = false;

  constructor() {
    this.state = createProductionConfigState(hashPassword(process.env.INITIAL_ADMIN_PASSWORD || 'Jod@2026'));
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    const schemaPath = path.resolve(process.cwd(), 'src/server/db/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schemaSql);

    const userCountRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM users');
    if (userCountRes.rows[0].cnt === 0) {
      const initialAdminPwd = process.env.INITIAL_ADMIN_PASSWORD || 'Jod@2026';
      this.state = createProductionConfigState(hashPassword(initialAdminPwd));
      await this.flushToPostgres();
      console.log('[PostgreSQL] Bootstrapped initial production configuration & Super Admin.');
    } else {
      await this.loadFromPostgres();
      console.log(`[PostgreSQL] Loaded ${this.state.users.length} users from database.`);
    }
    this.initialized = true;
  }

  private async loadFromPostgres(): Promise<void> {
    const base = createProductionConfigState(hashPassword(process.env.INITIAL_ADMIN_PASSWORD || 'Jod@2026'));
    const [usersRes, banksRes, coinRes, earnRes, auditRes, tablesRes, singletonsRes] = await Promise.all([
      pool.query('SELECT * FROM users ORDER BY created_ts DESC'),
      pool.query('SELECT * FROM bank_accounts'),
      pool.query('SELECT * FROM coin_ledger ORDER BY created_ts DESC LIMIT 2000'),
      pool.query('SELECT * FROM earning_ledger ORDER BY created_ts DESC LIMIT 2000'),
      pool.query('SELECT * FROM audit_logs ORDER BY created_ts DESC LIMIT 1000'),
      pool.query('SELECT collection_key, payload FROM app_state_tables'),
      pool.query('SELECT config_key, payload FROM app_singletons'),
    ]);

    base.users = usersRes.rows.map(rowToUser);
    base.bankAccounts = banksRes.rows.map((b): BankAccount => ({
      id: b.id,
      userId: b.user_id,
      accountHolder: b.account_holder,
      bankName: b.bank_name,
      accountNumberMasked: b.account_number_masked,
      ifsc: b.ifsc,
      upiId: b.upi_id || undefined,
      verified: Boolean(b.verified),
      isPrimary: Boolean(b.is_primary),
      createdAt: b.created_at,
    }));
    base.coinLedger = coinRes.rows.map((c): CoinLedgerEntry => ({
      id: c.id,
      code: c.code,
      userId: c.user_id,
      userName: c.user_name,
      type: c.type,
      delta: Number(c.delta),
      balanceAfter: Number(c.balance_after),
      description: c.description,
      referenceId: c.reference_id || undefined,
      createdAt: c.created_at,
    }));
    base.earningLedger = earnRes.rows.map((e): EarningLedgerEntry => ({
      id: e.id,
      code: e.code,
      creatorId: e.creator_id,
      creatorName: e.creator_name,
      counterpartyName: e.counterparty_name,
      service: e.service,
      billableMinutes: Number(e.billable_minutes),
      rateLabel: e.rate_label,
      amountInr: Number(e.amount_inr),
      settlementStatus: e.settlement_status,
      sessionCode: e.session_code || undefined,
      createdAt: e.created_at,
    }));
    base.auditLogs = auditRes.rows.map((a): AuditLogEntry => ({
      id: a.id,
      code: a.code,
      adminName: a.admin_name,
      module: a.module,
      action: a.action,
      timestamp: a.timestamp,
      result: a.result,
    }));

    const grouped: Record<string, any[]> = {};
    for (const row of tablesRes.rows) {
      if (!grouped[row.collection_key]) grouped[row.collection_key] = [];
      grouped[row.collection_key].push(row.payload);
    }
    for (const key of COLLECTION_KEYS) {
      if (grouped[key] && grouped[key].length > 0) {
        (base as any)[key] = grouped[key];
      }
    }

    for (const row of singletonsRes.rows) {
      if (SINGLETON_KEYS.includes(row.config_key)) {
        (base as any)[row.config_key] = row.payload;
      }
    }

    this.state = base;
  }

  private async flushToPostgres(): Promise<void> {
    const s = this.state;
    await withTransaction(async (client) => {
      // Sync users
      const userIds = s.users.map((u) => u.id);
      if (userIds.length > 0) {
        await client.query('DELETE FROM users WHERE NOT (id = ANY($1::text[]))', [userIds]);
      }
      for (const u of s.users) {
        await client.query(
          `INSERT INTO users (
            id, jod_id, role, admin_role, name, display_name, email, mobile, password_hash,
            dob, age, city, latitude, longitude, location_label, languages, interests, bio, avatar_url, photos, ai_avatar_url,
            ai_avatar_style, is_ai_avatar_active, mobile_verified, email_verified,
            age_consent_accepted, status, suspension_reason, created_at,
            purchased_coins, bonus_coins, free_audio_seconds, free_video_seconds,
            free_chat_messages, free_talk_expiry, daily_check_in_day, last_check_in_date,
            favourites, verification_status, verification_rejection_reason, verification_next_step,
            selfie_status, identity_status, selfie_url, id_document_url, custom_designation, assigned_shift, allowed_pages, availability_status, availability, rating, rating_count,
            available_earnings, pending_earnings, lifetime_earnings, total_paid, today_earnings,
            featured_placement, featured_priority, is_featured, privacy, notification_settings,
            blocked_user_ids, two_factor_enabled,
            nickname, kyc_doc_type, voice_verification_url, voice_prompt_text,
            voice_status, pan_number, bank_account_number, upi_id
          ) VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb,$17::jsonb,$18,$19,$20::jsonb,$21,
            $22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,$37,$38::jsonb,$39,$40,$41,
            $42,$43,$44,$45,$46,$47,$48::jsonb,$49,$50::jsonb,$51,$52,$53,$54,$55,$56,$57,$58,$59,$60,$61::jsonb,$62::jsonb,$63::jsonb,$64,
            $65,$66,$67,$68,$69,$70,$71,$72
          )
          ON CONFLICT (id) DO UPDATE SET
            jod_id=EXCLUDED.jod_id, role=EXCLUDED.role, admin_role=EXCLUDED.admin_role,
            name=EXCLUDED.name, display_name=EXCLUDED.display_name, email=EXCLUDED.email,
            mobile=EXCLUDED.mobile, password_hash=EXCLUDED.password_hash, dob=EXCLUDED.dob,
            age=EXCLUDED.age, city=EXCLUDED.city, latitude=EXCLUDED.latitude,
            longitude=EXCLUDED.longitude, location_label=EXCLUDED.location_label,
            languages=EXCLUDED.languages,
            interests=EXCLUDED.interests, bio=EXCLUDED.bio, avatar_url=EXCLUDED.avatar_url,
            photos=EXCLUDED.photos, ai_avatar_url=EXCLUDED.ai_avatar_url,
            ai_avatar_style=EXCLUDED.ai_avatar_style, is_ai_avatar_active=EXCLUDED.is_ai_avatar_active,
            mobile_verified=EXCLUDED.mobile_verified, email_verified=EXCLUDED.email_verified,
            age_consent_accepted=EXCLUDED.age_consent_accepted, status=EXCLUDED.status,
            suspension_reason=EXCLUDED.suspension_reason, purchased_coins=EXCLUDED.purchased_coins,
            bonus_coins=EXCLUDED.bonus_coins, free_audio_seconds=EXCLUDED.free_audio_seconds,
            free_video_seconds=EXCLUDED.free_video_seconds, free_chat_messages=EXCLUDED.free_chat_messages,
            free_talk_expiry=EXCLUDED.free_talk_expiry, daily_check_in_day=EXCLUDED.daily_check_in_day,
            last_check_in_date=EXCLUDED.last_check_in_date, favourites=EXCLUDED.favourites,
            verification_status=EXCLUDED.verification_status,
            verification_rejection_reason=EXCLUDED.verification_rejection_reason,
            verification_next_step=EXCLUDED.verification_next_step,
            selfie_status=EXCLUDED.selfie_status, identity_status=EXCLUDED.identity_status,
            selfie_url=EXCLUDED.selfie_url, id_document_url=EXCLUDED.id_document_url,
            custom_designation=EXCLUDED.custom_designation, assigned_shift=EXCLUDED.assigned_shift,
            allowed_pages=EXCLUDED.allowed_pages,
            availability_status=EXCLUDED.availability_status, availability=EXCLUDED.availability,
            rating=EXCLUDED.rating, rating_count=EXCLUDED.rating_count,
            available_earnings=EXCLUDED.available_earnings, pending_earnings=EXCLUDED.pending_earnings,
            lifetime_earnings=EXCLUDED.lifetime_earnings, total_paid=EXCLUDED.total_paid,
            today_earnings=EXCLUDED.today_earnings, featured_placement=EXCLUDED.featured_placement,
            featured_priority=EXCLUDED.featured_priority, is_featured=EXCLUDED.is_featured,
            privacy=EXCLUDED.privacy, notification_settings=EXCLUDED.notification_settings,
            blocked_user_ids=EXCLUDED.blocked_user_ids, two_factor_enabled=EXCLUDED.two_factor_enabled,
            nickname=EXCLUDED.nickname, kyc_doc_type=EXCLUDED.kyc_doc_type,
            voice_verification_url=EXCLUDED.voice_verification_url, voice_prompt_text=EXCLUDED.voice_prompt_text,
            voice_status=EXCLUDED.voice_status, pan_number=EXCLUDED.pan_number,
            bank_account_number=EXCLUDED.bank_account_number, upi_id=EXCLUDED.upi_id`,
          [
            u.id, u.jodId, u.role, u.adminRole || null, u.name, u.displayName, u.email, u.mobile, u.passwordHash,
            u.dob, u.age, u.city, u.latitude ?? null, u.longitude ?? null, u.locationLabel || null,
            JSON.stringify(u.languages || []), JSON.stringify(u.interests || []),
            u.bio, u.avatarUrl, JSON.stringify(u.photos || []), u.aiAvatarUrl || null,
            u.aiAvatarStyle || null, Boolean(u.isAiAvatarActive), Boolean(u.mobileVerified),
            Boolean(u.emailVerified), Boolean(u.ageConsentAccepted), u.status, u.suspensionReason || null,
            u.createdAt, Math.round(u.purchasedCoins), Math.round(u.bonusCoins),
            Math.round(u.freeAudioSeconds), Math.round(u.freeVideoSeconds), Math.round(u.freeChatMessages),
            u.freeTalkExpiry, Math.round(u.dailyCheckInDay), u.lastCheckInDate || null,
            JSON.stringify(u.favourites || []), u.verificationStatus, u.verificationRejectionReason || null,
            u.verificationNextStep || null, u.selfieStatus, u.identityStatus, u.selfieUrl || null,
            u.idDocumentUrl || null, u.customDesignation || null, u.assignedShift || null,
            JSON.stringify(u.allowedPages || []), u.availabilityStatus,
            JSON.stringify(u.availability || {}), u.rating, u.ratingCount, u.availableEarnings,
            u.pendingEarnings, u.lifetimeEarnings, u.totalPaid, u.todayEarnings,
            u.featuredPlacement || null, u.featuredPriority || null, Boolean(u.isFeatured),
            JSON.stringify(u.privacy || {}), JSON.stringify(u.notificationSettings || {}),
            JSON.stringify(u.blockedUserIds || []), Boolean(u.twoFactorEnabled),
            u.nickname || null, u.kycDocType || null, u.voiceVerificationUrl || null,
            u.voicePromptText || null, u.voiceStatus || null, u.panNumber || null,
            u.bankAccountNumber || null, u.upiId || null,
          ]
        );
      }

      // Bank accounts
      await client.query('DELETE FROM bank_accounts');
      for (const b of s.bankAccounts) {
        await client.query(
          `INSERT INTO bank_accounts (id, user_id, account_holder, bank_name, account_number_masked, ifsc, upi_id, verified, is_primary, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [b.id, b.userId, b.accountHolder, b.bankName, b.accountNumberMasked, b.ifsc, b.upiId || null, b.verified, b.isPrimary, b.createdAt]
        );
      }

      // Ledgers & audit logs (upsert recent)
      for (const c of s.coinLedger.slice(0, 500)) {
        await client.query(
          `INSERT INTO coin_ledger (id, code, user_id, user_name, type, delta, balance_after, description, reference_id, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
          [c.id, c.code, c.userId, c.userName, c.type, c.delta, c.balanceAfter, c.description, c.referenceId || null, c.createdAt]
        );
      }
      for (const e of s.earningLedger.slice(0, 500)) {
        await client.query(
          `INSERT INTO earning_ledger (id, code, creator_id, creator_name, counterparty_name, service, billable_minutes, rate_label, amount_inr, settlement_status, session_code, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
          [e.id, e.code, e.creatorId, e.creatorName, e.counterpartyName, e.service, e.billableMinutes, e.rateLabel, e.amountInr, e.settlementStatus, e.sessionCode || null, e.createdAt]
        );
      }
      for (const a of s.auditLogs.slice(0, 300)) {
        await client.query(
          `INSERT INTO audit_logs (id, code, admin_name, module, action, timestamp, result)
           VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
          [a.id, a.code, a.adminName, a.module, a.action, a.timestamp, a.result]
        );
      }

      // Collections
      await client.query('DELETE FROM app_state_tables');
      for (const key of COLLECTION_KEYS) {
        const arr = ((s as any)[key] as any[]) || [];
        for (let idx = 0; idx < arr.length; idx++) {
          const item = arr[idx];
          const itemId = String(item?.id || `${key}-${idx}`);
          await client.query(
            `INSERT INTO app_state_tables (collection_key, item_id, payload) VALUES ($1, $2, $3::jsonb)`,
            [key, itemId, JSON.stringify(item)]
          );
        }
      }

      // Singletons
      for (const key of SINGLETON_KEYS) {
        await client.query(
          `INSERT INTO app_singletons (config_key, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (config_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [key, JSON.stringify((s as any)[key])]
        );
      }
    });
  }

  getState(): DatabaseState {
    return this.state;
  }

  persist(event = 'state:updated', payload: unknown = null) {
    this.persistQueue = this.persistQueue
      .then(() => this.flushToPostgres())
      .catch((err) => {
        console.error('[PostgreSQL] Failed to persist state:', err);
      });
    this.listeners.forEach((cb) => cb(event, payload));
  }

  commit(event = 'state:updated', payload: unknown = null) {
    this.persist(event, payload);
  }

  subscribe(cb: (event: string, payload: unknown) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  nextId(key: string): number {
    const cur = (this.state.counters[key] || 100) + 1;
    this.state.counters[key] = cur;
    return cur;
  }

  nextCode(key: string, prefix: string, pad = 4): string {
    const cur = this.nextId(key);
    return `${prefix}${String(cur).padStart(pad, '0')}`;
  }

  addAudit(adminName: string, module: string, action: string, result: AuditLogEntry['result'] = 'Success') {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: this.nextCode('audit', 'AUD-', 4),
      adminName,
      module,
      action,
      timestamp: formatDateTime(),
      result,
    };
    this.state.auditLogs.unshift(entry);
    return entry;
  }

  getRate(serviceType: ServiceType, creatorId?: string): { label: string; maleCoinsPerMin: number; femaleRupeesPerMin: number } {
    const base = this.state.serviceRates.find((r) => r.id === serviceType);
    const label = base?.label || serviceType.replace('_', ' ');
    if (creatorId) {
      return { label, ...this.getEffectiveRates(creatorId, serviceType) };
    }
    return {
      label,
      maleCoinsPerMin: base?.maleCoinsPerMin ?? 40,
      femaleRupeesPerMin: base?.femaleRupeesPerMin ?? 18,
    };
  }

  getEffectiveRates(creatorId: string, serviceType: ServiceType): { maleCoinsPerMin: number; femaleRupeesPerMin: number } {
    const base = this.state.serviceRates.find((r) => r.id === serviceType);
    let maleCoinsPerMin = base?.maleCoinsPerMin ?? 40;
    let femaleRupeesPerMin = base?.femaleRupeesPerMin ?? 18;
    const override = this.state.rateOverrides.find(
      (o) =>
        o.creatorId === creatorId &&
        o.status === 'Active' &&
        (o.service.toLowerCase().includes(serviceType.split('_')[0]) || o.service.toLowerCase() === serviceType)
    );
    if (override) {
      const match = override.overrideRate.match(/(\d+)/);
      if (match) maleCoinsPerMin = Number(match[1]);
    }
    return { maleCoinsPerMin, femaleRupeesPerMin };
  }

  billSessionTick(sessionId: string, seconds = 1): { ended: boolean; reason?: string } {
    const session = this.state.sessions.find((s) => s.id === sessionId && s.status === 'Active');
    if (!session) return { ended: true, reason: 'Session not active' };
    const male = this.state.users.find((u) => u.id === session.maleId);
    const female = this.state.users.find((u) => u.id === session.femaleId);
    if (!male || !female) return { ended: true, reason: 'Participants missing' };

    for (let i = 0; i < seconds; i++) {
      let usedFree = false;
      if (session.serviceType.includes('audio') && male.freeAudioSeconds > 0) {
        male.freeAudioSeconds -= 1;
        session.freeSecondsUsed += 1;
        usedFree = true;
      } else if (session.serviceType.includes('video') && male.freeVideoSeconds > 0) {
        male.freeVideoSeconds -= 1;
        session.freeSecondsUsed += 1;
        usedFree = true;
      }

      if (!usedFree) {
        const coinsPerSec = session.maleCoinsPerMin / 60;
        const totalCoins = male.purchasedCoins + male.bonusCoins;
        if (totalCoins < Math.ceil(coinsPerSec)) {
          this.finalizeSession(session, 'Insufficient balance');
          return { ended: true, reason: 'Insufficient coins' };
        }
        const deduct = Math.max(1, Math.round(coinsPerSec));
        if (male.bonusCoins >= deduct) {
          male.bonusCoins -= deduct;
        } else {
          const rem = deduct - male.bonusCoins;
          male.bonusCoins = 0;
          male.purchasedCoins = Math.max(0, male.purchasedCoins - rem);
        }
        session.paidSecondsUsed += 1;
        session.coinsDeducted += deduct;
      }

      session.durationSeconds += 1;
      session.femaleEarningsInr = computeCreatorPayoutInr(session.durationSeconds, session.femaleRupeesPerMin);
    }

    this.persist('session:tick', { sessionId: session.id, durationSeconds: session.durationSeconds });
    return { ended: false };
  }

  finalizeSession(session: ActiveSession, reason = 'Ended by participant') {
    if (session.status !== 'Active') return;
    session.status = 'Settled';
    session.endedAt = formatDateTime();
    session.femaleEarningsInr = computeCreatorPayoutInr(session.durationSeconds, session.femaleRupeesPerMin);

    const male = this.state.users.find((u) => u.id === session.maleId);
    const female = this.state.users.find((u) => u.id === session.femaleId);

    if (male && session.coinsDeducted > 0) {
      const serviceShort = session.serviceType.includes('video')
        ? 'Video'
        : session.serviceType.includes('audio')
          ? 'Audio'
          : session.serviceType.includes('live')
            ? 'Live'
            : session.serviceType.includes('group')
              ? 'Group'
              : 'Chat';
      this.state.coinLedger.unshift({
        id: `cl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        code: this.nextCode('ledger', 'CLG-', 4),
        userId: male.id,
        userName: male.displayName,
        type: serviceShort,
        delta: -session.coinsDeducted,
        balanceAfter: male.purchasedCoins + male.bonusCoins,
        description: `${session.serviceType.replace('_', ' ')} with ${female?.displayName || 'Creator'} (${session.durationSeconds}s, ${reason})`,
        referenceId: session.code,
        createdAt: formatDateTime(),
      });
    }

    if (female && session.femaleEarningsInr > 0) {
      const roundedInr = Number(session.femaleEarningsInr.toFixed(2));
      female.availableEarnings = Number((female.availableEarnings + roundedInr).toFixed(2));
      female.lifetimeEarnings = Number((female.lifetimeEarnings + roundedInr).toFixed(2));
      female.todayEarnings = Number((female.todayEarnings + roundedInr).toFixed(2));
      if (female.availabilityStatus === 'Busy') {
        female.availabilityStatus = female.availability.online ? 'Online' : 'Offline';
      }
      const serviceShort = session.serviceType.includes('video')
        ? 'Video'
        : session.serviceType.includes('audio')
          ? 'Audio'
          : session.serviceType.includes('live')
            ? 'Live'
            : session.serviceType.includes('group')
              ? 'Group'
              : 'Chat';
      this.state.earningLedger.unshift({
        id: `el-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        code: this.nextCode('earning', 'ERN-', 4),
        creatorId: female.id,
        creatorName: female.displayName,
        counterpartyName: male?.displayName || 'Member',
        service: serviceShort,
        billableMinutes:
          session.durationSeconds < 30
            ? 0
            : session.durationSeconds <= 80
              ? 0.5
              : Number((session.durationSeconds / 60).toFixed(2)),
        rateLabel: `₹${session.femaleRupeesPerMin}/min`,
        amountInr: roundedInr,
        settlementStatus: 'Settled',
        sessionCode: session.code,
        createdAt: formatDateTime(),
      });
    } else if (female && female.availabilityStatus === 'Busy') {
      female.availabilityStatus = female.availability.online ? 'Online' : 'Offline';
    }

    const req = this.state.requests.find((r) => r.sessionId === session.id);
    if (req) {
      req.status = 'Ended';
      req.endedAt = formatDateTime();
    }

    this.persist('session:ended', { sessionId: session.id });
  }

  endSessionInternal(sessionId: string, reason = 'Ended by user'): ActiveSession | null {
    const session = this.state.sessions.find((s) => s.id === sessionId);
    if (!session) return null;
    this.finalizeSession(session, reason);
    return session;
  }

  sanitizeUser(u: UserAccount): Omit<UserAccount, 'passwordHash'> & { passwordHash: string } {
    return { ...u, passwordHash: '' };
  }

  sanitizePublicCreator(u: UserAccount): Omit<UserAccount, 'passwordHash'> & { passwordHash: string } {
    const showLoc = u.privacy?.showGeneralLocation !== false;
    return {
      ...u,
      passwordHash: '',
      email: '',
      mobile: '',
      latitude: showLoc && u.latitude !== undefined ? Number(u.latitude.toFixed(2)) : undefined,
      longitude: showLoc && u.longitude !== undefined ? Number(u.longitude.toFixed(2)) : undefined,
      availableEarnings: 0,
      pendingEarnings: 0,
      lifetimeEarnings: 0,
      totalPaid: 0,
      todayEarnings: 0,
      blockedUserIds: [],
      selfieUrl: undefined,
      idDocumentUrl: undefined,
      voiceVerificationUrl: undefined,
      panNumber: undefined,
      bankAccountNumber: undefined,
      upiId: undefined,
    };
  }

  getScopedState(auth?: AuthTokenPayload | null) {
    const s = this.state;
    if (!auth) {
      return {
        users: s.users.filter((u) => u.role === 'female' && u.status === 'Active' && u.verificationStatus === 'Approved').map((u) => this.sanitizePublicCreator(u)),
        bankAccounts: [],
        serviceRates: s.serviceRates,
        commissionRules: s.commissionRules,
        rateOverrides: [],
        coinPackages: s.coinPackages.filter((p) => p.status === 'Active'),
        gifts: s.gifts.filter((g) => g.status === 'Active'),
        requests: [],
        sessions: [],
        conversations: [],
        messages: [],
        liveStreams: s.liveStreams.filter((l) => l.status === 'Live'),
        groupRooms: s.groupRooms.filter((g) => g.status === 'Active'),
        coinLedger: [],
        earningLedger: [],
        giftTransactions: [],
        payments: [],
        refunds: [],
        withdrawals: [],
        ratings: s.ratings.filter((r) => r.status === 'Approved'),
        reports: [],
        tickets: [],
        deletionRequests: [],
        freeCoinCampaigns: s.freeCoinCampaigns.filter((c) => c.status === 'Active'),
        freeTalkOffers: s.freeTalkOffers.filter((o) => o.status === 'Active'),
        rewardClaims: [],
        banners: s.banners.filter((b) => b.status === 'Active'),
        notificationCampaigns: [],
        notifications: [],
        aiAvatarStyles: s.aiAvatarStyles.filter((a) => a.enabled),
        aiAvatarReviews: [],
        aiSettings: s.aiSettings,
        randomSettings: s.randomSettings,
        groupSettings: s.groupSettings,
        rolePermissions: [],
        auditLogs: [],
        appSettings: s.appSettings,
        policies: s.policies.filter((p) => p.status === 'Published'),
        securitySettings: s.securitySettings,
      };
    }

    if (auth.role === 'admin') {
      return {
        users: s.users.map((u) => this.sanitizeUser(u)),
        bankAccounts: s.bankAccounts,
        serviceRates: s.serviceRates,
        commissionRules: s.commissionRules,
        rateOverrides: s.rateOverrides,
        coinPackages: s.coinPackages,
        gifts: s.gifts,
        requests: s.requests,
        sessions: s.sessions,
        conversations: s.conversations,
        messages: s.messages,
        liveStreams: s.liveStreams,
        groupRooms: s.groupRooms,
        coinLedger: s.coinLedger,
        earningLedger: s.earningLedger,
        giftTransactions: s.giftTransactions,
        payments: s.payments,
        refunds: s.refunds,
        withdrawals: s.withdrawals,
        ratings: s.ratings,
        reports: s.reports,
        tickets: s.tickets,
        deletionRequests: s.deletionRequests,
        freeCoinCampaigns: s.freeCoinCampaigns,
        freeTalkOffers: s.freeTalkOffers,
        rewardClaims: s.rewardClaims,
        banners: s.banners,
        notificationCampaigns: s.notificationCampaigns,
        notifications: s.notifications,
        aiAvatarStyles: s.aiAvatarStyles,
        aiAvatarReviews: s.aiAvatarReviews,
        aiSettings: s.aiSettings,
        randomSettings: s.randomSettings,
        groupSettings: s.groupSettings,
        rolePermissions: s.rolePermissions,
        auditLogs: s.auditLogs,
        appSettings: s.appSettings,
        policies: s.policies,
        securitySettings: s.securitySettings,
        staffSalaries: s.staffSalaries || [],
      };
    }

    const uid = auth.userId;
    const selfUser = s.users.find((u) => u.id === uid);
    const maleLangs = auth.role === 'male' ? (selfUser?.languages || []) : [];
    const femaleLangs = auth.role === 'female' ? (selfUser?.languages || []) : [];
    const myConvs = s.conversations.filter((c) => c.maleId === uid || c.femaleId === uid);
    const myConvIds = new Set(myConvs.map((c) => c.id));
    const visibleUsers = s.users
      .filter(
        (u) =>
          u.id === uid ||
          (u.role === 'female' &&
            u.status === 'Active' &&
            (auth.role !== 'male' || maleLangs.length === 0 || languagesOverlap(u.languages, maleLangs))) ||
          (auth.role === 'female' &&
            u.role === 'male' &&
            u.status === 'Active' &&
            (myConvs.some((c) => c.maleId === u.id) ||
              (u.favourites || []).includes(uid) ||
              (u.availabilityStatus === 'Online' &&
                u.availability?.online !== false &&
                femaleLangs.length > 0 &&
                languagesOverlap(u.languages, femaleLangs))))
      )
      .map((u) => (u.id === uid ? this.sanitizeUser(u) : this.sanitizePublicCreator(u)));

    return {
      users: visibleUsers,
      bankAccounts: s.bankAccounts.filter((b) => b.userId === uid),
      serviceRates: s.serviceRates,
      commissionRules: s.commissionRules,
      rateOverrides: s.rateOverrides.filter((o) => o.creatorId === uid),
      coinPackages: s.coinPackages.filter((p) => p.status === 'Active'),
      gifts: s.gifts.filter((g) => g.status === 'Active'),
      requests: s.requests.filter((r) => r.maleId === uid || r.femaleId === uid),
      sessions: s.sessions.filter((ses) => ses.maleId === uid || ses.femaleId === uid),
      conversations: myConvs,
      messages: s.messages.filter((m) => myConvIds.has(m.conversationId)),
      liveStreams: s.liveStreams.filter(
        (l) =>
          (l.status === 'Live' && (auth.role !== 'male' || maleLangs.length === 0 || languagesOverlap([l.language], maleLangs))) ||
          l.hostId === uid ||
          (l.viewers || []).some((v) => v.userId === uid)
      ),
      groupRooms: s.groupRooms.filter(
        (g) =>
          (g.status === 'Active' &&
            (auth.role !== 'male' ||
              maleLangs.length === 0 ||
              languagesOverlap([g.language], maleLangs) ||
              g.participants.some((p) => p.userId === uid))) ||
          g.hostId === uid
      ),
      coinLedger: s.coinLedger.filter((c) => c.userId === uid),
      earningLedger: s.earningLedger.filter((e) => e.creatorId === uid),
      giftTransactions: s.giftTransactions.filter((g) => g.senderId === uid || g.receiverId === uid),
      payments: s.payments.filter((p) => p.userId === uid),
      refunds: s.refunds.filter((r) => r.userId === uid),
      withdrawals: s.withdrawals.filter((w) => w.creatorId === uid),
      ratings: s.ratings.filter((r) => r.status === 'Approved' || r.authorId === uid || r.creatorId === uid),
      reports: s.reports.filter((r) => r.reporterId === uid),
      tickets: s.tickets.filter((t) => t.userId === uid),
      deletionRequests: s.deletionRequests.filter((d) => d.userId === uid),
      freeCoinCampaigns: s.freeCoinCampaigns.filter((c) => c.status === 'Active'),
      freeTalkOffers: s.freeTalkOffers.filter((o) => o.status === 'Active'),
      rewardClaims: s.rewardClaims.filter((c) => c.userId === uid),
      banners: s.banners.filter((b) => b.status === 'Active'),
      notificationCampaigns: [],
      notifications: s.notifications.filter((n) => n.userId === uid),
      aiAvatarStyles: s.aiAvatarStyles.filter((a) => a.enabled),
      aiAvatarReviews: [],
      aiSettings: s.aiSettings,
      randomSettings: s.randomSettings,
      groupSettings: s.groupSettings,
      rolePermissions: [],
      auditLogs: [],
      appSettings: s.appSettings,
      policies: s.policies.filter((p) => p.status === 'Published'),
      securitySettings: s.securitySettings,
    };
  }
}

export const store = new JodPgStore();
