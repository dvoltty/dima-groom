# GROOM authentication service

Cloudflare Worker + D1 backend for GROOM by DIMA.

## Security model
- PBKDF2-HMAC-SHA-256 password hashing (310,000 iterations, per-account random salt).
- Random 256-bit session and email tokens; only SHA-256 token digests are stored in D1.
- HttpOnly, Secure, SameSite=None, Partitioned session cookie; seven-day expiry.
- Exact-origin checks and credentialed CORS allowlist.
- Email verification required before sign-in.
- Password-reset tokens expire after 30 minutes and invalidate all existing sessions.
- Login abuse throttling keyed by one-way email and client-IP digests.
- No password or API secret is written to the browser's persistent storage or repository.

## D1
The production database `groom-platform` has been provisioned and initialized. Its ID is stored in the deployment configuration below.

## Required Worker bindings and variables
- D1 binding: `DB` -> `groom-platform`
- `ALLOWED_ORIGIN` = `https://dvoltty.github.io`
- `APP_ORIGIN` = `https://dvoltty.github.io/dima-groom`
- Secret `RESEND_API_KEY` (set with Cloudflare secret management; never commit it)
- Variable `MAIL_FROM` (a sender address on a domain verified with Resend)

Email verification and password recovery deliberately fail closed until the mail secret and verified sender are configured.

## API
- `POST /api/register` { name, email, password, role, acceptTerms: true }
- `POST /api/verify-email` { token }
- `POST /api/login` { email, password }
- `GET /api/me`
- `POST /api/logout`
- `POST /api/forgot-password` { email }
- `POST /api/reset-password` { token, password }
- `GET /health`

## Important deployment note
The current front end is on GitHub Pages while the API is on workers.dev. The API uses a partitioned cookie to support cross-site credentialed requests in compatible browsers. For the most consistent browser support, serve both the site and API on the same custom domain (for example, `groom.example.com` and `groom.example.com/api`) before opening registration to the public.
