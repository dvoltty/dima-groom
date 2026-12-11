(() => {
  "use strict";
  const cfg=window.RIPPLE_CONFIG||{},$=id=>document.getElementById(id);
  const form=$("auth-form"),message=$("auth-message"),submit=$("submit-button"),warning=$("config-warning");
  let mode="login",stage="credentials",otpType="signup",captchaToken="",widgetId=null,supabaseClient=null;
  const configured=()=>cfg.supabaseUrl&&cfg.supabaseAnonKey&&cfg.turnstileSiteKey&&!/YOUR_|example\.com/.test(cfg.supabaseUrl+cfg.supabaseAnonKey+cfg.turnstileSiteKey);
  const setMessage=(text,kind="")=>{message.textContent=text;message.className="notice "+kind;message.hidden=!text;};
  const resetCaptcha=()=>{captchaToken="";if(window.turnstile&&widgetId!==null)window.turnstile.reset(widgetId);};
  const setBusy=(busy,label)=>{submit.disabled=busy;submit.textContent=busy?"Please wait…":label;};
  const labels=()=>stage==="otp"?"Verify email":mode==="signup"?"Create account":mode==="email-code"?"Send sign-in code":mode==="reset"?"Send reset email":"Sign in";
  function updateMode(next){
    mode=next;stage="credentials";resetCaptcha();setMessage("");
    $("name-fields").hidden=mode!=="signup";
    $("password-label").hidden=mode==="reset"||mode==="email-code";
    $("password").required=mode!=="reset"&&mode!=="email-code";
    $("otp-field").hidden=true;$("otp").required=false;
    $("forgot-button").hidden=mode!=="login";$("email-code-button").hidden=mode!=="login";
    $("turnstile-wrap").hidden=false;
    $("login-tab").classList.toggle("active",mode==="login"||mode==="email-code");
    $("signup-tab").classList.toggle("active",mode==="signup");
    $("login-tab").setAttribute("aria-selected",String(mode==="login"||mode==="email-code"));
    $("signup-tab").setAttribute("aria-selected",String(mode==="signup"));
    setBusy(false,labels());
  }
  async function loadTurnstile(){
    if(!configured()){warning.hidden=false;$("turnstile-wrap").hidden=true;return;}
    warning.hidden=true;if(window.turnstile)return renderTurnstile();
    const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async=true;script.defer=true;script.onload=renderTurnstile;
    script.onerror=()=>setMessage("Human verification could not load. Check your connection and try again.","error");
    document.head.appendChild(script);
  }
  function renderTurnstile(){
    if(!window.turnstile||widgetId!==null)return;
    widgetId=window.turnstile.render("#turnstile-widget",{sitekey:cfg.turnstileSiteKey,theme:"auto",action:"ripple_account",
      callback:token=>{captchaToken=token;},"expired-callback":()=>{captchaToken="";},
      "error-callback":()=>{captchaToken="";setMessage("Human verification failed. Please try again.","error");}});
  }
  function getCaptcha(){if(!captchaToken)throw new Error("Complete the human verification check first.");return captchaToken;}
  function getClient(){
    if(!configured())throw new Error("RIPPLE account services have not been configured yet.");
    if(!supabaseClient){if(!window.supabase?.createClient)throw new Error("The account library did not load. Refresh and try again.");
      supabaseClient=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});}
    return supabaseClient;
  }
  form.addEventListener("submit",async event=>{
    event.preventDefault();setMessage("");if(stage==="otp")return verifyEmailCode();
    try{
      const client=getClient(),email=$("email").value.trim().toLowerCase();if(!email)throw new Error("Enter your email address.");
      const captcha=getCaptcha();setBusy(true,labels());
      if(mode==="signup"){
        const fullName=$("full-name").value.trim(),password=$("password").value;
        if(fullName.length<2)throw new Error("Enter your full name.");if(password.length<8)throw new Error("Use a password with at least 8 characters.");
        const {error}=await client.auth.signUp({email,password,options:{captchaToken:captcha,data:{display_name:fullName,requested_account_type:$("account-type").value}}});
        if(error)throw error;
        otpType="signup";stage="otp";$("otp-field").hidden=false;$("otp").required=true;$("password-label").hidden=true;$("password").required=false;
        $("name-fields").hidden=true;$("turnstile-wrap").hidden=true;$("forgot-button").hidden=true;$("email-code-button").hidden=true;
        setMessage("We sent a six-digit verification code to "+email+". Enter it below to verify your email and activate your account.","success");
        setBusy(false,labels());return;
      }
      if(mode==="email-code"){
        const {error}=await client.auth.signInWithOtp({email,options:{captchaToken:captcha,shouldCreateUser:false}});
        if(error)throw error;
        otpType="email";stage="otp";$("otp-field").hidden=false;$("otp").required=true;$("password-label").hidden=true;$("password").required=false;
        $("turnstile-wrap").hidden=true;$("forgot-button").hidden=true;$("email-code-button").hidden=true;
        setMessage("A six-digit sign-in code has been sent to "+email+". Enter it below to access your account.","success");
        setBusy(false,labels());return;
      }
      if(mode==="reset"){
        const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:cfg.appUrl?cfg.appUrl.replace(/\/$/,"")+"/reset-password.html":undefined,captchaToken:captcha});
        if(error)throw error;setMessage("If an account exists for that address, a password-reset email has been sent.","success");
      }else{
        const {error}=await client.auth.signInWithPassword({email,password:$("password").value,options:{captchaToken:captcha}});
        if(error)throw error;window.location.assign("./app.html");return;
      }
    }catch(error){setMessage(error.message||"Unable to complete that request.","error");}
    finally{resetCaptcha();setBusy(false,labels());}
  });
  async function verifyEmailCode(){
    try{
      const client=getClient(),email=$("email").value.trim().toLowerCase(),token=$("otp").value.trim();
      if(!/^\d{6}$/.test(token))throw new Error("Enter the six-digit code from your email.");
      setBusy(true,labels());const {error}=await client.auth.verifyOtp({email,token,type:otpType});if(error)throw error;
      setMessage("Your email is verified. Your RIPPLE account is ready.","success");window.location.assign("./app.html");
    }catch(error){setMessage(error.message||"We could not verify that code.","error");}
    finally{setBusy(false,labels());}
  }
  $("login-tab").addEventListener("click",()=>updateMode("login"));
  $("signup-tab").addEventListener("click",()=>updateMode("signup"));
  $("email-code-button").addEventListener("click",()=>{updateMode("email-code");setMessage("Enter your email and complete human verification to receive a one-time sign-in code.");});
  $("forgot-button").addEventListener("click",()=>{updateMode("reset");setMessage("Enter your email address and complete human verification to request a password reset.");});
  $("year").textContent=new Date().getFullYear();
  const initialMode=new URLSearchParams(window.location.search).get("mode");
  updateMode(initialMode==="signup"?"signup":"login");loadTurnstile();
})();