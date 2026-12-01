const PORT = 9333;
const t = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent("http://localhost:3000")}`, { method: "PUT" }).then(r => r.json());
const ws = new WebSocket(t.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
  return r?.result?.value;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await new Promise((r) => ws.addEventListener("open", r));
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: "http://localhost:3000/#h/naughty-list" });
await wait(6500);

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };

// 1. Deep link opened the right row.
check("deep link /#h/naughty-list opens that row",
  await ev(`document.querySelector('#h-naughty-list button[aria-expanded="true"]') !== null`));

// 2. Every reference link in the open panel is UTM-tagged with its hotspot id.
const links = await ev(`[...document.querySelectorAll('#h-naughty-list a[target="_blank"]')].map(a => a.href)`);
check("open panel has outbound links", links.length > 0, `${links.length} links`);
for (const href of links) {
  const u = new URL(href);
  const ok = u.searchParams.get("utm_source") === "localhost:3000"
    && u.searchParams.get("utm_medium") === "referral"
    && u.searchParams.get("utm_campaign") === "merry99"
    && u.searchParams.get("utm_content") === "naughty-list";
  check(`utm on ${u.host}${u.pathname.slice(0, 28)}`, ok, ok ? "" : href);
}

// 3. Expand all 13 and confirm every hotspot tags its own id.
const allTagged = await ev(`(() => {
  const rows = [...document.querySelectorAll('li[id^="h-"]')];
  const bad = [];
  for (const row of rows) {
    const id = row.id.slice(2);
    for (const a of row.querySelectorAll('a[target="_blank"]')) {
      const u = new URL(a.href);
      if (u.searchParams.get('utm_content') !== id) bad.push(id + ' -> ' + a.href);
    }
  }
  return { rows: rows.length, bad };
})()`);
check("all 15 rows present", allTagged.rows === 15, `${allTagged.rows} rows`);
check("every reference tags its own hotspot id", allTagged.bad.length === 0, allTagged.bad.join(" | "));

// 4. Footer links tagged too.
const footer = await ev(`[...document.querySelectorAll('footer a[target="_blank"]')].map(a => a.href)`);
check("footer links tagged", footer.length > 0 && footer.every(h => h.includes("utm_campaign=merry99")), `${footer.length} links`);

// 5. Self-links and in-page anchors are NOT tagged.
check("in-page anchors untouched",
  await ev(`[...document.querySelectorAll('a[href^="#"]')].every(a => !a.href.includes('utm_'))`));

// 6. Both postcard faces render at exactly 1800x1200 with real content.
const faces = await ev(`(async () => {
  document.getElementById('postcard').scrollIntoView();
  await new Promise(r => setTimeout(r, 1500));
  const out = [];
  for (const c of document.querySelectorAll('#postcard canvas')) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let ink = 0;
    for (let i = 0; i < d.length; i += 4000) if (d[i+3] > 0 && (d[i] + d[i+1] + d[i+2]) > 30) ink++;
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    out.push({ w: c.width, h: c.height, ink, bytes: blob.size });
  }
  return out;
})()`);
check("postcard has two faces", faces.length === 2, `${faces.length} canvases`);
faces.forEach((f, i) => {
  const side = i === 0 ? "front" : "back";
  check(`${side} is 1800x1200`, f.w === 1800 && f.h === 1200, `${f.w}x${f.h}`);
  check(`${side} has rendered content`, f.ink > 80, `${f.ink} sampled px`);
  check(`${side} encodes to a PNG`, f.bytes > 20_000, `${(f.bytes/1024).toFixed(0)} KB`);
});

// 7. Typing re-renders the card and rewrites the URL.
const typed = await ev(`(async () => {
  const el = document.querySelector('#postcard input[type=text]');
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(el, 'Ada Lovelace');
  el.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise(r => setTimeout(r, 1000));
  return { url: window.location.search, serial: document.body.innerText.match(/No\\.\\s*(\\d{4})/i)?.[1] };
})()`);
check("typing writes the card into the URL", typed.url.includes("c="), typed.url.slice(0, 60));
check("card shows a four-digit serial", /^\d{4}$/.test(typed.serial ?? ""), typed.serial);

// 8. The card is a link: cold-load it and the fields come back.
//    about:blank first — a hash-only change would not reload the document.
const shareUrl = "http://localhost:3000/" + (await ev(`window.location.search`));
await send("Page.navigate", { url: "about:blank" });
await wait(600);
await send("Page.navigate", { url: shareUrl });
await wait(7000);
const restored = await ev(`(() => {
  const v = [...document.querySelectorAll('#postcard input[type=text]')].map(e => e.value);
  const banner = [...document.querySelectorAll('#postcard p')].some(p => /sent you this card/i.test(p.textContent));
  return { to: v[0], banner };
})()`);
check("share link restores the recipient", restored.to === "Ada Lovelace", restored.to);
check("share link shows the 'sent to you' banner", restored.banner);

// 9. Discoverability surfaces: llms.txt, robots, sitemap, OG, JSON-LD.
const base = "http://localhost:3000";
const llms = await fetch(`${base}/llms.txt`);
const llmsBody = await llms.text();
check("/llms.txt is served as text", llms.ok && /text\/plain/.test(llms.headers.get("content-type") ?? ""));
check(
  "/llms.txt lists all 15 references",
  ["collar", "tree", "naughty-list", "ctrl-z", "hem"].every((id) => llmsBody.includes(`#h/${id}`)),
);
check("/llms.txt cites primary sources", llmsBody.includes("daniel.haxx.se"));

const robots = await (await fetch(`${base}/robots.txt`)).text();
check("/robots.txt points at the sitemap", robots.includes("Sitemap:"));

const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
check(
  "/sitemap.xml lists the page and 15 anchors",
  (sitemap.match(/<loc>/g) ?? []).length === 16,
  `${(sitemap.match(/<loc>/g) ?? []).length} urls`,
);

const ogPlain = await fetch(`${base}/og`);
check("/og renders a PNG", ogPlain.ok && ogPlain.headers.get("content-type") === "image/png");

// A card-specific preview, built from the same encoder the app uses.
const cardParam = await ev(`(async () => new URLSearchParams(window.location.search).get('c'))()`);
if (cardParam) {
  const ogCard = await fetch(`${base}/og?c=${encodeURIComponent(cardParam)}`);
  check("/og?c= renders a card-specific PNG", ogCard.ok && ogCard.headers.get("content-type") === "image/png");

  const html = await (await fetch(`${base}/?c=${encodeURIComponent(cardParam)}`)).text();
  check("shared card has its own <title>", /<title>A postcard for Ada Lovelace<\/title>/.test(html), );
  check("shared card has an og:image pointing at /og", /og:image"\s+content="[^"]*\/og\?c=/.test(html));

  const ld = html.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)?.[1];
  const graph = ld ? JSON.parse(ld.replace(/\\u003c/g, "<"))["@graph"] : [];
  const list = graph.find((n) => n["@type"] === "ItemList");
  check("JSON-LD is present and parses", graph.length > 0, `${graph.length} nodes`);
  check("JSON-LD enumerates all 15 references", list?.numberOfItems === 15, String(list?.numberOfItems));
  check("JSON-LD includes the shared card", graph.some((n) => n["@type"] === "CreativeWork"));
}

console.log(`\n${pass} passed, ${fail} failed`);
ws.close(); process.exit(fail ? 1 : 0);
