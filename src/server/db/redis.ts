import { createClient, type RedisClientType } from 'redis';

const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

export const redis: RedisClientType = createClient({ url: REDIS_URL });

redis.on('error', (err) => {
  console.error('[Redis] Client error:', err);
});

let connected = false;
export async function ensureRedis(): Promise<RedisClientType> {
  if (!connected && !redis.isOpen) {
    await redis.connect();
    connected = true;
  }
  return redis;
}

const OTP_TTL_SEC = 300; // 5 minutes
const OTP_MAX_ATTEMPTS = 5;

export async function storeOtp(key: string, code: string): Promise<void> {
  const r = await ensureRedis();
  await r.set(`otp:${key}`, JSON.stringify({ code, attempts: 0 }), { EX: OTP_TTL_SEC });
}

export async function verifyOtpCode(key: string, code: string): Promise<{ ok: boolean; error?: string }> {
  const r = await ensureRedis();
  const raw = await r.get(`otp:${key}`);
  if (!raw) {
    return { ok: false, error: 'Verification code expired or not requested. Please request a new code.' };
  }
  const parsed = JSON.parse(raw) as { code: string; attempts: number };
  if (parsed.attempts >= OTP_MAX_ATTEMPTS) {
    await r.del(`otp:${key}`);
    return { ok: false, error: 'Too many invalid attempts. Please request a new code.' };
  }
  if (parsed.code !== code.trim()) {
    parsed.attempts += 1;
    const ttl = await r.ttl(`otp:${key}`);
    await r.set(`otp:${key}`, JSON.stringify(parsed), { EX: ttl > 0 ? ttl : OTP_TTL_SEC });
    return { ok: false, error: 'Invalid verification code.' };
  }
  await r.del(`otp:${key}`);
  return { ok: true };
}

export async function setPresence(userId: string, status: 'Online' | 'Busy' | 'Offline'): Promise<void> {
  const r = await ensureRedis();
  if (status === 'Offline') {
    await r.hDel('presence:users', userId);
  } else {
    await r.hSet('presence:users', userId, status);
  }
}

export async function acquireCallLock(creatorId: string, sessionId: string, ttlSec = 3600): Promise<boolean> {
  const r = await ensureRedis();
  const res = await r.set(`lock:creator:${creatorId}`, sessionId, { NX: true, EX: ttlSec });
  return res === 'OK';
}

export async function releaseCallLock(creatorId: string): Promise<void> {
  const r = await ensureRedis();
  await r.del(`lock:creator:${creatorId}`);
}

export async function storeRefreshToken(tokenId: string, userId: string, ttlSec = 60 * 60 * 24 * 30): Promise<void> {
  const r = await ensureRedis();
  await r.set(`refresh:${tokenId}`, userId, { EX: ttlSec });
}

export async function validateRefreshToken(tokenId: string): Promise<string | null> {
  const r = await ensureRedis();
  return r.get(`refresh:${tokenId}`);
}

export async function revokeRefreshToken(tokenId: string): Promise<void> {
  const r = await ensureRedis();
  await r.del(`refresh:${tokenId}`);
}
