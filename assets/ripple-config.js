/* Public browser configuration only. Never put service-role keys or provider secrets here. */
window.RIPPLE_CONFIG = Object.freeze({
  supabaseUrl: "https://YOUR_PROJECT_REF.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY",
  turnstileSiteKey: "YOUR_CLOUDFLARE_TURNSTILE_SITE_KEY",
  appUrl: "https://YOUR_RIPPLE_DOMAIN"
});