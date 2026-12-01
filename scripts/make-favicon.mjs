/**
 * Draws the favicon and writes app/favicon.ico (16/32/48) plus
 * app/icon.png (180px, for bookmarks and home screens).
 *
 * Rasterised by hand rather than with a canvas library: the mark is three
 * shapes, and at 16px the only thing that matters is that those shapes are
 * high-contrast and few. It renders at 4x and box-downsamples for
 * antialiasing.
 *
 * Run: npm run build:favicon
 */
import { writeFileSync } from "node:fs";
import { encodePNG } from "./lib-png.mjs";

const PINK = [255, 46, 136];
const LIME = [182, 255, 46];
const MUSTARD = [255, 194, 25];
const COCOA = [107, 74, 47];
const INK = [7, 4, 14];

const SS = 4; // supersampling factor

/** @returns Uint8Array RGBA of `size` x `size` */
function draw(size) {
  const n = size * SS;
  const buf = new Float32Array(n * n * 4);

  const put = (x, y, [r, g, b], a = 1) => {
    const i = (y * n + x) * 4;
    // Straight-alpha "over" composite.
    const out = a + buf[i + 3] * (1 - a);
    if (out <= 0) return;
    buf[i] = (r * a + buf[i] * buf[i + 3] * (1 - a)) / out;
    buf[i + 1] = (g * a + buf[i + 1] * buf[i + 3] * (1 - a)) / out;
    buf[i + 2] = (b * a + buf[i + 2] * buf[i + 3] * (1 - a)) / out;
    buf[i + 3] = out;
  };

  const roundedRect = (x0, y0, x1, y1, radius, colour) => {
    for (let y = Math.floor(y0 * n); y < Math.ceil(y1 * n); y++) {
      for (let x = Math.floor(x0 * n); x < Math.ceil(x1 * n); x++) {
        const u = x / n;
        const v = y / n;
        const dx = Math.max(x0 + radius - u, u - (x1 - radius), 0);
        const dy = Math.max(y0 + radius - v, v - (y1 - radius), 0);
        if (Math.hypot(dx, dy) <= radius) put(x, y, colour);
      }
    }
  };

  const triangle = (ax, ay, bx, by, cx, cy, colour) => {
    const sign = (px, py, qx, qy, rx, ry) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const u = x / n;
        const v = y / n;
        const d1 = sign(u, v, ax, ay, bx, by);
        const d2 = sign(u, v, bx, by, cx, cy);
        const d3 = sign(u, v, cx, cy, ax, ay);
        const neg = d1 < 0 || d2 < 0 || d3 < 0;
        const pos = d1 > 0 || d2 > 0 || d3 > 0;
        if (!(neg && pos)) put(x, y, colour);
      }
    }
  };

  const disc = (cx, cy, r, colour) => {
    for (let y = Math.floor((cy - r) * n); y < Math.ceil((cy + r) * n); y++) {
      for (let x = Math.floor((cx - r) * n); x < Math.ceil((cx + r) * n); x++) {
        if (Math.hypot(x / n - cx, y / n - cy) <= r) put(x, y, colour);
      }
    }
  };

  // Pink knitted tile, a lime tree, a mustard star. Three shapes is all that
  // survives being 16 pixels wide.
  roundedRect(0.02, 0.02, 0.98, 0.98, 0.24, PINK);
  triangle(0.5, 0.2, 0.17, 0.72, 0.83, 0.72, LIME);
  roundedRect(0.44, 0.68, 0.56, 0.87, 0.03, COCOA);
  disc(0.5, 0.17, 0.11, MUSTARD);
  disc(0.5, 0.17, 0.045, INK);

  // Box-downsample to the real size.
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const i = ((y * SS + sy) * n + (x * SS + sx)) * 4;
          const pa = buf[i + 3];
          r += buf[i] * pa;
          g += buf[i + 1] * pa;
          b += buf[i + 2] * pa;
          a += pa;
        }
      }
      const o = (y * size + x) * 4;
      out[o] = a ? Math.round(r / a) : 0;
      out[o + 1] = a ? Math.round(g / a) : 0;
      out[o + 2] = a ? Math.round(b / a) : 0;
      out[o + 3] = Math.round((a / (SS * SS)) * 255);
    }
  }
  return out;
}

/** ICO directory wrapping PNG entries (supported since Windows Vista). */
function encodeICO(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // 1 = icon
  header.writeUInt16LE(entries.length, 4);

  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + dir.length;
  entries.forEach((e, i) => {
    const at = i * 16;
    dir[at] = e.size >= 256 ? 0 : e.size;
    dir[at + 1] = e.size >= 256 ? 0 : e.size;
    dir[at + 2] = 0; // palette
    dir[at + 3] = 0; // reserved
    dir.writeUInt16LE(1, at + 4); // planes
    dir.writeUInt16LE(32, at + 6); // bpp
    dir.writeUInt32LE(e.png.length, at + 8);
    dir.writeUInt32LE(offset, at + 12);
    offset += e.png.length;
  });

  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

const sizes = [16, 32, 48];
const entries = sizes.map((size) => ({ size, png: encodePNG(draw(size), size, size) }));
writeFileSync("app/favicon.ico", encodeICO(entries));
writeFileSync("app/icon.png", encodePNG(draw(180), 180, 180));
console.log(`wrote app/favicon.ico (${sizes.join("/")}) and app/icon.png (180)`);
