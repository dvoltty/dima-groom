# RIPPLE by DIMA — technical architecture and implementation status

## Repository baseline

The original `dima-groom` project was a static GitHub Pages website with a PWA shell, cookie/install UI and Tawk.to support chat. Its virtual-class and meeting descriptions were static marketing copy, not a connected conferencing implementation. No original authentication, database, Paystack checkout or conferencing SDK was found.

The RIPPLE work is being developed on review branches. The changes described below are committed to the Phase 1 and Phase 2 branches but are not merged or deployed to production.

## Current implementation branches

- Phase 1: `feature/ripple-phase-1-foundation` — brand identity, landing page, PWA identity and architecture baseline.
- Phase 2: `feature/ripple-phase-2-auth-foundation` — account UI, Supabase Auth integration, Turnstile CAPTCHA token handling, email OTP flows, password reset, initial database migrations and learning-platform schema.

## Recommended architecture

This is the intended production design. Service accounts and resources must be provisioned before the platform can run end-to-end.

| Layer | Service | Responsibility |
|---|---|---|
| Source control | GitHub | Version control, review branches and CI |
| Web hosting | Existing GitHub Pages initially; Cloudflare hosting for production rollout | Public site and PWA |
| Trusted API | Cloudflare Workers | Server-side business logic, Paystack verification/webhooks, AI proxy and LiveKit token issuance |
| Database | Supabase Postgres | Profiles, institutions, courses, enrolments, assessments, meetings and transaction records |
| Authentication | Supabase Auth | Password login, email verification, email-code login and recovery |
| Human verification | Cloudflare Turnstile integrated with Supabase Auth CAPTCHA | Bot protection on signup, sign-in and password-reset requests |
| File storage | Private Cloudflare R2 buckets | Course files, submissions and protected library content |
| Live audio/video | LiveKit Cloud | WebRTC meetings, screen sharing and recording workflows |
| Payments | Existing Paystack merchant account | NGN checkout, server-side transaction verification and signed webhooks |
| AI | Server-side provider adapter | Tutor, explanations, document workflows and usage controls |
| Transactional email | Supabase Auth SMTP/custom SMTP or configured email provider | OTP, recovery and notifications |

The current static GitHub Pages site cannot safely host trusted secrets or privileged business logic. Provider secrets must stay in Cloudflare Worker secrets or the provider's server-side dashboard configuration.

## Account and security flow

1. The browser renders a Cloudflare Turnstile widget and receives a short-lived token.
2. The browser passes that token as `captchaToken` to the relevant Supabase Auth operation.
3. Supabase Auth validates the token using the Turnstile secret configured in Supabase Authentication → Bot and Abuse Protection. The secret is never sent to the browser.
4. Supabase Auth manages user credentials, sessions, signup confirmation and password recovery.
5. Signup email confirmation uses a six-digit code. Passwordless sign-in can also send a six-digit email code; password sign-in remains available.
6. Application data is protected by Postgres row-level security. User-selected account type is metadata only and never grants educator, institution-admin or platform-admin privileges.
7. Payment access is granted only after a trusted Worker verifies the Paystack transaction and processes an idempotent webhook.
8. LiveKit room tokens are issued by a trusted Worker after checking meeting membership and host permissions. Provider secrets never reach the browser.

## Database domains

Migration `001_initial_identity.sql` establishes profiles, institutions, institution memberships and privileged platform roles.

Migration `002_learning_assessment.sql` establishes:
- Learning: courses, modules, lessons and enrolments.
- Classroom work: assignments, submissions and separate grading records.
- Assessment: exams, questions, learner-visible options, protected answer keys, attempts, answers and results.
- Meetings: scheduled meetings and participant/attendance metadata.
- Library: institution-owned resource metadata for private object storage.
- Platform: per-user notifications.
- Commerce: Paystack transaction ledger records.

The schema is a foundation, not a finished application. LiveKit tokens, R2 signed URLs, payment verification and exam scoring must be performed by trusted server-side code.

## Phase status

### Phase 1 — branding and public site
- [x] Rebrand the landing page as RIPPLE by DIMA.
- [x] Add RIPPLE brand mark and PWA identity.
- [x] Preserve the existing cookie/install integration and Tawk.to support chat.
- [x] Document the repository audit and target architecture.

### Phase 2 — account and identity foundation
- [x] Add sign-in and account registration UI.
- [x] Add six-digit signup confirmation and passwordless email-code sign-in.
- [x] Add password-reset request and password-update page.
- [x] Integrate Turnstile widget tokens with Supabase Auth CAPTCHA calls.
- [x] Add protected starter profile page and sign-out.
- [x] Add initial identity schema and row-level security policies.
- [ ] Configure the owner's Supabase project, Turnstile widget, email templates and redirect allowlist.
- [ ] Apply migrations to the live Supabase database and test RLS with multiple user roles.
- [ ] Complete browser-based end-to-end tests.

### Phase 3 — learning and platform data foundation
- [x] Add schema for courses, lessons, enrolments and assignments.
- [x] Add submissions and separate grading records.
- [x] Add exams, question options, protected answer keys, attempts and results.
- [x] Add meeting, library, notification and payment-ledger schema.
- [ ] Apply migration 002 and validate policies using learner, educator, admin and cross-institution test accounts.
- [ ] Build course, classroom, CBT, library and meeting user interfaces and trusted API workflows.

### Later phases — not yet implemented
- [ ] Full student, educator, guardian, institution and platform-admin dashboards.
- [ ] Course authoring, lessons, progress, assignments and grading workflows.
- [ ] CBT delivery, timed exam controls, scoring, result publication and question-bank import.
- [ ] LiveKit conferencing, meeting scheduling, participant tokens, screen sharing and recording.
- [ ] Private R2 uploads, downloads and resource permissions.
- [ ] Paystack checkout, webhook signature verification, refunds and subscriptions.
- [ ] AI tutor, document assistance, messaging, notifications and moderation.
- [ ] Automated tests, CI/CD, production monitoring, accessibility and performance review.

## Required configuration — never commit secrets

- Supabase Project URL and publishable/anon key: public browser configuration in `assets/ripple-config.js`.
- Supabase service-role key: server-side only, if a trusted Worker needs it.
- Turnstile sitekey: public browser configuration.
- Turnstile secret: Supabase Auth CAPTCHA configuration (or Worker secret only if a separate Worker endpoint independently verifies Turnstile).
- Paystack secret and webhook signature configuration: Cloudflare Worker secrets.
- LiveKit API key/secret: Worker secrets; only the public LiveKit URL may be exposed.
- R2 bindings and email provider credentials: server-side configuration.

## Important deployment boundary

The Phase 2 and Phase 3 source changes are not yet merged into the default branch or deployed. The browser configuration file still contains placeholders. No live Supabase project, Turnstile widget, database migration, Paystack integration, LiveKit room or R2 bucket has been connected or tested from this branch. Do not invite real users until the manual setup and security validation are complete.
