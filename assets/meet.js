(()=>{"use strict";
const $=s=>document.querySelector(s);
const roomBox=$("#meet-room"),frame=$("#meet-frame"),feedback=$("#meet-feedback");
let api=null,currentRoom="";
const setMessage=s=>{if(feedback)feedback.textContent=s;};
function code(){const bytes=crypto.getRandomValues(new Uint8Array(16));return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();}
function cleanRoom(s){return String(s||"").toUpperCase().replace(/[^A-Z0-9-]/g,"").slice(0,48);}
function inviteUrl(room){const u=new URL(location.href);u.search="";u.hash="";u.searchParams.set("room",room);return u.toString();}
async function launch(room){
 if(!window.GROOM_AUTH){setMessage("The secure account service is still loading. Please try again.");return;}
 let user;try{user=await window.GROOM_AUTH.getUser();}catch{sessionStorage.setItem("groom_return_to",location.pathname+location.search);location.href="./login.html";return;}
 currentRoom=cleanRoom(room);if(!currentRoom){setMessage("Enter a valid meeting code.");return;}
 if(api){api.dispose();api=null;}
 $("#meet-lobby").hidden=true;roomBox.classList.add("active");$("#meet-room-code").textContent=currentRoom;
 const url=inviteUrl(currentRoom);$("#copy-invite").onclick=async()=>{try{await navigator.clipboard.writeText(url);setMessage("Meeting invitation copied.");}catch{setMessage(url);}};
 setMessage("Connecting to the meeting…");
 if(!window.JitsiMeetExternalAPI){setMessage("The meeting service could not load. Check your connection and try again.");return;}
 api=new JitsiMeetExternalAPI("meet.jit.si",{roomName:"DIMA_GROOM_"+currentRoom,parentNode:frame,userInfo:{displayName:user.full_name||user.name||user.fullName||user.email||"GROOM member",email:user.email||undefined},configOverwrite:{prejoinPageEnabled:true,enableWelcomePage:false,startWithAudioMuted:true,startWithVideoMuted:true,disableDeepLinking:true,enableClosePage:false,toolbarButtons:["microphone","camera","desktop","chat","participants-pane","raisehand","tileview","fullscreen","hangup","settings","videoquality"]},interfaceConfigOverwrite:{APP_NAME:"GROOM Meet",MOBILE_APP_PROMO:false,SHOW_JITSI_WATERMARK:false,SHOW_WATERMARK_FOR_GUESTS:false,TOOLBAR_BUTTONS:["microphone","camera","desktop","chat","participants-pane","raisehand","tileview","fullscreen","hangup","settings","videoquality"]}});
 api.addEventListener("videoConferenceJoined",()=>setMessage("You are connected. Share the invitation with people you want to join."));
 api.addEventListener("videoConferenceLeft",()=>{setMessage("You left the meeting.");});
}
$("#create-meeting")?.addEventListener("click",()=>launch(code()));
$("#join-meeting-form")?.addEventListener("submit",e=>{e.preventDefault();launch(cleanRoom($("#meeting-code").value));});
$("#end-meeting")?.addEventListener("click",()=>{if(api){api.dispose();api=null;}roomBox.classList.remove("active");$("#meet-lobby").hidden=false;frame.innerHTML="";setMessage("Meeting ended.");});
const params=new URLSearchParams(location.search),incoming=params.get("room");if(incoming){$("#meeting-code").value=cleanRoom(incoming);launch(cleanRoom(incoming));}
})();