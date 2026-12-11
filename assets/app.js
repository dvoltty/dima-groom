(() => {
  "use strict";
  const cfg = window.RIPPLE_CONFIG || {}, $ = (id) => document.getElementById(id);
  const ready = cfg.supabaseUrl && cfg.supabaseAnonKey && !/YOUR_/.test(cfg.supabaseUrl + cfg.supabaseAnonKey);
  $("year").textContent = new Date().getFullYear();
  if (!ready || !window.supabase?.createClient) {
    $("welcome").textContent = "Your RIPPLE space is being prepared.";
    $("account-status").textContent = "Account services are not configured. Complete the setup guide before signing in.";
    return;
  }
  const client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  async function load() {
    const { data: { session }, error } = await client.auth.getSession();
    if (error || !session) { window.location.replace("./auth.html"); return; }
    const user = session.user, name = user.user_metadata?.display_name || user.email?.split("@")[0] || "Learner";
    $("welcome").textContent = "Welcome, " + name + ".";
    $("account-status").textContent = "You are signed in to RIPPLE by DIMA.";
    const { data: profile } = await client.from("profiles").select("display_name,created_at").eq("id", user.id).maybeSingle();
    $("profile-summary").textContent = (profile?.display_name || name) + " · " + user.email;
    $("dashboard-content").hidden = false;
  }
  $("signout").addEventListener("click", async () => {
    $("signout").disabled = true;
    const { error } = await client.auth.signOut();
    if (error) { $("app-alert").textContent = error.message; $("app-alert").className = "notice error"; $("app-alert").hidden = false; $("signout").disabled = false; return; }
    window.location.assign("./auth.html");
  });
  client.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT") window.location.assign("./auth.html"); });
  load().catch(() => { $("welcome").textContent = "We couldn't load your account."; $("account-status").textContent = "Please return to sign in and try again."; });
})();