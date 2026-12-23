"use strict";
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
let pass = 0;
function ok(cond, name) { if (!cond) throw new Error("FAIL " + name); pass++; console.log("PASS", name); }

const pages = ["index.html", "features.html", "app.html", "setup.html", "privacy.html"];
for (const p of pages) {
  const html = fs.readFileSync(path.join(root, p), "utf8");
  ok(html.includes('href="theme.css"'), p + " one theme");
  ok((html.match(/class="nav"/g) || []).length === 1, p + " one navbar");
  ok((html.match(/class="footer"/g) || []).length === 1, p + " one footer");
  ok(!/style=/.test(html), p + " no inline style");
  ok(!/<style/.test(html), p + " no style block");
  for (const link of pages) ok(html.includes('href="' + link + '"'), p + " links " + link);
}
const mem = {};
global.localStorage = {
  getItem: k => (k in mem ? mem[k] : null),
  setItem: (k, v) => { mem[k] = v; }
};
const { reply } = require(path.join(root, "app.js"));
ok(reply("remember my class is 5").includes("Saved"), "remember");
ok(reply("remember my class is 5").includes("Already"), "duplicate refused");
ok(reply("search class").includes("class is 5"), "search");
ok(reply("remember api_key: abcdef123456").includes("Refused"), "secret refused");
ok(reply("schedule daily report").includes("Queued"), "schedule");
ok(reply("status").includes("Memory items: 1"), "status");
ok(reply("send money to Ali").includes("Stopped"), "dangerous stops");
ok(reply("ye message bhejo").includes("Stopped"), "roman urdu stops");
ok(reply("how do I delete a file?").includes("not connected"), "question not blocked");
ok(reply("").includes("Write"), "empty");
console.log(pass + "/" + pass + " pass");
// DeepSeek code-check findings
ok(reply("schedule sk-abc1234567890").includes("Refused"), "secret in schedule refused");
ok(reply("remember Bearer abcdef123456").includes("Refused"), "bearer refused");
ok(reply("search ").includes("Write what"), "empty search");
ok(reply("schedule ").includes("Nothing"), "empty schedule");
ok(reply("delete karo").includes("Stopped"), "delete karo stops");
ok(reply("log in please").includes("Stopped"), "log in stops");
ok(reply("export").includes("class is 5"), "export");
ok(reply("clear all").includes("cleared"), "clear all");
ok(reply("status").includes("Memory items: 0"), "cleared status");
const app = fs.readFileSync(path.join(root, "app.html"), "utf8");
ok(app.includes("Content-Security-Policy"), "csp");
ok(app.includes('aria-live="polite"'), "aria live");
ok(app.includes("<form"), "form submit");
console.log("deepseek-check 12/12 pass");
