"use client";

import { PALETTE } from "./export";

/**
 * Stickers drawn in code rather than shipped as PNGs.
 *
 * They are flat vector shapes in six colours, so code is smaller than the
 * images would be, they stay crisp at 1080px and at 1920px, and they recolour
 * with the palette instead of needing a re-export.
 *
 * Each draws into a `size x size` box centred on the origin.
 */

export type StickerId =
  | "banana"
  | "tree"
  | "eye"
  | "loading"
  | "bluescreen"
  | "pompom";

export const STICKERS: { id: StickerId; label: string }[] = [
  { id: "banana", label: "Banana star" },
  { id: "tree", label: "Low-poly tree" },
  { id: "eye", label: "Googly eye" },
  { id: "loading", label: "99% bar" },
  { id: "bluescreen", label: "Blue screen" },
  { id: "pompom", label: "Pompom" },
];

function outline(ctx: CanvasRenderingContext2D, s: number) {
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = Math.max(2, s * 0.045);
  ctx.lineJoin = "round";
  ctx.stroke();
}

const DRAW: Record<StickerId, (ctx: CanvasRenderingContext2D, s: number) => void> = {
  banana(ctx, s) {
    ctx.fillStyle = PALETTE.mustard;
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, -s * 0.26);
    ctx.quadraticCurveTo(-s * 0.06, s * 0.46, s * 0.44, s * 0.17);
    ctx.quadraticCurveTo(s * 0.06, s * 0.19, -s * 0.27, -s * 0.28);
    ctx.closePath();
    ctx.fill();
    outline(ctx, s);

    ctx.fillStyle = PALETTE.cocoa;
    ctx.beginPath();
    ctx.ellipse(-s * 0.38, -s * 0.3, s * 0.07, s * 0.05, -0.6, 0, Math.PI * 2);
    ctx.fill();
  },

  tree(ctx, s) {
    const tiers: [number, number, string][] = [
      [-s * 0.34, 0.34, PALETTE.lime],
      [-s * 0.06, 0.42, PALETTE.pink],
      [s * 0.24, 0.5, PALETTE.lime],
    ];
    for (const [y, w, fill] of tiers) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, y - s * 0.26);
      ctx.lineTo(s * w, y + s * 0.1);
      ctx.lineTo(-s * w, y + s * 0.1);
      ctx.closePath();
      ctx.fill();
      outline(ctx, s);
    }
    ctx.fillStyle = PALETTE.cocoa;
    ctx.fillRect(-s * 0.07, s * 0.32, s * 0.14, s * 0.16);
    ctx.fillStyle = PALETTE.mustard;
    ctx.beginPath();
    ctx.arc(0, -s * 0.46, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx, s);
  },

  eye(ctx, s) {
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx, s);
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    // Pupil sits low and off-centre — that's what makes googly eyes funny.
    ctx.arc(s * 0.08, s * 0.14, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.arc(-s * 0.14, -s * 0.16, s * 0.08, 0, Math.PI * 2);
    ctx.fill();
  },

  loading(ctx, s) {
    const w = s * 0.92;
    const h = s * 0.3;
    ctx.fillStyle = PALETTE.chrome;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    outline(ctx, s);
    const inset = s * 0.05;
    ctx.fillStyle = PALETTE.ink2;
    ctx.fillRect(-w / 2 + inset, -h / 2 + inset, w - inset * 2, h - inset * 2);
    ctx.fillStyle = PALETTE.lime;
    ctx.fillRect(-w / 2 + inset, -h / 2 + inset, (w - inset * 2) * 0.99, h - inset * 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `${s * 0.17}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("99%", 0, 0);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  },

  bluescreen(ctx, s) {
    ctx.fillStyle = "#1a4fd6";
    ctx.fillRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84);
    outline(ctx, s);
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.lineCap = "round";
    // :(
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, -s * 0.12);
    ctx.lineTo(-s * 0.18, -s * 0.02);
    ctx.moveTo(s * 0.18, -s * 0.12);
    ctx.lineTo(s * 0.18, -s * 0.02);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, s * 0.3, s * 0.2, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  },

  pompom(ctx, s) {
    const colors = [PALETTE.pink, PALETTE.mustard, PALETTE.lime];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const r = s * (0.22 + (i % 3) * 0.07);
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.cranberry;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  },
};

export function drawSticker(
  ctx: CanvasRenderingContext2D,
  id: StickerId,
  x: number,
  y: number,
  size: number,
  rotation: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  DRAW[id](ctx, size);
  ctx.restore();
}
