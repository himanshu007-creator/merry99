"use client";

import {
  PALETTE,
  checkerBand,
  drawFooter,
  fitText,
  knitOverlay,
  wrapText,
  type Fonts,
} from "./export";
import { drawPolaroid } from "./polaroid";
import { SITE_NAME, SITE_YEAR } from "./site";
import { cardSerial, type CardState } from "./postcard-link";

/**
 * A real two-sided postcard, 3:2, drawn at export resolution.
 *
 * The faces are separate canvases because the card on screen is a 3D object
 * that flips — and because what you see on a face is pixel-for-pixel what
 * downloads, there being only one drawing routine per side.
 */

export const CARD_W = 1800;
export const CARD_H = 1200;

export const GREETINGS = [
  { id: "seasons", headline: "SEASON'S\nGREETINGS", kicker: "from the slop mines" },
  { id: "regenerating", headline: "HO HO\nHOLD ON", kicker: "regenerating…" },
  { id: "merry", headline: "MERRY\nSLOPMAS", kicker: "99% complete" },
] as const;

export const DEFAULT_MESSAGE =
  "Wishing you a context window that never fills and a build that passes first try.";

export type FaceInput = {
  card: CardState;
  /** The garment-and-head composite from plateWithHead(). */
  plate: HTMLCanvasElement | null;
  fonts: Fonts;
};

/* ------------------------------------------------------------------ front */

