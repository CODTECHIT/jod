import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { AccessToken } from 'livekit-server-sdk';
import { WebSocketServer, WebSocket } from 'ws';
import {
  store,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  computeAgeFromDob,
  formatShortDate,
  formatDateTime,
  type AuthTokenPayload,
} from './src/server/store.ts';
import { pool } from './src/server/db/pool.ts';
import { ensureRedis, storeOtp, verifyOtpCode, acquireCallLock, releaseCallLock } from './src/server/db/redis.ts';
import { createPresignedUpload, createPresignedViewUrl } from './src/server/services/s3Media.ts';
import { sendOtpEmail } from './src/server/services/emailOtp.ts';
import { suggestCities, reverseGeocode } from './src/server/services/mapbox.ts';
import { normalizeLanguageList } from './src/shared/languages.ts';
import type { ServiceType, UserAccount } from './src/shared/types.ts';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

interface AuthedRequest extends Request {
  auth?: AuthTokenPayload;
}

async function generateOtp(key: string, email?: string, purpose: 'verification' | 'password_reset' = 'verification'): Promise<string> {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  await storeOtp(key, code);
  if (email) {
    void sendOtpEmail(email, code, purpose).catch((err) =>
      console.error('[OTP] Background email send error:', err)
    );
  }
  return code;
}

async function checkOtp(key: string, code: string): Promise<boolean> {
  const res = await verifyOtpCode(key, code);
  return res.ok;
}

function extractAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  const token = h && h.startsWith('Bearer ') ? h.slice(7).trim() : queryToken;
  if (token) {
    const payload = verifyToken(token);
    if (payload) req.auth = payload;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.auth) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.auth || req.auth.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required' });
    return;
  }
  next();
}

function getAdminActor(req: AuthedRequest): string {
  const s = store.getState();
  const u = s.users.find((x) => x.id === req.auth?.userId);
  return u?.displayName || 'Super Admin';
}

