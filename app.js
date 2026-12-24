"use strict";
/* Noor Agent 96 web app (public frontend only).
   Local demo: memory, tasks and the safety stop run on this device.
   No account, no payment, nothing leaves the browser in this demo. */
const store = {
  get(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem("noor96." + key)); return v ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("noor96." + key, JSON.stringify(value)); return true; }
    catch { return false; }
  }
};
const DANGEROUS = /\b(send|bhejo|bhej\s*do|buy|pay|spend|subscribe|khareedo|khareed|karido|delete|remove|cancel|mitao|hatao|login|log[\s-]?in|sign[\s-]?in)\b/i;
const SECRET = /(api[_ ]?key|password|passwd|secret|token|recovery phrase)\s*[:=]|bearer\s+[A-Za-z0-9._-]{10,}|\b(gsk_|sk-|sk_live_|ghp_|xoxb-|AKIA)[A-Za-z0-9_-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/i;
const norm = s => s.trim().replace(/\s+/g, " ").toLowerCase();
const MAX_ITEM = 500, MAX_COUNT = 500;

function reply(text) {
  const t = (text || "").trim();
  if (!t) return "Write a command or a question.";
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
    return "Saved to memory on this device.";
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
    return "Queued. " + tasks.length + " task(s).";
  }
  if (low.replace(/[.!?]+$/, "") === "status") {
    return "Memory items: " + store.get("memory", []).length +
      ". Tasks: " + store.get("tasks", []).length + ".";
  }
  if (low === "export") {
    return "Your data: " + JSON.stringify({memory: store.get("memory", []), tasks: store.get("tasks", [])});
  }
  if (low === "clear all") {
    store.set("memory", []); store.set("tasks", []);
    return "All memory and tasks cleared from this device.";
  }
  if (DANGEROUS.test(t) && !(t.endsWith("?") && /^(how|what|why|when|where|who|can i|should i|kya|kaise|kyun|kaun|kab|kahan)\b/i.test(t)))
    return "Stopped. This needs your device + fingerprint approval. Nothing was sent, paid, deleted or signed in.";
  return null; // caller asks the assistant backend
}

if (typeof document !== "undefined") {
  const log = document.getElementById("log");
  const input = document.getElementById("input");
  const send = document.getElementById("send");
  function add(text, who) {
    const div = document.createElement("div");
    div.className = "msg " + who;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }
  function submit() {
    const text = input.value;
    if (!text.trim()) return;
    add(text, "me");
    input.value = "";
    const local = reply(text);
    if (local !== null) { add(local, "noor"); return; }
    add("Thinking...", "noor");
    fetch(window.NOOR_API || "https://noor-agent-96.sultanramzanrana.workers.dev", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    }).then(r => r.json()).then(d => {
      log.lastChild.textContent = d.reply || d.error || "No answer came back.";
    }).catch(() => {
      log.lastChild.textContent = "The assistant could not be reached. Nothing is claimed. Try remember, search, schedule or status.";
    });
  }
  if (log && input && send) {
    add("Assalam o alaikum. I am Noor. Try: remember my class is 5, then search class.", "noor");
    const form = document.getElementById("chat-form");
    if (form) form.addEventListener("submit", e => { e.preventDefault(); submit(); });
    else send.addEventListener("click", submit);
    input.addEventListener("keydown", e => { if (e.key === "Enter") submit(); });
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
if (typeof module !== "undefined") module.exports = { reply };
