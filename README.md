# RIPPLE by DIMA

**LEARN. CONNECT. GROW.**

RIPPLE is DIMA's planned digital education and virtual collaboration ecosystem for students, educators, schools, families and learning communities.

## Current repository state

The repository contains the public landing page, PWA shell and the first account-access implementation. The platform is being developed in phases; not every advertised module is connected to production services yet.

## Project files

- `index.html` — responsive RIPPLE public landing page.
- `auth.html` — sign-in, registration, six-digit email confirmation and password reset.
- `app.html` — protected starter account/profile page.
- `assets/auth.js`, `assets/app.js`, `assets/auth.css` — account interface behavior and styles.
- `assets/ripple-config.js` — public Supabase and Turnstile configuration placeholders; never place secrets here.
- `supabase/migrations/001_initial_identity.sql` — initial profile, institution membership and row-level security schema.
- `supabase/migrations/002_learning_assessment.sql` — courses, lessons, assignments, exams, meetings, library, notifications and payment ledger schema.
- `docs/ARCHITECTURE.md` — repository audit and target architecture.
- `docs/PHASE-2-SETUP.md` — required Supabase, Turnstile, OTP and deployment setup.
- `docs/PHASE-3-DATA-MODEL.md` — learning, exam and collaboration data model.
- `sw.js` — PWA service worker; account pages and runtime configuration are excluded from offline caching.

## Recommended production architecture

GitHub for source control; Cloudflare for hosting, edge security and private file storage; Supabase Postgres/Auth for relational data and identity; Cloudflare Turnstile for bot protection; LiveKit for conferencing; and the existing Paystack merchant account for payments. See the architecture and phase setup documents.

## Local preview

Serve this directory over HTTP with a static file server. The PWA service worker requires HTTPS or localhost. Configure the Supabase redirect allowlist and Turnstile hostname before testing account flows.

## Security

Never commit API keys, database service-role credentials, Turnstile secret keys, Paystack secrets, LiveKit secrets or email provider credentials. The Supabase publishable/anon key and Turnstile sitekey are public browser configuration; database row-level security must remain enabled.
