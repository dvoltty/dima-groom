(()=>{"use strict";
const API="https://groom-auth-api.dvoltty.workers.dev";
const $=(s,r=document)=>r.querySelector(s);
const message=(form,text,ok=false)=>{const el=$(".form-feedback, .account-feedback",form);if(el){el.textContent=text;el.style.color=ok?"#167447":"#9a5b12";}};
async function call(path,data){const r=await fetch(API+path,{method:data?"POST":"GET",credentials:"include",headers:data?{"content-type":"application/json"}:{},body:data?JSON.stringify(data):undefined});let result={};try{result=await r.json()}catch{}if(!r.ok)throw new Error(result.error||"Unable to complete this request.");return result;}
function destination(role){return ({student:"student-dashboard.html",teacher:"teacher-dashboard.html",tutor:"tutor-dashboard.html",school:"school-dashboard.html"})[role]||"student-dashboard.html";}
document.querySelectorAll("form[id='account-form'],form[data-account-form]").forEach(form=>form.addEventListener("submit",async e=>{
 e.preventDefault();if(!form.reportValidity())return;
 const kind=form.dataset.accountForm||document.body.dataset.page;
 const button=$("button[type='submit']",form);if(button){button.disabled=true;button.dataset.originalText=button.textContent;button.textContent="Please wait…";}
 try{
  const fd=new FormData(form);let result;
  if(kind==="signup"||kind==="register"){
   result=await call("/api/register",{name:fd.get("name"),email:fd.get("email"),password:fd.get("password"),role:fd.get("role"),acceptTerms:!!(fd.get("agree")||form.querySelector('input[type="checkbox"]')?.checked)});
   form.reset();message(form,result.message||"Check your email to verify your account.",true);
  }else if(kind==="login"){
   result=await call("/api/login",{email:fd.get("email"),password:fd.get("password")});
   message(form,"Signed in. Opening your GROOM workspace…",true);
   location.assign("./"+destination(result.user?.role));
  }else if(kind==="recover"){
   result=await call("/api/forgot-password",{email:fd.get("email")});
   form.reset();message(form,result.message||"If an account exists, a recovery link has been sent.",true);
  }else if(kind==="forgot-password"){
   result=await call("/api/forgot-password",{email:fd.get("email")});
   form.reset();message(form,result.message||"If an account exists, a recovery link has been sent.",true);
  }
 }catch(err){message(form,err.message||"Please try again.");}
 finally{if(button){button.disabled=false;button.textContent=button.dataset.originalText||"Submit";}}
}));
const verify=$("#verify-email-form");
if(verify){const token=new URLSearchParams(location.search).get("token");const out=$("#auth-action-feedback");if(!token){out.textContent="This verification link is missing or invalid."; }else{call("/api/verify-email",{token}).then(x=>{out.textContent=x.message+" You can now sign in.";}).catch(e=>{out.textContent=e.message;});}}
const reset=$("#reset-password-form");
if(reset)reset.addEventListener("submit",async e=>{e.preventDefault();if(!reset.reportValidity())return;const token=new URLSearchParams(location.search).get("token"),password=reset.elements.password.value;const out=$("#auth-action-feedback");const btn=$("button[type='submit']",reset);btn.disabled=true;try{const x=await call("/api/reset-password",{token,password});out.textContent=x.message;reset.reset();}catch(err){out.textContent=err.message;}finally{btn.disabled=false;}});

const currentPage=location.pathname.split("/").pop();
const protectedRoles={"student-dashboard.html":"student","teacher-dashboard.html":"teacher","tutor-dashboard.html":"tutor","school-dashboard.html":"school"};
if(protectedRoles[currentPage]){
 call("/api/me").then(({user})=>{
  if(!user){location.replace("./login.html");return;}
  if(user.requested_role!==protectedRoles[currentPage]){location.replace("./"+destination(user.requested_role));return;}
  document.dispatchEvent(new CustomEvent("groom:authenticated",{detail:{user}}));
 }).catch(()=>location.replace("./login.html"));
}
if(currentPage==="admin-dashboard.html"){location.replace("./login.html");}
\ndocument.querySelectorAll("[data-signout]").forEach(btn=>btn.addEventListener("click",async()=>{try{await call("/api/logout",{});}finally{location.assign("./login.html");}}));
})();