const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const TOKEN_TTL_MINUTES = 30;
const PBKDF2_ITERATIONS = 310000;
const COOKIE = "__Host-groom_session";
const ALLOWED_ROLES = new Set(["student", "teacher", "tutor", "school"]);

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers }
  });
}
function corsHeaders(origin, env) {
  const allowed = env.ALLOWED_ORIGIN;
  if (!allowed || origin !== allowed) return {};
  return { "access-control-allow-origin": allowed, "access-control-allow-credentials": "true", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "Content-Type", "vary": "Origin" };
}
function cookie(value, maxAge) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAge}`;
}
function getCookie(request) {
  const raw = request.headers.get("Cookie") || "";
  const item = raw.split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="));
  return item ? item.slice(COOKIE.length + 1) : "";
}
function b64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function hex(bytes) { return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function digest(value) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))); }
function randomToken(bytes = 32) { const a = new Uint8Array(bytes); crypto.getRandomValues(a); return b64(a); }
async function passwordHash(password, saltB64, iterations = PBKDF2_ITERATIONS) {
  const enc = new TextEncoder();
  const salt = saltB64 ? Uint8Array.from(atob(saltB64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((saltB64.length + 3) % 4)), c => c.charCodeAt(0)) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return { hash: hex(bits), salt: b64(salt), iterations };
}
function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
function validEmail(email) { return typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function validPassword(password) { return typeof password === "string" && password.length >= 10 && password.length <= 128; }
async function body(request) {
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > 8192) throw new Error("Request too large.");
  return JSON.parse(raw);
}
async function allowAttempt(env, email, ip, limit) {
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const emailDigest = await digest(email);
  const ipDigest = await digest(ip || "unknown");
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM auth_attempts WHERE created_at>? AND ip_digest=?").bind(since, ipDigest).first();
  if ((count?.n || 0) >= limit) return false;
  await env.DB.prepare("INSERT INTO auth_attempts (id,email_digest,ip_digest,created_at) VALUES (?,?,?,?)")
    .bind(crypto.randomUUID(), emailDigest, ipDigest, new Date().toISOString()).run();
  return true;
}
async function sendMail(env, to, subject, html) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) throw new Error("Email delivery is not configured.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, html })
  });
  if (!response.ok) throw new Error("Email delivery failed.");
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }
async function issueEmailToken(env, user, purpose) {
  const raw = randomToken(32);
  const tokenHash = await digest(raw);
  const now = new Date();
  const expires = new Date(now.getTime() + TOKEN_TTL_MINUTES * 60 * 1000).toISOString();
  await env.DB.prepare("DELETE FROM email_tokens WHERE user_id = ? AND purpose = ?").bind(user.id, purpose).run();
  await env.DB.prepare("INSERT INTO email_tokens (token_hash,user_id,purpose,expires_at,created_at) VALUES (?,?,?,?,?)")
    .bind(tokenHash, user.id, purpose, expires, now.toISOString()).run();
  const base = env.APP_ORIGIN;
  const path = purpose === "verify_email" ? "/verify-email.html" : "/reset-password.html";
  const url = `${base}${path}?token=${encodeURIComponent(raw)}`;
  const subject = purpose === "verify_email" ? "Verify your GROOM account" : "Reset your GROOM password";
  const action = purpose === "verify_email" ? "Verify email address" : "Reset password";
  await sendMail(env, user.email, subject, `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#12233d"><h1>GROOM by DIMA</h1><p>Hello ${escapeHtml(user.full_name)},</p><p>Use the secure link below to ${action.toLowerCase()}. This link expires in 30 minutes.</p><p><a href="${url}" style="display:inline-block;padding:13px 20px;background:#245fe8;color:#fff;text-decoration:none;border-radius:8px">${action}</a></p><p>If you did not request this, you can ignore this email.</p></div>`);
  return true;
}
async function createSession(env, user) {
  const raw = randomToken(32);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);
  await env.DB.prepare("INSERT INTO sessions (token_hash,user_id,expires_at,created_at,last_seen_at) VALUES (?,?,?,?,?)")
    .bind(await digest(raw), user.id, expires.toISOString(), now.toISOString(), now.toISOString()).run();
  return raw;
}
async function currentUser(request, env) {
  const raw = getCookie(request);
  if (!raw) return null;
  const row = await env.DB.prepare("SELECT u.id,u.full_name,u.username,u.phone,u.email,u.requested_role,u.email_verified_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?")
    .bind(await digest(raw), new Date().toISOString()).first();
  return row || null;
}
async function handle(request, env) {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin") || "";
  if (request.method === "OPTIONS") {
    const headers = corsHeaders(origin, env);
    if (!headers["access-control-allow-origin"]) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers });
  }
  if (url.pathname === "/health" && request.method === "GET") return json({ ok: true, service: "GROOM authentication API" });
  const cors = corsHeaders(origin, env);
  if (origin && !cors["access-control-allow-origin"]) return json({ error: "Origin not allowed." }, 403);
  const headers = { ...cors, "strict-transport-security": "max-age=31536000; includeSubDomains; preload", "referrer-policy": "no-referrer" };
  if (!url.pathname.startsWith("/api/")) return json({ error: "Not found." }, 404, headers);
  if (request.method !== "GET" && request.method !== "POST") return json({ error: "Method not allowed." }, 405, headers);
  if (request.method === "POST" && origin !== env.ALLOWED_ORIGIN) return json({ error: "Request origin could not be verified." }, 403, headers);

  if (url.pathname === "/api/status" && request.method === "GET") return json({ registrationAvailable: !!(env.RESEND_API_KEY && env.MAIL_FROM && env.APP_ORIGIN), message: "Account creation is temporarily unavailable while secure email verification is being configured." }, 200, headers);

  if (url.pathname === "/api/register" && request.method === "POST") {
    let data; try { data = await body(request); } catch { return json({ error: "Invalid request." }, 400, headers); }
    const fullName = String(data.name || "").trim().replace(/\s+/g, " ");
    const username = String(data.username || "").trim().toLowerCase();
    const email = String(data.email || "").trim().toLowerCase();
    const phone = String(data.phone || "").trim();
    const password = data.password;
    const role = String(data.role || "");
    if (fullName.length < 2 || fullName.length > 100 || !/^[a-z0-9][a-z0-9._]{2,23}$/.test(username) || !validEmail(email) || !validPassword(password) || (phone && (phone.length > 24 || !/^\+?[0-9()\s.-]{7,24}$/.test(phone))) || !ALLOWED_ROLES.has(role) || data.acceptTerms !== true)
      return json({ error: "Check your details. Use a valid email, a valid username, a password of at least 10 characters and accept the terms." }, 400, headers);
    if (!await allowAttempt(env, email, request.headers.get("CF-Connecting-IP"), 6))
      return json({ error: "Too many account requests. Please wait 15 minutes and try again." }, 429, headers);
    if (!env.RESEND_API_KEY || !env.MAIL_FROM || !env.APP_ORIGIN) return json({ error: "Account creation is temporarily unavailable while secure email verification is being configured." }, 503, headers);
    const existingUsername = await env.DB.prepare("SELECT id FROM users WHERE username=?").bind(username).first();
    if (existingUsername) return json({ error: "That username is already taken. Please choose another." }, 409, headers);
    const id = crypto.randomUUID(), now = new Date().toISOString(), pw = await passwordHash(password);
    try {
      await env.DB.prepare("INSERT INTO users (id,full_name,username,email,phone,requested_role,password_hash,password_salt,password_iterations,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id, fullName, username, email, phone || null, role, pw.hash, pw.salt, pw.iterations, now, now).run();
    } catch {
      const duplicate = await env.DB.prepare("SELECT id FROM users WHERE email=? OR username=?").bind(email, username).first();
      return duplicate ? json({ error: "An account with this email or username already exists." }, 409, headers) : json({ error: "We could not create your account. Please try again." }, 400, headers);
    }
    try {
      await issueEmailToken(env, { id, full_name: fullName, email }, "verify_email");
    } catch {
      await env.DB.prepare("DELETE FROM users WHERE id=?").bind(id).run();
      return json({ error: "We could not send the verification email. Please try again shortly." }, 503, headers);
    }
    return json({ ok: true, message: "Account created. Check your email for a verification link." }, 201, headers);
  }

  if (url.pathname === "/api/verify-email" && request.method === "POST") {
    let data; try { data = await body(request); } catch { return json({ error: "Invalid request." }, 400, headers); }
    if (typeof data.token !== "string" || data.token.length < 30) return json({ error: "This verification link is invalid or expired." }, 400, headers);
    const tokenHash = await digest(data.token), now = new Date().toISOString();
    const row = await env.DB.prepare("SELECT user_id FROM email_tokens WHERE token_hash=? AND purpose='verify_email' AND expires_at>?").bind(tokenHash, now).first();
    if (!row) return json({ error: "This verification link is invalid or expired." }, 400, headers);
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET email_verified_at=?,updated_at=? WHERE id=?").bind(now, now, row.user_id),
      env.DB.prepare("DELETE FROM email_tokens WHERE user_id=? AND purpose='verify_email'").bind(row.user_id)
    ]);
    return json({ ok: true, message: "Your email is verified. You can now sign in." }, 200, headers);
  }

  if (url.pathname === "/api/login" && request.method === "POST") {
    let data; try { data = await body(request); } catch { return json({ error: "Invalid request." }, 400, headers); }
    const email = String(data.email || "").trim().toLowerCase(), password = data.password;
    if (!validEmail(email) || typeof password !== "string" || password.length > 128) return json({ error: "Email or password is incorrect." }, 401, headers);
    const emailDigest = await digest(email), ipDigest = await digest(request.headers.get("CF-Connecting-IP") || "unknown");
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const attempts = await env.DB.prepare("SELECT COUNT(*) AS n FROM auth_attempts WHERE created_at>? AND (email_digest=? OR ip_digest=?)").bind(since, emailDigest, ipDigest).first();
    if ((attempts?.n || 0) >= 12) return json({ error: "Too many attempts. Please wait 15 minutes and try again." }, 429, headers);
    const user = await env.DB.prepare("SELECT id,full_name,username,phone,email,requested_role,password_hash,password_salt,password_iterations,email_verified_at FROM users WHERE email=?").bind(email).first();
    const candidate = user ? await passwordHash(password, user.password_salt, user.password_iterations) : await passwordHash(password, "AAAAAAAAAAAAAAAAAAAAAA", PBKDF2_ITERATIONS);
    if (!user || !constantTimeEqual(candidate.hash, user.password_hash)) {
      await env.DB.prepare("INSERT INTO auth_attempts (id,email_digest,ip_digest,created_at) VALUES (?,?,?,?)").bind(crypto.randomUUID(), emailDigest, ipDigest, new Date().toISOString()).run();
      return json({ error: "Email or password is incorrect." }, 401, headers);
    }
    if (!user.email_verified_at) return json({ error: "Please verify your email before signing in." }, 403, headers);
    await env.DB.prepare("DELETE FROM auth_attempts WHERE created_at<?").bind(since).run();
    const token = await createSession(env, user);
    return json({ ok: true, user: { id: user.id, name: user.full_name, username: user.username, phone: user.phone, email: user.email, role: user.requested_role } }, 200, { ...headers, "set-cookie": cookie(token, SESSION_TTL_SECONDS) });
  }

  if (url.pathname === "/api/me" && request.method === "GET") {
    const user = await currentUser(request, env);
    return user ? json({ ok: true, user }, 200, headers) : json({ error: "Not signed in." }, 401, headers);
  }

  if (url.pathname === "/api/logout" && request.method === "POST") {
    const raw = getCookie(request);
    if (raw) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(raw)).run();
    return json({ ok: true }, 200, { ...headers, "set-cookie": cookie("", 0) });
  }

  if (url.pathname === "/api/forgot-password" && request.method === "POST") {
    let data; try { data = await body(request); } catch { return json({ error: "Invalid request." }, 400, headers); }
    const email = String(data.email || "").trim().toLowerCase();
    if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400, headers);
    if (!await allowAttempt(env, email, request.headers.get("CF-Connecting-IP"), 6))
      return json({ error: "Too many recovery requests. Please wait 15 minutes and try again." }, 429, headers);
    if (!env.RESEND_API_KEY || !env.MAIL_FROM || !env.APP_ORIGIN) return json({ error: "Password recovery is temporarily unavailable while secure email delivery is being configured." }, 503, headers);
    const user = await env.DB.prepare("SELECT id,full_name,email FROM users WHERE email=? AND email_verified_at IS NOT NULL").bind(email).first();
    if (user) { try { await issueEmailToken(env, user, "password_reset"); } catch { return json({ error: "We could not send the recovery email. Please try again later." }, 503, headers); } }
    return json({ ok: true, message: "If an account exists for that address, a recovery link has been sent." }, 200, headers);
  }

  if (url.pathname === "/api/reset-password" && request.method === "POST") {
    let data; try { data = await body(request); } catch { return json({ error: "Invalid request." }, 400, headers); }
    if (typeof data.token !== "string" || data.token.length < 30 || !validPassword(data.password)) return json({ error: "The link or password is invalid. Use at least 10 characters." }, 400, headers);
    const tokenHash = await digest(data.token), now = new Date().toISOString();
    const row = await env.DB.prepare("SELECT user_id FROM email_tokens WHERE token_hash=? AND purpose='password_reset' AND expires_at>?").bind(tokenHash, now).first();
    if (!row) return json({ error: "This recovery link is invalid or expired." }, 400, headers);
    const pw = await passwordHash(data.password);
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET password_hash=?,password_salt=?,password_iterations=?,updated_at=? WHERE id=?").bind(pw.hash,pw.salt,pw.iterations,now,row.user_id),
      env.DB.prepare("DELETE FROM email_tokens WHERE user_id=? AND purpose='password_reset'").bind(row.user_id),
      env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(row.user_id)
    ]);
    return json({ ok: true, message: "Password updated. Please sign in again." }, 200, headers);
  }

  return json({ error: "Not found." }, 404, headers);
}
export default {
  async fetch(request, env) {
    try { return await handle(request, env); }
    catch (error) {
      console.error(JSON.stringify({ event: "auth_request_failed", message: String(error?.message || "unknown") }));
      return json({ error: "The service could not complete your request. Please try again." }, 500, corsHeaders(request.headers.get("Origin") || "", env));
    }
  }
};
