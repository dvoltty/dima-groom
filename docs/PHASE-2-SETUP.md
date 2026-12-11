# RIPPLE by DIMA — Phase 2 account foundation

This phase adds the first account-access implementation. It is designed for the existing static GitHub Pages site and uses Supabase Auth + Postgres with Cloudflare Turnstile CAPTCHA protection.

## Included in this branch

- `auth.html`: responsive sign-in, passwordless six-digit email-code sign-in, account registration and password-reset request.
- `assets/auth.js`: Supabase Auth client integration. The Turnstile token is passed to Supabase Auth as its `captchaToken`; the token is not treated as an OTP.
- `app.html` and `assets/app.js`: protected starter account page, session check, profile read and sign-out.
- `reset-password.html` and `assets/reset-password.js`: secure password update after a valid recovery session.
- `assets/ripple-config.js`: public browser configuration placeholders only.
- `supabase/migrations/001_initial_identity.sql`: profiles, institutions, memberships, platform roles, trigger and initial row-level security policies.

## Required account setup (manual, in the owner's dashboards)

### 1. Create / select the Supabase project

1. Create a Supabase project in the owner's account.
2. Copy the Project URL and publishable/anon key from Project Settings → API.
3. Put those two public values into `assets/ripple-config.js`.
4. Do not put the `service_role` key in any browser file, HTML, GitHub commit or public variable.

### 2. Create Cloudflare Turnstile widget

1. In Cloudflare Dashboard → Turnstile, create a widget for the exact RIPPLE hostname (and localhost for local testing).
2. Copy its public sitekey into `turnstileSiteKey` in `assets/ripple-config.js`.
3. In Supabase Dashboard → Authentication → Bot and Abuse Protection, enable CAPTCHA, select Cloudflare Turnstile, and enter the Turnstile secret key there.
4. Save and test sign-up, sign-in and password reset. Supabase Auth validates the CAPTCHA token against the configured provider. Never place the Turnstile secret in the browser.

### 3. Configure six-digit email verification

1. In Supabase Dashboard → Authentication → Email Templates, edit the Confirm signup template.
2. Configure the template to display the one-time code using `{{ .Token }}` (not only a confirmation URL).
3. Ensure email confirmations are enabled and the email provider is configured for production delivery.
4. Add the deployed RIPPLE URL to Authentication → URL Configuration → Site URL and allowed redirect URLs.
5. Signup confirmation uses `verifyOtp({ email, token, type: 'signup' })`. Passwordless sign-in uses `signInWithOtp` followed by `verifyOtp({ email, token, type: 'email' })`.

Six-digit email verification/sign-in is separate from Turnstile. Turnstile checks automated abuse; the email OTP proves access to the email address. Password-based sign-in is also available.

### 4. Apply the database migration

Run `supabase/migrations/001_initial_identity.sql` in Supabase SQL Editor (or through your migrations workflow). Verify the `profiles`, `institutions`, `institution_memberships` and `platform_roles` tables exist and RLS is enabled.

The Auth trigger creates a profile row when a new Supabase Auth user is created. Institution memberships and privileged platform roles must be provisioned by a trusted administrator. Do not allow a browser user to grant themselves admin/owner access.

### 5. Configure URLs and deploy

- Set `appUrl` in `assets/ripple-config.js` to the full public site base URL without a trailing slash. For a GitHub Pages project site, include the repository path, for example `https://OWNER.github.io/dima-groom`.
- Deploy the repository branch to a preview/staging URL before production.
- Add the preview and production hostnames to the Turnstile widget and Supabase redirect allowlist.
- The service worker excludes `auth.html`, `app.html`, `reset-password.html`, runtime config and API paths from its cache.

## Security boundaries

- The Supabase publishable/anon key is intended for browser use; database RLS is mandatory.
- Never expose Supabase service-role keys, Turnstile secrets, Paystack secrets, LiveKit API secrets or email provider secrets.
- Browser metadata `requested_account_type` is only a request/preference. It is not an authorization role. Actual institution membership and platform roles are managed server-side.
- The initial migration does not implement course, exam, payments, chat or conferencing tables.
- The starter dashboard is not yet a student/teacher/admin feature dashboard; it is a protected session/profile shell. Password reset and six-digit email-code sign-in require the matching Supabase email templates and redirect allowlist.
- Email provider rate limits, sender-domain authentication and deliverability must be configured before inviting real users.

## Validation still required

This source update can be reviewed statically, but live signup, OTP delivery, CAPTCHA verification, RLS behavior and session redirects must be tested against the owner's Supabase and Cloudflare projects. No credentials are included in this repository.
