"use client";

import { PALETTE, coverRect, knitOverlay, type Fonts } from "./export";

/**
 * A tilted Polaroid — the shared centrepiece of both the photobooth card and
 * the postcard.
 *
 * In `face-on-sweater` mode the photo window shows a composite built by
 * lib/sweater-plate.ts: the garment matted off its studio backdrop, the
 * original model's head removed, the visitor's head dropped onto the same
 * anchor, and the one visible hand recoloured to their skin tone. All this
 * module does is frame it.
 */

/** Source photo aspect, so the plate never stretches. */
const PLATE_ASPECT = 1018 / 828;

/**
 * Fit the plate's FULL width. Any overscan clips the sleeve ends, and
 * cropped sleeves were the first thing anyone noticed.
 */
const PLATE_OVERSCAN = 1.0;

export type PolaroidMode = "face-on-sweater" | "photo";

export type PolaroidInput = {
  mode: PolaroidMode;
  /** The garment-and-head composite from plateWithHead(). */
  plate: HTMLCanvasElement | null;
  /** The raw capture, used whole in `photo` mode. */
  photo: (CanvasImageSource & { width: number; height: number }) | null;
  caption: string;
  fonts: Fonts;
};

const BORDER = 0.055;
const WINDOW_RATIO = 1.06; // window height / window width

/** Outer height for a given width. Callers need this to lay the card out. */
export const polaroidHeight = (width: number) => width * 1.22;

export function drawPolaroid(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  tilt: number,
  input: PolaroidInput,
) {
  const border = width * BORDER;
  const windowW = width - border * 2;
  const windowH = windowW * WINDOW_RATIO;
  const height = polaroidHeight(width);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.translate(-width / 2, -height / 2);

  /* --- paper + shadow --------------------------------------------------- */
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = width * 0.08;
  ctx.shadowOffsetY = width * 0.03;
  ctx.fillStyle = "#f7f3ea";
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, width * 0.012);
  ctx.fill();
  ctx.restore();

  /* --- photo window ----------------------------------------------------- */
  const wx = border;
  const wy = border;

  ctx.save();
  ctx.beginPath();
  ctx.rect(wx, wy, windowW, windowH);
  ctx.clip();

  const sky = ctx.createLinearGradient(wx, wy, wx, wy + windowH);
  sky.addColorStop(0, "#32174f");
  sky.addColorStop(0.5, "#1a0c2e");
  sky.addColorStop(1, "#0b0618");
  ctx.fillStyle = sky;
  ctx.fillRect(wx, wy, windowW, windowH);

  // A soft pool of light behind the garment, so it isn't floating in a void.
  const pool = ctx.createRadialGradient(
    wx + windowW / 2,
    wy + windowH * 0.62,
    0,
    wx + windowW / 2,
    wy + windowH * 0.62,
    windowW * 0.72,
  );
  pool.addColorStop(0, "rgba(255,46,136,0.26)");
  pool.addColorStop(1, "rgba(255,46,136,0)");
  ctx.fillStyle = pool;
  ctx.fillRect(wx, wy, windowW, windowH);

  if (input.mode === "photo" && input.photo) {
    const { sx, sy, sw, sh } = coverRect(input.photo, windowW, windowH);
    ctx.drawImage(input.photo, sx, sy, sw, sh, wx, wy, windowW, windowH);
  } else if (input.plate) {
    // Measured off the plate itself, not a constant: the artwork's
    // proportions changed once and a stale ratio squashed the garment.
    const aspect = input.plate.width / input.plate.height;
    let drawW = windowW * PLATE_OVERSCAN;
    let drawH = drawW / aspect;
    // Contain, never crop — a clipped sleeve is the whole joke missing.
    if (drawH > windowH) {
      drawH = windowH;
      drawW = drawH * aspect;
    }
    ctx.drawImage(
      input.plate,
      wx + (windowW - drawW) / 2,
      wy + (windowH - drawH) / 2,
      drawW,
      drawH,
    );
  }

  knitOverlay(ctx, wx, wy, windowW, windowH, 0.03);
  ctx.restore();

  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = Math.max(1, width * 0.004);
  ctx.strokeRect(wx, wy, windowW, windowH);

  /* --- caption strip ---------------------------------------------------- */
  const caption = input.caption.trim();
  if (caption) {
    const stripTop = wy + windowH;
    const stripH = height - stripTop - border * 0.4;
    ctx.save();
    ctx.translate(width / 2, stripTop + stripH / 2);
    // Hand-written captions are never quite straight.
    ctx.rotate(-0.018);
    ctx.fillStyle = "#2b2038";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let fontSize = width * 0.08;
    ctx.font = `${fontSize}px ${input.fonts.pixel}`;
    const maxWidth = windowW * 0.94;
    while (ctx.measureText(caption).width > maxWidth && fontSize > width * 0.034) {
      fontSize -= width * 0.004;
      ctx.font = `${fontSize}px ${input.fonts.pixel}`;
    }
    ctx.fillText(caption, 0, 0, maxWidth);
    ctx.restore();
  }

  /* --- washi tape, top-left -------------------------------------------- */
  ctx.save();
  ctx.translate(width * 0.16, -width * 0.005);
  ctx.rotate(-0.42);
  const tapeW = width * 0.26;
  const tapeH = width * 0.072;
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = PALETTE.lime;
  ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
  ctx.fillStyle = "rgba(255,46,136,0.55)";
  for (let i = -tapeW / 2; i < tapeW / 2; i += tapeH * 0.5) {
    ctx.fillRect(i, -tapeH / 2, tapeH * 0.25, tapeH);
  }
  ctx.restore();

  ctx.restore();
}
