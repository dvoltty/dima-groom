# GROOM by DIMA — repository audit and architecture

## Inspected baseline

The default `main` branch is a small static GitHub Pages site. It contains a single promotional homepage, a GROOM logo SVG, a PWA manifest, app icon, service worker, shared DIMA cookie/install/update scripts and a Tawk.to support-chat embed. There is no package manifest, frontend framework, backend API, database, working authentication, conferencing SDK, AI provider, CBT engine, messaging service or school-management backend on `main`.

The homepage describes virtual classes, video/audio meetings, screen sharing, whiteboard, chat and recorded lessons. Those descriptions are not proof of working implementations; no actual meeting or classroom integration was found in the default branch.

## Work branch

`groom-stage-1` is a separate implementation branch created from `main`. It restores the GROOM by DIMA identity, introduces the navy/royal-blue/white/gold design system, adds the public homepage and public information page routes, updates the PWA identity and service-worker cache namespace, and documents the honest status of account screens. It is not merged or deployed.

## Reusable existing code

- Existing GROOM brand mark at `assets/dima-groom-mark.svg`.
- Existing DIMA shared cookie/install/update helper references.
- Existing Tawk.to support chat embed.
- Existing GitHub Pages deployment arrangement and repository.
- Existing basic PWA approach, with a revised cache namespace and account-route exclusions.

## Recommended target architecture

| Layer | Recommended | Purpose |
|---|---|---|
| Frontend and edge runtime | Cloudflare Workers with Static Assets | Public site, application shell and same-origin API routing |
| API | Cloudflare Workers | Trusted business logic and provider integration |
| Relational data | Cloudflare D1 | Profiles, roles, institutions, courses, classes, exams, messages and audit events |
| File storage | Cloudflare R2 private buckets | Course materials, submissions and recordings |
| Room coordination | Cloudflare Durable Objects | Stateful coordination for classroom presence, room state and collaborative features where needed |
| Authentication | Maintained Workers-compatible auth library | Password hashing, email verification, password reset, secure sessions and role checks |
| Bot protection | Cloudflare Turnstile | Registration and abuse protection |
| Real-time meetings | LiveKit Cloud | WebRTC rooms, audio/video, screen sharing and supported recording |
| AI | Server-side provider adapter | AI tutor and educational generation features |
| Email | Transactional email provider | Verification, recovery and notifications |

This is a recommendation, not a statement that these services are already provisioned. The project is currently published through GitHub Pages. A Cloudflare Worker deployment and GROOM backend resources must be created and configured before production backend work can be tested.

## Service options and constraints

- Cloudflare Workers Free currently lists 100,000 requests/day and a 10 ms CPU limit per invocation. D1 and R2 have separate daily/storage/operation allowances. Monitor quotas and configure spending limits where available.
- LiveKit Cloud Build includes a limited allowance (currently 5,000 WebRTC participant minutes and 100 concurrent connections); this is suitable for initial integration tests, not unlimited classroom traffic.
- Supabase is an alternative managed PostgreSQL/Auth option, but its current Free plan includes 500 MB database, 1 GB file storage and inactivity pausing. It would add a separate vendor to a Cloudflare-centred architecture.
- AI provider free allowances change frequently and are not guaranteed for production use. Keep AI disabled until a provider, server secret and per-user limits are configured.

## Authentication and data security design

- Never trust client-supplied role, institution ID, course ownership or meeting host claims.
- Authenticate every protected API request and enforce permissions server-side.
- Scope institution-owned data to verified memberships and enforce tenant isolation in every query.
- Issue short-lived meeting tokens from a trusted Worker after checking classroom membership and host permissions.
- Keep all provider secrets in server-side environment secrets; never commit them or expose them in frontend configuration.
- Use private R2 objects and short-lived signed access where appropriate.
- Add rate limits, audit events, abuse reporting and age-appropriate communication safeguards.

## Stage 1 implementation status

- [x] GROOM by DIMA name and requested tagline restored on the work branch.
- [x] Navy, royal-blue, white and gold shared design system.
- [x] Responsive public homepage and navigation.
- [x] Public informational routes for platform, users, institutions and policies.
- [x] Account-entry screens with honest not-yet-connected notices; they do not submit credentials.\n- [x] Initial student, teacher, tutor, school and administrator dashboard layout previews with empty states and no fabricated account data.
- [x] Updated PWA metadata, app icon and service-worker cache namespace.
- [x] README and architecture notes.
- [ ] Dashboard layout review and full mobile/browser QA.
- [ ] Verify all relative links, assets, service-worker behaviour and shared DIMA helpers in a browser.
- [ ] Merge and deployment review.

## Not yet implemented

No production authentication, database, dashboards with real user data, course enrolment, classrooms, voice/video calls, screen sharing, whiteboard, recordings, CBT, AI, messaging, community, notifications or school-management operations are active. No provider resources or secrets have been configured for GROOM. Payments are deliberately excluded from the initial launch.
