# JOD — Production Backend & Architecture Implementation Plan

> **Target Infrastructure:**
> - **Frontend & Admin:** `https://jod-six.vercel.app/` & `https://jod-six.vercel.app/admin` (Vercel)
> - **Backend Compute:** AWS EC2 `i-0f37009617e21d0e7` (`16.113.200.110`, `ap-south-2` Hyderabad, Ubuntu 26.04 LTS, `t3.small`)
> - **Media Storage:** AWS S3 `jod-codtech-mediauploads` (`ap-south-2`, CORS configured for `https://jod-six.vercel.app`)
> - **Database & Cache:** PostgreSQL (ACID persistence) + Redis (OTP TTL, presence, call locks, rate limiting)

---

## Core Non-Negotiable Rules
1. **Zero Demo / Fallback Data:** Remove `createSeedState()` fallbacks, `staticModeRef`, `'demo-static-token'`, `/api/auth/demo-session`, `switchDemoUser`, `'123456'` OTP bypasses, and all `"Demo: ..."` UI hints.
2. **100% S3 Media Storage (No Local Storage / No Base64):** Every image, avatar, KYC document, gift icon, banner, and chat media file must upload directly to `jod-codtech-mediauploads` via short-lived pre-signed URLs. Remove `FileReader.readAsDataURL()` and local `src/assets/images/*` data dependencies.
3. **Silent Storage Abstraction in UI:** Never display "S3", "AWS", or "bucket" in any user-facing loading, upload, or error text (use generic copy such as `"Uploading..."`, `"Processing..."`, `"Saving..."`).
4. **HTTPS Callbacks & Origins:** All CORS, auth callbacks, payment webhooks, and API requests are anchored to `https://jod-six.vercel.app/` and `https://jod-six.vercel.app/admin` until a custom domain is provided.

---

## Phase 1: EC2 Server Provisioning & HTTPS Bridge
**Goal:** Prepare `16.113.200.110` for production workloads and ensure `https://jod-six.vercel.app/` can communicate with the backend over HTTPS without mixed-content blocks.

- [ ] **1.1 System & Runtime Setup on EC2 (`16.113.200.110`)**
  - Update Ubuntu packages and configure UFW firewall (`22`, `80`, `443` open; `3000`, `5432`, `6379` restricted to localhost).
  - Install **Node.js 22 LTS**, **PM2** (process manager with startup persistence & log rotation), **PostgreSQL 16+**, **Redis**, and **Nginx**.
- [ ] **1.2 Environment & Secrets Configuration**
  - Create production `.env` on EC2 with strong `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DATABASE_URL`, `REDIS_URL`, `AWS_REGION=ap-south-2`, `AWS_S3_BUCKET=jod-codtech-mediauploads`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `ALLOWED_ORIGINS=https://jod-six.vercel.app`.
- [ ] **1.3 HTTPS Transport Bridge (Pre-Custom Domain)**
  - Configure Nginx reverse proxy on EC2 for `/api/*` and `/ws` (WebSocket upgrade headers) -> `127.0.0.1:3000`.
  - Provision temporary TLS via Let's Encrypt (e.g. `16.113.200.110.nip.io` or Vercel `/api/:path*` rewrite proxy in `vercel.json`) so `https://jod-six.vercel.app` communicates securely over HTTPS/WSS until the custom domain is attached.

---

## Phase 2: PostgreSQL Schema & Elimination of `.jod-store.json`
**Goal:** Replace the local JSON store (`src/server/store.ts` / `.jod-store.json`) with an ACID-compliant PostgreSQL database capable of handling thousands of concurrent users.

- [ ] **2.1 ORM & Schema Design (Prisma / Drizzle)**
  - Model all domain entities from `src/shared/types.ts`:
    - `users`, `user_availability`, `privacy_settings`, `notification_settings`, `bank_accounts`
    - `service_rates`, `commission_rules`, `rate_overrides`, `coin_packages`, `gifts`
    - `connection_requests`, `active_sessions`, `conversations`, `messages`
    - `live_streams`, `group_rooms`
    - `coin_ledger`, `earning_ledger`, `gift_transactions`, `payments`, `refunds`, `withdrawals`
    - `ratings`, `reports`, `tickets`, `deletion_requests`
    - `free_coin_campaigns`, `free_talk_offers`, `reward_claims`
    - `banners`, `notification_campaigns`, `user_notifications`
    - `ai_avatar_styles`, `ai_avatar_reviews`, `ai_settings`, `random_settings`, `group_settings`
    - `role_permissions`, `audit_logs`, `app_settings`, `policies`, `security_settings`
  - Add composite indexes on `users(role, status)`, `coin_ledger(user_id, created_at)`, `earning_ledger(user_id, created_at)`, `messages(conversation_id, created_at)`, `active_sessions(status)`, and `withdrawals(status, created_at)`.
- [ ] **2.2 Production Bootstrap Script (No Demo Data)**
  - Create a one-time idempotent seed CLI for **configuration only**: initial `Super admin` account, default `service_rates`, `commission_rules`, `role_permissions`, `policies`, and `app_settings`.
  - Delete `.jod-store.json` dependency and remove `seedState.ts` runtime imports from `server.ts` and `JodContext.tsx`.

---

## Phase 3: 100% S3 Media Pipeline (Direct Pre-Signed Uploads)
**Goal:** Ensure every image/media asset goes directly to `jod-codtech-mediauploads` with zero local disk storage and zero S3/AWS mentions in UI text.

