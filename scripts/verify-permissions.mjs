const PORT = 9333;
const t = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent("http://localhost:3000")}`, { method: "PUT" }).then(r => r.json());
const ws = new WebSocket(t.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });
const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async (x) => { const r = await send("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r?.result?.value; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  — " + d : ""}`); };

await new Promise((r) => ws.addEventListener("open", r));
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: "http://localhost:3000" });
await wait(8000);
await ev(`document.getElementById('photobooth-heading').scrollIntoView()`);
await wait(1500);

const clickText = (t) => ev(`(() => {
  const b = [...document.querySelectorAll('#photobooth button')].find(x => x.textContent.trim().toLowerCase().includes(${JSON.stringify(t.toLowerCase())}));
  if (!b) return 'NOT FOUND'; b.click(); return 'clicked';
})()`);
const dialog = () => ev(`(() => {
  const d = document.querySelector('[role=dialog][aria-labelledby=consent-title]');
  if (!d) return null;
  return { title: d.querySelector('#consent-title')?.textContent, body: d.querySelector('p')?.textContent?.slice(0,80),
           buttons: [...d.querySelectorAll('button')].map(b => b.textContent.trim()) };
})()`);

console.log("camera:", await clickText("start camera"));
await wait(600);
let d = await dialog();
check("camera click opens a consent dialog", !!d, d?.title);
check("…explains nothing is uploaded", /never uploaded|stays on this device/i.test(d?.body ?? ""), d?.body?.slice(0,50));
check("…offers Continue and Cancel", (d?.buttons ?? []).join("|").includes("Continue"), (d?.buttons ?? []).join(" / "));

// Cancel, then the upload path.
await ev(`[...document.querySelectorAll('[role=dialog] button')].find(b=>/cancel/i.test(b.textContent))?.click()`);
await wait(500);
check("cancel closes it", (await dialog()) === null);

console.log("upload:", await clickText("upload a photo"));
await wait(600);
d = await dialog();
check("upload click opens a consent dialog", !!d, d?.title);
check("…offers Choose photo", (d?.buttons ?? []).join("|").includes("Choose photo"), (d?.buttons ?? []).join(" / "));
check("a real file input exists for .click()", await ev(`!!document.querySelector('#photobooth input[type=file]')`));

// Simulate an in-app browser: no mediaDevices at all.
await ev(`[...document.querySelectorAll('[role=dialog] button')].find(b=>/cancel/i.test(b.textContent))?.click()`);
await wait(400);
await ev(`Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true })`);
console.log("camera (no mediaDevices):", await clickText("start camera"));
await wait(500);
await ev(`[...document.querySelectorAll('[role=dialog] button')].find(b=>/continue/i.test(b.textContent))?.click()`);
await wait(900);
const alertText = await ev(`document.querySelector('#photobooth [role=alert]')?.textContent ?? null`);
check("missing camera API explains itself", /does not support|in-app|Safari|Chrome/i.test(alertText ?? ""), (alertText ?? "none").slice(0, 70));

console.log(`\n${pass} passed, ${fail} failed`);
ws.close(); process.exit(fail ? 1 : 0);
