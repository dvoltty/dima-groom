# RIPPLE by DIMA

**LEARN. CONNECT. GROW.**  
*The Future of Digital Learning.*

RIPPLE is being developed as a connected digital learning ecosystem for students, teachers, tutors, schools and educational organisations. Its planned product areas include RIPPLE Learn, Meet, AI, Exams, Library, Community and Workspace.

## Repository status

This repository is currently a GitHub Pages frontend. Stage 1 introduces the RIPPLE identity, responsive public website, account-entry screens and an initial dashboard shell. These screens are presentation and navigation only: authentication, user data, meetings, payments, AI and other server-backed capabilities are **not yet operational**.

## Current frontend

- Static HTML, CSS and JavaScript; no frontend framework or package manager is currently present.
- Responsive design system in `assets/ripple.css`.
- Small navigation helper in `assets/ripple.js`.
- PWA manifest and service worker for app-shell caching and offline fallback of eligible static pages.
- Existing DIMA shared cookie, install and update helper is retained from the parent DIMA site.

## Planned production architecture

- Cloudflare Workers for API endpoints and server-side integrations.
- Cloudflare D1 for relational data.
- Cloudflare R2 for user-uploaded learning materials and recordings where appropriate.
- A maintained authentication library with secure password hashing, email verification, session rotation and role-based authorization.
- 100ms, LiveKit or Daily for real-time classrooms; final choice pending account setup and usage testing.
- Payments are deliberately disabled and excluded from the initial free-access launch. Keep any future payment architecture isolated and inactive until separately authorised.

No API keys, payment secrets or credentials belong in this public repository. Store secrets as Worker secrets.

## Development roadmap

1. Stage 1 — Branding, public website, account-entry pages and dashboard shell.
2. Stage 2 — Backend, authentication, account verification, roles and protected dashboards.
3. Stage 3 — Role-specific dashboards and protected workspaces.
4. Stage 4 — Courses, lessons, assignments and progress.
5. Stage 5 — Real-time classrooms and meetings.
6. Stage 6 — CBT, examinations, results and digital library.
7. Stage 7 — AI, community, messaging and workspace.
8. Stage 8 — Security review, mobile optimisation, testing and deployment.

## Free launch policy

All accounts, courses, classrooms, exams and available platform features are free during the initial launch. There are no pricing pages, subscriptions, premium tiers, checkout flows or payment gateway integrations. Third-party infrastructure may impose free-tier usage limits; these will be disclosed clearly. Future payment support, if ever approved, must remain disabled and hidden during this launch.

## Local preview

Open `index.html` in a browser for a basic static preview. For service-worker/PWA testing, serve the directory over localhost or HTTPS.

## Deployment

The existing GitHub Pages site can continue serving the public frontend. Production APIs and private services must be deployed separately (for example, Cloudflare Workers). GitHub Pages alone cannot securely provide authentication, a database, payments or real-time meeting infrastructure.
