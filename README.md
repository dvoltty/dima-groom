# RIPPLE by DIMA

**LEARN. CONNECT. GROW.**

RIPPLE is DIMA's planned digital education and virtual collaboration ecosystem for students, educators, schools, families and learning communities.

## Current repository state

This repository currently contains the public landing page and installable PWA shell. The landing page introduces the planned RIPPLE Learn, Meet, Classroom, Exams, AI, Library, Connect and Schools modules.

The live learning platform is being developed in phases. The current website does **not** yet provide working user authentication, database-backed dashboards, live conferencing, CBT, AI tutoring, messaging or payments.

## Project files

- `index.html` — responsive RIPPLE public landing page.
- `assets/ripple-mark.svg` — RIPPLE brand mark.
- `app-icon.svg` — PWA icon.
- `manifest.webmanifest` — installable app metadata.
- `sw.js` — service worker and offline shell cache.
- `docs/ARCHITECTURE.md` — repository audit, target architecture, security flow and phase status.

## Recommended production architecture

Cloudflare Pages (frontend), Cloudflare Workers (trusted API), Supabase Postgres/Auth (relational data and identity), Cloudflare Turnstile (human verification), private Cloudflare R2 storage, LiveKit Cloud (WebRTC meetings), and the existing Paystack merchant account (payments). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Local preview

Serve this directory over HTTP with any static file server, then open the local URL. The PWA service worker requires HTTPS or localhost.

## Security

Never commit API keys, database service-role credentials, Paystack secrets, LiveKit secrets or email provider credentials. Store them as server-side environment secrets.
