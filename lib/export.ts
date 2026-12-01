"use client";

import QRCode from "qrcode";
import { SITE_LABEL, SITE_NAME } from "./site";

/* Shared plumbing for every image this site hands the user. */

export const PALETTE = {
  pink: "#ff2e88",
  lime: "#b6ff2e",
  mustard: "#ffc219",
  cranberry: "#c4123c",
  chrome: "#d8dee9",
  cocoa: "#6b4a2f",
  cream: "#fff4e6",
  ink: "#07040e",
  ink2: "#150c26",
} as const;

/**
 * next/font generates obfuscated family names, so canvas can't use
 * "Rubik Mono One" by name. Resolve what the CSS variable actually points at.
 */
export function resolveFont(cssVar: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;font-family:var(${cssVar})`;
  document.body.appendChild(probe);
  const family = getComputedStyle(probe).fontFamily;
  probe.remove();
  return family || fallback;
}

export type Fonts = { display: string; pixel: string; body: string };

/**
 * Canvas silently falls back to a default face if the webfont hasn't landed,
 * and the bug only shows up in the downloaded file. Always await this.
 */
export async function readyFonts(): Promise<Fonts> {
  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }
  return {
    display: resolveFont("--font-display", "system-ui"),
    pixel: resolveFont("--font-pixel", "monospace"),
    body: resolveFont("--font-geist-sans", "system-ui"),
  };
}

const qrCache = new Map<string, Promise<HTMLImageElement>>();

/** QR pointing back at the site, cached so repeated redraws are free. */
export function qrImage(text: string): Promise<HTMLImageElement> {
  const hit = qrCache.get(text);
  if (hit) return hit;

  const pending = QRCode.toDataURL(text, {
    margin: 1,
    width: 512,
    errorCorrectionLevel: "M",
    color: { dark: PALETTE.ink, light: PALETTE.cream },
  }).then(loadImage);

  qrCache.set(text, pending);
  return pending;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

/** Source rect that fills `dw x dh` from `img` without distorting it. */
export function coverRect(img: { width: number; height: number }, dw: number, dh: number) {
  const scale = Math.max(dw / img.width, dh / img.height);
  const w = dw / scale;
  const h = dh / scale;
  return { sx: (img.width - w) / 2, sy: (img.height - h) / 2, sw: w, sh: h };
}

/**
 * Set ctx.font to the largest size at which `text` fits `maxWidth`.
 * Display faces vary wildly in width per character, so measuring beats
 * guessing a size that happens to work for one string and clips the next.
 * Returns the size actually used.
 */
export function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  family: string,
  minSize = startSize * 0.45,
): number {
  let size = startSize;
  ctx.font = `${size}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && size > minSize) {
    size -= Math.max(1, startSize * 0.03);
    ctx.font = `${size}px ${family}`;
  }
  return size;
}

/** Word-wrap into `maxWidth`, honouring explicit newlines. Returns the lines. */
export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    if (!paragraph.trim()) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** The knit stitch texture, drawn as a repeating diagonal weave. */
export function knitOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  strength = 0.1,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.lineWidth = Math.max(1, w / 420);
  const step = Math.max(4, w / 150);
  for (let i = -h; i < w + h; i += step) {
    ctx.strokeStyle = `rgba(255,255,255,${strength})`;
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
    ctx.strokeStyle = `rgba(0,0,0,${strength * 1.6})`;
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + h, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Photoshop's transparency grid, in the sweater's hem colours. */
export function checkerBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cell = 18,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = PALETTE.lime;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = PALETTE.pink;
  for (let cy = 0; cy < h; cy += cell) {
    for (let cx = 0; cx < w; cx += cell) {
      if (((cx / cell) | 0) % 2 === ((cy / cell) | 0) % 2) {
        ctx.fillRect(x + cx, y + cy, cell, cell);
      }
    }
  }
  ctx.restore();
}

/**
 * The strip every exported asset carries: wordmark, URL and a scannable QR,
 * so a screenshot of a screenshot still leads someone back here.
 */
export async function drawFooter(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    w: number;
    h: number;
    fonts: Fonts;
    url: string;
    bg?: string;
    fg?: string;
  },
) {
  const { x, y, w, h, fonts, url } = opts;
  const bg = opts.bg ?? PALETTE.ink;
  const fg = opts.fg ?? PALETTE.cream;

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  const pad = h * 0.18;
  const qrSize = h - pad * 2;

  try {
    const qr = await qrImage(url);
    ctx.drawImage(qr, x + w - qrSize - pad, y + pad, qrSize, qrSize);
  } catch {
    // No QR is better than no card. The printed URL still works.
  }

  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.lime;
  ctx.font = `${h * 0.3}px ${fonts.display}`;
  ctx.fillText(SITE_NAME, x + pad, y + h * 0.38);

  ctx.fillStyle = fg;
  ctx.font = `${h * 0.2}px ${fonts.pixel}`;
  ctx.fillText(SITE_LABEL, x + pad, y + h * 0.68);

  ctx.restore();
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoking immediately races the download in Safari.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png"): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Canvas export failed"))),
      type,
      0.95,
    ),
  );
}

/** Filesystem-safe fragment from user input, for filenames. */
export function slug(input: string, fallback: string): string {
  const out = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  return out || fallback;
}
