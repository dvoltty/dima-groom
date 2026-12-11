# RIPPLE by DIMA — Technical Assessment & Stage 1 Starter Bundle

> **Note on Repository Inspection:** Direct live access to `https://github.com/dvoltty/dima-groom` and `https://dvoltty.github.io/dima-groom/` is not available inside this isolated execution environment. Run the inspection commands below locally on your cloned repository to verify exact files, dependencies, and integrations before merging Stage 1.

## 1. Repository Inspection Checklist (Run Locally)
```bash
git clone https://github.com/dvoltty/dima-groom.git
cd dima-groom
ls -la
git status
git log -n 10 --oneline
grep -rnE "paystack|flutterwave|supabase|firebase|livekit|daily|100ms|auth" . || true
```

## 2. Technical Assessment Framework

### Existing Project Architecture & Features (To Verify Locally)
- GitHub Pages (`dvoltty.github.io/dima-groom`) hosts static web assets by default, meaning server-side secrets, webhook verification, and relational databases require an external backend tier.
- Inspect existing HTML/CSS/JS or framework files (`package.json`, `index.html`, `assets/`, scripts) to confirm what is static markup vs. active client logic.

### Features That Can Be Preserved vs. Improved
- **Preserve:** Any valid educational branding assets, course/lesson copy, existing working UI components, and verified payment/utility scripts that do not expose secret keys.
- **Improve:** Unify design tokens (deep navy `#071633`, royal blue `#1D4ED8`, crisp white `#FFFFFF`, light slate/grey `#F4F7FB`) across public pages, auth views, and role-based dashboards; enforce mobile responsiveness and accessible keyboard/ARIA controls.

### Missing Features to Build Across Stages 1–8
- Real server-backed authentication (password hashing, email verification, password reset, session management, RBAC across Student, Teacher, Tutor, Course Creator, School, Institution Admin, Parent/Guardian, and Platform Admin).
- Role-specific dashboards backed by real database queries (no fabricated analytics or fake live calls).
- **RIPPLE Learn:** Course -> Module -> Lesson -> Activity -> Assessment hierarchy, progress resume, certificates with verification.
- **RIPPLE Meet & Classrooms:** Real RTC rooms, screen share, chat, whiteboard, moderation, breakout rooms, consent-aware recording, attendance.
- **RIPPLE Exams & Library:** JAMB/WAEC/NECO/Post-UTME/school/university CBT, timers, autosave, marking, topic analytics, and permissioned digital library.
- **RIPPLE AI, Community & Workspace:** Server-proxied modular AI tutor with rate/cost limits and difficulty levels (`Beginner`, `Intermediate`, `Advanced`, `Examination-focused`), moderated community, notes/planner/calendar, and notifications.
- **Payments & Admin CMS:** Server-verified Paystack/Flutterwave checkout + webhooks + idempotency, subscriptions, invoices/refunds, and admin content/user/school moderation.

### Recommended Architecture & Providers
- **Backend & Database:** **Cloudflare Workers** (API & webhooks), **Cloudflare D1** (relational users, roles, courses, exams, enrollments, audit logs), **Cloudflare R2** (materials, recordings, avatars), and **Cloudflare Durable Objects** (real-time presence, classroom sync, or signaling where needed).
- **Authentication:** Custom session/JWT/HMAC auth on Cloudflare Workers + D1 (with Argon2/PBKDF2 password hashing, email verification tokens, and HttpOnly cookies) or an external auth provider if SSO/managed flows are preferred.
- **Voice & Video (LiveKit vs. Daily vs. 100ms):** **LiveKit** (open-source core + LiveKit Cloud, strong WebRTC SFU, room/track/recording APIs, predictable participant/minute pricing) or **100ms** / **Daily**—choose based on target concurrent room minutes, recording storage needs, and SDK fit.
- **Payments (Paystack vs. Flutterwave):** **Paystack** (strong Nigerian/African card, bank transfer, USSD support and clear webhook verification; evaluate alongside **Flutterwave** for multi-currency/pan-African reach). Always verify transactions and webhooks server-side and enforce idempotency keys.

### Expected External Service Costs (Verify Current Rate Cards Before Billing)
- **Cloudflare (Workers, D1, R2, Durable Objects):** Free tiers exist for low traffic; paid plans (`Workers Paid`) add monthly base fees plus usage charges for requests, CPU time, D1 reads/writes, R2 storage/Class A/B operations, and Durable Object requests/duration.
- **Video/RTC (LiveKit / Daily / 100ms):** Free starter credits/tiers typically cap participant minutes or concurrent rooms; production classrooms scale by participant-minutes and cloud recording/egress minutes.
- **AI Providers:** Pay-per-token API billing—requires per-user/per-org quotas, rate limits, and cost alerts.
- **Payments (Paystack / Flutterwave):** Per-transaction percentage + flat local fee (capped where applicable in Nigeria) and transfer/payout fees; no monthly platform fee to start, but fees apply on every paid course/subscription.
- **Transactional Email:** Free tier up to monthly volume limits, then pay-as-you-go for verification, password resets, and notifications.

### 8-Stage Development Roadmap
1. **Stage 1 (Included Starter):** RIPPLE by DIMA branding, design system, 17-section homepage, top navigation, auth/dashboard UI shells.
2. **Stage 2:** Real registration, login, email verification, password reset, RBAC, protected routes, profile management, and role dashboards.
3. **Stage 3:** LMS course hierarchy, modules/lessons/activities/assessments, progress & completion, certificates.
4. **Stage 4:** RIPPLE Meet & Classrooms (real RTC voice/video, screen share, whiteboard, chat, moderation, recording, attendance).
5. **Stage 5:** RIPPLE Exams (CBT) & RIPPLE Library.
6. **Stage 6:** RIPPLE AI (server-guarded), Community, Workspace, and Notifications.
7. **Stage 7:** Paystack/Flutterwave payments, subscriptions, school management, billing/invoices, and Admin CMS.
8. **Stage 8:** Security audit, automated/E2E testing, performance & mobile QA, documentation, and production deployment.
