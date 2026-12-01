/**
 * Captures the Devpost gallery images into docs/devpost/.
 *
 * Runs against a PRODUCTION build (default :3100) so the dev indicator and
 * HMR overlay stay out of the shots. Needs Chrome listening on :9333:
 *
 *   npx next build && npx next start -p 3100
 *   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
 *     --headless=new --remote-debugging-port=9333 \
 *     --user-data-dir=/tmp/cdp-shots --enable-unsafe-swiftshader --hide-scrollbars
 *   npm run build:devpost
 */
import { writeFileSync } from "node:fs";

const BASE = process.env.CAPTURE_BASE ?? "http://localhost:3100";
const PORT = 9333;
const OUT = "docs/devpost";
// Devpost's gallery is happiest at 3:2.
const W = 1620;
const H = 1080;

/**
 * A photo containing a face, for the two shots that show the graft.
 * Not committed — it is somebody's face. Pass your own:
 *   FACE=~/Desktop/me.jpg npm run build:devpost
 * Without one, those shots show the garment with nobody in it.
 */
const FACE = process.env.FACE;

const target = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(BASE)}`, {
  method: "PUT",
}).then((r) => r.json());
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m.result);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) =>
  new Promise((res) => {
    const i = ++id;
    pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const ev = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
  return r?.result?.value;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** scrollIntoView tucks the target under the fixed nav; back off a little. */
const focus = async (selector, offset = 110) => {
  await ev(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({ block: "start" })`);
  await wait(400);
  await ev(`window.scrollBy(0, ${-offset})`);
};

const shoot = async (name) => {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, "base64"));
  console.log(`  ${OUT}/${name}.png`);
};

/** Drop a photo into a section's file input and wait for the cutout. */
const giveFace = async (section) => {
  if (!FACE) return;
  const { readFileSync } = await import("node:fs");
  const b64 = readFileSync(FACE).toString("base64");
  await ev(`(async () => {
    const blob = await (await fetch("data:image/png;base64,${b64}")).blob();
    const file = new File([blob], 'face.png', { type: 'image/png' });
    const dt = new DataTransfer(); dt.items.add(file);
    const input = document.querySelector('#' + ${JSON.stringify(section)} + ' input[type=file]');
    Object.defineProperty(input, 'files', { value: dt.files, configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await wait(16000);
};

await new Promise((r) => ws.addEventListener("open", r));
await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: W,
  height: H,
  deviceScaleFactor: 1,
  mobile: false,
});
await send("Page.navigate", { url: BASE });
await wait(9000);

console.log("capturing:");
// The scan is 24 MB; give it room to arrive before the first frame.
await wait(14000);

// Cover: the hero with the site's chrome hidden, so it reads as a poster
// rather than a screenshot.
await ev(`(() => {
  const s = document.createElement('style');
  s.id = 'cover-only';
  s.textContent = 'header, [data-radio-root] { opacity: 0 !important; }';
  document.head.appendChild(s);
})()`);
await wait(600);
await shoot("00-cover");
await ev(`document.getElementById('cover-only')?.remove()`);
await wait(500);

await shoot("01-hero");

await ev(`document.getElementById('h-collar')?.scrollIntoView({ block: 'center' })`);
await wait(4000);
await shoot("02-breakdown");

await focus("#postcard-heading");
await wait(1500);
await giveFace("postcard");
await focus("#postcard-heading");
await wait(2400);
await shoot("03-postcard");

await focus("#photobooth-heading");
await wait(1500);
await giveFace("photobooth");
await focus("#photobooth-heading");
await wait(2800);
await shoot("04-photobooth");

ws.close();
process.exit(0);
