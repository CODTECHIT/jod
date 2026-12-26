import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  ActiveSession,
  AuditLogEntry,
  DatabaseState,
  ServiceType,
  UserAccount,
} from '../shared/types.ts';
import { PROFILE_IMAGES, createSeedState } from '../shared/seedState.ts';
export { PROFILE_IMAGES };

const STORE_PATH = path.resolve(process.cwd(), '.jod-store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');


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
  role: 'male' | 'female' | 'admin';
  adminRole?: string;
  exp: number;
}

export function signToken(payload: Omit<AuthTokenPayload, 'exp'>): string {
  const full: AuthTokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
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

function createInitialState(): DatabaseState {
  return createSeedState(hashPassword('Jod@2026'));
}
class JodStore {
  private state: DatabaseState;
  private listeners: Set<(event: string, payload: unknown) => void> = new Set();

  constructor() {
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.users) && parsed.users.length > 0) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to load store, seeding fresh state:', err);
    }
    const fresh = createInitialState();
    this.save(fresh);
    return fresh;
  }

  private save(nextState = this.state) {
    try {
      const tmp = `${STORE_PATH}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(nextState), 'utf8');
      fs.renameSync(tmp, STORE_PATH);
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  public getState(): DatabaseState {
    return this.state;
  }

  public nextId(key: string): number {
    this.state.counters[key] = (this.state.counters[key] || 1000) + 1;
    return this.state.counters[key];
  }

  public subscribe(fn: (event: string, payload: unknown) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public emit(event: string, payload: unknown) {
    for (const fn of this.listeners) {
      try {
        fn(event, payload);
      } catch (err) {
        console.error('Listener error:', err);
      }
    }
  }

  public commit(event?: string, payload?: unknown) {
    this.save();
    if (event) this.emit(event, payload);
  }

  public addAudit(adminName: string, module: string, action: string, result: AuditLogEntry['result'] = 'Success') {
    const num = this.nextId('al');
    const entry: AuditLogEntry = {
      id: `al-${num}`,
      code: `AUD-${num}`,
      adminName,
      module,
      action,
      timestamp: formatDateTime(),
      result,
    };
    this.state.auditLogs.unshift(entry);
    return entry;
  }

  public getRate(serviceType: ServiceType) {
    return (
      this.state.serviceRates.find((r) => r.id === serviceType) || {
        id: serviceType,
        label: serviceType,
        maleCoinsPerMin: 5,
        femaleRupeesPerMin: 2,
        billingInterval: 'Per second' as const,
        minimumBilled: 'None',
        effectiveDate: '21 Dec',
        status: 'Active' as const,
      }
    );
  }

  public sanitizeUser(u: UserAccount) {
    const { passwordHash: _pw, ...safe } = u;
    return {
      ...safe,
      totalCoins: safe.purchasedCoins + safe.bonusCoins,
    };
  }

  /**
   * Server-authoritative atomic billing tick for an active session.
   * Free talk time is consumed first (platform funded, creator still paid).
   * Deducts coins and credits creator pending earnings in one atomic transaction.
   */
  public billSessionTick(sessionId: string, seconds = 1): {
    session: ActiveSession | null;
    lowCoinWarning: boolean;
    endedReason?: string;
    maleBalance: number;
  } {
    const session = this.state.sessions.find((s) => s.id === sessionId);
    if (!session || session.status !== 'Active') {
      return { session: session || null, lowCoinWarning: false, maleBalance: 0 };
    }
    const male = this.state.users.find((u) => u.id === session.maleId);
    const female = this.state.users.find((u) => u.id === session.femaleId);
    if (!male || !female) {
      return { session, lowCoinWarning: false, maleBalance: 0 };
    }

    const coinsPerSec = session.maleCoinsPerMin / 60;
    const rupeesPerSec = session.femaleRupeesPerMin / 60;
    let remainingSec = seconds;

    // 1. Use free talk time first (audio or video)
    let freeUsed = 0;
    if (
      (session.serviceType === 'audio_call' || session.serviceType === 'random_audio') &&
      male.freeAudioSeconds > 0
    ) {
      freeUsed = Math.min(remainingSec, male.freeAudioSeconds);
      male.freeAudioSeconds -= freeUsed;
      remainingSec -= freeUsed;
    } else if (
      (session.serviceType === 'video_call' || session.serviceType === 'random_video') &&
      male.freeVideoSeconds > 0
    ) {
      freeUsed = Math.min(remainingSec, male.freeVideoSeconds);
      male.freeVideoSeconds -= freeUsed;
      remainingSec -= freeUsed;
    }

    const totalCoinsBefore = male.purchasedCoins + male.bonusCoins;
    const neededCoins = remainingSec * coinsPerSec;

    if (remainingSec > 0 && totalCoinsBefore < neededCoins) {
      // End session automatically due to insufficient coins
      this.endSessionInternal(session.id, 'Insufficient coins');
      return {
        session,
        lowCoinWarning: true,
        endedReason: 'Insufficient coins',
        maleBalance: Math.floor(male.purchasedCoins + male.bonusCoins),
      };
    }

    // Deduct bonus coins first, then purchased coins
    if (neededCoins > 0) {
      if (male.bonusCoins >= neededCoins) {
        male.bonusCoins = Math.max(0, Number((male.bonusCoins - neededCoins).toFixed(4)));
      } else {
        const rem = neededCoins - male.bonusCoins;
        male.bonusCoins = 0;
        male.purchasedCoins = Math.max(0, Number((male.purchasedCoins - rem).toFixed(4)));
      }
    }

    // Credit female creator even during free talk time (platform-funded!)
    const earnedInr = Number((seconds * rupeesPerSec).toFixed(4));
    session.durationSeconds += seconds;
    session.freeSecondsUsed += freeUsed;
    session.paidSecondsUsed += remainingSec;
    session.coinsDeducted = Number((session.coinsDeducted + neededCoins).toFixed(2));
    session.femaleEarningsInr = Number((session.femaleEarningsInr + earnedInr).toFixed(2));

    female.pendingEarnings = Number((female.pendingEarnings + earnedInr).toFixed(2));
    female.todayEarnings = Number((female.todayEarnings + earnedInr).toFixed(2));
    female.lifetimeEarnings = Number((female.lifetimeEarnings + earnedInr).toFixed(2));

    const maleBalance = Math.floor(male.purchasedCoins + male.bonusCoins);
    const lowCoinWarning = maleBalance < session.maleCoinsPerMin;

    this.commit('session:tick', {
      session,
      maleBalance,
      femalePendingEarnings: Math.round(female.pendingEarnings),
      femaleAvailableEarnings: Math.round(female.availableEarnings),
      lowCoinWarning,
    });

    return { session, lowCoinWarning, maleBalance };
  }

  public endSessionInternal(sessionId: string, reason?: string) {
    const session = this.state.sessions.find((s) => s.id === sessionId);
    if (!session || session.status !== 'Active') return session || null;

    session.status = 'Completed';
    session.endedAt = formatDateTime();

    const male = this.state.users.find((u) => u.id === session.maleId);
    const female = this.state.users.find((u) => u.id === session.femaleId);

    const roundedCoins = Math.round(session.coinsDeducted);
    const roundedInr = Math.round(session.femaleEarningsInr * 100) / 100;

    if (male && roundedCoins > 0) {
      const clNum = this.nextId('cl');
      const serviceLabel =
        session.serviceType.includes('video')
          ? 'Video'
          : session.serviceType.includes('audio')
          ? 'Audio'
          : session.serviceType.includes('chat')
          ? 'Chat'
          : session.serviceType.includes('live')
          ? 'Live'
          : 'Group';
      this.state.coinLedger.unshift({
        id: `cl-${clNum}`,
        code: `CL-${clNum}`,
        userId: male.id,
        userName: male.displayName,
        type: serviceLabel,
        delta: -roundedCoins,
        balanceAfter: Math.floor(male.purchasedCoins + male.bonusCoins),
        description: `${serviceLabel} with ${session.femaleName} (${Math.ceil(session.paidSecondsUsed / 60)} min)`,
        referenceId: session.code,
        createdAt: formatDateTime(),
      });
    }

    if (female && roundedInr > 0) {
      const elNum = this.nextId('el');
      const serviceLabel =
        session.serviceType.includes('video')
          ? 'Video'
          : session.serviceType.includes('audio')
          ? 'Audio'
          : session.serviceType.includes('chat')
          ? 'Chat'
          : session.serviceType.includes('live')
          ? 'Live'
          : 'Group';
      this.state.earningLedger.unshift({
        id: `el-${elNum}`,
        code: `JOD-E${elNum}`,
        creatorId: female.id,
        creatorName: female.displayName,
        counterpartyName: session.maleName,
        service: serviceLabel,
        billableMinutes: Math.max(1, Math.round(session.durationSeconds / 60)),
        rateLabel: `₹${session.femaleRupeesPerMin}/min`,
        amountInr: roundedInr,
        settlementStatus: 'Pending',
        sessionCode: session.code,
        createdAt: formatDateTime(),
      });
    }

    this.commit('session:ended', { session, reason });
    return session;
  }
}

export const store = new JodStore();
