# Devpost gallery

A cover and four gallery images for the **Merry99** submission to
[Deck the Pixels](https://deckthepixels.devpost.com/). All are PNG,
**1620×1080 (3:2)**, under the 5 MB limit, and captured from the running
product against a production build — not mocked up.

## Cover

| Image | Description |
|---|---|
| `00-cover.png` | The landing scene with the site's chrome hidden. The garment is a real photogrammetry scan in a WebGL scene, not a photo on a plane. |

## Gallery

| # | Image | Description (1–2 sentences) |
|---|---|---|
| 1 | `01-hero.png` | The landing page: a 24 MB photogrammetry scan of the real sweater, floating in a shader-lit scene behind kinetic type. A ticker along the bottom previews all fifteen jokes knitted into it. |
| 2 | `02-breakdown.png` | Scrolling walks a camera across the garment, and the pin it arrives at lights up and names itself. Each of the fifteen references gets a thumbnail cropped from the artwork, a two-line explanation and a link to a primary source. |
| 3 | `03-postcard.png` | A two-sided 3D postcard that tilts toward the pointer and flips to the written side. The entire card is encoded in its own URL, so sending the link rebuilds the card in the recipient's browser — no account, no database. |
| 4 | `04-photobooth.png` | A webcam shot or uploaded photo has the face cut out on-device — MediaPipe detection intersected with selfie segmentation — and stamped onto the garment's collar. Exports at 1080×1080, 1080×1920, 1600×900 and 1200×627, each with a QR back to the site. |

## Alt text

Written to be read aloud, rather than repeating the description.

| Image | Alt text |
|---|---|
| `00-cover.png` | A dark purple poster reading "THE UGLIEST SWEATER OF THE YEAR" in large type, with a brightly coloured knitted Christmas sweater floating behind it. |
| `01-hero.png` | The same landing page with the site navigation and a Christmas radio player visible, and a scrolling ticker of joke titles along the bottom. |
| `02-breakdown.png` | A close-up of the sweater's collar, where an ethernet cable is knotted around the ribbing, with a numbered pin labelled "It's always DNS" and an explanation card beside it. |
| `03-postcard.png` | A postcard studio: a glossy 3D card showing a tilted Polaroid of the sweater next to the words "Season's Greetings", with a camera panel for adding your face. |
| `04-photobooth.png` | A photobooth result: a Polaroid of a person's face stamped onto the collar of the ugly sweater, surrounded by sticker, caption and export controls. |

## Regenerating

```bash
npm run build && npx next start -p 3100

"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --remote-debugging-port=9333 \
  --user-data-dir=/tmp/cdp-shots --enable-unsafe-swiftshader --hide-scrollbars

FACE=~/Desktop/me.jpg npm run build:devpost
```

`FACE` is the photo fed into the upload input for shots 3 and 4. It is not
committed — it is somebody's face. Without it those two shots simply show the
garment with nobody wearing it.