async function startServer() {
  await store.init();
  await ensureRedis();

  const allowedOrigins = new Set(
    (
      process.env.ALLOWED_ORIGINS ||
      'https://jodmeet.com,https://www.jodmeet.com,https://jod-six.vercel.app,http://localhost:3000,http://localhost:5173'
    )
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );

  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        const clean = origin.replace(/\/+$/, '');
        if (
          allowedOrigins.has(clean) ||
          clean === 'https://jodmeet.com' ||
          clean === 'https://www.jodmeet.com' ||
          (clean.startsWith('https://') && clean.endsWith('.vercel.app'))
        ) {
          return cb(null, true);
        }
        return cb(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false }));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 1500, standardHeaders: true, legacyHeaders: false, skip: (req) => req.path === '/state' || req.path === '/health' }));
  app.use(extractAuth);

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const broadcast = (event: string, payload: unknown) => {
    const msg = JSON.stringify({ event, payload, ts: Date.now() });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(msg);
      }
    }
  };

  store.subscribe((event, payload) => {
    broadcast(event, payload);
  });

  const wsClientsByUser = new Map<string, Set<WebSocket>>();

  const registerWsUser = (ws: WebSocket, userId: string) => {
    let set = wsClientsByUser.get(userId);
    if (!set) {
      set = new Set();
      wsClientsByUser.set(userId, set);
    }
    set.add(ws);
    (ws as any)._jodUserId = userId;
  };

  wss.on('connection', (ws, req) => {
    try {
      const urlObj = new URL(req.url || '/ws', 'http://localhost');
      const qToken = urlObj.searchParams.get('token');
      if (qToken) {
        const payload = verifyToken(qToken);
        if (payload?.userId) registerWsUser(ws, payload.userId);
      }
    } catch {
      // ignore invalid URL
    }

    ws.send(JSON.stringify({ event: 'connected', payload: { ok: true } }));

    ws.on('message', (raw) => {
      try {
        const data = JSON.parse(String(raw)) as {
          event?: string;
          token?: string;
          targetUserId?: string;
          sessionId?: string;
          sdp?: unknown;
          candidate?: unknown;
        };
        if (data.event === 'rtc:auth' && data.token) {
          const payload = verifyToken(data.token);
          if (payload?.userId) {
            registerWsUser(ws, payload.userId);
            ws.send(JSON.stringify({ event: 'rtc:authed', userId: payload.userId }));
          }
          return;
        }
        if (
          data.event &&
          (data.event === 'rtc:offer' ||
            data.event === 'rtc:answer' ||
            data.event === 'rtc:ice' ||
            data.event === 'rtc:hangup') &&
          data.targetUserId
        ) {
          const fromUserId = (ws as any)._jodUserId as string | undefined;
          if (!fromUserId) return;
          const targets = wsClientsByUser.get(data.targetUserId);
          if (!targets || targets.size === 0) return;
          const out = JSON.stringify({
            event: data.event,
            fromUserId,
            sessionId: data.sessionId,
            sdp: data.sdp,
            candidate: data.candidate,
          });
          for (const targetWs of targets) {
            if (targetWs.readyState === WebSocket.OPEN) {
              targetWs.send(out);
            }
          }
        }
      } catch {
        // ignore malformed signaling packet
      }
    });

    ws.on('close', () => {
      const uid = (ws as any)._jodUserId as string | undefined;
      if (uid) {
        const set = wsClientsByUser.get(uid);
        if (set) {
          set.delete(ws);
          if (set.size === 0) wsClientsByUser.delete(uid);
        }
      }
    });
  });

  // Authoritative server-side per-second billing ticker for Active sessions & 30s request expiry
  setInterval(() => {
    const nowMs = Date.now();
    const pendingReqs = store.getState().requests.filter((r) => r.status === 'Pending');
    let reqTimedOut = false;
    for (const r of pendingReqs) {
      const exp = (r as any).expiresAtMs as number | undefined;
      if (exp && nowMs > exp) {
        r.status = 'Timed out';
        r.endedAt = formatDateTime();
        reqTimedOut = true;
      }
    }
    if (reqTimedOut) {
      store.commit('request:timeout', { ts: nowMs });
    }

    const activeSessions = store.getState().sessions.filter((s) => s.status === 'Active');
    for (const ses of activeSessions) {
      store.billSessionTick(ses.id, 1);
    }
    const activeLives = store.getState().liveStreams.filter((l) => l.status === 'Live');
    const liveRate = store.getRate('live_viewing');
    const maleCoinsPerSec = (liveRate?.maleCoinsPerMin ?? 5) / 60;
    const femaleInrPerSec = (liveRate?.femaleRupeesPerMin ?? 2) / 60;
    let liveTickUpdated = false;
    for (const live of activeLives) {
      live.durationSeconds += 1;
      const host = store.getState().users.find((u) => u.id === live.hostId);
      const activeViewers = live.viewers.filter(
        (v) => !v.blocked && (v as unknown as { active?: boolean }).active !== false && v.userId !== live.hostId
      );
      for (const viewer of activeViewers) {
        const viewerUser = store.getState().users.find((u) => u.id === viewer.userId);
        if (viewerUser && host) {
          const totalCoins = viewerUser.purchasedCoins + viewerUser.bonusCoins;
          if (totalCoins >= maleCoinsPerSec) {
            if (viewerUser.bonusCoins >= maleCoinsPerSec) {
              viewerUser.bonusCoins -= maleCoinsPerSec;
            } else {
              const rem = maleCoinsPerSec - viewerUser.bonusCoins;
              viewerUser.bonusCoins = 0;
              viewerUser.purchasedCoins = Math.max(0, viewerUser.purchasedCoins - rem);
            }
            live.viewingEarningsInr += femaleInrPerSec;
            host.availableEarnings += femaleInrPerSec;
            host.todayEarnings += femaleInrPerSec;
            host.lifetimeEarnings += femaleInrPerSec;
          }
        }
        if (live.durationSeconds % 60 === 0) {
          viewer.minutes += 1;
        }
      }
      if (live.durationSeconds % 10 === 0 && activeViewers.length > 0) {
        liveTickUpdated = true;
      }
    }
    if (liveTickUpdated) {
      store.commit('live:tick', { ts: nowMs });
    }
    const activeGroups = store.getState().groupRooms.filter((g) => g.status === 'Active');
    const grpRate = store.getRate('group_participant');
    const grpCoinsPerSec = (grpRate?.maleCoinsPerMin ?? 5) / 60;
    const grpInrPerSec = (grpRate?.femaleRupeesPerMin ?? 2) / 60;
    let grpTickUpdated = false;
    for (const grp of activeGroups) {
      grp.durationSeconds += 1;
      const host = store.getState().users.find((u) => u.id === grp.hostId);
      const activeMembers = grp.participants.filter((p) => p.userId !== grp.hostId && p.role !== 'Host');
      for (const member of activeMembers) {
        const memberUser = store.getState().users.find((u) => u.id === member.userId);
        if (memberUser && host) {
          const totalCoins = memberUser.purchasedCoins + memberUser.bonusCoins;
          if (totalCoins >= grpCoinsPerSec) {
            if (memberUser.bonusCoins >= grpCoinsPerSec) {
              memberUser.bonusCoins -= grpCoinsPerSec;
            } else {
              const rem = grpCoinsPerSec - memberUser.bonusCoins;
              memberUser.bonusCoins = 0;
              memberUser.purchasedCoins = Math.max(0, memberUser.purchasedCoins - rem);
            }
            grp.roomIncomeInr += grpInrPerSec;
            host.availableEarnings += grpInrPerSec;
            host.todayEarnings += grpInrPerSec;
            host.lifetimeEarnings += grpInrPerSec;
          }
        }
      }
      if (grp.durationSeconds % 10 === 0 && activeMembers.length > 0) {
        grpTickUpdated = true;
      }
    }
    if (grpTickUpdated) {
      store.commit('group:tick', { ts: nowMs });
    }
  }, 1000);

  // ============== HEALTH & BOOTSTRAP ==============
  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      const r = await ensureRedis();
      await r.ping();
      res.json({ ok: true, app: 'JOD', db: 'connected', cache: 'connected' });
    } catch (err) {
      res.status(503).json({ ok: false, error: 'Service dependency unavailable' });
    }
  });

  app.get('/api/state', (req: AuthedRequest, res) => {
    res.json(store.getScopedState(req.auth));
  });

  // ============== LOCATION / MAPBOX GEOCODING ==============
  app.get('/api/rtc/ice-servers', requireAuth, (req: AuthedRequest, res) => {
    const turnSecret = process.env.TURN_SECRET || '';
    const turnHost = process.env.TURN_HOST || '16.113.200.110';
    const iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }> = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ];
    if (turnSecret) {
      const ttl = 3600;
      const username = `${Math.floor(Date.now() / 1000) + ttl}:${req.auth!.userId}`;
      const credential = crypto.createHmac('sha1', turnSecret).update(username).digest('base64');
      iceServers.push({
        urls: [`turn:${turnHost}:3478?transport=udp`, `turn:${turnHost}:3478?transport=tcp`],
        username,
        credential,
      });
    }
    res.json({ iceServers });
  });

  app.post('/api/rtc/livekit-token', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { roomName, role } = req.body as {
        roomName?: string;
        role?: 'host' | 'speaker' | 'viewer';
      };
      if (!roomName?.trim()) {
        res.status(400).json({ error: 'roomName is required' });
        return;
      }
      const apiKey = process.env.LIVEKIT_API_KEY || '';
      const apiSecret = process.env.LIVEKIT_API_SECRET || '';
      const wsUrl = process.env.LIVEKIT_WS_URL || 'wss://16-113-200-110.sslip.io/livekit';
      if (!apiKey || !apiSecret) {
        res.status(503).json({ error: 'Live streaming service is not configured' });
        return;
      }
      const s = store.getState();
      const user = s.users.find((u) => u.id === req.auth!.userId);
      const canPublish = role === 'host' || role === 'speaker';
      const at = new AccessToken(apiKey, apiSecret, {
        identity: req.auth!.userId,
        name: user?.displayName || 'User',
        ttl: '4h',
      });
      at.addGrant({
        roomJoin: true,
        room: roomName.trim(),
        canPublish,
        canSubscribe: true,
        canPublishData: true,
      });
      const token = await at.toJwt();
      res.json({ token, url: wsUrl });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Unable to issue room token' });
    }
  });
  app.get('/api/location/suggest', async (req, res) => {
    try {
      const q = String(req.query.q || '');
      const suggestions = await suggestCities(q);
      res.json({ suggestions });
    } catch {
      res.json({ suggestions: [] });
    }
  });

  app.get('/api/location/reverse', async (req, res) => {
    try {
      const lat = Number(req.query.lat);
      const lng = Number(req.query.lng);
      const location = await reverseGeocode(lat, lng);
      if (!location) {
        res.status(404).json({ error: 'Unable to detect city from coordinates' });
        return;
      }
      res.json({ location });
    } catch {
      res.status(500).json({ error: 'Location lookup failed' });
    }
  });

  // ============== MEDIA UPLOAD & VIEW (CLOUD STORAGE) ==============
  app.post('/api/media/upload-url', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { folder, contentType, fileSize } = req.body as {
        folder?: string;
        contentType?: string;
        fileSize?: number;
      };
      const result = await createPresignedUpload({
        folder: folder || 'avatars',
        contentType: contentType || 'image/jpeg',
        fileSize,
        userId: req.auth!.userId,
      });
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to prepare media upload' });
    }
  });

  app.get('/api/media/view', async (req: AuthedRequest, res) => {
    try {
      const key = String(req.query.key || '');
      if (!key) {
        res.status(400).json({ error: 'Missing media key' });
        return;
      }
      if (key.startsWith('kyc/')) {
        if (!req.auth) {
          res.status(401).json({ error: 'Authentication required' });
          return;
        }
        const ownerId = key.split('/')[1];
        if (req.auth.role !== 'admin' && req.auth.userId !== ownerId) {
          res.status(403).json({ error: 'Forbidden' });
          return;
        }
      }
      const signedUrl = await createPresignedViewUrl(key);
      if (!key.startsWith('kyc/')) {
        res.setHeader('Cache-Control', 'public, max-age=1800');
      }
      res.redirect(302, signedUrl);
    } catch {
      res.status(404).json({ error: 'Media not found' });
    }
  });

  // ============== AUTH & ONBOARDING ==============
  app.post('/api/auth/login', async (req, res) => {
    const { identifier, password, role } = req.body as {
      identifier?: string;
      password?: string;
      role?: 'male' | 'female' | 'admin';
    };
    const idClean = (identifier || '').trim().toLowerCase();
    const s = store.getState();
    const user = s.users.find(
      (u) =>
        (!role || u.role === role) &&
        (u.email.toLowerCase() === idClean ||
          u.mobile.replace(/\s+/g, '').endsWith(idClean.replace(/\s+/g, '')) ||
          u.displayName.toLowerCase() === idClean)
    );
    if (!user) {
      res.status(401).json({ error: 'Account not found. Check your mobile/email or register.' });
      return;
    }
    if (user.status === 'Suspended') {
      res.status(403).json({ error: `Account suspended: ${user.suspensionReason || 'Policy violation'}` });
      return;
    }
    if (user.passwordHash && (!password || !verifyPassword(password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }
    const token = signToken(
      user.role === 'admin'
        ? { userId: user.id, role: 'admin', adminRole: user.adminRole }
        : { userId: user.id, role: user.role }
    );
    if (user.role === 'male' && user.privacy?.onlineVisibility !== false) {
      user.availabilityStatus = 'Online';
      user.availability = { ...user.availability, online: true };
      store.commit('state:updated', { type: 'male-online', userId: user.id });
    }
    if (user.role === 'admin') {
      store.addAudit(user.displayName, 'Settings', 'Admin signed in', 'Success');
      store.commit('state:updated', { type: 'admin-login' });
    }
    res.json({ token, user: store.sanitizeUser(user) });
  });

  app.post('/api/auth/admin-2fa', async (req, res) => {
    const { userId, code } = req.body as { userId?: string; code?: string };
    const s = store.getState();
    const admin = s.users.find((u) => u.id === userId && u.role === 'admin') || s.users.find((u) => u.role === 'admin');
    if (!admin) {
      res.status(404).json({ error: 'Admin account not found' });
      return;
    }
    if (!code || code.trim().length < 6) {
      res.status(400).json({ error: 'Enter a valid 6-digit authentication code' });
      return;
    }
    const ok = await checkOtp(`admin:${admin.id}`, code.trim());
    if (!ok) {
      res.status(401).json({ error: 'Invalid or expired 2FA verification code' });
      return;
    }
    store.addAudit(admin.displayName, 'Settings', 'Admin signed in with 2FA', 'Success');
    store.commit('state:updated', { type: 'admin-login' });
    const token = signToken({ userId: admin.id, role: 'admin', adminRole: admin.adminRole });
    res.json({ token, user: store.sanitizeUser(admin) });
  });

  app.post('/api/auth/register', async (req, res) => {
    const { role, name, mobile, email, dob, city, latitude, longitude, locationLabel, languages, password } = req.body as {
      role?: 'male' | 'female';
      name?: string;
      mobile?: string;
      email?: string;
      dob?: string;
      city?: string;
      latitude?: number;
      longitude?: number;
      locationLabel?: string;
      languages?: string[];
      password?: string;
    };
    if (!role || !name?.trim() || !mobile?.trim() || !email?.trim() || !dob?.trim()) {
      res.status(400).json({ error: 'All required fields must be completed.' });
      return;
    }
    const mobileDigits = mobile.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (mobileDigits.length !== 10) {
      res.status(400).json({ error: 'Mobile number must be exactly 10 digits.' });
      return;
    }
    const age = computeAgeFromDob(dob);
    const minAge = store.getState().appSettings.minAge || 18;
    if (age < minAge) {
      res.status(400).json({ error: `Age ${minAge}+ is strictly required on JOD.` });
      return;
    }

    const s = store.getState();
    const cfg = s.appSettings;
    const freeEnabled = cfg.signupFreeTalkEnabled !== false;
    const freeAudioSec = freeEnabled ? Math.max(0, Math.round((cfg.signupFreeAudioMinutes ?? 3) * 60)) : 0;
    const freeVideoSec = freeEnabled ? Math.max(0, Math.round((cfg.signupFreeVideoMinutes ?? 2) * 60)) : 0;
    const freeChatMsgs = freeEnabled ? Math.max(0, Math.round(cfg.signupFreeChatMessages ?? 15)) : 0;
    const welcomeCoins = Math.max(0, Math.round(cfg.signupBonusCoins ?? 50));
    const expiryDays = Math.max(1, Math.round(cfg.signupFreeTalkExpiryDays ?? 7));
    const expiryLabel = new Date(Date.now() + expiryDays * 86400000).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
    const num = store.nextId('user');
    const prefix = role === 'female' ? 'F' : 'M';
    const newUser: UserAccount = {
      id: `u-${prefix.toLowerCase()}${num}`,
      jodId: `JOD-${prefix}${num}`,
      role,
      name: name.trim(),
      displayName: name.trim().split(' ')[0],
      email: email.trim().toLowerCase(),
      mobile: `+91 ${mobileDigits}`,
      passwordHash: hashPassword(password || 'Jod@2026'),
      dob: dob.trim(),
      age,
      city: city?.trim() || 'Hyderabad',
      latitude: typeof latitude === 'number' ? latitude : undefined,
      longitude: typeof longitude === 'number' ? longitude : undefined,
      locationLabel: locationLabel?.trim() || undefined,
      languages: (() => {
        const list = normalizeLanguageList(languages, role === 'female' ? 0 : 3);
        return list.length > 0 ? list : ['Telugu'];
      })(),
      interests: ['Music', 'Travel'],
      bio: role === 'female' ? 'Verified creator on JOD.' : 'New member on JOD.',
      avatarUrl: '',
      photos: [],
      mobileVerified: false,
      emailVerified: false,
      ageConsentAccepted: false,
      status: role === 'female' ? 'Pending' : 'Active',
      createdAt: formatShortDate(),
      membershipTier: role === 'male' ? 'Standard Member' : undefined,
      totalRechargedInr: 0,
      purchasedCoins: 0,
      bonusCoins: role === 'male' ? welcomeCoins : 0,
      freeAudioSeconds: role === 'male' ? freeAudioSec : 0,
      freeVideoSeconds: role === 'male' ? freeVideoSec : 0,
      freeChatMessages: role === 'male' ? freeChatMsgs : 0,
      freeTalkExpiry: freeEnabled ? expiryLabel : 'Disabled',
      dailyCheckInDay: 1,
      favourites: [],
      verificationStatus: role === 'female' ? 'Pending' : 'Approved',
      selfieStatus: role === 'female' ? 'Pending' : 'Verified',
      identityStatus: role === 'female' ? 'Pending' : 'Verified',
      availabilityStatus: role === 'male' ? 'Online' : 'Offline',
      availability: {
        online: role === 'male',
        acceptChat: role === 'female' ? false : false,
        audioCalls: false,
        videoCalls: false,
        randomMatching: false,
        groupRequests: false,
      },
      rating: 5.0,
      ratingCount: 0,
      availableEarnings: 0,
      pendingEarnings: 0,
      lifetimeEarnings: 0,
      totalPaid: 0,
      todayEarnings: 0,
      privacy: {
        onlineVisibility: true,
        randomRequests: false,
        profileDiscovery: true,
        readReceipts: true,
        showGeneralLocation: false,
      },
      notificationSettings: {
        newChats: true,
        incomingCalls: true,
        liveInvitations: true,
        giftsEarnings: true,
        promotions: false,
      },
      blockedUserIds: [],
    };
    s.users.unshift(newUser);
    await generateOtp(`email:${newUser.id}`, newUser.email, 'verification');
    store.commit('state:updated', { type: 'user-registered', userId: newUser.id });
    const token = signToken({ userId: newUser.id, role: newUser.role });
    res.json({
      token,
      user: store.sanitizeUser(newUser),
    });
  });

  app.post('/api/auth/resend-otp', requireAuth, async (req: AuthedRequest, res) => {
    const { channel } = req.body as { channel?: 'mobile' | 'email' };
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const ch = channel || 'email';
    await generateOtp(`${ch}:${user.id}`, user.email, 'verification');
    res.json({ ok: true, message: `Verification code sent to ${user.email}` });
  });

  app.post('/api/auth/verify-otp', requireAuth, async (req: AuthedRequest, res) => {
    const { code, channel } = req.body as { code?: string; channel?: 'mobile' | 'email' };
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (!code || !/^\d{6}$/.test(code.trim())) {
      res.status(400).json({ error: 'Please enter a valid 6-digit verification code.' });
      return;
    }
    const ch = channel || 'email';
    let ok = await checkOtp(`${ch}:${user.id}`, code.trim());
    if (!ok) {
      const fallbackChannel = ch === 'mobile' ? 'email' : 'mobile';
      ok = await checkOtp(`${fallbackChannel}:${user.id}`, code.trim());
    }
    if (!ok) {
      res.status(400).json({ error: 'Incorrect or expired verification code.' });
      return;
    }
    if (ch === 'mobile') user.mobileVerified = true;
    else user.emailVerified = true;
    store.commit('state:updated', { type: 'otp-verified', userId: user.id });
    res.json({ user: store.sanitizeUser(user) });
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    const { identifier } = req.body as { identifier?: string };
    if (!identifier?.trim()) {
      res.status(400).json({ error: 'Enter your registered email or mobile number.' });
      return;
    }
    const s = store.getState();
    const clean = identifier.trim().toLowerCase();
    const user = s.users.find(
      (u) => u.email.toLowerCase() === clean || u.mobile.replace(/\s+/g, '').endsWith(clean.replace(/\s+/g, ''))
    );
    if (user) {
      await generateOtp(`reset:${user.id}`, user.email, 'password_reset');
    }
    res.json({ ok: true, message: 'If an account matches, a 6-digit verification code has been sent.' });
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    const { identifier, otp, newPassword } = req.body as { identifier?: string; otp?: string; newPassword?: string };
    if (!identifier?.trim() || !otp?.trim() || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Provide registered email/mobile, 6-digit OTP, and a 6+ char password.' });
      return;
    }
    const s = store.getState();
    const clean = identifier.trim().toLowerCase();
    const user = s.users.find(
      (u) => u.email.toLowerCase() === clean || u.mobile.replace(/\s+/g, '').endsWith(clean.replace(/\s+/g, ''))
    );
    if (!user) {
      res.status(404).json({ error: 'No account matches those details.' });
      return;
    }
    const ok = await checkOtp(`reset:${user.id}`, otp.trim());
    if (!ok) {
      res.status(400).json({ error: 'Invalid or expired verification code.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    if (user.role === 'admin') {
      store.addAudit(user.displayName, 'Settings', 'Admin/staff password reset via Email OTP', 'Success');
    }
    store.commit('state:updated', { type: 'password-reset' });
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  app.post('/api/auth/consent', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    user.ageConsentAccepted = true;
    store.commit('state:updated', { type: 'consent' });
    res.json({ user: store.sanitizeUser(user) });
  });

  app.post('/api/auth/identity', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const {
      nickname,
      dob,
      languages,
      selfieUrl,
      idDocumentUrl,
      kycDocType,
      voiceVerificationUrl,
      voicePromptText,
      panNumber,
      bankAccountNumber,
      ifsc,
      upiId,
      accountHolder,
      bankName,
    } = req.body as {
      nickname?: string;
      dob?: string;
      languages?: string[];
      selfieUrl?: string;
      idDocumentUrl?: string;
      kycDocType?: string;
      voiceVerificationUrl?: string;
      voicePromptText?: string;
      panNumber?: string;
      bankAccountNumber?: string;
      ifsc?: string;
      upiId?: string;
      accountHolder?: string;
      bankName?: string;
    };

    if (dob && dob.trim()) {
      const computedAge = computeAgeFromDob(dob.trim());
      if (computedAge < 18) {
        res.status(400).json({ error: 'You must be 18 years or older.' });
        return;
      }
      user.dob = dob.trim();
      user.age = computedAge;
    }
    if (nickname && nickname.trim()) {
      user.nickname = nickname.trim();
      user.displayName = nickname.trim();
    }
    if (Array.isArray(languages)) {
      const normalized = normalizeLanguageList(languages, user.role === 'female' ? 0 : 3);
      if (normalized.length > 0) user.languages = normalized;
    }
    if (selfieUrl) user.selfieUrl = selfieUrl;
    if (idDocumentUrl) user.idDocumentUrl = idDocumentUrl;
    if (kycDocType && kycDocType.trim()) user.kycDocType = kycDocType.trim();
    if (voiceVerificationUrl) {
      user.voiceVerificationUrl = voiceVerificationUrl;
      user.voiceStatus = 'Pending';
    }
    if (voicePromptText) user.voicePromptText = voicePromptText;
    if (panNumber !== undefined) user.panNumber = panNumber.trim().toUpperCase();
    if (bankAccountNumber !== undefined) user.bankAccountNumber = bankAccountNumber.trim();
    if (upiId !== undefined) user.upiId = upiId.trim();

    if (bankAccountNumber && bankAccountNumber.trim()) {
      const cleanAcc = (bankAccountNumber || '').trim();
      const masked = cleanAcc.length >= 4 ? `XXXX XXXX ${cleanAcc.slice(-4)}` : cleanAcc || 'UPI Payout';
      const existingBank = s.bankAccounts.find((b) => b.userId === user.id && b.isPrimary) || s.bankAccounts.find((b) => b.userId === user.id);
      if (existingBank) {
        if (accountHolder?.trim()) existingBank.accountHolder = accountHolder.trim();
        if (bankName?.trim()) existingBank.bankName = bankName.trim();
        if (cleanAcc) existingBank.accountNumberMasked = masked;
        if (ifsc?.trim()) existingBank.ifsc = ifsc.trim().toUpperCase();
        if (upiId?.trim()) existingBank.upiId = upiId.trim();
        existingBank.verified = false;
      } else {
        s.bankAccounts.push({
          id: `ba-${Date.now()}`,
          userId: user.id,
          accountHolder: accountHolder?.trim() || user.name || user.displayName,
          bankName: bankName?.trim() || 'Primary Bank',
          accountNumberMasked: masked,
          ifsc: (ifsc || 'SBIN0000001').trim().toUpperCase(),
          upiId: upiId?.trim() || undefined,
          verified: false,
          isPrimary: true,
          createdAt: formatShortDate(),
        });
      }
    }

    user.selfieStatus = 'Verified';
    user.identityStatus = 'Pending';
    if (!user.voiceStatus) user.voiceStatus = 'Pending';
    user.verificationStatus = 'Pending';
    user.verificationRejectionReason = undefined;
    user.availabilityStatus = 'Offline';
    user.availability.online = false;
    store.commit('state:updated', { type: 'identity-submitted', userId: user.id });
    res.json({ user: store.sanitizeUser(user) });
  });

  // ============== USER PROFILE & SETTINGS ==============
  app.patch('/api/users/profile', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const { displayName, age, city, latitude, longitude, locationLabel, languages, interests, bio, avatarUrl, photos } = req.body as Omit<Partial<UserAccount>, 'age'> & { age?: number | string | null };
    if (displayName) user.displayName = displayName.trim();
    if (age !== undefined) {
      if (age === null || age === '' || Number(age) === 0) {
        user.age = 0;
      } else {
        const parsedAge = Math.floor(Number(age));
        if (!Number.isFinite(parsedAge) || parsedAge < 18) {
          res.status(400).json({ error: 'Age must be at least 18.' });
          return;
        }
        user.age = parsedAge;
      }
    }
    if (city) user.city = city.trim();
    if (typeof latitude === 'number') user.latitude = latitude;
    if (typeof longitude === 'number') user.longitude = longitude;
    if (locationLabel !== undefined) user.locationLabel = locationLabel;
    if (Array.isArray(languages)) {
      const normalized = normalizeLanguageList(languages, user.role === 'female' ? 0 : 3);
      if (normalized.length > 0) user.languages = normalized;
    }
    if (Array.isArray(interests)) user.interests = interests;
    if (typeof bio === 'string') user.bio = bio.trim();
    if (typeof avatarUrl === 'string') user.avatarUrl = avatarUrl;
    if (Array.isArray(photos)) user.photos = photos;
    store.commit('state:updated', { type: 'profile-updated', userId: user.id });
    res.json({ user: store.sanitizeUser(user) });
  });

  const isCreatorBusy = (s: ReturnType<typeof store.getState>, creatorId: string) =>
    s.sessions.some(
      (x) =>
        x.femaleId === creatorId &&
        x.status === 'Active' &&
        (x.serviceType.includes('audio') || x.serviceType.includes('video'))
    ) ||
    s.liveStreams.some((l) => l.hostId === creatorId && l.status === 'Live') ||
    s.groupRooms.some((g) => g.hostId === creatorId && g.status === 'Active');

  const syncCreatorAvailability = (s: ReturnType<typeof store.getState>, creatorId: string) => {
    const creator = s.users.find((u) => u.id === creatorId && u.role === 'female');
    if (!creator) return;
    if (isCreatorBusy(s, creatorId)) {
      creator.availabilityStatus = 'Busy';
    } else {
      creator.availabilityStatus = creator.availability?.online ? 'Online' : 'Offline';
    }
  };

  app.patch('/api/users/availability', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (user.role === 'female' && user.verificationStatus !== 'Approved') {
      res.status(403).json({ error: 'Profile must be approved by admin before going Online.' });
      return;
    }
    const wasOnline = user.availabilityStatus === 'Online';
    user.availability = { ...user.availability, ...req.body };
    syncCreatorAvailability(s, user.id);
    if (user.role === 'female' && !wasOnline && user.availabilityStatus === 'Online') {
      const followers = s.users.filter((u) => u.role === 'male' && (u.favourites || []).includes(user.id));
      for (const follower of followers) {
        s.notifications.unshift({
          id: `n-${Date.now()}-${follower.id}`,
          userId: follower.id,
          title: 'Creator available now',
          body: `${user.displayName} is online and available to connect!`,
          timeLabel: formatDateTime(),
          createdAtMs: Date.now(),
          read: false,
          targetScreen: 'M05',
          creatorId: user.id,
        } as (typeof s.notifications)[number]);
      }
    }
    store.commit('state:updated', { type: 'availability-updated', userId: user.id });
    res.json({ user: store.sanitizeUser(user) });
  });

  app.post('/api/users/notify-available', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const creator = s.users.find((u) => u.id === req.auth!.userId);
    if (!creator) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const { targetUserId, requestId } = req.body as { targetUserId?: string; requestId?: string };
    if (!targetUserId) {
      res.status(400).json({ error: 'targetUserId is required' });
      return;
    }
    const targetUser = s.users.find((u) => u.id === targetUserId);
    if (!targetUser) {
      res.status(404).json({ error: 'Target user not found' });
      return;
    }
    if (requestId) {
      const reqItem = s.requests.find((r) => r.id === requestId);
      if (reqItem && (reqItem.status === 'Timed out' || reqItem.status === 'Cancelled')) {
        (reqItem as unknown as { notifiedAvailableAt?: string }).notifiedAvailableAt = formatDateTime();
      }
    }
    if (creator.role === 'female' && creator.verificationStatus === 'Approved') {
      creator.availability = { ...creator.availability, online: true };
      creator.availabilityStatus = 'Online';
    }
    const notification = {
      id: `n-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: targetUser.id,
      title: 'Creator available now',
      body: `${creator.displayName} is available now to connect!`,
      timeLabel: formatDateTime(),
      createdAtMs: Date.now(),
      read: false,
      targetScreen: 'M05',
      creatorId: creator.id,
    };
    s.notifications.unshift(notification as (typeof s.notifications)[number]);
    store.commit('creator:available', {
      creatorId: creator.id,
      creatorName: creator.displayName,
      targetUserId: targetUser.id,
      notification,
    });
    res.json({ ok: true, notification });
  });

  app.patch('/api/users/privacy', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    user.privacy = { ...user.privacy, ...req.body };
    store.commit('state:updated', { type: 'privacy-updated' });
    res.json({ user: store.sanitizeUser(user) });
  });

  app.patch('/api/users/notification-settings', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    user.notificationSettings = { ...user.notificationSettings, ...req.body };
    store.commit('state:updated', { type: 'notif-settings-updated' });
    res.json({ user: store.sanitizeUser(user) });
  });

  app.post('/api/users/favourite', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body as { targetId?: string; targetUserId?: string };
    const targetId = body.targetId || body.targetUserId;
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user || !targetId) {
      res.status(400).json({ error: 'Invalid favourite request' });
      return;
    }
    if (user.favourites.includes(targetId)) {
      user.favourites = user.favourites.filter((id) => id !== targetId);
    } else {
      user.favourites.push(targetId);
      const targetUser = s.users.find((u) => u.id === targetId);
      if (targetUser && user.role === 'male') {
        s.notifications.unshift({
          id: `n-${Date.now()}-${targetUser.id}`,
          userId: targetUser.id,
          title: 'New follower!',
          body: `${user.displayName} started following you`,
          timeLabel: formatDateTime(),
          createdAtMs: Date.now(),
          read: false,
          targetScreen: 'F19',
        });
      }
    }
    store.commit('state:updated', { type: 'favourite-toggled' });
    res.json({ favourites: user.favourites });
  });

  app.post('/api/users/block', requireAuth, (req: AuthedRequest, res) => {
    const { targetJodId } = req.body as { targetJodId?: string };
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user || !targetJodId) {
      res.status(400).json({ error: 'Missing target user' });
      return;
    }
    if (!user.blockedUserIds.includes(targetJodId)) {
      user.blockedUserIds.unshift(targetJodId);
    }
    store.commit('state:updated', { type: 'user-blocked' });
    res.json({ blockedUserIds: user.blockedUserIds });
  });

  app.post('/api/users/unblock', requireAuth, (req: AuthedRequest, res) => {
    const { targetJodId } = req.body as { targetJodId?: string };
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user || !targetJodId) {
      res.status(400).json({ error: 'Missing target user' });
      return;
    }
    user.blockedUserIds = user.blockedUserIds.filter((x) => x !== targetJodId);
    store.commit('state:updated', { type: 'user-unblocked' });
    res.json({ blockedUserIds: user.blockedUserIds });
  });

  app.post('/api/users/ai-avatar', requireAuth, (req: AuthedRequest, res) => {
    const { styleName, apply } = req.body as { styleName?: string; apply?: boolean };
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const style = s.aiAvatarStyles.find((st) => st.name === styleName) || s.aiAvatarStyles[0];
    user.aiAvatarStyle = style.name;
    user.aiAvatarUrl = style.previewUrl;
    if (apply) {
      user.isAiAvatarActive = true;
      user.avatarUrl = style.previewUrl;
    }
    store.commit('state:updated', { type: 'ai-avatar-updated' });
    res.json({
      avatarUrl: style.previewUrl,
      style: style.name,
      label: 'AI-generated',
      user: store.sanitizeUser(user),
    });
  });

  app.post('/api/users/delete-request', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const unsettled =
      (user.role === 'female' && (user.availableEarnings > 0 || user.pendingEarnings > 0)) ||
      (user.role === 'male' && user.purchasedCoins > 0);
    const num = store.nextId('del');
    const delReq = {
      id: `del-${num}`,
      code: `DEL-${num}`,
      userId: user.id,
      userName: user.displayName,
      role: (user.role === 'female' ? 'Female' : 'Male') as 'Male' | 'Female',
      fundsStatus: (unsettled ? 'Pending' : 'Settled') as 'Settled' | 'Pending' | 'No balance',
      requestedAt: formatDateTime(),
      status: (unsettled ? 'Blocked' : 'Pending') as 'Pending' | 'Approved' | 'Blocked',
    };
    s.deletionRequests.unshift(delReq);
    store.commit('state:updated', { type: 'deletion-requested' });
    res.json({ deletionRequest: delReq, unsettled });
  });

  // ============== CONNECTION REQUESTS & SESSIONS ==============
  app.post('/api/requests', requireAuth, (req: AuthedRequest, res) => {
    const { femaleId, serviceType, isRandom } = req.body as {
      femaleId?: string;
      serviceType?: ServiceType;
      isRandom?: boolean;
    };
    const s = store.getState();
    const male = s.users.find((u) => u.id === req.auth!.userId);
    const female = s.users.find((u) => u.id === femaleId && u.role === 'female');
    if (!male || !female || !serviceType) {
      res.status(400).json({ error: 'Invalid request parameters' });
      return;
    }
    if (female.verificationStatus !== 'Approved') {
      res.status(400).json({ error: 'This creator is not currently verified for paid sessions.' });
      return;
    }
    if ((serviceType === 'video_call' || serviceType === 'random_video') && female.availability?.videoCalls === false) {
      res.status(409).json({
        error: `${female.displayName} is not available for video calls.`,
        optedOut: 'video',
      });
      return;
    }
    if ((serviceType === 'audio_call' || serviceType === 'random_audio') && female.availability?.audioCalls === false) {
      res.status(409).json({
        error: `${female.displayName} is not available for audio calls.`,
        optedOut: 'audio',
      });
      return;
    }
    if ((serviceType === 'private_chat' || serviceType === 'random_chat') && female.availability?.acceptChat === false) {
      res.status(409).json({
        error: `${female.displayName} is not available for chat.`,
        optedOut: 'chat',
      });
      return;
    }
    if (serviceType !== 'private_chat' && isCreatorBusy(s, female.id)) {
      res.status(409).json({
        error: `${female.displayName} is currently busy on another call, live stream, or group room.`,
        busy: true,
      });
      return;
    }
    const rate = store.getRate(serviceType);
    const totalCoins = male.purchasedCoins + male.bonusCoins;
    const hasFree =
      ((serviceType === 'audio_call' || serviceType === 'random_audio') && male.freeAudioSeconds > 0) ||
      ((serviceType === 'video_call' || serviceType === 'random_video') && male.freeVideoSeconds > 0);
    if (!hasFree && totalCoins < rate.maleCoinsPerMin) {
      res.status(402).json({ error: 'Insufficient coins. Please recharge to send this request.', lowCoins: true });
      return;
    }

    const num = store.nextId('req');
    const connReq = {
      id: `req-${num}`,
      maleId: male.id,
      maleName: male.displayName,
      femaleId: female.id,
      femaleName: female.displayName,
      serviceType,
      isRandom: Boolean(isRandom),
      maleCoinsPerMin: rate.maleCoinsPerMin,
      femaleRupeesPerMin: rate.femaleRupeesPerMin,
      status: 'Pending' as const,
      createdAt: formatDateTime(),
      expiresAtMs: Date.now() + 30000,
    };
    s.requests.unshift(connReq);
    s.notifications.unshift({
      id: `n-${Date.now()}`,
      userId: female.id,
      title: 'New request',
      body: `${male.displayName} requested ${rate.label} (₹${rate.femaleRupeesPerMin}/min)`,
      timeLabel: formatDateTime(),
      createdAtMs: Date.now(),
      read: false,
      targetScreen: 'F03',
    });
    store.commit('request:created', connReq);
    res.json({ request: connReq });
  });

  app.post('/api/requests/:id/respond', requireAuth, async (req: AuthedRequest, res) => {
    const { action } = req.body as { action?: 'accept' | 'decline' | 'cancel' };
    const s = store.getState();
    const connReq = s.requests.find((r) => r.id === req.params.id);
    if (!connReq) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }
    if (action === 'cancel') {
      connReq.status = 'Cancelled';
      connReq.endedAt = formatDateTime();
      store.commit('request:updated', connReq);
      res.json({ request: connReq });
      return;
    }
    if (action === 'decline') {
      connReq.status = 'Declined';
      connReq.endedAt = formatDateTime();
      // Record 0-coin declined history
      const num = store.nextId('ses');
      s.sessions.unshift({
        id: `ses-${num}`,
        code: `DEC-${num}`,
        serviceType: connReq.serviceType,
        maleId: connReq.maleId,
        maleName: connReq.maleName,
        femaleId: connReq.femaleId,
        femaleName: connReq.femaleName,
        maleCoinsPerMin: connReq.maleCoinsPerMin,
        femaleRupeesPerMin: connReq.femaleRupeesPerMin,
        startedAt: formatDateTime(),
        endedAt: formatDateTime(),
        durationSeconds: 0,
        freeSecondsUsed: 0,
        paidSecondsUsed: 0,
        coinsDeducted: 0,
        femaleEarningsInr: 0,
        status: 'Declined',
        reported: false,
        recordingDisabled: true,
      });
      store.commit('request:updated', connReq);
      res.json({ request: connReq });
      return;
    }

    // Accept: acquire Redis lock for audio/video calls so creator cannot be double-booked
    const num = store.nextId('ses');
    const sesId = `ses-${num}`;
    if (!connReq.serviceType.includes('chat')) {
      let locked = await acquireCallLock(connReq.femaleId, sesId, 3600);
      if (!locked) {
        const hasLiveAudioVideo = s.sessions.some(
          (ses) =>
            ses.femaleId === connReq.femaleId &&
            ses.status === 'Active' &&
            !ses.serviceType.includes('chat')
        );
        if (!hasLiveAudioVideo) {
          await releaseCallLock(connReq.femaleId);
          locked = await acquireCallLock(connReq.femaleId, sesId, 3600);
        }
      }
      if (!locked) {
        res.status(409).json({ error: 'Creator is currently in another active session.' });
        return;
      }
    }
    connReq.status = 'Accepted';
    connReq.acceptedAt = formatDateTime();
    syncCreatorAvailability(s, connReq.femaleId);
    const prefix = connReq.serviceType.includes('video')
      ? 'VID'
      : connReq.serviceType.includes('audio')
        ? 'AUD'
        : 'CHAT';
    const session = {
      id: sesId,
      code: `${prefix}-${num}`,
      serviceType: connReq.serviceType,
      maleId: connReq.maleId,
      maleName: connReq.maleName,
      femaleId: connReq.femaleId,
      femaleName: connReq.femaleName,
      maleCoinsPerMin: connReq.maleCoinsPerMin,
      femaleRupeesPerMin: connReq.femaleRupeesPerMin,
      startedAt: formatDateTime(),
      durationSeconds: 0,
      freeSecondsUsed: 0,
      paidSecondsUsed: 0,
      coinsDeducted: 0,
      femaleEarningsInr: 0,
      status: 'Active' as const,
      reported: false,
      recordingDisabled: true as const,
    };
    s.sessions.unshift(session);
    connReq.sessionId = session.id;

    // Ensure conversation exists for chat
    let conv = s.conversations.find((c) => c.maleId === connReq.maleId && c.femaleId === connReq.femaleId);
    if (!conv) {
      conv = {
        id: `conv-${Date.now()}`,
        maleId: connReq.maleId,
        femaleId: connReq.femaleId,
        status: 'Active',
        mutedBy: [],
        lastMessage: 'Session connected',
        lastMessageAt: 'Just now',
        unreadMale: 0,
        unreadFemale: 0,
        activeSessionId: session.id,
      };
      s.conversations.unshift(conv);
    } else {
      conv.activeSessionId = session.id;
    }

    store.commit('request:accepted', { request: connReq, session, conversation: conv });
    res.json({ request: connReq, session, conversation: conv });
  });

  app.post('/api/sessions/:id/end', requireAuth, async (req, res) => {
    const session = store.endSessionInternal(req.params.id, 'Ended by user');
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const s = store.getState();
    syncCreatorAvailability(s, session.femaleId);
    await releaseCallLock(session.femaleId);
    store.commit('session:ended', session);
    res.json({ session });
  });

  // ============== CHATS ==============
  app.post('/api/chats/start', requireAuth, (req: AuthedRequest, res) => {
    const { femaleId } = req.body as { femaleId?: string };
    const s = store.getState();
    const sender = s.users.find((u) => u.id === req.auth!.userId);
    const target = s.users.find((u) => u.id === femaleId);
    if (!sender || !target) {
      res.status(400).json({ error: 'Invalid chat participants' });
      return;
    }
    if (sender.role === 'male' && target.role === 'female' && target.availability?.acceptChat === false) {
      res.status(409).json({ error: `${target.displayName} is not available for chat.` });
      return;
    }
    const maleId = sender.role === 'male' ? sender.id : target.id;
    const fId = sender.role === 'female' ? sender.id : target.id;
    let conv = s.conversations.find((c) => c.maleId === maleId && c.femaleId === fId);
    if (!conv) {
      conv = {
        id: `conv-${Date.now()}`,
        maleId,
        femaleId: fId,
        status: 'Active',
        mutedBy: [],
        lastMessage: 'Conversation started',
        lastMessageAt: 'Just now',
        unreadMale: 0,
        unreadFemale: 0,
      };
      s.conversations.unshift(conv);
      store.commit('state:updated', { type: 'chat-started', conversationId: conv.id });
    }
    res.json({ conversation: conv });
  });

  app.post('/api/chats/:conversationId/messages', requireAuth, (req: AuthedRequest, res) => {
    const { text, kind } = req.body as { text?: string; kind?: 'text' | 'photo' };
    const s = store.getState();
    const conv = s.conversations.find((c) => c.id === req.params.conversationId);
    const sender = s.users.find((u) => u.id === req.auth!.userId);
    if (!conv || !sender || !text?.trim()) {
      res.status(400).json({ error: 'Invalid chat message' });
      return;
    }
    const msg = {
      id: `msg-${Date.now()}`,
      conversationId: conv.id,
      senderId: sender.id,
      senderName: sender.displayName,
      text: text.trim(),
      kind: kind || 'text',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    s.messages.push(msg);
    conv.lastMessage = msg.text;
    conv.lastMessageAt = msg.createdAt;
    if (sender.role === 'male') {
      conv.unreadFemale += 1;
      conv.unreadMale = 0;
      const female = s.users.find((u) => u.id === conv.femaleId);
      if (female) {
        s.notifications.unshift({
          id: `n-${Date.now()}-${female.id}`,
          userId: female.id,
          title: 'New message',
          body: `${sender.displayName}: ${msg.text}`,
          timeLabel: formatDateTime(),
          createdAtMs: Date.now(),
          read: false,
          targetScreen: 'F09',
        });
      }
    } else {
      conv.unreadMale += 1;
      conv.unreadFemale = 0;
    }

    // Deduct 1 free chat message or bill 10s of chat rate if male sends in paid chat
    if (sender.role === 'male') {
      if (sender.freeChatMessages > 0) {
        sender.freeChatMessages -= 1;
      } else if (conv.activeSessionId) {
        store.billSessionTick(conv.activeSessionId, 12);
      }
    }

    store.commit('chat:message', { conversationId: conv.id, message: msg });
    res.json({ message: msg });
  });

  app.post('/api/female/explore/message', requireAuth, (req: AuthedRequest, res) => {
    const { maleId, text } = req.body as { maleId?: string; text?: string };
    const cleanText = text?.trim();
    if (!maleId || !cleanText) {
      res.status(400).json({ error: 'Select a user and enter a message.' });
      return;
    }
    const s = store.getState();
    const creator = s.users.find((u) => u.id === req.auth!.userId && u.role === 'female');
    if (!creator) {
      res.status(403).json({ error: 'Creator account required.' });
      return;
    }
    if (creator.verificationStatus !== 'Approved') {
      res.status(403).json({ error: 'Profile must be verified before messaging users.' });
      return;
    }
    const male = s.users.find((u) => u.id === maleId && u.role === 'male' && u.status === 'Active');
    if (!male) {
      res.status(404).json({ error: 'User not found or unavailable.' });
      return;
    }
    let conv = s.conversations.find((c) => c.maleId === male.id && c.femaleId === creator.id);
    if (!conv) {
      conv = {
        id: `conv-${Date.now()}`,
        maleId: male.id,
        femaleId: creator.id,
        lastMessage: cleanText,
        lastMessageAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        unreadMale: 0,
        unreadFemale: 0,
        status: 'Active',
        mutedBy: [],
      };
      s.conversations.unshift(conv);
    }
    const msg = {
      id: `msg-${Date.now()}`,
      conversationId: conv.id,
      senderId: creator.id,
      senderName: creator.displayName,
      text: cleanText,
      kind: 'text' as const,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    s.messages.push(msg);
    conv.lastMessage = cleanText;
    conv.lastMessageAt = msg.createdAt;
    conv.unreadMale = (conv.unreadMale || 0) + 1;
    conv.unreadFemale = 0;

    s.notifications.unshift({
      id: `n-${Date.now()}-${male.id}`,
      userId: male.id,
      title: `New message from ${creator.displayName}`,
      body: cleanText,
      timeLabel: formatDateTime(),
      createdAtMs: Date.now(),
      read: false,
      targetScreen: 'M12',
    });

    store.commit('state:updated', { type: 'female-explore-message', conversationId: conv.id });
    res.json({ conversation: conv, message: msg });
  });

  app.post('/api/security/capture-attempt', requireAuth, (req: AuthedRequest, res) => {
    const { screenId, method } = req.body as { screenId?: string; method?: string };
    const s = store.getState();
    const actor = s.users.find((u) => u.id === req.auth!.userId);
    const label = actor ? `${actor.displayName} (${actor.jodId})` : req.auth!.userId;
    store.addAudit(
      label,
      'Safety',
      `Blocked capture/screenshot attempt (${method || 'shortcut'}) on ${screenId || 'protected screen'}`,
      'Denied'
    );
    store.commit('state:updated', { type: 'security-capture-attempt' });
    res.json({ ok: true });
  });

  app.post('/api/chats/:conversationId/read', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const conv = s.conversations.find((c) => c.id === req.params.conversationId);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    if (req.auth!.role === 'female') conv.unreadFemale = 0;
    else if (req.auth!.role === 'male') conv.unreadMale = 0;
    store.commit('state:updated', { type: 'chat-read', conversationId: conv.id });
    res.json({ conversation: conv });
  });

  app.post('/api/chats/:conversationId/mute', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const conv = s.conversations.find((c) => c.id === req.params.conversationId);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const uid = req.auth!.userId;
    if (conv.mutedBy.includes(uid)) {
      conv.mutedBy = conv.mutedBy.filter((x) => x !== uid);
    } else {
      conv.mutedBy.push(uid);
    }
    store.commit('state:updated', { type: 'chat-muted' });
    res.json({ muted: conv.mutedBy.includes(uid) });
  });

  app.post('/api/chats/:conversationId/clear', requireAuth, (req, res) => {
    const s = store.getState();
    s.messages = s.messages.filter((m) => m.conversationId !== req.params.conversationId);
    store.commit('state:updated', { type: 'chat-cleared' });
    res.json({ ok: true });
  });

  // ============== GIFTS (ATOMIC COIN → RUPEE CONVERSION) ==============
  app.post('/api/gifts/send', requireAuth, (req: AuthedRequest, res) => {
    const { giftId, receiverId, context, liveId, groupId } = req.body as {
      giftId?: string;
      receiverId?: string;
      context?: 'Chat' | 'Call' | 'Live' | 'Group';
      liveId?: string;
      groupId?: string;
    };
    const s = store.getState();
    const sender = s.users.find((u) => u.id === req.auth!.userId);
    const receiver = s.users.find((u) => u.id === receiverId);
    const gift = s.gifts.find((g) => g.id === giftId);
    if (!sender || !receiver || !gift) {
      res.status(400).json({ error: 'Invalid gift transfer' });
      return;
    }
    const totalCoins = sender.purchasedCoins + sender.bonusCoins;
    if (totalCoins < gift.coins) {
      res.status(402).json({ error: 'Insufficient coins to send this gift.', lowCoins: true });
      return;
    }

    // Atomic deduction & credit
    if (sender.bonusCoins >= gift.coins) {
      sender.bonusCoins -= gift.coins;
    } else {
      const rem = gift.coins - sender.bonusCoins;
      sender.bonusCoins = 0;
      sender.purchasedCoins -= rem;
    }
    receiver.availableEarnings += gift.creatorRupees;
    receiver.todayEarnings += gift.creatorRupees;
    receiver.lifetimeEarnings += gift.creatorRupees;

    const gfNum = store.nextId('gf');
    const giftTx = {
      id: `gt-${gfNum}`,
      code: `GF-${gfNum}`,
      senderId: sender.id,
      senderName: sender.displayName,
      receiverId: receiver.id,
      receiverName: receiver.displayName,
      giftId: gift.id,
      giftName: gift.name,
      coins: gift.coins,
      creatorRupees: gift.creatorRupees,
      context: context || 'Chat',
      status: 'Settled' as const,
      createdAt: 'Today',
    };
    s.giftTransactions.unshift(giftTx);

    const clNum = store.nextId('cl');
    s.coinLedger.unshift({
      id: `cl-${clNum}`,
      code: `CL-${clNum}`,
      userId: sender.id,
      userName: sender.displayName,
      type: 'Gift',
      delta: -gift.coins,
      balanceAfter: Math.floor(sender.purchasedCoins + sender.bonusCoins),
      description: `${gift.name} to ${receiver.displayName}`,
      referenceId: giftTx.code,
      createdAt: formatDateTime(),
    });

    const elNum = store.nextId('el');
    s.earningLedger.unshift({
      id: `el-${elNum}`,
      code: `JOD-E${elNum}`,
      creatorId: receiver.id,
      creatorName: receiver.displayName,
      counterpartyName: sender.displayName,
      service: 'Gift',
      billableMinutes: 0,
      rateLabel: '40% share',
      amountInr: gift.creatorRupees,
      settlementStatus: 'Settled',
      sessionCode: giftTx.code,
      createdAt: formatDateTime(),
    });

    if (liveId) {
      const live = s.liveStreams.find((l) => l.id === liveId);
      if (live) {
        live.giftsCoins += gift.coins;
        live.giftEarningsInr += gift.creatorRupees;
        live.comments.push({
          id: `lc-gift-${Date.now()}`,
          userId: sender.id,
          userName: sender.displayName,
          text: `sent you ${gift.name} 🎁 (${gift.coins} coins)`,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }
    }
    if (groupId) {
      const grp = s.groupRooms.find((g) => g.id === groupId);
      if (grp) {
        grp.giftIncomeInr += gift.creatorRupees;
        if (!grp.messages) grp.messages = [];
        grp.messages.push({
          id: `gm-gift-${Date.now()}`,
          userId: sender.id,
          userName: sender.displayName,
          text: `sent ${gift.name} 🎁 (${gift.coins} coins)`,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }
    }

    s.notifications.unshift({
      id: `n-${Date.now()}`,
      userId: receiver.id,
      title: 'Gift received',
      body: `${sender.displayName} sent ${gift.name} (+₹${gift.creatorRupees})`,
      timeLabel: formatDateTime(),
      createdAtMs: Date.now(),
      read: false,
      targetScreen: 'F38',
    });

    store.commit('gift:sent', giftTx);
    res.json({
      giftTransaction: giftTx,
      balanceAfter: Math.floor(sender.purchasedCoins + sender.bonusCoins),
    });
  });

  // ============== WALLET & RECHARGE ==============
  app.post('/api/wallet/recharge', requireAuth, (req: AuthedRequest, res) => {
    const { packageId, simulateFail } = req.body as { packageId?: string; simulateFail?: boolean };
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    const pkg = s.coinPackages.find((p) => p.id === packageId);
    if (!user || !pkg) {
      res.status(400).json({ error: 'Invalid coin package' });
      return;
    }
    const rcNum = store.nextId('rc');
    const code = `JOD-RC-${rcNum}`;
    if (simulateFail) {
      const failedPay = {
        id: `pay-${rcNum}`,
        code,
        userId: user.id,
        userName: user.displayName,
        packageName: pkg.name,
        coinsCredited: 0,
        bonusCoins: 0,
        amountInr: pkg.priceInr,
        reference: `STORE-${rcNum}`,
        status: 'Failed' as const,
        createdAt: formatDateTime(),
      };
      s.payments.unshift(failedPay);
      store.commit('state:updated', { type: 'recharge-failed' });
      res.status(402).json({ error: 'Payment unsuccessful. No coins were credited.', payment: failedPay });
      return;
    }

    user.purchasedCoins += pkg.coins;
    user.bonusCoins += pkg.bonusCoins;
    user.totalRechargedInr = (user.totalRechargedInr || 0) + pkg.priceInr;
    if (user.totalRechargedInr >= 1000) {
      user.membershipTier = 'Premium Member';
    } else if (user.membershipTier !== 'Premium Member') {
      user.membershipTier = 'Gold Member';
    }
    const pay = {
      id: `pay-${rcNum}`,
      code,
      userId: user.id,
      userName: user.displayName,
      packageName: pkg.name,
      coinsCredited: pkg.coins,
      bonusCoins: pkg.bonusCoins,
      amountInr: pkg.priceInr,
      reference: `STORE-${rcNum}`,
      status: 'Success' as const,
      createdAt: formatDateTime(),
    };
    s.payments.unshift(pay);

    const clNum = store.nextId('cl');
    s.coinLedger.unshift({
      id: `cl-${clNum}`,
      code: `CL-${clNum}`,
      userId: user.id,
      userName: user.displayName,
      type: 'Recharge',
      delta: pkg.coins + pkg.bonusCoins,
      balanceAfter: Math.floor(user.purchasedCoins + user.bonusCoins),
      description: `${pkg.name} pack (${pkg.coins}${pkg.bonusCoins ? ` + ${pkg.bonusCoins} bonus` : ''})`,
      referenceId: code,
      createdAt: formatDateTime(),
    });

    store.commit('wallet:recharged', pay);
    res.json({ payment: pay, user: store.sanitizeUser(user) });
  });

  // ============== REWARDS ==============
  app.post('/api/rewards/daily-checkin', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (user.lastCheckInDate === today) {
      res.status(409).json({ error: 'Daily check-in already claimed today. Come back tomorrow!' });
      return;
    }
    const campaign = s.freeCoinCampaigns.find((c) => c.name.toLowerCase().includes('daily')) || s.freeCoinCampaigns[0];
    const rewardCoins = campaign?.rewardCoins || 25;
    user.bonusCoins += rewardCoins;
    user.lastCheckInDate = today;
    user.dailyCheckInDay = (user.dailyCheckInDay % 7) + 1;

    const clNum = store.nextId('cl');
    s.coinLedger.unshift({
      id: `cl-${clNum}`,
      code: `CL-${clNum}`,
      userId: user.id,
      userName: user.displayName,
      type: 'Free reward',
      delta: rewardCoins,
      balanceAfter: Math.floor(user.purchasedCoins + user.bonusCoins),
      description: `Daily check-in (Day ${user.dailyCheckInDay} of 7)`,
      createdAt: formatDateTime(),
    });

    const rwNum = store.nextId('rc');
    s.rewardClaims.unshift({
      id: `rw-${rwNum}`,
      code: `RW-${rwNum}`,
      userId: user.id,
      userName: user.displayName,
      campaign: 'Daily check-in',
      amountLabel: `${rewardCoins} coins`,
      claimedAt: formatDateTime(),
      status: 'Credited',
    });

    store.commit('state:updated', { type: 'daily-reward-claimed' });
    res.json({
      rewardCoins,
      newBalance: Math.floor(user.purchasedCoins + user.bonusCoins),
      day: user.dailyCheckInDay,
    });
  });

  // ============== LIVE STREAMS ==============
  app.post('/api/live', requireAuth, (req: AuthedRequest, res) => {
    const { title, description, language, audience } = req.body as {
      title?: string;
      description?: string;
      language?: string;
      audience?: 'Public' | 'Followers';
    };
    const s = store.getState();
    const host = s.users.find((u) => u.id === req.auth!.userId);
    if (!host || host.role !== 'female' || host.verificationStatus !== 'Approved') {
      res.status(403).json({ error: 'Only approved female creators can host live streams.' });
      return;
    }
    const num = store.nextId('live');
    const live = {
      id: `live-${num}`,
      code: `LIVE-${num}`,
      hostId: host.id,
      hostName: host.displayName,
      hostAvatar: host.avatarUrl || '',
      title: title?.trim() || 'Music & good vibes',
      description: description?.trim() || 'Live interactive session on JOD.',
      language: language || 'Telugu',
      audience: audience || 'Public',
      viewerCount: 1,
      uniqueViewers: 1,
      durationSeconds: 0,
      giftsCoins: 0,
      viewingEarningsInr: 0,
      giftEarningsInr: 0,
      status: 'Live' as const,
      commentsMuted: false,
      startedAt: formatDateTime(),
      viewers: [],
      comments: [],
    };
    s.liveStreams.unshift(live);
    syncCreatorAvailability(s, host.id);
    const liveFollowers = s.users.filter((u) => u.role === 'male' && (u.favourites || []).includes(host.id));
    for (const follower of liveFollowers) {
      s.notifications.unshift({
        id: `n-${Date.now()}-${follower.id}`,
        userId: follower.id,
        title: `${host.displayName} is LIVE now!`,
        body: `${live.title} • Tap to watch live`,
        timeLabel: formatDateTime(),
        createdAtMs: Date.now(),
        read: false,
        targetScreen: 'M29',
        liveId: live.id,
        creatorId: host.id,
      } as (typeof s.notifications)[number]);
    }
    store.commit('live:started', live);
    res.json({ live });
  });

  app.post('/api/live/:id/comment', requireAuth, (req: AuthedRequest, res) => {
    const { text } = req.body as { text?: string };
    const s = store.getState();
    const live = s.liveStreams.find((l) => l.id === req.params.id);
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!live || !user || !text?.trim()) {
      res.status(400).json({ error: 'Invalid comment' });
      return;
    }
    if (live.commentsMuted) {
      res.status(403).json({ error: 'Host has muted comments for this stream.' });
      return;
    }
    const comment = {
      id: `lc-${Date.now()}`,
      userId: user.id,
      userName: user.displayName,
      text: text.trim(),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    live.comments.push(comment);
    store.commit('live:comment', { liveId: live.id, comment });
    res.json({ comment });
  });

  app.post('/api/live/:id/join', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const live = s.liveStreams.find((l) => l.id === req.params.id);
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!live || !user) {
      res.status(404).json({ error: 'Live stream not found' });
      return;
    }
    if (live.status !== 'Live') {
      res.status(400).json({ error: 'This live stream has already ended.' });
      return;
    }
    const existing = live.viewers.find((v) => v.userId === user.id);
    if (existing?.blocked) {
      res.status(403).json({ error: 'You have been blocked from this live stream.' });
      return;
    }
    if (existing) {
      (existing as unknown as { active?: boolean }).active = true;
      existing.activity = 'Watching';
    } else if (user.id !== live.hostId) {
      live.viewers.push({
        userId: user.id,
        name: user.displayName,
        activity: 'Watching',
        minutes: 0,
        blocked: false,
        active: true,
      } as (typeof live.viewers)[number]);
      live.uniqueViewers = live.viewers.length + 1;
    }
    const activeCount = live.viewers.filter(
      (v) => !v.blocked && (v as unknown as { active?: boolean }).active !== false
    ).length;
    live.viewerCount = activeCount + 1;
    store.commit('live:updated', live);
    res.json({ live });
  });

  app.post('/api/live/:id/leave', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    const live = s.liveStreams.find((l) => l.id === req.params.id);
    if (!live) {
      res.status(404).json({ error: 'Live stream not found' });
      return;
    }
    const existing = live.viewers.find((v) => v.userId === req.auth!.userId);
    if (existing) {
      (existing as unknown as { active?: boolean }).active = false;
    }
    const activeCount = live.viewers.filter(
      (v) => !v.blocked && (v as unknown as { active?: boolean }).active !== false
    ).length;
    live.viewerCount = activeCount + 1;
    store.commit('live:updated', live);
    res.json({ live });
  });

  app.post('/api/live/:id/moderate', requireAuth, (req, res) => {
    const { action, viewerUserId, targetUserId } = req.body as {
      action?:
      | 'toggle-mute-comments'
      | 'muteComments'
      | 'remove-viewer'
      | 'kick'
      | 'block-viewer'
      | 'muteUser'
      | 'end';
      viewerUserId?: string;
      targetUserId?: string;
    };
    const targetId = viewerUserId || targetUserId;
    const s = store.getState();
    const live = s.liveStreams.find((l) => l.id === req.params.id);
    if (!live) {
      res.status(404).json({ error: 'Live stream not found' });
      return;
    }
    if (action === 'toggle-mute-comments' || action === 'muteComments') {
      live.commentsMuted = !live.commentsMuted;
    } else if ((action === 'remove-viewer' || action === 'kick') && targetId) {
      live.viewers = live.viewers.filter((v) => v.userId !== targetId);
      const activeCount = live.viewers.filter(
        (v) => !v.blocked && (v as unknown as { active?: boolean }).active !== false
      ).length;
      live.viewerCount = activeCount + 1;
    } else if ((action === 'block-viewer' || action === 'muteUser') && targetId) {
      live.viewers = live.viewers.map((v) => (v.userId === targetId ? { ...v, blocked: true } : v));
    } else if (action === 'end') {
      live.status = 'Ended';
      live.endedAt = formatDateTime();
      syncCreatorAvailability(s, live.hostId);
      live.viewers.forEach((v) => {
        (v as unknown as { active?: boolean }).active = false;
      });
      if (live.viewingEarningsInr > 0) {
        const host = s.users.find((u) => u.id === live.hostId);
        const elNum = store.nextId('el');
        s.earningLedger.unshift({
          id: `el-${elNum}`,
          code: `JOD-E${elNum}`,
          creatorId: live.hostId,
          creatorName: host?.displayName || live.hostName,
          counterpartyName: `${live.uniqueViewers} viewers`,
          service: 'Live',
          billableMinutes: Math.max(1, Math.round(live.durationSeconds / 60)),
          rateLabel: 'Live viewing',
          amountInr: Math.round(live.viewingEarningsInr * 100) / 100,
          settlementStatus: 'Settled',
          sessionCode: live.code,
          createdAt: formatDateTime(),
        });
      }
    }
    store.commit('live:updated', live);
    res.json({ live });
  });

  // ============== GROUP ROOMS ==============
  app.post('/api/groups', requireAuth, (req: AuthedRequest, res) => {
    const { name, description, roomType, language, capacity, visibility } = req.body as {
      name?: string;
      description?: string;
      roomType?: 'Audio' | 'Video';
      language?: string;
      capacity?: number;
      visibility?: 'Public' | 'Private';
    };
    const s = store.getState();
    const host = s.users.find((u) => u.id === req.auth!.userId);
    if (!host || host.role !== 'female' || host.verificationStatus !== 'Approved') {
      res.status(403).json({ error: 'Only approved female creators can host group rooms.' });
      return;
    }
    const rate = store.getRate('group_participant');
    const num = store.nextId('grp');
    const maxCap = Math.min(Number(capacity) || 20, s.groupSettings.maxParticipants || 20);
    const room = {
      id: `grp-${num}`,
      code: `GRP-${num}`,
      name: name?.trim() || 'Music & chill',
      description: description?.trim() || 'Friendly conversation',
      hostId: host.id,
      hostName: host.displayName,
      hostAvatar: host.avatarUrl || '',
      roomType: roomType || 'Audio',
      language: language || 'Telugu',
      capacity: maxCap,
      visibility: visibility || 'Public',
      entryChargeCoins: 0,
      participantRateCoins: rate.maleCoinsPerMin,
      hostEarningPerParticipant: rate.femaleRupeesPerMin,
      durationSeconds: 0,
      billableParticipantMinutes: 0,
      roomIncomeInr: 0,
      giftIncomeInr: 0,
      status: 'Active' as const,
      locked: false,
      createdAt: formatDateTime(),
      participants: [
        {
          userId: host.id,
          name: host.displayName,
          initial: host.displayName[0] || 'H',
          avatar: host.avatarUrl,
          role: 'Host' as const,
          muted: false,
        },
      ],
      speakerRequests: [],
      messages: [],
    };
    s.groupRooms.unshift(room);
    syncCreatorAvailability(s, host.id);
    store.commit('group:updated', room);
    res.json({ room });
  });

  app.post('/api/groups/:id/action', requireAuth, (req: AuthedRequest, res) => {
    const { action, targetUserId, capacity, text } = req.body as {
      action?: 'join' | 'leave' | 'request-speak' | 'approve-speaker' | 'decline-speaker' | 'mute' | 'remove' | 'toggle-lock' | 'end' | 'update-capacity' | 'chat';
      targetUserId?: string;
      capacity?: number;
      text?: string;
    };
    const s = store.getState();
    const room = s.groupRooms.find((g) => g.id === req.params.id);
    const actor = s.users.find((u) => u.id === req.auth!.userId);
    if (!room || !actor) {
      res.status(404).json({ error: 'Group room not found' });
      return;
    }

    if (action === 'join') {
      if (room.locked) {
        res.status(403).json({ error: 'Room is locked by host.' });
        return;
      }
      if (room.participants.length >= room.capacity) {
        res.status(409).json({ error: 'Room is at full capacity.' });
        return;
      }
      if (!room.participants.some((p) => p.userId === actor.id)) {
        room.participants.push({
          userId: actor.id,
          name: actor.displayName,
          initial: actor.displayName[0] || 'M',
          avatar: actor.avatarUrl || undefined,
          role: 'Listener',
          muted: true,
        });
      }
    } else if (action === 'leave') {
      room.participants = room.participants.filter((p) => p.userId !== actor.id);
    } else if (action === 'request-speak') {
      if (!room.speakerRequests.some((r) => r.userId === actor.id)) {
        room.speakerRequests.push({
          userId: actor.id,
          name: actor.displayName,
          initial: actor.displayName[0] || 'M',
          requestedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }
    } else if (action === 'approve-speaker' && targetUserId) {
      room.speakerRequests = room.speakerRequests.filter((r) => r.userId !== targetUserId);
      const p = room.participants.find((x) => x.userId === targetUserId);
      if (p) {
        p.role = 'Speaker';
        p.muted = false;
      }
    } else if (action === 'decline-speaker' && targetUserId) {
      room.speakerRequests = room.speakerRequests.filter((r) => r.userId !== targetUserId);
    } else if (action === 'mute' && targetUserId) {
      const p = room.participants.find((x) => x.userId === targetUserId);
      if (p) p.muted = !p.muted;
    } else if (action === 'remove' && targetUserId) {
      room.participants = room.participants.filter((x) => x.userId !== targetUserId);
    } else if (action === 'toggle-lock') {
      room.locked = !room.locked;
    } else if (action === 'update-capacity') {
      if (req.auth?.userId !== room.hostId && req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Only the host can update room capacity.' });
        return;
      }
      const nextCap = Math.max(room.participants.length, Math.min(200, Math.round(Number(capacity) || room.capacity)));
      room.capacity = nextCap;
    } else if (action === 'end') {
      room.status = 'Ended';
      syncCreatorAvailability(s, room.hostId);
    } else if (action === 'chat' && text?.trim()) {
      if (!room.messages) room.messages = [];
      room.messages.push({
        id: `gm-${Date.now()}`,
        userId: actor.id,
        userName: actor.displayName,
        text: text.trim().slice(0, 300),
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }

    store.commit('group:updated', room);
    res.json({ room });
  });

  // ============== PAYOUT ACCOUNTS & WITHDRAWALS ==============
  app.post('/api/payouts/accounts', requireAuth, (req: AuthedRequest, res) => {
    const { accountHolder, bankName, accountNumber, ifsc, upiId } = req.body as {
      accountHolder?: string;
      bankName?: string;
      accountNumber?: string;
      ifsc?: string;
      upiId?: string;
    };
    if (!accountHolder?.trim() || !accountNumber?.trim() || !ifsc?.trim()) {
      res.status(400).json({ error: 'Account holder, account number, and IFSC are required.' });
      return;
    }
    const s = store.getState();
    const last4 = accountNumber.trim().slice(-4);
    const acc = {
      id: `ba-${Date.now()}`,
      userId: req.auth!.userId,
      accountHolder: accountHolder.trim(),
      bankName: bankName?.trim() || 'HDFC Bank',
      accountNumberMasked: `•••• ${last4}`,
      ifsc: ifsc.trim().toUpperCase(),
      upiId: upiId?.trim() || undefined,
      verified: true,
      isPrimary: !s.bankAccounts.some((b) => b.userId === req.auth!.userId),
      createdAt: formatShortDate(),
    };
    s.bankAccounts.unshift(acc);
    const creator = s.users.find((u) => u.id === req.auth!.userId);
    if (creator) {
      creator.bankAccountNumber = accountNumber.trim();
      if (upiId?.trim()) creator.upiId = upiId.trim();
    }
    store.commit('state:updated', { type: 'payout-account-added' });
    res.json({ account: acc });
  });

  app.post('/api/payouts/withdraw', requireAuth, (req: AuthedRequest, res) => {
    const { amountInr, bankAccountId } = req.body as { amountInr?: number; bankAccountId?: string };
    const s = store.getState();
    const creator = s.users.find((u) => u.id === req.auth!.userId && u.role === 'female');
    if (!creator) {
      res.status(403).json({ error: 'Creator account required.' });
      return;
    }
    const amt = Number(amountInr || 0);
    if (amt < 100) {
      res.status(400).json({ error: 'Minimum withdrawal amount is ₹100.' });
      return;
    }
    if (amt > creator.availableEarnings) {
      res.status(400).json({ error: 'Amount exceeds your available settled balance.' });
      return;
    }
    const bank =
      s.bankAccounts.find((b) => b.id === bankAccountId && b.userId === creator.id) ||
      s.bankAccounts.find((b) => b.userId === creator.id);
    if (!bank) {
      res.status(400).json({ error: 'Please add a verified bank/UPI payout method first.' });
      return;
    }

    creator.availableEarnings = Number((creator.availableEarnings - amt).toFixed(2));
    const num = store.nextId('wd');
    const wd = {
      id: `wd-${num}`,
      code: `JOD-WD-${num}`,
      creatorId: creator.id,
      creatorName: creator.displayName,
      amountInr: amt,
      feeInr: 0,
      netPayoutInr: amt,
      bankLabel: bank.accountNumberMasked,
      bankVerified: bank.verified,
      accountHolder: bank.accountHolder || creator.name || creator.displayName,
      bankName: bank.bankName || 'Primary Bank',
      accountNumber: creator.bankAccountNumber || bank.accountNumberMasked,
      ifsc: bank.ifsc,
      upiId: bank.upiId || creator.upiId,
      panNumber: creator.panNumber,
      status: 'Under review' as const,
      requestedAt: formatDateTime(),
    };
    s.withdrawals.unshift(wd);
    store.commit('withdrawal:created', wd);
    res.json({ withdrawal: wd, remainingBalance: creator.availableEarnings });
  });

  // ============== SAFETY: RATINGS, REPORTS, FREE SUPPORT TICKETS ==============
  app.post('/api/ratings', requireAuth, (req: AuthedRequest, res) => {
    const { creatorId, stars, interactionType, comment } = req.body as {
      creatorId?: string;
      stars?: number;
      interactionType?: string;
      comment?: string;
    };
    const s = store.getState();
    const author = s.users.find((u) => u.id === req.auth!.userId);
    const creator = s.users.find((u) => u.id === creatorId);
    if (!author || !creator || !stars || stars < 1 || stars > 5) {
      res.status(400).json({ error: 'Provide a valid 1-5 star rating.' });
      return;
    }
    const num = store.nextId('rt');
    const rating = {
      id: `rt-${num}`,
      code: `RT-${num}`,
      authorId: author.id,
      authorName: author.displayName,
      creatorId: creator.id,
      creatorName: creator.displayName,
      stars,
      interactionType: interactionType || 'Audio call',
      comment: comment?.trim() || 'Great interaction!',
      status: 'Submitted' as const,
      createdAt: formatShortDate(),
    };
    s.ratings.unshift(rating);
    store.commit('state:updated', { type: 'rating-submitted' });
    res.json({ rating });
  });

  app.post('/api/reports', requireAuth, (req: AuthedRequest, res) => {
    const { targetId, reason, description, evidence, interactionRef } = req.body as {
      targetId?: string;
      reason?: string;
      description?: string;
      evidence?: string;
      interactionRef?: string;
    };
    const s = store.getState();
    const reporter = s.users.find((u) => u.id === req.auth!.userId);
    const target = s.users.find((u) => u.id === targetId) || s.users.find((u) => u.id !== req.auth!.userId);
    if (!reporter || !target || !reason?.trim()) {
      res.status(400).json({ error: 'Please select a reason and describe the issue.' });
      return;
    }
    const num = store.nextId('rp');
    const report = {
      id: `rp-${num}`,
      code: `JOD-RP-${num}`,
      reporterId: reporter.id,
      reporterName: reporter.displayName,
      targetId: target.id,
      targetName: target.displayName,
      category: reason.trim(),
      description: description?.trim() || 'Reported safety concern.',
      evidence: evidence?.trim() || undefined,
      interactionRef: interactionRef?.trim() || undefined,
      priority: 'High' as const,
      assignedTo: 'Moderator 01',
      status: 'Under review' as const,
      createdAt: formatDateTime(),
    };
    s.reports.unshift(report);
    store.commit('state:updated', { type: 'report-submitted' });
    res.json({ report });
  });

  app.post('/api/tickets', requireAuth, (req: AuthedRequest, res) => {
    const { category, subject, description, attachmentUrl } = req.body as {
      category?: string;
      subject?: string;
      description?: string;
      attachmentUrl?: string;
    };
    const s = store.getState();
    const user = s.users.find((u) => u.id === req.auth!.userId);
    if (!user || !subject?.trim()) {
      res.status(400).json({ error: 'Subject is required to create a support ticket.' });
      return;
    }
    const num = store.nextId('st');
    const ticket = {
      id: `st-${num}`,
      code: `JOD-ST-${num}`,
      userId: user.id,
      userName: user.displayName,
      userRole: user.role,
      category: category?.trim() || 'Account & verification',
      subject: subject.trim(),
      priority: 'Normal' as const,
      assignedTo: 'Support 01',
      status: 'Under review' as const,
      attachmentUrl: attachmentUrl || undefined,
      createdAt: formatDateTime(),
      messages: [
        {
          id: `tm-${Date.now()}`,
          senderRole: 'user' as const,
          senderName: user.displayName,
          text: description?.trim() || subject.trim(),
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        {
          id: `tm-${Date.now() + 1}`,
          senderRole: 'support' as const,
          senderName: 'JOD Support',
          text: 'Thanks for contacting JOD. Support chat is completely free and our team is reviewing your request.',
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
    s.tickets.unshift(ticket);
    store.commit('ticket:updated', ticket);
    res.json({ ticket });
  });

  // Support ticket chat is strictly FREE (0 coins, ₹0)
  app.post('/api/tickets/:id/reply', requireAuth, (req: AuthedRequest, res) => {
    const { text } = req.body as { text?: string };
    const s = store.getState();
    const ticket = s.tickets.find((t) => t.id === req.params.id);
    const sender = s.users.find((u) => u.id === req.auth!.userId);
    if (!ticket || !sender || !text?.trim()) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }
    const isSupport = sender.role === 'admin';
    ticket.messages.push({
      id: `tm-${Date.now()}`,
      senderRole: isSupport ? 'support' : 'user',
      senderName: sender.displayName,
      text: text.trim(),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    if (isSupport && ticket.status === 'Under review') ticket.status = 'Open';
    if (isSupport) {
      store.addAudit(sender.displayName, 'Safety', `Replied to ticket ${ticket.code}`, 'Success');
    }
    store.commit('ticket:updated', ticket);
    res.json({ ticket });
  });

  app.post('/api/notifications/mark-read', requireAuth, (req: AuthedRequest, res) => {
    const s = store.getState();
    for (const n of s.notifications) {
      if (n.userId === req.auth!.userId) n.read = true;
    }
    store.commit('state:updated', { type: 'notifications-read' });
    res.json({ ok: true });
  });

  // ============== ADMIN CONSOLE ROUTES ==============
  app.post('/api/admin/users/:id/suspend', requireAdmin, (req: AuthedRequest, res) => {
    const { reason } = req.body as { reason?: string };
    const s = store.getState();
    const u = s.users.find((x) => x.id === req.params.id);
    if (!u) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (u.status === 'Suspended') {
      u.status = 'Active';
      u.suspensionReason = undefined;
      store.addAudit(getAdminActor(req), 'Users', `Restored account ${u.jodId}`);
    } else {
      u.status = 'Suspended';
      u.suspensionReason = reason?.trim() || 'Administrative review';
      store.addAudit(getAdminActor(req), 'Users', `Suspended account ${u.jodId}`);
    }
    store.commit('state:updated', { type: 'admin-user-status' });
    res.json({ user: store.sanitizeUser(u) });
  });

  app.post('/api/admin/verification/:id', requireAdmin, (req: AuthedRequest, res) => {
    const { decision, reason, nextStep } = req.body as {
      decision?: 'Approved' | 'Rejected' | 'Re-verification';
      reason?: string;
      nextStep?: string;
    };
    const s = store.getState();
    const u = s.users.find((x) => x.id === req.params.id && x.role === 'female');
    if (!u || !decision) {
      res.status(400).json({ error: 'Invalid verification decision' });
      return;
    }
    if ((decision === 'Rejected' || decision === 'Re-verification') && !reason?.trim()) {
      res.status(400).json({ error: 'Please provide a reason for rejection or re-verification.' });
      return;
    }
    if (decision === 'Approved') {
      u.verificationStatus = 'Approved';
      u.status = 'Active';
      u.selfieStatus = 'Verified';
      u.identityStatus = 'Verified';
      u.voiceStatus = 'Verified';
      u.verificationRejectionReason = undefined;
      for (const b of s.bankAccounts.filter((bk) => bk.userId === u.id)) {
        b.verified = true;
      }
      u.availabilityStatus = 'Offline'; // Starts Offline until creator enables!
      u.availability = {
        ...u.availability,
        online: false,
        acceptChat: true,
        audioCalls: true,
        videoCalls: true,
        randomMatching: true,
        groupRequests: true,
      };
      s.notifications.unshift({
        id: `n-${Date.now()}`,
        userId: u.id,
        title: "You're approved!",
        body: 'Your verified earning profile is active. Tap Go Online when ready.',
        timeLabel: formatDateTime(),
        createdAtMs: Date.now(),
        read: false,
        targetScreen: 'F01',
      });
    } else {
      u.verificationStatus = 'Rejected';
      u.selfieStatus = 'Rejected';
      u.identityStatus = 'Rejected';
      u.voiceStatus = 'Rejected';
      u.verificationRejectionReason = reason!.trim();
      u.verificationNextStep =
        nextStep?.trim() ||
        (decision === 'Re-verification'
          ? 'Please update your verification details and resubmit'
          : 'Verification rejected by admin');
      u.availabilityStatus = 'Offline';
      u.availability.online = false;
      s.notifications.unshift({
        id: `n-${Date.now()}`,
        userId: u.id,
        title: decision === 'Re-verification' ? 'Re-verification requested' : 'Verification rejected',
        body: reason!.trim(),
        timeLabel: formatDateTime(),
        createdAtMs: Date.now(),
        read: false,
        targetScreen: 'O16',
      });
    }
    store.addAudit(
      getAdminActor(req),
      'Users',
      `${decision} creator ${u.displayName}${reason?.trim() ? `: ${reason.trim()}` : ''}`
    );
    store.commit('state:updated', { type: 'verification-decided', userId: u.id });
    res.json({ user: store.sanitizeUser(u) });
  });

  app.post('/api/admin/featured', requireAdmin, (req: AuthedRequest, res) => {
    const { userId, placement, priority } = req.body as {
      userId?: string;
      placement?: string;
      priority?: 'High' | 'Normal' | 'Low';
    };
    const s = store.getState();
    const u = s.users.find((x) => x.id === userId && x.role === 'female');
    if (!u) {
      res.status(404).json({ error: 'Creator not found' });
      return;
    }
    u.isFeatured = true;
    u.featuredPlacement = placement || 'Discover';
    u.featuredPriority = priority || 'Normal';
    store.addAudit(getAdminActor(req), 'Users', `Featured ${u.displayName} in ${u.featuredPlacement}`);
    store.commit('state:updated', { type: 'featured-updated' });
    res.json({ user: store.sanitizeUser(u) });
  });

  app.post('/api/admin/deletions/:id', requireAdmin, (req: AuthedRequest, res) => {
    const { status } = req.body as { status?: 'Approved' | 'Blocked' };
    const s = store.getState();
    const d = s.deletionRequests.find((x) => x.id === req.params.id);
    if (!d || !status) {
      res.status(404).json({ error: 'Deletion request not found' });
      return;
    }
    if (status === 'Approved' && d.fundsStatus === 'Pending') {
      res.status(400).json({ error: 'Settle pending funds before approving account deletion.' });
      return;
    }
    d.status = status;
    store.addAudit(getAdminActor(req), 'Users', `${status} deletion request ${d.code}`);
    store.commit('state:updated', { type: 'deletion-updated' });
    res.json({ deletionRequest: d });
  });

  app.put('/api/admin/pricing', requireAdmin, (req: AuthedRequest, res) => {
    const { rates } = req.body as { rates?: ReturnType<typeof store.getState>['serviceRates'] };
    const s = store.getState();
    if (Array.isArray(rates)) {
      s.serviceRates = rates;
      store.addAudit(getAdminActor(req), 'Pricing', 'Updated global service pricing (applies to new sessions)');
      store.commit('state:updated', { type: 'pricing-updated' });
    }
    res.json({ serviceRates: s.serviceRates });
  });

  app.put('/api/admin/commission', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const nextCoinVal =
      req.body.coinValueInr !== undefined
        ? Math.max(0.01, Number(req.body.coinValueInr) || 1)
        : s.commissionRules.coinValueInr ?? 1;
    s.commissionRules = { ...s.commissionRules, ...req.body, coinValueInr: nextCoinVal };
    store.addAudit(getAdminActor(req), 'Pricing', 'Updated commission & coin-to-rupee rules');
    store.commit('state:updated', { type: 'commission-updated' });
    res.json({ commissionRules: s.commissionRules });
  });

  app.post('/api/admin/rate-overrides', requireAdmin, (req: AuthedRequest, res) => {
    const { creatorName, service, globalRate, overrideRate } = req.body as {
      creatorName?: string;
      service?: string;
      globalRate?: string;
      overrideRate?: string;
    };
    const s = store.getState();
    const matchedCreator = s.users.find(
      (u) => u.role === 'female' && u.displayName.toLowerCase() === (creatorName || '').trim().toLowerCase()
    );
    const ov = {
      id: `ov-${Date.now()}`,
      creatorId: matchedCreator?.id || '',
      creatorName: matchedCreator?.displayName || creatorName || 'Creator',
      service: service || 'Video call',
      globalRate: globalRate || '₹8/min',
      overrideRate: overrideRate || '₹10/min',
      effectiveDate: formatDateTime(),
      status: 'Active' as const,
    };
    s.rateOverrides.unshift(ov);
    store.addAudit(getAdminActor(req), 'Pricing', `Added rate override for ${ov.creatorName}`);
    store.commit('state:updated', { type: 'override-added' });
    res.json({ override: ov });
  });

  app.put('/api/admin/rate-overrides/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const ov = s.rateOverrides.find((x) => x.id === req.params.id);
    if (!ov) {
      res.status(404).json({ error: 'Rate override not found.' });
      return;
    }
    const { creatorName, service, globalRate, overrideRate, status } = req.body as Partial<typeof ov>;
    if (creatorName) ov.creatorName = creatorName;
    if (service) ov.service = service;
    if (globalRate) ov.globalRate = globalRate;
    if (overrideRate) ov.overrideRate = overrideRate;
    if (status) ov.status = status;
    store.addAudit(getAdminActor(req), 'Pricing', `Updated rate override for ${ov.creatorName}`);
    store.commit('state:updated', { type: 'override-updated' });
    res.json({ override: ov });
  });

  app.delete('/api/admin/rate-overrides/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const ov = s.rateOverrides.find((x) => x.id === req.params.id);
    if (!ov) {
      res.status(404).json({ error: 'Rate override not found.' });
      return;
    }
    s.rateOverrides = s.rateOverrides.filter((x) => x.id !== ov.id);
    store.addAudit(getAdminActor(req), 'Pricing', `Deleted rate override for ${ov.creatorName}`);
    store.commit('state:updated', { type: 'override-deleted' });
    res.json({ ok: true });
  });

  app.post('/api/admin/coin-packages', requireAdmin, (req: AuthedRequest, res) => {
    const pkg = req.body as {
      id?: string;
      name?: string;
      coins?: number;
      bonusCoins?: number;
      bonusType?: 'coins' | 'percent';
      bonusPercent?: number;
      priceInr?: number;
      sku?: string;
      startDate?: string;
      displayOrder?: number;
      status?: 'Active' | 'Inactive';
    };
    const s = store.getState();
    const coins = Math.max(1, Math.round(Number(pkg.coins) || 100));
    const priceInr = Math.max(1, Math.round(Number(pkg.priceInr) || 99));
    const bonusType: 'coins' | 'percent' = pkg.bonusType === 'percent' ? 'percent' : 'coins';
    const bonusPercent = bonusType === 'percent' ? Math.max(0, Number(pkg.bonusPercent) || 0) : undefined;
    const bonusCoins =
      bonusType === 'percent'
        ? Math.round((coins * (bonusPercent || 0)) / 100)
        : Math.max(0, Math.round(Number(pkg.bonusCoins) || 0));

    const existing = pkg.id ? s.coinPackages.find((p) => p.id === pkg.id) : undefined;
    if (existing) {
      existing.name = pkg.name?.trim() || existing.name;
      existing.coins = coins;
      existing.bonusCoins = bonusCoins;
      existing.bonusType = bonusType;
      existing.bonusPercent = bonusPercent;
      existing.priceInr = priceInr;
      if (pkg.sku) existing.sku = pkg.sku;
      if (pkg.startDate) existing.startDate = pkg.startDate;
      if (typeof pkg.displayOrder === 'number' && Number.isFinite(pkg.displayOrder)) {
        existing.displayOrder = pkg.displayOrder;
      }
      if (pkg.status) existing.status = pkg.status;
      store.addAudit(getAdminActor(req), 'Pricing', `Updated coin package ${existing.name}`);
    } else {
      s.coinPackages.push({
        id: `pkg-${Date.now()}`,
        name: pkg.name?.trim() || `₹${priceInr} Pack`,
        coins,
        bonusCoins,
        bonusType,
        bonusPercent,
        priceInr,
        sku: pkg.sku || `jod.pack.${Date.now()}`,
        startDate: pkg.startDate || formatShortDate(),
        displayOrder: Number(pkg.displayOrder) || s.coinPackages.length + 1,
        status: pkg.status || 'Active',
      });
      store.addAudit(getAdminActor(req), 'Pricing', `Created coin package ${pkg.name?.trim() || `₹${priceInr} Pack`}`);
    }
    s.coinPackages.sort((a, b) => (a.displayOrder - b.displayOrder) || (a.priceInr - b.priceInr));
    store.commit('state:updated', { type: 'packages-updated' });
    res.json({ coinPackages: s.coinPackages });
  });

  app.post('/api/admin/gifts', requireAdmin, (req: AuthedRequest, res) => {
    const g = req.body;
    const s = store.getState();
    const existing = s.gifts.find((x) => x.id === g.id);
    if (existing) {
      Object.assign(existing, g);
      store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Updated gift ${existing.name}`);
    } else {
      s.gifts.push({
        id: `g-${Date.now()}`,
        name: g.name || 'Gift',
        category: g.category || 'Classic',
        coins: Number(g.coins) || 10,
        creatorRupees: Number(g.creatorRupees) || 4,
        icon: g.icon || 'star',
        status: g.status || 'Active',
        sortOrder: s.gifts.length + 1,
      });
      store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Created gift ${g.name}`);
    }
    store.commit('state:updated', { type: 'gifts-updated' });
    res.json({ gifts: s.gifts });
  });

  app.post('/api/admin/campaigns/coins', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const item = {
      id: `fc-${Date.now()}`,
      name: req.body.name || 'Promo coins',
      rewardCoins: Number(req.body.rewardCoins) || 25,
      audience: req.body.audience || 'Male users',
      eligibility: req.body.eligibility || 'Verified accounts',
      claimLimit: req.body.claimLimit || '1/day',
      expiry: req.body.expiry || '31 Dec',
      status: req.body.status || 'Active',
    };
    s.freeCoinCampaigns.unshift(item);
    store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Published free coin campaign ${item.name}`);
    store.commit('state:updated', { type: 'campaign-created' });
    res.json({ campaign: item });
  });

  app.put('/api/admin/campaigns/coins/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const item = s.freeCoinCampaigns.find((c) => c.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    Object.assign(item, req.body);
    if (req.body.rewardCoins !== undefined) item.rewardCoins = Number(req.body.rewardCoins) || item.rewardCoins;
    store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Updated free coin campaign ${item.name}`);
    store.commit('state:updated', { type: 'campaign-updated' });
    res.json({ campaign: item });
  });

  app.delete('/api/admin/campaigns/coins/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const item = s.freeCoinCampaigns.find((c) => c.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    s.freeCoinCampaigns = s.freeCoinCampaigns.filter((c) => c.id !== item.id);
    store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Deleted free coin campaign ${item.name}`);
    store.commit('state:updated', { type: 'campaign-deleted' });
    res.json({ ok: true });
  });

  app.post('/api/admin/campaigns/talk', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const item = {
      id: `ft-${Date.now()}`,
      name: req.body.name || 'Welcome talk time',
      service: req.body.service || 'Audio',
      allowanceLabel: req.body.allowanceLabel || '3 min',
      allowanceSeconds: Number(req.body.allowanceSeconds) || 180,
      audience: req.body.audience || 'New males',
      creatorPaid: 'Platform funded' as const,
      claimLimit: req.body.claimLimit || 'Once',
      expiry: req.body.expiry || '7 days',
      status: req.body.status || ('Active' as const),
    };
    s.freeTalkOffers.unshift(item);
    store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Published free talk offer ${item.name}`);
    store.commit('state:updated', { type: 'talk-offer-created' });
    res.json({ offer: item });
  });

  app.put('/api/admin/campaigns/talk/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const item = s.freeTalkOffers.find((o) => o.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Talk offer not found.' });
      return;
    }
    Object.assign(item, req.body);
    if (req.body.allowanceSeconds !== undefined) {
      item.allowanceSeconds = Number(req.body.allowanceSeconds) || item.allowanceSeconds;
    }
    store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Updated free talk offer ${item.name}`);
    store.commit('state:updated', { type: 'talk-offer-updated' });
    res.json({ offer: item });
  });

  app.delete('/api/admin/campaigns/talk/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const item = s.freeTalkOffers.find((o) => o.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Talk offer not found.' });
      return;
    }
    s.freeTalkOffers = s.freeTalkOffers.filter((o) => o.id !== item.id);
    store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Deleted free talk offer ${item.name}`);
    store.commit('state:updated', { type: 'talk-offer-deleted' });
    res.json({ ok: true });
  });

  app.post('/api/admin/withdrawals/:id/review', requireAdmin, (req: AuthedRequest, res) => {
    const { decision, note } = req.body as { decision?: 'Approved' | 'Rejected'; note?: string };
    const s = store.getState();
    const wd = s.withdrawals.find((w) => w.id === req.params.id);
    if (!wd || !decision) {
      res.status(404).json({ error: 'Withdrawal not found' });
      return;
    }
    wd.decisionNote = note?.trim();
    if (decision === 'Approved') {
      wd.status = 'Approved';
      store.addAudit(getAdminActor(req), 'Finance', `Approved withdrawal ${wd.code}`);
    } else {
      wd.status = 'Rejected';
      wd.rejectionReason = note?.trim() || 'Bank details mismatch';
      // Return funds to creator available balance
      const creator = s.users.find((u) => u.id === wd.creatorId);
      if (creator) {
        creator.availableEarnings = Number((creator.availableEarnings + wd.amountInr).toFixed(2));
      }
      store.addAudit(getAdminActor(req), 'Finance', `Rejected withdrawal ${wd.code} (funds returned)`);
    }
    store.commit('withdrawal:updated', wd);
    res.json({ withdrawal: wd });
  });

  app.post('/api/admin/withdrawals/:id/confirm-paid', requireAdmin, (req: AuthedRequest, res) => {
    const { transferId, paidDate } = req.body as { transferId?: string; paidDate?: string };
    const s = store.getState();
    const wd = s.withdrawals.find((w) => w.id === req.params.id);
    if (!wd) {
      res.status(404).json({ error: 'Withdrawal not found' });
      return;
    }
    if (!transferId?.trim()) {
      res.status(400).json({ error: 'UTR / Transfer ID is required.' });
      return;
    }
    wd.status = 'Paid';
    wd.transferId = transferId.trim();
    wd.paidAt = paidDate?.trim() || formatDateTime();
    const creator = s.users.find((u) => u.id === wd.creatorId);
    if (creator) {
      creator.totalPaid = Number((creator.totalPaid + wd.amountInr).toFixed(2));
      s.notifications.unshift({
        id: `n-${Date.now()}`,
        userId: creator.id,
        title: 'Payout completed',
        body: `₹${wd.amountInr.toLocaleString('en-IN')} paid (${wd.transferId})`,
        timeLabel: formatDateTime(),
        createdAtMs: Date.now(),
        read: false,
        targetScreen: 'F47',
      });
    }
    store.addAudit(getAdminActor(req), 'Finance', `Confirmed payout ${wd.code} (${wd.transferId})`);
    store.commit('withdrawal:updated', wd);
    res.json({ withdrawal: wd });
  });

  app.post('/api/admin/refunds/:id', requireAdmin, (req: AuthedRequest, res) => {
    const { decision } = req.body as { decision?: 'Approved' | 'Rejected' };
    const s = store.getState();
    const rf = s.refunds.find((r) => r.id === req.params.id);
    if (!rf || !decision) {
      res.status(404).json({ error: 'Refund request not found' });
      return;
    }
    rf.status = decision;
    store.addAudit(getAdminActor(req), 'Finance', `${decision} refund ${rf.code}`);
    store.commit('state:updated', { type: 'refund-updated' });
    res.json({ refund: rf });
  });

  app.post('/api/admin/ratings/:id', requireAdmin, (req: AuthedRequest, res) => {
    const { decision } = req.body as { decision?: 'Approved' | 'Removed' };
    const s = store.getState();
    const rt = s.ratings.find((r) => r.id === req.params.id);
    if (!rt || !decision) {
      res.status(404).json({ error: 'Rating not found' });
      return;
    }
    rt.status = decision;
    store.addAudit(getAdminActor(req), 'Safety', `Moderated rating ${rt.code}: ${decision}`);
    store.commit('state:updated', { type: 'rating-moderated' });
    res.json({ rating: rt });
  });

  app.post('/api/admin/complaints/:id', requireAdmin, (req: AuthedRequest, res) => {
    const { status, decisionNote } = req.body as { status?: 'Resolved' | 'Dismissed'; decisionNote?: string };
    const s = store.getState();
    const rp = s.reports.find((r) => r.id === req.params.id);
    if (!rp) {
      res.status(404).json({ error: 'Complaint not found' });
      return;
    }
    rp.status = status || 'Resolved';
    rp.decisionNote = decisionNote?.trim() || 'Resolved after review';
    store.addAudit(getAdminActor(req), 'Safety', `Resolved complaint ${rp.code}`);
    store.commit('state:updated', { type: 'complaint-resolved' });
    res.json({ report: rp });
  });

  app.post('/api/admin/banners', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const bn = {
      id: `bn-${Date.now()}`,
      title: req.body.title || 'New Banner',
      imageUrl: typeof req.body.imageUrl === 'string' ? req.body.imageUrl : undefined,
      audience: req.body.audience || 'Male',
      placement: req.body.placement || 'Home',
      actionTarget: req.body.actionTarget || 'Discover',
      startDate: req.body.startDate || formatShortDate(),
      expiryDate: req.body.expiryDate || '31 Dec',
      status: req.body.status || 'Active',
    };
    s.banners.unshift(bn);
    store.addAudit(getAdminActor(req), 'Marketing', `Published banner ${bn.title}`);
    store.commit('state:updated', { type: 'banner-created' });
    res.json({ banner: bn });
  });

  app.put('/api/admin/banners/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const bn = s.banners.find((b) => b.id === req.params.id);
    if (!bn) {
      res.status(404).json({ error: 'Banner not found.' });
      return;
    }
    Object.assign(bn, req.body);
    store.addAudit(getAdminActor(req), 'Marketing', `Updated banner ${bn.title}`);
    store.commit('state:updated', { type: 'banner-updated' });
    res.json({ banner: bn });
  });

  app.post('/api/admin/notifications', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const nc = {
      id: `nc-${Date.now()}`,
      title: req.body.title || 'New alert',
      message: req.body.message || '',
      audience: req.body.audience || 'Male',
      channel: req.body.channel || 'Push + in-app',
      redirect: req.body.redirect || 'Rewards',
      scheduledAt: req.body.scheduledAt || formatDateTime(),
      status: 'Sent' as const,
    };
    s.notificationCampaigns.unshift(nc);
    // Deliver to matching users
    for (const u of s.users) {
      if (
        (nc.audience.toLowerCase().includes('male') && u.role === 'male') ||
        (nc.audience.toLowerCase().includes('female') && u.role === 'female') ||
        nc.audience.toLowerCase().includes('all')
      ) {
        s.notifications.unshift({
          id: `n-${Date.now()}-${u.id}`,
          userId: u.id,
          title: nc.title,
          body: nc.message,
          timeLabel: formatDateTime(),
          createdAtMs: Date.now(),
          read: false,
        });
      }
    }
    store.addAudit(getAdminActor(req), 'Marketing', `Sent notification campaign ${nc.title}`);
    store.commit('state:updated', { type: 'notification-sent' });
    res.json({ campaign: nc });
  });

  app.post('/api/admin/users', requireAdmin, (req: AuthedRequest, res) => {
    const { role, name, city, latitude, longitude, locationLabel, purchasedCoins } = req.body as {
      role?: 'male' | 'female';
      name?: string;
      city?: string;
      latitude?: number;
      longitude?: number;
      locationLabel?: string;
      purchasedCoins?: number;
    };
    if (!role || !name?.trim()) {
      res.status(400).json({ error: 'Role and name are required.' });
      return;
    }
    const s = store.getState();
    const num = store.nextId('user');
    const prefix = role === 'female' ? 'F' : 'M';
    const cleanName = name.trim();
    const newUser: UserAccount = {
      ...s.users.find((u) => u.role === 'admin')!,
      id: `u-${prefix.toLowerCase()}${num}`,
      jodId: `JOD-${prefix}${num}`,
      role,
      adminRole: undefined,
      name: cleanName,
      displayName: cleanName.split(' ')[0],
      email: `${prefix.toLowerCase()}${num}@jod.example`,
      mobile: `+91 98480 ${String(10000 + (num % 89999))}`,
      passwordHash: hashPassword('Jod@2026'),
      dob: '15 / 05 / 1998',
      age: 26,
      city: city?.trim() || 'Hyderabad',
      latitude: typeof latitude === 'number' ? latitude : undefined,
      longitude: typeof longitude === 'number' ? longitude : undefined,
      locationLabel: locationLabel?.trim() || undefined,
      languages: ['English', 'Hindi'],
      interests: ['Music', 'Travel'],
      bio: role === 'female' ? 'Verified creator on JOD.' : 'Member on JOD.',
      avatarUrl: '',
      photos: [],
      mobileVerified: true,
      emailVerified: true,
      ageConsentAccepted: true,
      status: 'Active',
      createdAt: formatShortDate(),
      purchasedCoins: role === 'male' ? Math.max(0, Number(purchasedCoins) || 500) : 0,
      bonusCoins: 0,
      verificationStatus: 'Approved',
      selfieStatus: 'Verified',
      identityStatus: 'Verified',
      availabilityStatus: role === 'female' ? 'Online' : 'Offline',
      availability: {
        online: role === 'female',
        acceptChat: role === 'female',
        audioCalls: role === 'female',
        videoCalls: role === 'female',
        randomMatching: role === 'female',
        groupRequests: role === 'female',
      },
      availableEarnings: 0,
      pendingEarnings: 0,
      lifetimeEarnings: 0,
      totalPaid: 0,
      todayEarnings: 0,
    };
    s.users.unshift(newUser);
    store.addAudit(getAdminActor(req), 'Users', `Created ${role} user ${newUser.displayName} (${newUser.jodId})`);
    store.commit('state:updated', { type: 'admin-user-created', userId: newUser.id });
    res.json({ user: store.sanitizeUser(newUser) });
  });

  app.post('/api/admin/staff/send-otp', requireAdmin, async (req: AuthedRequest, res) => {
    const { email } = req.body as { email?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      res.status(400).json({ error: 'Enter a valid staff email address first.' });
      return;
    }
    const s = store.getState();
    if (s.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    await generateOtp(`staff-create:${cleanEmail}`, cleanEmail, 'verification');
    res.json({ ok: true, message: `Verification OTP sent to ${cleanEmail}` });
  });

  app.post('/api/admin/staff', requireAdmin, async (req: AuthedRequest, res) => {
    const { name, email, mobile, password, otp, role, customDesignation, assignedShift, allowedPages } = req.body as {
      name?: string;
      email?: string;
      mobile?: string;
      password?: string;
      otp?: string;
      role?: UserAccount['adminRole'];
      customDesignation?: string;
      assignedShift?: string;
      allowedPages?: string[];
    };
    if (!name?.trim() || !email?.trim()) {
      res.status(400).json({ error: 'Name and email are required.' });
      return;
    }
    if (!password || password.trim().length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    const staffDigits = (mobile || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (mobile?.trim() && staffDigits.length !== 10) {
      res.status(400).json({ error: 'Mobile number must be exactly 10 digits.' });
      return;
    }
    const s = store.getState();
    const cleanEmail = email.trim().toLowerCase();
    if (s.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    let emailVerified = false;
    if (otp?.trim()) {
      const otpOk = await checkOtp(`staff-create:${cleanEmail}`, otp.trim());
      if (!otpOk) {
        res.status(400).json({ error: 'Invalid or expired Email OTP. Click Send OTP and enter the 6-digit code.' });
        return;
      }
      emailVerified = true;
    }
    const num = store.nextId('user');
    const staff: UserAccount = {
      ...s.users.find((u) => u.role === 'admin')!,
      id: `u-a${num}`,
      jodId: `ADM-${num}`,
      name: name.trim(),
      displayName: name.trim(),
      email: cleanEmail,
      mobile: staffDigits.length === 10 ? `+91 ${staffDigits}` : '+91 90000 00099',
      passwordHash: hashPassword(password.trim()),
      emailVerified,
      adminRole: role || 'Moderator',
      customDesignation: customDesignation?.trim() || role || 'Moderator',
      assignedShift: assignedShift || '09:00 AM – 06:00 PM',
      allowedPages: Array.isArray(allowedPages) ? allowedPages : [],
      twoFactorEnabled: false,
      status: 'Active',
      createdAt: formatShortDate(),
    };
    s.users.push(staff);
    if (!emailVerified) {
      await generateOtp(`email:${staff.id}`, staff.email, 'verification');
    }
    store.addAudit(getAdminActor(req), 'Settings', `Created staff account ${staff.name} (${staff.adminRole})`);
    store.commit('state:updated', { type: 'staff-added' });
    res.json({ staff: store.sanitizeUser(staff) });
  });

  app.post('/api/admin/staff-salaries', requireAdmin, (req: AuthedRequest, res) => {
    const { staffId, month, base, bonus, deduction, mode, status, paidDate, settlementDay } = req.body as {
      staffId?: string;
      month?: string;
      base?: number;
      bonus?: number;
      deduction?: number;
      mode?: string;
      status?: 'Paid' | 'Pending';
      paidDate?: string;
      settlementDay?: number;
    };
    const s = store.getState();
    if (typeof settlementDay === 'number' && settlementDay >= 1 && settlementDay <= 28) {
      s.payrollSettlementDay = Math.round(settlementDay);
      store.addAudit(getAdminActor(req), 'Staff Salary', `Updated monthly payroll settlement day to ${s.payrollSettlementDay}`);
      store.commit('state:updated', { type: 'payroll-day-updated' });
      if (!staffId) {
        res.json({ ok: true, payrollSettlementDay: s.payrollSettlementDay });
        return;
      }
    }
    if (!staffId) {
      res.status(400).json({ error: 'staffId is required' });
      return;
    }
    if (!s.staffSalaries) s.staffSalaries = [];
    const targetMonth = (month || new Date().toISOString().slice(0, 7)).trim();
    const staffUser = s.users.find((u) => u.id === staffId);
    const existing = s.staffSalaries.find(
      (x) => x.staffId === staffId && (x.month || targetMonth) === targetMonth
    );
    const baseNum = Number(base ?? existing?.base ?? 30000);
    const bonusNum = Number(bonus ?? existing?.bonus ?? 0);
    const dedNum = Number(deduction ?? existing?.deduction ?? 0);
    const netPayable = Math.max(0, baseNum + bonusNum - dedNum);
    const record = {
      id: existing?.id || `sal-${staffId}-${targetMonth}`,
      staffId,
      staffName: staffUser?.displayName || existing?.staffName || 'Staff',
      designation: (staffUser as any)?.customDesignation || staffUser?.adminRole || existing?.designation || 'Staff',
      month: targetMonth,
      base: baseNum,
      bonus: bonusNum,
      deduction: dedNum,
      netPayable,
      mode: mode || existing?.mode || 'Bank Transfer',
      status: status || existing?.status || 'Pending',
      paidDate: paidDate || existing?.paidDate || '—',
    };
    if (existing) Object.assign(existing, record);
    else s.staffSalaries.unshift(record);
    store.addAudit(
      getAdminActor(req),
      'Finance',
      record.status === 'Paid'
        ? `Paid ₹${netPayable.toLocaleString('en-IN')} to ${record.staffName} for ${targetMonth} (${record.paidDate})`
        : `Updated staff salary for ${record.staffName} (${record.status})`
    );
    store.commit('state:updated', { type: 'staff-salary-updated' });
    res.json({ salary: record, staffSalaries: s.staffSalaries, payrollSettlementDay: s.payrollSettlementDay });
  });

  app.put('/api/admin/settings/:section', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const sec = req.params.section;
    if (sec === 'random') s.randomSettings = { ...s.randomSettings, ...req.body };
    else if (sec === 'groups') s.groupSettings = { ...s.groupSettings, ...req.body };
    else if (sec === 'ai') s.aiSettings = { ...s.aiSettings, ...req.body };
    else if (sec === 'permissions' && Array.isArray(req.body.rows)) s.rolePermissions = req.body.rows;
    else if (sec === 'app') s.appSettings = { ...s.appSettings, ...req.body };
    else if (sec === 'security') {
      s.securitySettings = { ...s.securitySettings, ...req.body, privateCallRecording: false, providerKeysStatus: 'Masked' };
    } else if (sec === 'policy') {
      const pol = s.policies.find((p) => p.id === req.body.id);
      if (pol) {
        pol.status = 'Published';
        if (req.body.content) pol.content = req.body.content;
        pol.updatedAt = formatShortDate();
      }
    } else if (sec === 'ai-style') {
      const st = s.aiAvatarStyles.find((x) => x.id === req.body.id);
      if (st) Object.assign(st, req.body);
      else if (req.body.name) {
        s.aiAvatarStyles.push({
          id: `st-${Date.now()}`,
          name: req.body.name,
          enabled: true,
          cost: 'Free',
          previewUrl: req.body.previewUrl || '',
        });
      }
    } else if (sec === 'ai-review') {
      const item = s.aiAvatarReviews.find((x) => x.id === req.body.id);
      if (item && req.body.status) item.status = req.body.status;
    }
    store.addAudit(getAdminActor(req), 'Settings', `Updated ${sec} configuration`);
    store.commit('state:updated', { type: `settings-${sec}` });
    res.json({ ok: true });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    s.users = s.users.filter((u) => u.id !== target.id);
    s.bankAccounts = s.bankAccounts.filter((b) => b.userId !== target.id);
    s.requests = s.requests.filter((r) => r.maleId !== target.id && r.femaleId !== target.id);
    s.notifications = s.notifications.filter((n) => n.userId !== target.id);
    store.addAudit(getAdminActor(req), 'Users', `Removed user ${target.displayName} (${target.jodId})`);
    store.commit('state:updated', { type: 'user-removed', userId: target.id });
    res.json({ ok: true });
  });

  app.delete('/api/admin/coin-packages/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.coinPackages.find((p) => p.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Coin package not found.' });
      return;
    }
    s.coinPackages = s.coinPackages.filter((p) => p.id !== target.id);
    store.addAudit(getAdminActor(req), 'Pricing', `Deleted coin package ${target.name}`);
    store.commit('state:updated', { type: 'packages-updated' });
    res.json({ coinPackages: s.coinPackages });
  });

  app.put('/api/admin/coin-packages/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.coinPackages.find((p) => p.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Coin package not found.' });
      return;
    }
    Object.assign(target, req.body);
    store.addAudit(getAdminActor(req), 'Pricing', `Updated coin package ${target.name}`);
    store.commit('state:updated', { type: 'packages-updated' });
    res.json({ coinPackages: s.coinPackages });
  });

  app.put('/api/admin/gifts/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.gifts.find((g) => g.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Gift not found.' });
      return;
    }
    Object.assign(target, req.body);
    store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Updated gift ${target.name}`);
    store.commit('state:updated', { type: 'gifts-updated' });
    res.json({ gifts: s.gifts });
  });

  app.delete('/api/admin/settings/ai-style/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.aiAvatarStyles.find((st) => st.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'AI avatar style not found.' });
      return;
    }
    s.aiAvatarStyles = s.aiAvatarStyles.filter((st) => st.id !== target.id);
    store.addAudit(getAdminActor(req), 'Safety', `Deleted AI avatar style ${target.name}`);
    store.commit('state:updated', { type: 'ai-style-deleted' });
    res.json({ ok: true });
  });

  app.delete('/api/admin/gifts/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.gifts.find((g) => g.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Gift not found.' });
      return;
    }
    s.gifts = s.gifts.filter((g) => g.id !== target.id);
    store.addAudit(getAdminActor(req), 'Gifts & Rewards', `Deleted gift ${target.name}`);
    store.commit('state:updated', { type: 'gifts-updated' });
    res.json({ gifts: s.gifts });
  });

  app.delete('/api/admin/banners/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.banners.find((b) => b.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Banner not found.' });
      return;
    }
    s.banners = s.banners.filter((b) => b.id !== target.id);
    store.addAudit(getAdminActor(req), 'Marketing', `Deleted banner ${target.title}`);
    store.commit('state:updated', { type: 'banner-deleted' });
    res.json({ ok: true });
  });

  app.delete('/api/admin/notifications/:id', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.notificationCampaigns.find((n) => n.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Notification campaign not found.' });
      return;
    }
    s.notificationCampaigns = s.notificationCampaigns.filter((n) => n.id !== target.id);
    store.addAudit(getAdminActor(req), 'Marketing', `Deleted notification campaign ${target.title}`);
    store.commit('state:updated', { type: 'notification-deleted' });
    res.json({ ok: true });
  });

  app.post('/api/admin/groups/:id/action', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const room = s.groupRooms.find((g) => g.id === req.params.id);
    if (!room) {
      res.status(404).json({ error: 'Group room not found.' });
      return;
    }
    const { action, targetUserId } = req.body as {
      action?: 'toggle-status' | 'delete' | 'remove-participant';
      targetUserId?: string;
    };
    if (action === 'toggle-status') {
      room.status = room.status === 'Ended' ? 'Active' : 'Ended';
      syncCreatorAvailability(s, room.hostId);
      store.addAudit(getAdminActor(req), 'Group Rooms', `Set group "${room.name}" to ${room.status}`);
    } else if (action === 'delete') {
      s.groupRooms = s.groupRooms.filter((g) => g.id !== room.id);
      syncCreatorAvailability(s, room.hostId);
      store.addAudit(getAdminActor(req), 'Group Rooms', `Deleted group "${room.name}"`);
    } else if (action === 'remove-participant' && targetUserId) {
      room.participants = room.participants.filter((p) => p.userId !== targetUserId && p.name !== targetUserId);
      store.addAudit(getAdminActor(req), 'Group Rooms', `Removed participant from "${room.name}"`);
    }
    store.commit('group:updated', { groupId: room.id, action });
    res.json({ ok: true, room: action === 'delete' ? null : room });
  });

  app.put('/api/admin/users/:id/languages', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { languages } = req.body as { languages?: string[] };
    const normalized = normalizeLanguageList(languages, target.role === 'female' ? 0 : 3);
    if (normalized.length === 0) {
      res.status(400).json({ error: target.role === 'female' ? 'Select at least 1 language.' : 'Select at least 1 language (up to 3).' });
      return;
    }
    target.languages = normalized;
    store.addAudit(getAdminActor(req), 'Users', `Updated languages for ${target.displayName} (${normalized.join(', ')})`);
    store.commit('state:updated', { type: 'user-languages-updated', userId: target.id });
    res.json({ user: store.sanitizeUser(target) });
  });

  app.put('/api/admin/users/:id/membership', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const target = s.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { membershipTier } = req.body as { membershipTier?: string };
    const allowed = ['Standard Member', 'Gold Member', 'Premium Member'] as const;
    if (!membershipTier || !(allowed as readonly string[]).includes(membershipTier)) {
      res.status(400).json({ error: 'Invalid membership tier.' });
      return;
    }
    target.membershipTier = membershipTier as (typeof allowed)[number];
    store.addAudit(getAdminActor(req), 'Users', `Updated membership tier for ${target.displayName} to ${membershipTier}`);
    store.commit('state:updated', { type: 'user-membership-updated', userId: target.id });
    res.json({ user: store.sanitizeUser(target) });
  });

  app.put('/api/admin/staff/:id/permissions', requireAdmin, (req: AuthedRequest, res) => {
    const s = store.getState();
    const staff = s.users.find((u) => u.id === req.params.id && u.role === 'admin');
    if (!staff) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    if (staff.adminRole === 'Super admin') {
      res.status(403).json({ error: 'Super admin always has full access to all Admin Panel pages.' });
      return;
    }
    const { allowedPages } = req.body as { allowedPages?: string[] };
    staff.allowedPages = Array.isArray(allowedPages) ? allowedPages : [];
    store.addAudit(getAdminActor(req), 'Settings', `Updated permissions for ${staff.displayName}`);
    store.commit('state:updated', { type: 'staff-permissions-updated' });
    res.json({ staff: store.sanitizeUser(staff) });
  });

  app.get('/api/admin/export/:dataset', requireAdmin, (req, res) => {
    const s = store.getState();
    const ds = req.params.dataset;
    let rows: Record<string, unknown>[] = [];
    if (ds === 'users') rows = s.users.filter((u) => u.role !== 'admin').map((u) => ({ id: u.jodId, name: u.name, role: u.role, status: u.status, coins: u.purchasedCoins + u.bonusCoins, earnings: u.availableEarnings }));
    else if (ds === 'payments') rows = s.payments as unknown as Record<string, unknown>[];
    else if (ds === 'earnings') rows = s.earningLedger as unknown as Record<string, unknown>[];
    else if (ds === 'withdrawals') rows = s.withdrawals as unknown as Record<string, unknown>[];
    else if (ds === 'sessions') rows = s.sessions as unknown as Record<string, unknown>[];
    else if (ds === 'gifts') rows = s.giftTransactions as unknown as Record<string, unknown>[];
    else if (ds === 'audit') rows = s.auditLogs as unknown as Record<string, unknown>[];
    else rows = s.coinLedger as unknown as Record<string, unknown>[];

    const headers = rows.length ? Object.keys(rows[0]) : ['empty'];
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="jod-${ds}-export.csv"`);
    res.send(csv);
  });

  // ============== VITE / STATIC ==============
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`JOD platform listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
