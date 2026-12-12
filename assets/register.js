(()=>{"use strict";
const form=document.querySelector("#register-form");if(!form)return;
const fields=Array.from(form.querySelectorAll(".field-grid .form-field"));
fields.forEach(el=>{if(!el.querySelector('select[name="role"]'))el.hidden=true;});
const terms=form.querySelector(".terms-check");if(terms)terms.hidden=true;
const heading=document.querySelector("#register-title");if(heading)heading.textContent="Create your DIMA ONE account";
const intro=document.querySelector(".register-heading p");if(intro)intro.textContent="Choose your GROOM workspace, then create your one DIMA Network account securely with DIMA ONE.";
const eyebrow=document.querySelector(".form-eyebrow");if(eyebrow)eyebrow.textContent="ONE ACCOUNT FOR THE DIMA NETWORK";
const submit=form.querySelector("button[type=submit]");if(submit){submit.disabled=false;submit.querySelector("span")?.replaceChildren(document.createTextNode("Continue with DIMA ONE"));}
form.addEventListener("submit",e=>{e.preventDefault();const role=form.elements.role?.value;if(!role){const out=document.querySelector("#form-feedback");if(out)out.textContent="Please choose your GROOM workspace.";return}window.DIMA_GROOM_SSO.start("signup",role)});
})();