/**
 * Crops a thumbnail for each reference out of public/sweater.png into
 * public/refs/<id>.png.
 *
 * Cut from the artwork rather than drawn separately, so a thumbnail can
 * never show something the garment does not. Re-run it whenever the photo or
 * a hotspot's `uv` changes.
 *
 * Run: npm run build:thumbs
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encodePNG } from "./lib-png.mjs";

const SOURCE = "public/sweater.png";
const OUT_DIR = "public/refs";
const OUT_SIZE = 300;
const DEFAULT_W = 0.2;

const { HOTSPOTS } = await import("../data/hotspots.ts");

/** sips (macOS, built in) to uncompressed BMP; ~20 lines to parse. */
function readPixels(path) {
  const bmp = join(tmpdir(), `thumbs-${process.pid}.bmp`);
  execFileSync("sips", ["-s", "format", "bmp", path, "--out", bmp], { stdio: "ignore" });
  const buf = readFileSync(bmp);
  rmSync(bmp, { force: true });

  const offset = buf.readUInt32LE(10);
  const width = buf.readInt32LE(18);
  const rawHeight = buf.readInt32LE(22);
  const bytes = buf.readUInt16LE(28) / 8;
  // A negative height means rows run top-down, which sips writes.
  const topDown = rawHeight < 0;
  const height = Math.abs(rawHeight);
  const stride = Math.ceil((width * bytes) / 4) * 4;

  return {
    width,
    height,
    at(x, y) {
      const row = topDown ? y : height - 1 - y;
      const i = offset + row * stride + x * bytes;
      return [buf[i + 2], buf[i + 1], buf[i]];
    },
  };
}

const px = readPixels(SOURCE);
mkdirSync(OUT_DIR, { recursive: true });

for (const spot of HOTSPOTS) {
  const side = Math.round((spot.thumbW ?? DEFAULT_W) * px.width);
  const cx = Math.round(spot.uv[0] * px.width);
  // v runs bottom-up; image rows run top-down.
  const cy = Math.round((1 - spot.uv[1]) * px.height);

  // Clamp so a hotspot near an edge still yields a full square.
  const x0 = Math.max(0, Math.min(px.width - side, cx - side / 2));
  const y0 = Math.max(0, Math.min(px.height - side, cy - side / 2));

  const out = new Uint8Array(OUT_SIZE * OUT_SIZE * 4);
  const step = side / OUT_SIZE;
  // Box filter: `step` source pixels per output pixel, averaged.
  const taps = Math.max(1, Math.floor(step));

  for (let y = 0; y < OUT_SIZE; y++) {
    for (let x = 0; x < OUT_SIZE; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let sy = 0; sy < taps; sy++) {
        for (let sx = 0; sx < taps; sx++) {
          const px_ = Math.min(px.width - 1, Math.round(x0 + x * step + sx));
          const py_ = Math.min(px.height - 1, Math.round(y0 + y * step + sy));
          const [pr, pg, pb] = px.at(px_, py_);
          r += pr; g += pg; b += pb; n++;
        }
      }
      const o = (y * OUT_SIZE + x) * 4;
      out[o] = Math.round(r / n);
      out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n);
      out[o + 3] = 255;
    }
  }

  writeFileSync(`${OUT_DIR}/${spot.id}.png`, encodePNG(out, OUT_SIZE, OUT_SIZE));
}

console.log(`wrote ${HOTSPOTS.length} thumbnails to ${OUT_DIR}/`);
