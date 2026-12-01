const PORT = 9333;
const t = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent("http://localhost:3000")}`, { method: "PUT" }).then(r => r.json());
const ws = new WebSocket(t.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });
const send = (m, p = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async (x) => { const r = await send("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r?.result?.value; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (k) => {
  const code = k === "ArrowDown" ? 40 : 38;
  for (const type of ["keyDown", "keyUp"]) {
    await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code });
  }
};
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  — " + d : ""}`); };

await new Promise((r) => ws.addEventListener("open", r));
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: "http://localhost:3000/#h/hem" });
await wait(7500);

// #h/hem is the 13th and last hotspot.
check("deep link selects the 13th", await ev(`location.hash === '#h/hem'`));
const before = await ev(`Math.round(window.scrollY)`);
await key("ArrowDown");
await wait(1400);
const after = await ev(`Math.round(window.scrollY)`);
check("Down past the 13th scrolls the page", after > before + 10, `${before} -> ${after}`);
check("…and does not wrap to the first", await ev(`!document.querySelector('#h-collar button[aria-expanded="true"]')`));

// Up from the middle should still move between hotspots, not scroll.
await ev(`location.hash = '#h/tree'; window.dispatchEvent(new HashChangeEvent('hashchange'))`);
await wait(1600);
const midBefore = await ev(`Math.round(window.scrollY)`);
await key("ArrowUp");
await wait(1200);
check("Up mid-list moves to the previous hotspot",
  await ev(`!!document.querySelector('#h-token-stocking button[aria-expanded="true"]')`),
  "expected token-stocking open");

// Arrows outside the breakdown must belong to the page.
await ev(`document.getElementById('photobooth').scrollIntoView(); window.scrollBy(0, 5)`);
await wait(1600);
const outBefore = await ev(`Math.round(window.scrollY)`);
await key("ArrowDown");
await wait(1200);
check("Down outside the breakdown scrolls", (await ev(`Math.round(window.scrollY)`)) > outBefore + 10);

// --- favicon moods ---
const icon = () => ev(`document.querySelector('link[rel~="icon"]')?.getAttribute('href')?.slice(0, 400) ?? null`);
const startIcon = await icon();
const startTitle = await ev(`document.title`);
await ev(`(() => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
  document.dispatchEvent(new Event('visibilitychange'));
})()`);
await wait(1400);
const awayIcon = await icon();
const awayTitle = await ev(`document.title`);
check("tabbing away swaps the favicon", awayIcon?.startsWith("data:image/png") === true, awayIcon?.slice(0, 24));
check("tabbing away changes the title", awayTitle !== startTitle, awayTitle);

await ev(`(() => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  document.dispatchEvent(new Event('visibilitychange'));
})()`);
await wait(700);
const backTitle = await ev(`document.title`);
check("coming back shows a welcome title", /back/i.test(backTitle), backTitle);
check("…with a different favicon again", (await icon()) !== awayIcon);
await wait(3200);
check("…then restores the original title", (await ev(`document.title`)) === startTitle, await ev(`document.title`));
check("…and the original icon", (await icon()) === startIcon, (await icon())?.slice(0, 40));

// --- the radio drawer closes itself when you are not in it ---
const mouse = (x, y) => send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, buttons: 0 });
const openDrawer = async () => {
  await ev(`[...document.querySelectorAll('button')].find(b => /tune in|on air|xmas radio/i.test(b.textContent))?.click()`);
  await wait(400);
};
const drawerOpen = () => ev(`!!document.querySelector('[aria-expanded="true"][aria-label]') ||
  [...document.querySelectorAll('button[aria-expanded]')].some(b => /tune in|on air|xmas radio/i.test(b.textContent) && b.getAttribute('aria-expanded') === 'true')`);
const panelBox = () => ev(`(() => {
  const b = [...document.querySelectorAll('button')].find(x => /tune in|on air|xmas radio/i.test(x.textContent));
  const r = b?.closest('div.pointer-events-auto')?.getBoundingClientRect();
  return r ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : null;
})()`);

await mouse(20, 20); // start well clear of it
await openDrawer();
check("the radio drawer opens", await drawerOpen());
await wait(3600);
check("…and closes itself after 3s untouched", !(await drawerOpen()));

await openDrawer();
const box = await panelBox();
await mouse(box.x, box.y);
await wait(4200);
check("…stays open while the pointer is inside", await drawerOpen(), "hovered 4.2s");

await mouse(20, 20);
await wait(3600);
check("…and closes 3s after the pointer leaves", !(await drawerOpen()));

console.log(`\n${pass} passed, ${fail} failed`);
ws.close(); process.exit(fail ? 1 : 0);
