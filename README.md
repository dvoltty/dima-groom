# GROOM by DIMA

**LEARN. CONNECT. GROW.**

GROOM is a digital learning and collaboration platform for students, teachers, tutors, schools and institutions.

## Current implementation

The GitHub Pages site is published from the repository's `main` branch.

- Responsive GROOM public website and information pages.
- GROOM account entry through the registered **DIMA ONE** OAuth client (`dima-groom-web`).
- Role selection for Student, Teacher, Tutor and School workspaces.
- Protected role-specific dashboard routes that load the signed-in DIMA ONE profile.
- GROOM profile page and sign-out control.
- GROOM Meet room creation and joining using random room codes.
- GROOM Messages with persistent one-to-one and group conversations, message history, unread counts and read markers; conversation access is checked by the server against the signed-in identity.
- Messaging backend deployed as the `groom-chat-api` Cloudflare Worker, with conversation and message records stored in the GROOM D1 database.
- Live audio/video, screen sharing, participant controls and in-meeting chat through the public Jitsi Meet service.
- PWA shell and refreshed service-worker cache.

## Important service limitations

- GROOM Meet currently uses the public `meet.jit.si` service. Anyone who receives a room invitation may be able to enter. Do not use public rooms for confidential, sensitive or safeguarding-related sessions. A managed conferencing provider with server-issued access tokens, host controls and a dedicated privacy configuration is required for production school use.
- The current dashboard displays the signed-in identity and workspace. Course enrolments, timetables, attendance, assignments, CBT results and school administration are not yet connected to live GROOM data.
- GROOM Messages currently supports text-only direct and group conversations. It refreshes messages by polling; live typing/presence, attachments, voice notes, push notifications, blocking/reporting, and end-to-end encryption are not implemented. Do not use it for highly sensitive communications.
- Password recovery is not currently enabled by DIMA ONE. Contact DIMA support for account recovery assistance.
- GROOM's separate Cloudflare authentication Worker remains available as an earlier backend implementation but is not the active sign-in path. GROOM currently uses the registered DIMA ONE identity client.

## Account flow

1. Select **Create free account** or **Sign in** on GROOM.
2. Choose the GROOM workspace (Student, Teacher, Tutor or School).
3. Continue to DIMA ONE to create or access the shared DIMA identity.
4. DIMA ONE returns the authenticated user to GROOM.
5. GROOM opens the selected workspace and loads the current account profile.

OAuth client: `dima-groom-web`

Redirect URI: `https://dvoltty.github.io/dima-groom/`

## Local preview

GROOM is a static HTML/CSS/JavaScript application. Serve the repository root with any local static web server. Camera and microphone access require HTTPS or localhost.

## Security and privacy

Never commit API keys, session secrets, email provider credentials or conferencing secrets. The DIMA ONE identity service handles sign-in. The public Jitsi service is an external processor; do not share sensitive meeting links publicly. Server-side permissions, school tenant isolation, audit logging and a managed conferencing deployment are required before using GROOM for sensitive institutional workflows.

## Planned work

1. Persistent direct and group messaging with server-side membership and abuse controls.
2. Database-backed courses, classrooms, schedules, attendance and assignments.
3. Managed conferencing with server-issued room tokens, waiting rooms and host moderation.
4. Password recovery and account support.
5. Security, accessibility, mobile and cross-browser QA.