export function drawFront(ctx: CanvasRenderingContext2D, o: FaceInput) {
  const { card, fonts } = o;
  const greeting = GREETINGS[card.variant % GREETINGS.length];

  ctx.clearRect(0, 0, CARD_W, CARD_H);

  const bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  bg.addColorStop(0, "#2b1444");
  bg.addColorStop(0.5, PALETTE.ink);
  bg.addColorStop(1, "#38102a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  for (const [cx, cy, r, colour, alpha] of [
    [CARD_W * 0.28, CARD_H * 0.3, CARD_W * 0.38, "255,46,136", 0.3],
    [CARD_W * 0.84, CARD_H * 0.8, CARD_W * 0.3, "182,255,46", 0.18],
  ] as const) {
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, `rgba(${colour},${alpha})`);
    glow.addColorStop(1, `rgba(${colour},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  }
  knitOverlay(ctx, 0, 0, CARD_W, CARD_H, 0.035);

  drawPolaroid(ctx, CARD_W * 0.3, CARD_H * 0.5, 620, card.tilt, {
    mode: "face-on-sweater",
    plate: o.plate,
    photo: null,
    caption: card.caption,
    fonts,
  });

  /* Greeting, right of the Polaroid. Shrunk to fit — "GREETINGS" in a display
     face is far wider than "HOLD ON". */
  const gx = CARD_W * 0.6;
  const gWidth = CARD_W - gx - 90;
  const lines = greeting.headline.split("\n");
  ctx.textBaseline = "alphabetic";

  const headSize = Math.min(
    ...lines.map((line) => fitText(ctx, line, gWidth, 96, fonts.display, 44)),
  );
  ctx.font = `${headSize}px ${fonts.display}`;
  const lead = headSize * 1.08;
  const headTop = CARD_H * 0.5 - ((lines.length - 1) * lead) / 2;
  lines.forEach((line, i) => {
    ctx.fillStyle = i % 2 ? PALETTE.lime : PALETTE.pink;
    ctx.fillText(line, gx, headTop + i * lead);
  });

  ctx.fillStyle = PALETTE.cream;
  fitText(ctx, greeting.kicker, gWidth, 36, fonts.pixel, 22);
  ctx.fillText(greeting.kicker, gx, headTop + lines.length * lead + 12);

  corners(ctx, fonts, [
    `POSTCARD · ${SITE_NAME.toUpperCase()}`,
    `No. ${cardSerial(card)}`,
    `${SITE_YEAR} EDITION`,
    "0 TOKENS REMAINING",
  ]);

  checkerBand(ctx, 0, CARD_H - 14, CARD_W, 14, 14);
}

/* ------------------------------------------------------------------- back */

export async function drawBack(
  ctx: CanvasRenderingContext2D,
  o: FaceInput,
  shareUrl: string,
) {
  const { card, fonts } = o;

  ctx.clearRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  knitOverlay(ctx, 0, 0, CARD_W, CARD_H, 0.016);

  const pad = 76;
  const footerH = 132;
  const bodyTop = pad + 24;
  const bodyBottom = CARD_H - footerH - 40;
  const midX = CARD_W * 0.52;

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = PALETTE.cranberry;
  ctx.font = `30px ${fonts.pixel}`;
  ctx.fillText("MESSAGE", pad, bodyTop + 10);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `42px ${fonts.body}`;
  const message = card.message.trim() || DEFAULT_MESSAGE;
  const msgLines = wrapText(ctx, message, midX - pad - 80).slice(0, 8);
  msgLines.forEach((line, i) => ctx.fillText(line, pad, bodyTop + 86 + i * 58));

  ctx.font = `32px ${fonts.pixel}`;
  ctx.fillText(
    `— ${card.from.trim() || "someone with great taste"}`,
    pad,
    bodyTop + 102 + msgLines.length * 58,
  );

  // The divider every postcard has.
  ctx.save();
  ctx.strokeStyle = "rgba(7,4,14,0.32)";
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 13]);
  ctx.beginPath();
  ctx.moveTo(midX, bodyTop);
  ctx.lineTo(midX, bodyBottom);
  ctx.stroke();
  ctx.restore();

  const addrX = midX + 70;
  const addrW = CARD_W - pad - addrX;

  drawStamp(ctx, CARD_W - pad - 190, bodyTop - 14, 190, 222, fonts);

  ctx.fillStyle = PALETTE.cranberry;
  ctx.font = `30px ${fonts.pixel}`;
  ctx.fillText("TO", addrX, bodyTop + 10);

  ctx.fillStyle = PALETTE.ink;
  const toLines = (() => {
    fitText(ctx, card.to.trim() || "You", addrW - 230, 52, fonts.display, 30);
    return wrapText(ctx, card.to.trim() || "You", addrW - 230).slice(0, 2);
  })();
  toLines.forEach((line, i) => ctx.fillText(line, addrX, bodyTop + 86 + i * 62));

  ctx.strokeStyle = "rgba(7,4,14,0.22)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const y = bodyTop + 140 + toLines.length * 62 + i * 64;
    if (y > bodyBottom - 50) break;
    ctx.beginPath();
    ctx.moveTo(addrX, y);
    ctx.lineTo(addrX + addrW, y);
    ctx.stroke();
  }

  ctx.fillStyle = PALETTE.cocoa;
  ctx.font = `28px ${fonts.pixel}`;
  ctx.fillText(`c/o the ${SITE_YEAR} context window`, addrX, bodyBottom - 6);

  await drawFooter(ctx, {
    x: 0,
    y: CARD_H - footerH,
    w: CARD_W,
    h: footerH,
    fonts,
    url: shareUrl,
  });
}

/* ----------------------------------------------------------------- pieces */

/** Monospace labels in the four corners, machine-stamped rather than typeset. */
function corners(ctx: CanvasRenderingContext2D, fonts: Fonts, labels: [string, string, string, string]) {
  const pad = 54;
  ctx.save();
  ctx.font = `26px ${fonts.pixel}`;
  ctx.fillStyle = "rgba(255,244,230,0.55)";
  ctx.textBaseline = "top";
  ctx.fillText(labels[0], pad, pad);
  ctx.textAlign = "right";
  ctx.fillText(labels[1], CARD_W - pad, pad);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(labels[2], pad, CARD_H - pad);
  ctx.textAlign = "right";
  ctx.fillText(labels[3], CARD_W - pad, CARD_H - pad);
  ctx.restore();
}

/** A knitted "stamp" with the banana star on it. */
function drawStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fonts: Fonts,
) {
  ctx.save();
  ctx.fillStyle = PALETTE.cream;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.setLineDash([11, 9]);
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  const inset = 15;
  ctx.fillStyle = PALETTE.ink2;
  ctx.fillRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
  knitOverlay(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, 0.09);

  const cx = x + w / 2;
  const cy = y + h / 2 - 8;
  ctx.fillStyle = PALETTE.mustard;
  ctx.beginPath();
  ctx.moveTo(cx - 46, cy - 30);
  ctx.quadraticCurveTo(cx - 6, cy + 50, cx + 48, cy + 19);
  ctx.quadraticCurveTo(cx + 6, cy + 21, cx - 29, cy - 32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = PALETTE.lime;
  ctx.font = `23px ${fonts.pixel}`;
  ctx.textAlign = "center";
  ctx.fillText("0 TOKENS", cx, y + h - 26);
  ctx.textAlign = "left";
  ctx.restore();
}
