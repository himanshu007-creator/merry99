"use client";

import type { HeadCutout } from "./face";

/**
 * Composes the garment and the visitor's head into one image for the
 * Polaroid to frame.
 *
 * The artwork (public/sweater-cutout.png) is a clean flat-lay already matted
 * off its backdrop at build time — no model, no head, no hands. So this does
 * two things: give the garment some headroom to wear a head in, and drop the
 * visitor's head onto the collar.
 */

/** Built by scripts/make-sweater-glb.mjs from public/sweater.png. */
export const SWEATER_CUTOUT = "/sweater-cutout.png";

/* Measured against the cutout, which is capped at 1200px wide. */
const ART_W = 1200;
const ART_H = 858;

/** Where the chin sits, measured from the top of the artwork. */
const CHIN_FROM_ART_TOP = 104;

/**
 * Where a head goes: centre of the collar opening, the chin tucked INSIDE
 * it, and a target width.
 *
 * The chin sits just inside the collar's opening. The face is stamped OVER
 * the garment, so its feathered lower edge lands on the knitted ribbing and
 * blends into it.
 *
 * `width` is matched against BlazeFace's BOX, which is tighter than the
 * visible face — so this is well over the ~160px collar opening, which is
 * what makes the head read at the right scale against the shoulders.
 */
export const FACE_ANCHOR = {
  cx: Math.round(ART_W * 0.503),
  width: 265,
};

export type Skin = { r: number; g: number; b: number };

let cached: HTMLCanvasElement | null = null;

/**
 * The garment alone, at its own size.
 *
 * No headroom here: with nobody wearing it, a third of the frame would be
 * empty sky and the Polaroid would frame the garment far too small.
 * Headroom is added only when there is a head to put in it.
 */
export function buildPlate(cutout: HTMLImageElement): HTMLCanvasElement {
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = ART_W;
  canvas.height = ART_H;
  canvas.getContext("2d")!.drawImage(cutout, 0, 0, ART_W, ART_H);
  cached = canvas;
  return canvas;
}

/**
 * Composite a head cutout onto the plate, landing it on FACE_ANCHOR.
 *
 * The garment goes down FIRST and the face is stamped over it. Drawing the
 * head behind meant anything the oval did not catch — a jacket collar, a
 * shoulder — showed in the gap above the knitted collar, and any attempt to
 * close that gap pushed the chin behind the ribbing. On top, the feathered
 * oval is the only thing that can appear, and it always lands where it is
 * put.
 */
export function plateWithHead(
  cutout: HTMLImageElement,
  head: HeadCutout | null,
): HTMLCanvasElement {
  const plate = buildPlate(cutout);
  if (!head) return plate;

  const scale = FACE_ANCHOR.width / head.face.w;
  const faceCx = head.face.x + head.face.w / 2;
  const faceChin = head.face.y + head.face.h;

  // Work out the headroom from the head we actually have, rather than
  // reserving a fixed band. A hardcoded number either clips a large head or
  // leaves a strip of empty sky above a small one, and the Polaroid frames
  // whatever canvas it is given.
  const aboveChin = faceChin * scale;
  const headroom = Math.max(0, Math.ceil(aboveChin - CHIN_FROM_ART_TOP));

  const out = document.createElement("canvas");
  out.width = ART_W;
  out.height = ART_H + headroom;
  const ctx = out.getContext("2d")!;

  ctx.drawImage(plate, 0, headroom);
  ctx.drawImage(
    head.canvas,
    FACE_ANCHOR.cx - faceCx * scale,
    headroom + CHIN_FROM_ART_TOP - faceChin * scale,
    head.canvas.width * scale,
    head.canvas.height * scale,
  );

  return out;
}
