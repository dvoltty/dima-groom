(()=>{"use strict";
const API="https://dima-one-auth.dvoltty.workers.dev",CLIENT="dima-groom-web",REDIRECT="https://dvoltty.github.io/dima-groom/";
const enc=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
const random=()=>enc(crypto.getRandomValues(new Uint8Array(32)));
async function challenge(v){return enc(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v)))}
async function start(screen,role){
 sessionStorage.setItem("groom_pending_role",role||"student");
 const verifier=random(),state=random()+random().slice(0,12);
 sessionStorage.setItem("groom_pkce_verifier",verifier);sessionStorage.setItem("groom_oauth_state",state);
 const q=new URLSearchParams({client_id:CLIENT,redirect_uri:REDIRECT,state,code_challenge:await challenge(verifier),code_challenge_method:"S256",screen});
 location.assign("https://dvoltty.github.io/dimaone/?"+q.toString());
}
async function api(path,token){const r=await fetch(API+path,{headers:{"Authorization":"Bearer "+token},cache:"no-store"});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"DIMA ONE session check failed.");return d}
async function callback(){
 const p=new URLSearchParams(location.search),code=p.get("code");if(!code)return;
 const state=p.get("state"),expected=sessionStorage.getItem("groom_oauth_state"),verifier=sessionStorage.getItem("groom_pkce_verifier");
 history.replaceState(null,"",location.pathname+location.hash);
 if(!state||!expected||state!==expected||!verifier){alert("Your secure DIMA ONE sign-in could not be verified. Please try again.");return}
 try{
  const r=await fetch(API+"/oauth/token",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({client_id:CLIENT,redirect_uri:REDIRECT,code,code_verifier:verifier,rememberMe:!!localStorage.getItem("dima_one_session")})});
  const d=await r.json().catch(()=>({}));if(!r.ok||!d.access_token)throw Error(d.error||"DIMA ONE could not complete sign-in.");
  (localStorage.getItem("dima_one_session")?localStorage:sessionStorage).setItem("dima_one_session",d.access_token);sessionStorage.removeItem("groom_pkce_verifier");sessionStorage.removeItem("groom_oauth_state");
  await api("/api/me",d.access_token);
  const role=sessionStorage.getItem("groom_pending_role")||"student";
  location.replace("./"+({student:"student-dashboard.html",teacher:"teacher-dashboard.html",tutor:"tutor-dashboard.html",school:"school-dashboard.html"}[role]||"student-dashboard.html"));
 }catch(e){alert(e.message+" Please return to DIMA ONE and sign in again.");}
}
function destination(role){return ({student:"student-dashboard.html",teacher:"teacher-dashboard.html",tutor:"tutor-dashboard.html",school:"school-dashboard.html"})[role]||"student-dashboard.html"}
async function protect(){
 const page=location.pathname.split("/").pop(),roles={"student-dashboard.html":"student","teacher-dashboard.html":"teacher","tutor-dashboard.html":"tutor","school-dashboard.html":"school"};
 if(!roles[page]&&page!=="admin-dashboard.html")return;
 const token=localStorage.getItem("dima_one_session")||sessionStorage.getItem("dima_one_session");if(!token){location.replace("./login.html");return}
 try{const {user}=await api("/api/me",token);if(!user)throw Error("Session unavailable");
  const role=sessionStorage.getItem("groom_pending_role")||"student";
  if(roles[page]&&roles[page]!==role){location.replace("./"+destination(role));return}
  document.dispatchEvent(new CustomEvent("groom:authenticated",{detail:{user,role}}));
 }catch{localStorage.removeItem("dima_one_session");sessionStorage.removeItem("dima_one_session");location.replace("./login.html")}
}
function setupHome(){
 document.querySelectorAll("form[data-account-form]").forEach(form=>{
  const kind=form.dataset.accountForm;
  if(kind==="signup"){form.querySelectorAll(".account-form-grid label").forEach(el=>{if(!el.querySelector("select[name=role]"))el.hidden=true});form.querySelector(".account-check")?.setAttribute("hidden","");}
  if(kind==="recover"){form.addEventListener("submit",e=>{e.preventDefault();const out=form.querySelector(".account-feedback");if(out)out.textContent="Password recovery is handled by DIMA ONE. Use the DIMA ONE recovery option when it becomes available.";});return}
  if(kind==="login"){
   form.querySelectorAll("label").forEach(el=>el.hidden=true);
   const label=document.createElement("label");label.textContent="Your GROOM workspace";
   const select=document.createElement("select");select.name="groomRole";select.innerHTML='<option value="student">Student</option><option value="teacher">Teacher / Educator</option><option value="tutor">Tutor</option><option value="school">School / Institution</option>';label.append(select);form.insertBefore(label,form.querySelector("button[type=submit]"));
  }
  form.addEventListener("submit",e=>{e.preventDefault();const role=kind==="signup"?form.elements.role?.value:form.elements.groomRole?.value;if(!role){const out=form.querySelector(".account-feedback");if(out)out.textContent="Please choose your GROOM workspace.";return}start(kind==="signup"?"signup":"login",role)});
 });
}
function setupLogin(){
 const page=location.pathname.split("/").pop();if(page!=="login.html")return;
 const form=document.querySelector("#account-form");if(!form)return;
 form.innerHTML='<label>Your GROOM workspace<select name="role" required><option value="student">Student</option><option value="teacher">Teacher / Educator</option><option value="tutor">Tutor</option><option value="school">School / Institution</option></select></label><button class="btn btn-primary" type="submit">Continue with DIMA ONE</button><p class="form-feedback" role="status">Use your existing DIMA ONE account. You will return here after sign-in.</p>';
 form.addEventListener("submit",e=>{e.preventDefault();start("login",form.elements.role.value)});
}
document.addEventListener("DOMContentLoaded",()=>{callback();setupHome();setupLogin();protect()});
window.DIMA_GROOM_SSO={start};
})();