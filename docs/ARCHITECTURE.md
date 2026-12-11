# RIPPLE by DIMA — technical architecture

## Repository inspection (11 December 2026)

The original `dima-groom` repository is a small static GitHub Pages website. Its default branch contains `index.html`, a PWA manifest, a service worker, an app icon, a logo SVG, and a README. There is no application package manifest, framework build, API server, database schema, authentication implementation, payment code, or conferencing SDK in this repository.

### Current capabilities found

- Responsive single-page marketing site and mobile navigation.
- Installable PWA shell, manifest, and cache-first/offline fallback service worker.
- Shared DIMA cookie-consent/install/refresh UI loaded from an external shared script.
- Tawk.to live-support widget.
- Static feature descriptions for virtual classes, meetings, screen sharing, whiteboard, chat and recordings; these are not connected to live services in this repository.

### Paystack audit

A repository-wide GitHub code search for `Paystack` returned no matching files. No checkout initialisation, transaction verification, webhook signature validation, transaction persistence, or subscription implementation is present in this repository. The user's Paystack merchant account may still exist independently; its credentials and dashboard configuration are not visible in this source tree. Reuse the existing Paystack account and request its server-side credentials through Cloudflare secrets when the payment phase begins. Never commit secret keys.

## Proposed production architecture

This is the recommended target architecture, not a claim that these services have already been provisioned.

| Layer | Recommended service | Responsibility |
|---|---|---|
| Source control | GitHub | Version control, review branches and CI |
| Web frontend | Cloudflare Pages | Responsive RIPPLE web app and PWA |
| API and server logic | Cloudflare Workers | Trusted business logic, Paystack, AI proxy, webhooks and integrations |
| Relational database | Supabase Postgres | Users' application profiles, courses, enrolments, assessments, tenant records, payments and audit data |
| Authentication | Supabase Auth | Email/password, verification, recovery and JWT sessions |
| Human verification | Cloudflare Turnstile | Bot protection on registration and login, verified server-side |
| File storage | Cloudflare R2 (private buckets) | Course files, submissions, protected library content and recordings where appropriate |
| Live audio/video | LiveKit Cloud | WebRTC rooms, participant tokens, screen sharing and supported recording/egress |
| Payments | Existing Paystack account | NGN checkout, server-side verification and signed webhooks |
| AI | Modular server-side provider adapter | Tutor, explanations, document workflows and usage controls |
| Transactional email | Configurable provider (e.g. Resend) | Six-digit email OTPs, password recovery and notifications |

Postgres is preferred over a static-only setup because RIPPLE needs relational data, multi-institution tenancy, transactional payment records and robust row-level access policies. Cloudflare Pages alone cannot safely implement these server-side capabilities.

### Security and account flow

1. The browser obtains a Turnstile token.
2. A trusted server endpoint validates that token with Cloudflare Siteverify.
3. Supabase Auth handles account creation/login and session issuance.
4. Registration email verification uses a six-digit email code; sensitive account changes require re-verification. Ordinary login OTP can be configurable/optional as previously requested.
5. Application APIs verify the user's session and role; Postgres row-level security enforces institution and record ownership.
6. Payment access is granted only after the Worker verifies the Paystack transaction and processes a valid, idempotent webhook.
7. LiveKit room tokens are issued by the Worker after checking membership and host permissions; provider secrets never reach the browser.

### Multi-tenant data model (initial domains)

- Identity: profiles, roles, user settings, guardianships.
- Institutions: institutions, memberships, departments, academic sessions, classes.
- Learning: courses, modules, lessons, resources, enrolments, progress.
- Classroom: classrooms, announcements, assignments, submissions, grades, attendance.
- Meetings: meetings, participants, invitations, attendance, recording metadata.
- Assessment: exams, sections, questions, options, attempts, answers, results.
- Library: resources, categories, tags, access grants.
- Commerce: plans, prices, orders, transactions, webhook events, subscriptions, refunds.
- Platform: notifications, support tickets, moderation reports, audit events, AI usage.

Every institution-owned row must include a tenant/institution identifier and be protected by database policies. Cross-tenant access must be explicitly authorised, never inferred from a client-supplied ID.

## Phase 1 implementation status

- [x] Rebrand the public landing page as RIPPLE by DIMA.
- [x] Introduce the RIPPLE visual mark and PWA identity.
- [x] Preserve the PWA installation shell, cookie-consent integration and support chat.
- [x] Document the inspected baseline and proposed architecture.
- [ ] Provision Supabase project, Cloudflare Pages/Worker resources, R2 bucket and Turnstile site.
- [ ] Implement real authentication, six-digit email verification and role/tenant schema.
- [ ] Add automated tests, migrations and deployment pipeline.

## Required secrets/configuration (never commit values)

- `SUPABASE_URL` and public `SUPABASE_ANON_KEY` (public configuration; enforce RLS).
- `SUPABASE_SERVICE_ROLE_KEY` (Worker secret only; never expose to the browser).
- `TURNSTILE_SECRET_KEY` (Worker secret).
- `PAYSTACK_SECRET_KEY` (Worker secret).
- `PAYSTACK_WEBHOOK_SECRET` / signature verification configuration as required by Paystack.
- `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL` (server-side credentials; only public URL may be exposed).
- AI provider API key(s), email provider API key and R2 bindings when those phases are enabled.

## Important scope boundary

The current branch contains a branding and public-site foundation only. It does not yet provide working authentication, database-backed dashboards, live video, exams, AI, payments, messaging or school management. Those will be implemented and tested in subsequent phases rather than represented by non-functional controls.
