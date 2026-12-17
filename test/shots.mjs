#!/usr/bin/env node
/**
 * HelpDesk screenshots via CDP.
 * Usage: node test/shots.mjs  (backend :8002 + vite preview :3001 must be running)
 */
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { mkdir, writeFile } from "node:fs/promises";

const BIN =
  "/Users/aashishjha/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const CDP = 9380;
const OUT = new URL("../docs/assets/screenshots/", import.meta.url).pathname;
await mkdir(OUT, { recursive: true });

const chrome = spawn(BIN, [
  `--remote-debugging-port=${CDP}`,
  `--user-data-dir=/tmp/hd-shots-${Date.now()}`,
  "--no-first-run", "--headless=new", "--force-color-profile=srgb",
  "--window-size=1280,860",
  "http://localhost:3001/",
], { stdio: "ignore" });

let page;
for (let i = 0; i < 40; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json();
    page = list.find((t) => t.type === "page" && t.url.includes("3001"));
    if (page) break;
  } catch {}
  await sleep(250);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((res) => {
  const i = ++id;
  pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params }));
});
const ev = (expr) =>
  send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });

await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 860, deviceScaleFactor: 2, mobile: false });

async function save(name) {
  await sleep(800);
  const r = await send("Page.captureScreenshot", { format: "png" });
  if (r.result?.data) {
    await writeFile(`${OUT}${name}.png`, Buffer.from(r.result.data, "base64"));
    console.log("saved", name);
  }
}

// wait for tickets
for (let i = 0; i < 40; i++) {
  const r = await ev(`document.querySelectorAll("button").length > 5`);
  if (r.result?.result?.value) break;
  await sleep(300);
}

// 01 — dashboard + ticket list
await ev(`window.scrollTo(0, 0)`);
await save("01-dashboard");

// 02 — click first ticket (password reset)
const buttons = await ev(`document.querySelectorAll("button")`);
// find the ticket card for "Cannot log in"
await ev(`
  const cards = [...document.querySelectorAll("button")];
  const target = cards.find(b => b.textContent.includes("Cannot log in"));
  if (target) target.click();
`);
await sleep(1200);
await save("02-ticket-detail");

// 03 — knowledge base
await ev(`
  const nav = [...document.querySelectorAll("button")];
  const kbBtn = nav.find(b => b.textContent.includes("Knowledge Base"));
  if (kbBtn) kbBtn.click();
`);
await sleep(800);
await save("03-knowledge-base");

// 04 — new ticket form
await ev(`
  const nav = [...document.querySelectorAll("button")];
  const newBtn = nav.find(b => b.textContent.includes("New Ticket"));
  if (newBtn) newBtn.click();
`);
await sleep(600);
await save("04-new-ticket");

ws.close();
chrome.kill();
console.log("done");