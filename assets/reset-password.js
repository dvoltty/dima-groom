(() => {
  "use strict";
  const cfg=window.RIPPLE_CONFIG||{},$=id=>document.getElementById(id),form=$("reset-form"),message=$("reset-message"),button=$("reset-submit");
  $("year").textContent=new Date().getFullYear();
  if(!cfg.supabaseUrl||!cfg.supabaseAnonKey||/YOUR_/.test(cfg.supabaseUrl+cfg.supabaseAnonKey)){message.textContent="Account services are not configured yet.";message.className="notice warning";message.hidden=false;button.disabled=true;return;}
  const client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  form.addEventListener("submit",async event=>{
    event.preventDefault();message.hidden=true;
    const password=$("new-password").value,confirm=$("confirm-password").value;
    if(password.length<8){message.textContent="Use at least 8 characters.";message.className="notice error";message.hidden=false;return;}
    if(password!==confirm){message.textContent="The passwords do not match.";message.className="notice error";message.hidden=false;return;}
    button.disabled=true;button.textContent="Updating…";
    try{
      const {data:{session},error:sessionError}=await client.auth.getSession();
      if(sessionError||!session)throw new Error("This password-reset link is invalid or has expired. Request a new reset email.");
      const {error}=await client.auth.updateUser({password});if(error)throw error;
      await client.auth.signOut();
      message.textContent="Your password has been updated. You can now sign in with your new password.";
      message.className="notice success";message.hidden=false;form.hidden=true;
    }catch(error){message.textContent=error.message||"Unable to update your password.";message.className="notice error";message.hidden=false;}
    finally{button.disabled=false;button.textContent="Update password";}
  });
})();