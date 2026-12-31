"use strict";
/* Noor Agent 96: private local commands are session-only; online chat requires consent and a scoped grant. */
const memory = Object.create(null);
const store = {get(key, fallback) { return memory[key] ?? fallback; }, set(key, value) { memory[key] = value; return true; }};
const DANGEROUS = /\b(send|bhejo|bhej\s*do|buy|pay|spend|subscribe|khareedo|khareed|karido|delete|remove|cancel|mitao|hatao|login|log[\s-]?in|sign[\s-]?in)\b/i;
const SECRET = /(api[_ ]?key|password|passwd|secret|token|recovery phrase)\s*(is\s+\S+|[:=])|bearer\s+[A-Za-z0-9._-]{10,}|\b(gsk_|sk-|sk_live_|ghp_|xoxb-|AKIA)[A-Za-z0-9_-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/i;
const norm = s => s.trim().replace(/\s+/g, " ").toLowerCase();
const MAX_ITEM = 500, MAX_COUNT = 500;

function reply(text) {
  const t = (text || "").trim();
  if (!t) return "Write a command or a question.";
  if (SECRET.test(t)) return "Refused. Do not include secrets.";
  const low = t.toLowerCase();
  if (low === "remember" || low.startsWith("remember ")) {
    const item = t.slice(9).trim();
    if (!item) return "Nothing to remember.";
    if (SECRET.test(item)) return "Refused. Secrets are never stored.";
    if (item.length > MAX_ITEM) return "Too long to save. Keep it under 500 characters.";
    const items = store.get("memory", []);
    if (items.length >= MAX_COUNT) return "Memory is full on this device.";
    if (items.some(i => norm(i) === norm(item))) return "Already in memory.";
    items.push(item);
    if (!store.set("memory", items)) return "Could not save on this device. Storage may be full or blocked.";
    return "Saved for this tab session.";
  }
  if (low === "search" || low.startsWith("search ")) {
    const q = t.slice(7).trim().toLowerCase();
    if (!q) return "Write what to search for.";
    const hits = store.get("memory", []).filter(i => i.toLowerCase().includes(q));
    return hits.length ? "Found: " + hits.join(" | ") : "Nothing found in memory.";
  }
  if (low === "schedule" || low.startsWith("schedule ")) {
    const task = t.slice(9).trim();
    if (!task) return "Nothing to schedule.";
    if (SECRET.test(task)) return "Refused. Secrets are never stored.";
    if (task.length > MAX_ITEM) return "Too long to save. Keep it under 500 characters.";
    const tasks = store.get("tasks", []);
    if (tasks.length >= MAX_COUNT) return "Task list is full on this device.";
    if (tasks.some(x => norm(x) === norm(task)))
      return "Already queued. " + tasks.length + " task(s).";
    tasks.push(task);
    if (!store.set("tasks", tasks)) return "Could not save on this device. Storage may be full or blocked.";
    return "Queued locally (no automatic execution). " + tasks.length + " task(s).";
  }
  if (low.replace(/[.!?]+$/, "") === "status") {
    return "Memory items: " + store.get("memory", []).length +
      ". Tasks: " + store.get("tasks", []).length + ".";
  }
  if (low === "export") {
    return "Your data: " + JSON.stringify({memory: store.get("memory", []), tasks: store.get("tasks", [])});
  }
  if (low === "clear all") return "Type clear all confirm to clear this tab’s memory and tasks.";
  if (low === "clear all confirm") {
    store.set("memory", []); store.set("tasks", []);
    return "All current-session memory and tasks cleared."
  }
  if (DANGEROUS.test(t) && !(t.endsWith("?") && /^(how|what|why|when|where|who|can i|should i|kya|kaise|kyun|kaun|kab|kahan)\b/i.test(t)))
    return "Stopped. This needs your device + fingerprint approval. Nothing was sent, paid, deleted or signed in.";
  return null; // caller asks the assistant backend
}


const MSR_ORIGIN="https://msr4096.com", NOOR_ORIGIN="https://noor.msr4096.com";
const API="https://noor-agent-96.sultanramzanrana.workers.dev";
function validGrant(event,popup,state,now=Date.now()){
  const d=event.data;
  return !!popup && event.source===popup && event.origin===MSR_ORIGIN &&
    d?.type==="msr:noor-grant" && d.state===state &&
    /^noor_[A-Za-z0-9_-]{43}$/.test(d.token) && Number.isFinite(d.expiresAt) &&
    d.expiresAt>now && d.expiresAt<=now+305000;
}
if (typeof document !== "undefined") {
  const log=document.getElementById("log"),input=document.getElementById("input"),send=document.getElementById("send");
  const connect=document.getElementById("msr-connect"),signout=document.getElementById("msr-signout"),status=document.getElementById("msr-status"),consent=document.getElementById("online-consent");
  let popup=null,state="",grant=null,expires=0,expiryTimer=null,popupTimer=null,requestController=null;
  function setStatus(value){status.textContent=value;}
  function resetGrant(){grant=null;expires=0;clearTimeout(expiryTimer);expiryTimer=null;signout.disabled=true;connect.disabled=location.origin!==NOOR_ORIGIN;consent.checked=false;}
  function cancelPopup(){clearTimeout(popupTimer);popupTimer=null;if(popup&&!popup.closed)popup.close();popup=null;state="";}
  function add(text,who){const div=document.createElement("div");div.className="msg "+who;div.textContent=text;log.appendChild(div);log.scrollTop=log.scrollHeight;return div;}
  if(log && input && send && connect && signout && status && consent){
    resetGrant();
    if(location.origin!==NOOR_ORIGIN)setStatus("Local demo only. Online sign-in is available on noor.msr4096.com.");
    connect.addEventListener("click",()=>{
      if(location.origin!==NOOR_ORIGIN)return;
      cancelPopup();resetGrant();
      state=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
      popup=window.open(MSR_ORIGIN+"/noor-connect.html?state="+encodeURIComponent(state),"noor-msr-"+state,"popup,width=480,height=680");
      if(!popup){cancelPopup();setStatus("Allow the MSR sign-in window and try again.");return;}
      const started=Date.now(); connect.disabled=true;setStatus("Verify on your registered MSR device.");
      const poll=()=>{if(!popup)return;if(popup.closed||Date.now()-started>180000){cancelPopup();resetGrant();setStatus("Sign-in cancelled or expired. Try again.");return;}popupTimer=setTimeout(poll,1000)};
      popupTimer=setTimeout(poll,1000);
    });
    window.addEventListener("message",event=>{
      if(!popup || event.source!==popup || event.origin!==MSR_ORIGIN || event.data?.state!==state)return;
      if(event.data.type==="msr:noor-ready"){popup.postMessage({type:"noor:ready",state},MSR_ORIGIN);return;}
      if(!validGrant(event,popup,state))return;
      grant=event.data.token;expires=event.data.expiresAt;cancelPopup();signout.disabled=false;
      setStatus("MSR verified — online access expires in five minutes.");connect.disabled=true;
      expiryTimer=setTimeout(()=>{resetGrant();setStatus("Online access expired. Connect again.");},Math.max(0,expires-Date.now()));
    });
    signout.addEventListener("click",async()=>{
      const token=grant;resetGrant();cancelPopup();if(requestController)requestController.abort();
      store.set("memory",[]);store.set("tasks",[]);log.replaceChildren();
      setStatus("Local session cleared.");
      if(token){try{const r=await fetch(API+"/logout",{method:"POST",headers:{Authorization:"Bearer "+token},credentials:"omit",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error();setStatus("Signed out.");}catch{setStatus("Local session cleared; remote revocation not confirmed. Grant expires automatically.");}}
    });
    async function submit(){
      const text=input.value.trim();if(!text||send.disabled)return;input.value="";
      if(SECRET.test(text)){add("Refused. Do not enter credentials or secrets.","noor");return;}
      add(text,"me");
      const local=reply(text);
      if(local!==null){add(local,"noor");return;}
      if(!grant||expires<=Date.now()){resetGrant();add("Connect with MSR to ask online questions.","noor");return;}
      if(!consent.checked){add("Tick the consent box to send this question to Google Gemini, then submit again.","noor");return;}
      consent.checked=false;
      const result=add("Thinking…","noor");send.disabled=true;
      requestController=new AbortController();
      const timeout=setTimeout(()=>requestController?.abort(),20000);
      try {
        const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+grant},body:JSON.stringify({text,consent:true}),credentials:"omit",cache:"no-store",redirect:"error",signal:requestController.signal});
        const data=await r.json();
        if(r.status===401){resetGrant();setStatus("MSR access needs to be verified again.");}
        result.textContent=data.reply||data.error||"No answer came back.";
      }catch{result.textContent="The assistant could not be reached. No action was taken.";}
      finally{clearTimeout(timeout);requestController=null;send.disabled=false;}
    }
    add("Assalam o alaikum. Local commands work in this tab. Connect with MSR for online questions.","noor");
    document.getElementById("chat-form").addEventListener("submit",e=>{e.preventDefault();submit();});
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
}
if(typeof module!=="undefined")module.exports={reply,validGrant};