- [ ] **3.1 Backend Media Signing Service (`POST /api/media/upload-url`)**
  - Authenticate request via JWT.
  - Validate `folder` (`avatars`, `kyc`, `gifts`, `banners`, `chat`, `streams`, `ai-avatars`), MIME type (`image/jpeg`, `image/png`, `image/webp`, `video/mp4`), and max file size.
  - Generate UUID object key (e.g., `avatars/{userId}/{uuid}.webp`) and return a 60-second pre-signed `PUT` URL via `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`.
- [ ] **3.2 Private Asset Access (`GET /api/media/signed-url`)**
  - Sensitive files (e.g., `kyc/*` ID/selfie uploads, private chat media) remain private in S3 and are served only to authorized Admins or session participants via short-lived pre-signed `GET` URLs.
  - Public-safe media (avatars, gifts, banners) served via CloudFront CDN (once AWS verification completes) or signed URLs.
- [ ] **3.3 Frontend Upload Replacement**
  - Create a shared `uploadMediaFile(file, folder)` helper in `src/client/`.
  - Replace `FileReader.readAsDataURL()` in `AdminScreensPart1.tsx` (Gift image upload) and `AdminScreensPart2.tsx` (Banner image upload), plus all user/creator avatar and KYC upload inputs.
  - Ensure all UI labels/toasts say only `"Uploading..."`, `"Saving..."`, `"Image updated"`, etc.

---

## Phase 4: Authentication, OTP & Security Hardening
**Goal:** Eliminate all demo auth shortcuts and enforce strict access control across Male, Female, Onboarding, and Admin portals.

- [ ] **4.1 Real Auth & JWT Session Lifecycle**
  - Remove `/api/auth/demo-session`, `fetchDemoToken`, `switchDemoUser`, and `'demo-static-token'`.
  - Implement Access JWT (short-lived) + Refresh Token rotation stored in Redis.
  - Remove all `"Demo: ..."` credential hints from `OnboardingScreens.tsx` and `AdminScreensPart1.tsx`.
- [ ] **4.2 Real OTP & Password Reset**
  - Store 6-digit OTPs in **Redis** with a strict 5-minute TTL and 5-attempt lockout (remove `'123456'` and regex fallback).
  - Integrate **AWS SES** for Email OTP / Forgot Password and an SMS provider (MSG91 / Twilio / AWS SNS) for Mobile OTP.
- [ ] **4.3 Strict RBAC & Endpoint Scoping**
  - Replace the unauthenticated `GET /api/state` dump with role-scoped, paginated endpoints:
    - Male: `/api/male/home`, `/api/male/wallet`, `/api/male/chats`
    - Female: `/api/female/dashboard`, `/api/female/earnings`, `/api/female/withdrawals`
    - Admin: `/api/admin/*` guarded by `requireAdmin` + `rolePermissions` matrix (`Super admin`, `Moderator`, `Finance`, `Support`, `Marketing`).
  - Add `helmet`, strict CORS (`https://jod-six.vercel.app`), and Redis-backed `express-rate-limit` on auth, OTP, and financial routes.

---

## Phase 5: Atomic Billing, Payments & Real-Time WebSockets
**Goal:** Guarantee financial accuracy and real-time stability for thousands of concurrent sessions.

- [ ] **5.1 Atomic SQL Financial Engine**
  - Wrap `/api/gifts/send`, `/api/wallet/recharge`, `/api/payouts/withdraw`, `/api/admin/withdrawals/:id/confirm-paid`, and session per-second/minute billing in PostgreSQL ACID transactions with row locks (`FOR UPDATE`).
  - Verify payment gateway webhooks (Razorpay / Cashfree / Stripe HMAC signatures) using `https://jod-six.vercel.app/` callback URLs before crediting coins.
- [ ] **5.2 Scalable Presence & WebSocket Gateway (`/ws`)**
  - Authenticate WebSocket connections with JWT on handshake.
  - Track active user sockets, `Online`/`Busy`/`Offline` presence, and active call locks in **Redis**.
  - Push targeted real-time events (incoming call requests, live chat messages, wallet updates, stream gifts) only to relevant `userId` rooms instead of broadcasting full state.

---

## Phase 6: Frontend Integration, Testing & Production Cutover
**Goal:** Connect `https://jod-six.vercel.app/` & `https://jod-six.vercel.app/admin` cleanly to the EC2 backend and verify end-to-end.

- [ ] **6.1 Frontend API & WebSocket Wiring (`src/client/JodContext.tsx`)**
  - Remove `staticModeRef` and local simulation fallbacks; configure `VITE_API_URL` & `VITE_WS_URL`.
  - Update `vercel.json` if using Vercel rewrites for `/api/*` during pre-domain phase.
- [ ] **6.2 End-to-End Verification**
  - Test onboarding + KYC upload -> S3 -> Admin review & approval.
  - Test Male recharge -> Audio/Video/Chat/Live/Gift -> Atomic Female earning -> Withdrawal request -> Admin payout.
  - Load-test concurrent WebSocket connections and billing ticks on `t3.small`, verify PM2 auto-restart, and monitor PostgreSQL/Redis memory usage.
- [ ] **6.3 Custom Domain Cutover (When Ready)**
  - Point `api.<yourdomain>` to `16.113.200.110`, issue Let's Encrypt SSL via Certbot, update `ALLOWED_ORIGINS` & `VITE_API_URL`, and enable CloudFront CDN once AWS Support completes verification.
