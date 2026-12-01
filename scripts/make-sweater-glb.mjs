/**
 * Builds the two derived sweater assets from public/sweater.png:
 *
 *   public/sweater-cutout.png              the garment matted off its backdrop
 *   public/models/sweater-placeholder.glb  a silhouette traced from that matte
 *
 * The REAL garment is public/models/sweater.glb, a photogrammetry scan that
 * does not come from this script — do not let this overwrite it. The traced
 * placeholder exists so the scene has something to draw if the scan is
 * missing, and as the stand-in while a new photo is being fitted.
 *
 * One matte feeds everything — the GLB outline, the 3D material's alpha and
 * (at runtime) the Polaroid plate — so the garment has exactly the same edge
 * in the scene and in every exported image.
 *
 * Run: npm run build:model   (macOS only: it shells out to `sips`)
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { encodePNG } from "./lib-png.mjs";
import { matte } from "./lib-matte.mjs";

// GLTFExporter reads its own output Blob through FileReader, which Node has
// no global for. Blob itself exists, so this is the whole shim.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
};

const SOURCE = "public/sweater.png";
const CUTOUT = "public/sweater-cutout.png";

/** The garment's bounds in shape space. UVs are computed against these. */
const HALF_W = 2.5;
const HALF_H = 1.79; // 5.0 / (1510/1080)
/** Fraction of the photo that is garment. The final artwork is a clean
 *  flat-lay with nothing above the collar, so this is now the whole frame. */
const CROP_V = 1.0;

/**
 * Read the photo's pixels without a PNG decoder: sips (macOS, built in)
 * converts to uncompressed BMP, which is ~20 lines to parse.
 */
function readPixels(path) {
  const bmp = join(tmpdir(), `sweater-${process.pid}.bmp`);
  execFileSync("sips", ["-s", "format", "bmp", path, "--out", bmp], { stdio: "ignore" });
  const buf = readFileSync(bmp);
  rmSync(bmp, { force: true });

  const offset = buf.readUInt32LE(10);
  const width = buf.readInt32LE(18);
  const rawHeight = buf.readInt32LE(22);
  const bpp = buf.readUInt16LE(28);
  if (bpp !== 24 && bpp !== 32) throw new Error(`Unexpected BMP depth: ${bpp}`);

  // A NEGATIVE height means rows are stored top-down. sips writes these, and
  // assuming the usual bottom-up order silently mirrors the image.
  const topDown = rawHeight < 0;
  const height = Math.abs(rawHeight);
  const bytes = bpp / 8;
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

const src = readPixels(SOURCE);

/**
 * The cutout ships to the browser, where the Polaroid draws it about 620px
 * wide. Capping it keeps the PNG to a fraction of the size for no visible
 * difference; the matte still runs at full resolution first, so the edge is
 * computed from every pixel and only then downsampled.
 */
const MAX_CUTOUT_W = 1200;
const scale = Math.min(1, MAX_CUTOUT_W / src.width);
const W = Math.round(src.width * scale);
const H = Math.round(src.height * scale);
const px = {
  width: W,
  height: H,
  at: (x, y) => src.at(Math.min(src.width - 1, Math.round(x / scale)), Math.min(src.height - 1, Math.round(y / scale))),
};
const alpha = matte(px.at, W, H);

/* --- cutout PNG -------------------------------------------------------- */
const rgba = new Uint8Array(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const a = Math.round(Math.max(0, Math.min(1, alpha[i])) * 255);
    // Flatten the colour under fully transparent pixels. It is invisible
    // either way, and a large constant region deflates to almost nothing —
    // this is most of the file.
    const [r, g, b] = a === 0 ? [0, 0, 0] : px.at(x, y);
    rgba[i * 4] = r;
    rgba[i * 4 + 1] = g;
    rgba[i * 4 + 2] = b;
    rgba[i * 4 + 3] = a;
  }
}
writeFileSync(CUTOUT, encodePNG(rgba, W, H));
console.log(`wrote ${CUTOUT} — ${(rgba.length / 4 / 1000).toFixed(0)}k px`);

/* --- silhouette -------------------------------------------------------- */
/**
 * Trace the outline by scanning rows of the matte for the first and last
 * opaque pixel. A per-row hull can't overshoot the garment the way
 * hand-tracing kept doing, and the armpit notches it fills in are cut by the
 * texture's own alpha at render time.
 */
function sweaterShape() {
  const top = Math.round(H * (1 - CROP_V));
  const rows = [];
  for (let y = top; y < H; y += 10) {
    let left = -1;
    let right = -1;
    for (let x = 0; x < W; x++) {
      if (alpha[y * W + x] > 0.5) {
        if (left < 0) left = x;
        right = x;
      }
    }
    if (left < 0 || right - left < W * 0.06) continue;
    rows.push({ y, left, right });
  }
  if (rows.length < 4) throw new Error("Could not trace a silhouette");

  const toX = (x) => (x / W - 0.5) * HALF_W * 2;
  const toY = (y) => (0.5 - (y - top) / (H - top)) * HALF_H * 2;

  const shape = new THREE.Shape();
  shape.moveTo(toX(rows[0].left), toY(rows[0].y));
  for (const r of rows) shape.lineTo(toX(r.left), toY(r.y));
  for (let i = rows.length - 1; i >= 0; i--) shape.lineTo(toX(r_at(rows, i)), toY(rows[i].y));
  shape.closePath();
  console.log(`traced ${rows.length} rows`);
  return shape;
}
const r_at = (rows, i) => rows[i].right;

/** UVs run 0..1 across the PHOTO, not the mesh's own box, so the artwork
 *  lands where it does in the source image and hotspots need no re-authoring. */
function normaliseUVs(geometry) {
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + HALF_W) / (HALF_W * 2);
    uv[i * 2 + 1] = (pos.getY(i) + HALF_H) / (HALF_H * 2);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

const geometry = new THREE.ExtrudeGeometry(sweaterShape(), {
  depth: 0.16,
  bevelEnabled: true,
  bevelThickness: 0.07,
  bevelSize: 0.06,
  bevelSegments: 3,
  curveSegments: 4,
});

// UVs first: they are defined against the photo's coordinate space, which
// centering would shift out from under them.
normaliseUVs(geometry);
geometry.center();
geometry.computeVertexNormals();

const mesh = new THREE.Mesh(
  geometry,
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 }),
);
mesh.name = "SweaterPlaceholder";

const scene = new THREE.Scene();
scene.name = "DeckThePixelsSweater";
scene.add(mesh);

new GLTFExporter().parse(
  scene,
  (result) => {
    mkdirSync("public/models", { recursive: true });
    writeFileSync("public/models/sweater-placeholder.glb", Buffer.from(result));
    console.log(`wrote public/models/sweater-placeholder.glb — ${(result.byteLength / 1024).toFixed(1)} KB`);
  },
  (err) => {
    console.error("GLTF export failed:", err);
    process.exit(1);
  },
  { binary: true },
);
