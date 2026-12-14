(()=>{"use strict";
const API="https://groom-auth-api.dvoltty.workers.dev";
const routes={student:"student-dashboard.html",teacher:"teacher-dashboard.html",tutor:"tutor-dashboard.html",school:"school-dashboard.html"};
const $=(s,r=document)=>r.querySelector(s);
const clean=s=>String(s||"").trim();
async function request(path,method="GET",data){
 const response=await fetch(API+path,{method,credentials:"include",cache:"no-store",headers:data?{"Content-Type":"application/json"}:{},body:data?JSON.stringify(data):undefined});
 const result=await response.json().catch(()=>({error:"The server returned an unreadable response."}));
 if(!response.ok)throw new Error(result.error||"GROOM could not complete that request.");
 return result;
}
function message(form,text,ok=false){
 const out=$("#form-feedback",form)||$(".account-feedback",form)||$("#auth-action-feedback");
 if(out){out.textContent=text;out.dataset.state=ok?"success":"error";}
}
function destination(role){return "./"+(routes[role]||routes.student);}
function addSignupFields(form){
 if(!form.elements.username){
  const label=document.createElement("label");label.innerHTML='Username <input name="username" autocomplete="username" required minlength="3" maxlength="24" pattern="[a-zA-Z0-9][a-zA-Z0-9._]{2,23}" placeholder="e.g. ada_student"><small>3–24 characters; letters, numbers, dots and underscores.</small>';
  const grid=$(".account-form-grid",form)||$(".field-grid",form);
  const email=form.elements.email?.closest("label");
  if(grid&&email)grid.insertBefore(label,email);else form.insertBefore(label,form.querySelector("button"));
 }
 if(!form.elements.phone){
  const label=document.createElement("label");label.innerHTML='Phone number <span class="copy">(optional)</span><input name="phone" type="tel" autocomplete="tel" placeholder="+234...">';
  const grid=$(".account-form-grid",form)||$(".field-grid",form);
  if(grid)grid.append(label);else form.insertBefore(label,form.querySelector("button"));
 }
}
function bindForm(form){
 if(form.dataset.groomBound==="yes")return;
 form.dataset.groomBound="yes";
 const kind=form.dataset.accountForm||(form.id==="register-form"?"signup":form.id==="reset-password-form"?"reset":form.id==="account-form"?(document.body.dataset.page==="forgot-password"?"recover":"login"):"");
 if(kind==="signup")addSignupFields(form);
 form.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=form.querySelector('button[type="submit"]');if(button){button.disabled=true;button.dataset.oldText=button.textContent;button.textContent="Please wait…";}
  try{
   const f=new FormData(form),email=clean(f.get("email")).toLowerCase();
   if(kind==="signup"){
    const data={name:clean(f.get("name")),username:clean(f.get("username")).toLowerCase(),phone:clean(f.get("phone")),email,password:String(f.get("password")||""),role:clean(f.get("role")),acceptTerms:!!(f.get("agree")||f.get("acceptTerms"))};
    if(!data.acceptTerms)throw new Error("Please accept the Terms and Community Guidelines.");
    const result=await request("/api/register","POST",data);
    message(form,(result.message||"Account created.")+" Open your email and verify your address before signing in.",true);
    form.reset();
   }else if(kind==="login"){
    const result=await request("/api/login","POST",{email,password:String(f.get("password")||"")});
    message(form,"Signed in successfully. Opening your GROOM workspace…",true);
    location.replace(destination(result.user?.requested_role||result.user?.role));
   }else if(kind==="recover"){
    const result=await request("/api/forgot-password","POST",{email});
    message(form,result.message||"If an account exists, a recovery link has been sent.",true);
   }else if(kind==="reset"){
    const token=new URLSearchParams(location.search).get("token")||"";
    const result=await request("/api/reset-password","POST",{token,password:String(f.get("password")||"")});
    message(form,result.message||"Password updated. Please sign in.",true);
   }
  }catch(error){message(form,error.message||"Something went wrong. Please try again.");}
  finally{if(button){button.disabled=false;button.textContent=button.dataset.oldText||"Continue";}}
 });
}
async function checkRegistrationStatus(){
 const forms=[...document.querySelectorAll('form[data-account-form="signup"],#register-form')];
 if(!forms.length)return;
 try{
  const status=await request("/api/status");
  if(status.registrationAvailable)return;
  forms.forEach(form=>{const button=form.querySelector('button[type="submit"]');if(button)button.disabled=true;message(form,"New account registration is temporarily paused while secure email verification is configured. Please try again later.");});
 }catch{}
}
async function protectDashboard(){
 const page=location.pathname.split("/").pop();
 if(!Object.values(routes).includes(page))return;
 const token=await request("/api/me");
 const user=token.user||{};
 if(!user.id)throw new Error("Please sign in to open your GROOM workspace.");
 const role=user.requested_role||user.role||"student";
 if(routes[role]&&routes[role]!==page){location.replace(destination(role));return;}
 document.dispatchEvent(new CustomEvent("groom:authenticated",{detail:{user,role}}));
}
async function verifyEmail(){
 if(!location.pathname.endsWith("/verify-email.html"))return;
 const token=new URLSearchParams(location.search).get("token");
 if(!token){const out=$("#auth-action-feedback");if(out)out.textContent="This verification link is missing or invalid.";return;}
 try{const r=await request("/api/verify-email","POST",{token});const out=$("#auth-action-feedback");if(out)out.textContent=r.message||"Email verified. You can now sign in.";}
 catch(e){const out=$("#auth-action-feedback");if(out)out.textContent=e.message;}
}
async function logout(){
 try{await request("/api/logout","POST",{});}catch{}
 localStorage.removeItem("dima_one_session");sessionStorage.removeItem("dima_one_session");
 location.replace("./login.html");
}
function init(){
 document.querySelectorAll("form[data-account-form],#account-form,#register-form,#reset-password-form").forEach(bindForm);
 checkRegistrationStatus();
 verifyEmail();
 protectDashboard().catch(()=>location.replace("./login.html?next="+encodeURIComponent(location.pathname.split("/").pop())));
 document.querySelectorAll("[data-groom-logout]").forEach(b=>b.addEventListener("click",logout));
}
window.GROOM_AUTH={api:request,logout,getUser:async()=>{const r=await request("/api/me");return r.user;}};
document.addEventListener("DOMContentLoaded",init);
})();