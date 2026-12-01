<div align="center">

<img src="docs/devpost/00-cover.png" alt="Merry99 — the ugliest sweater of the year" width="820">

# Merry99

**An ugly Christmas sweater with fifteen jokes about the year AI broke everything — annotated, wearable, and sendable.**

[![Live demo](https://img.shields.io/badge/live-merry99.vercel.app-ff2e88?style=for-the-badge&labelColor=07040e)](https://merry99.vercel.app/)
[![Deck the Pixels 2026](https://img.shields.io/badge/Deck_the_Pixels-2026-b6ff2e?style=for-the-badge&labelColor=07040e)](https://deckthepixels.devpost.com/)
[![Checks](https://img.shields.io/badge/checks-46_passing-ffc219?style=for-the-badge&labelColor=07040e)](#scripts)

[![Next.js 16](https://img.shields.io/badge/Next.js-16-07040e?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-07040e?style=flat-square&logo=react)](https://react.dev)
[![three.js r186](https://img.shields.io/badge/three.js-r186-07040e?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-07040e?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-on--device-07040e?style=flat-square&logo=google)](https://ai.google.dev/edge/mediapipe)
[![Zero uploads](https://img.shields.io/badge/uploads-zero-b6ff2e?style=flat-square&labelColor=07040e)](#the-face-cutout)
[![No backend](https://img.shields.io/badge/backend-none-b6ff2e?style=flat-square&labelColor=07040e)](#the-postcard-is-a-link)
[![Made in Photoshop](https://img.shields.io/badge/made_in-Photoshop-07040e?style=flat-square&logo=adobephotoshop&logoColor=31A8FF)](https://photoshop.adobe.com/id/urn:aaid:sc:AP:7cbc7de9-c3d6-42e1-8f43-198bcbff1bf3)

**[Open the site →](https://merry99.vercel.app/)**

[Source](https://github.com/himanshu007-creator/merry99) · [The sweater in Photoshop](https://photoshop.adobe.com/id/urn:aaid:sc:AP:7cbc7de9-c3d6-42e1-8f43-198bcbff1bf3) · by [Himanshu](https://github.com/himanshu007-creator)

</div>

---

A judge looking at this sweater sees a loud garment and misses that the
seven-legged reindeer is an "AI can't draw hands" joke. So the sweater got a
website: a real photogrammetry scan you can scroll around, fifteen annotated
references each citing a primary source, a postcard that travels as a URL, a
photobooth that grafts your face onto the knitwear, and a Christmas radio.

Everything runs in the browser. **No account, no backend, no uploads** — face
detection and background removal happen on-device, and no photograph ever
leaves your machine.

**Live:** [merry99.vercel.app](https://merry99.vercel.app/)
**The garment:** [built in Photoshop](https://photoshop.adobe.com/id/urn:aaid:sc:AP:7cbc7de9-c3d6-42e1-8f43-198bcbff1bf3) — generative fill, section by section, over two runs

```bash
npm install
npm run dev     # http://localhost:3000
```

## What's in it

| | |
|---|---|
| **The fifteen** | Scroll and a camera walks the garment; the pin it reaches lights up and names itself. Each reference has a thumbnail cropped from the artwork, a two-line write-up and a link out. Every one is deep-linkable at `/#h/<id>`. |
| **Postcard studio** | A two-sided 3D card that tilts to the pointer and flips. The whole card lives in its own URL, so sending the link rebuilds it in the recipient's browser. |
| **Photobooth** | Camera or upload → the face is cut out on-device and stamped onto the collar → exports for Instagram, Stories, X and LinkedIn, each with a QR back here. |
| **Christmas radio** | Five stations from the Radio Browser directory, defaulting to 1940s–60s department-store muzak. |
| **Tab moods** | Leave the tab and the favicon becomes a spinning 45 with the station name in the title. Come back and it waves. |

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · Tailwind v4 ·
three.js r186 with React Three Fiber · MediaPipe Tasks Vision · Lenis ·
Vercel Analytics. No backend, no database.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run check` | Self-check for the UTM helpers and the postcard URL codec |
| `npm run build:model` | Rebuild `sweater-cutout.png` + the traced placeholder GLB from the artwork |
| `npm run build:thumbs` | Re-crop the fifteen reference thumbnails |
| `npm run build:icons` | Re-pull the icon set from generativeicons.com |
| `npm run build:favicon` | Redraw `favicon.ico` (16/32/48) and `icon.png` |
| `npm run build:devpost` | Recapture the Devpost gallery |

Two headless-Chrome suites drive the real page; both need the dev server up
and Chrome on `--remote-debugging-port=9333`:

- `scripts/verify.mjs` — deep links, every hotspot's UTM tags, both postcard
  faces' export sizes, a cold load of a share link, and all the
  discoverability surfaces. **31 checks.**
- `scripts/verify-keys.mjs` — arrow keys handing back to page scroll at the
  ends of the list, the favicon and title changing as the tab is left and
  returned to, and the radio drawer closing itself. **15 checks.**

## Environment

Both optional; copy `.env.example` to `.env.local` to override.

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Vercel's URL, else localhost | The canonical origin. Drives `metadataBase`, every UTM tag, share links, and the URL + QR burned into downloaded images. |
| `NEXT_PUBLIC_SWEATER_MODEL` | `/models/sweater.glb` | The garment. `placeholder` forces the lightweight traced model. |

---

# How it works

The parts worth explaining, because the obvious approach was wrong in each
case.

## The garment is not decimated

`public/models/sweater.glb` is a 24 MB photogrammetry scan — 2.5M vertices,
rendered strictly as authored. Simplification was tried and abandoned: the
ethernet cable looping the collar is a few thousand vertices, and **every
ratio that made a dent in the file deleted it**. An error-bounded pass tight
enough to keep it produced a *larger* file than the original.

So the scan ships whole and the cost is managed instead:

- Textures resized and WebP'd (the ORM map down to 256px — knitwear is
  uniformly rough), which took 40 MB to 24 MB with the geometry untouched.
- `Cache-Control: public, max-age=31536000, immutable` on `/models/*`.
- A 230 KB traced placeholder renders instantly as the Suspense fallback, so
  the page is usable from the first frame and the scan swaps in when it lands.
- A splash with real byte progress from three.js's loading manager, a skip
  button, and a hard 14-second bail-out — a loading screen that can trap
  someone is worse than none.
- `navigator.connection.saveData` keeps metered connections on the
  placeholder entirely.

No cloth shader on the scan, deliberately. It carries baked normal and colour
detail; displacing its vertices turns the tinsel and the dangling plug into
noise.

## The face cutout

Two small self-hosted models, both on-device: **BlazeFace** (230 KB) for
where the face is, **selfie segmenter** (250 KB) for person-vs-background.
The segmenter runs on a *crop* around the head — its output is a fixed
256×256 mask, so cropping first is what buys the resolution.

The person mask alone is not enough: it includes shoulders, and a jacket
collar pasted over a knitted one looks exactly as wrong as it sounds. It is
intersected with an ellipse that stops at the chin — **face only, no neck, no
bust**. Everything that left room for a neck also left room for a jacket.

The face is stamped *over* the garment, not behind it. Drawing it behind
meant anything the oval missed showed in the gap above the collar, and
closing that gap pushed the chin behind the ribbing.

Three earlier attempts, for the record: a plain ellipse looked like a sticker
(clipped hair, halo of background); clipping the person mask with a rectangle
left a straight cut across the throat; and a fixed headroom band either
clipped a large head or left empty sky above a small one — it is now computed
from the head actually detected.

## The postcard is a link

The whole card packs into one `?c=` parameter. Wire format is
`<version><base64url>`: `1` for the packed fields, `2` for the same through
raw deflate. Fields are a unit-separated list rather than JSON — no braces,
quotes or key names to pay for, about 30% off before compression runs — and
**deflate is only used when it actually wins**, since on a short card its own
framing costs more than it saves. A full card with a 50-character message is
93 characters of URL.

Anything arriving from a URL is hostile: size-capped before parsing, capped
*again* after inflating (a small payload can expand enormously), strings
truncated and stripped of control characters, numbers clamped.

## Download, not share

There used to be Instagram / X / LinkedIn / WhatsApp buttons. **No web intent
on any of those can attach an image** — the best they could do was save the
file, copy a caption and open a compose window for you to finish by hand.
Three steps dressed up as one. Saving a PNG is one step that works
everywhere. The copy-link stays, because the postcard genuinely lives in its
URL.

## Discoverability

| Surface | What it does |
|---|---|
| `/llms.txt` | A plain-text brief for models and agents, **generated from `data/hotspots.ts`** so it cannot drift |
| `/sitemap.xml` | The page plus all fifteen hash permalinks |
| `/og` | Link preview; with `?c=` it names the recipient, so an unfurl says who the card is for |
| JSON-LD | `WebSite`, `WebApplication`, an `ItemList` of all fifteen jokes with sources, and a `CreativeWork` for a shared card |

`generateMetadata` reads `?c=`, but the page body deliberately does not —
that would make the whole route dynamic. The JSON-LD renders behind
`<Suspense>` so the shell still prerenders.

## Mobile

Camera stations are authored for ~16:9. A portrait phone has a third of that
horizontal field at the same distance, so the rig pulls back by
`clamp(1.45 / aspect, 1, maxZoomOut)` and pans down 17% — the card is pinned
to the bottom on phones and this puts the garment in the clear space above
it. Pin labels are hidden under `sm`, DPR is capped at 1.75, and Lenis runs
`syncTouch: false` so iOS momentum is left alone.

## Swapping the artwork

Replace `public/sweater.png`, then `npm run build:model` and
`npm run build:thumbs`. Re-measure `FACE_ANCHOR` and `CHIN_FROM_ART_TOP` in
`lib/sweater-plate.ts`, and the `uv` of each hotspot in `data/hotspots.ts`.
Drop a new `.glb` into `public/models/` and nothing else changes — hotspots
are anchored to UV, not world coordinates.

## Known constraints

- **`npm run build:model` and `build:thumbs` are macOS-only** — they shell
  out to `sips` to decode PNGs. The generated assets are committed, so this
  only matters when replacing the artwork.
- **Face detection needs a reasonably lit, roughly front-on face.** That is a
  normal outcome, not an error: the Polaroid falls back to the whole photo in
  the booth, and to just the sweater on the postcard.
- **SomaFM blocks clients advertising `HeadlessChrome`**, so the first two
  radio stations 403 under automation. Real browsers are unaffected.
- **Unlayer is not used, deliberately.** Its Image Editor is gated behind a
  $250/month tier, and the free builders export HTML and PDF for emails and
  landing pages — there is no API for composing a tilted Polaroid on a canvas
  and exporting a PNG. The editors here are native Canvas 2D, which is what
  makes the preview and the download byte-identical.

## Credits

[NoelCast](https://github.com/edsel77/noelcast) for the Christmas radio this
one is modelled on · [Radio Browser](https://www.radio-browser.info/) for the
stations · [SomaFM](https://somafm.com/) for playing them ·
[Generative Icons](https://generativeicons.com/) by LottieFiles for the
animated icons · [Nano Banana](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana)
for drawing half the garment, inside
[Adobe Photoshop](https://photoshop.adobe.com/id/urn:aaid:sc:AP:7cbc7de9-c3d6-42e1-8f43-198bcbff1bf3) ·
[Tripo3D](https://www.tripo3d.ai/) for turning the flat-lay into a scan.
