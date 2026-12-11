# GROOM by DIMA

**LEARN. CONNECT. GROW.**

A digital learning and virtual collaboration platform for students, teachers, tutors, schools, colleges, universities, families and administrators.

## Stage 1 status

The `groom-stage-1` branch contains the reworked public GROOM website, responsive design system, public information pages, PWA identity and honest account-entry screens. The public pages are static frontend content. Initial student, teacher, tutor, school and administrator dashboard shells are present as empty-state layout previews only; they are not protected or connected to user records yet. Authentication, user accounts, database-backed dashboards, live meetings, AI, CBT, messaging and school operations are not yet connected to production services.

## Frontend

- Static HTML, CSS and JavaScript; no frontend framework or build step.
- `index.html` — GROOM by DIMA homepage.
- `assets/groom.css` — shared responsive design system.
- `assets/groom.js` — navigation and PWA registration.
- `assets/groom-pages.js` — reusable public-page renderer.
- `manifest.webmanifest`, `app-icon.svg`, `sw.js` — PWA shell.

## Recommended target architecture (not yet provisioned)

- Cloudflare Workers with Static Assets for frontend delivery and same-origin APIs.
- Cloudflare Workers for authenticated API endpoints and server-side business logic.
- Cloudflare D1 for relational application data, with tenant-aware access controls.
- Cloudflare Durable Objects for per-classroom real-time coordination where required.
- Cloudflare R2 private buckets for uploads and recordings.
- A maintained Workers-compatible authentication library, with email delivery configured separately.
- Cloudflare Turnstile for bot protection.
- LiveKit Cloud for real-time audio/video, subject to testing and quota monitoring.
- A server-side AI provider adapter, disabled until credentials and usage controls are configured.

## Free-access launch

All available GROOM features are intended to be free at initial launch. No pricing, subscription, premium tier, checkout or payment gateway is part of this build. External infrastructure has usage limits and may incur costs if quotas are exceeded; usage must be monitored and limits configured before public launch.

## Security boundaries

Never commit API keys, database credentials, session secrets, email provider keys, LiveKit secrets or AI keys. Store secrets as server-side environment secrets. Do not treat a client-selected role or institution ID as authorization. Enforce role and tenant access on the server and database.

## Deployment

The current published site remains the GitHub Pages default branch until a reviewed change is merged. Cloudflare Pages/Workers resources have not been provisioned for this project. Stage 1 is on a separate branch and is not live.
