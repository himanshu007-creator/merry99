"use client";

import {
  PALETTE,
  checkerBand,
  drawFooter,
  fitText,
  type Fonts,
} from "./export";
import { drawPolaroid, type PolaroidMode } from "./polaroid";
import { SITE_NAME, SITE_YEAR } from "./site";
import { drawSticker, type StickerId } from "./stickers";

/** One composer, four aspect ratios. Each preset just changes the box. */
export const PRESETS = {
  square: { w: 1080, h: 1080, label: "Instagram post", hint: "1:1" },
  story: { w: 1080, h: 1920, label: "Story · WhatsApp status", hint: "9:16" },
  wide: { w: 1600, h: 900, label: "X", hint: "16:9" },
  link: { w: 1200, h: 627, label: "LinkedIn", hint: "1.91:1" },
} as const;

export type PresetId = keyof typeof PRESETS;
export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

/** Stickers are normalised to the card area, so moving one on the square
 *  leaves it in the same relative spot on the story. */
export type Placed = {
  uid: number;
  id: StickerId;
  x: number;
  y: number;
  scale: number;
  rotation: number;
};

export type ComposeInput = {
  mode: PolaroidMode;
  /** The garment-and-head composite from plateWithHead(). */
  plate: HTMLCanvasElement | null;
  photo: (CanvasImageSource & { width: number; height: number }) | null;
  stickers: Placed[];
  caption: string;
  tilt: number;
  fonts: Fonts;
  url: string;
  /** Selection ring — preview only, never exported. */
  highlight?: number | null;
};

/** The drawable area above the footer. Shared by compose and hit-testing. */
export function cardArea(preset: PresetId) {
  const { w, h } = PRESETS[preset];
  const footer = Math.round(Math.min(w, h) * 0.105);
  return { x: 0, y: 0, w, h: h - footer, footer, canvasW: w, canvasH: h };
}

/** Wide formats put the Polaroid beside the text instead of under it. */
const isWide = (preset: PresetId) => PRESETS[preset].w / PRESETS[preset].h > 1.3;

export async function composeCard(
  ctx: CanvasRenderingContext2D,
  preset: PresetId,
  input: ComposeInput,
) {
  const area = cardArea(preset);
  const { canvasW, canvasH } = area;
  const unit = Math.min(area.w, area.h);

  ctx.clearRect(0, 0, canvasW, canvasH);

  /* --- backdrop --------------------------------------------------------- */
  const bg = ctx.createLinearGradient(0, 0, canvasW, canvasH);
  bg.addColorStop(0, "#1d0f33");
  bg.addColorStop(0.5, PALETTE.ink);
  bg.addColorStop(1, "#2a0a1e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Two soft auras, matching the 3D scene's backdrop.
  for (const [cx, cy, r, colour, alpha] of [
    [canvasW * 0.22, area.h * 0.24, unit * 0.75, "255,46,136", 0.3],
    [canvasW * 0.82, area.h * 0.8, unit * 0.68, "182,255,46", 0.18],
  ] as const) {
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, `rgba(${colour},${alpha})`);
    glow.addColorStop(1, `rgba(${colour},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvasW, area.h);
  }

  /* --- layout ----------------------------------------------------------- */
  const wide = isWide(preset);
  const pad = unit * 0.07;

  let polaroidW: number;
  let polaroidCx: number;
  let polaroidCy: number;

  if (wide) {
    polaroidW = Math.min(area.w * 0.36, (area.h - pad * 2) / 1.22);
    polaroidCx = area.w * 0.27;
    polaroidCy = area.h / 2;
  } else {
    // 0.70 (not 0.76) and a lower centre: the headline sits above, and at
    // 1:1 the taller Polaroid ran straight through it.
    polaroidW = Math.min(area.w - pad * 2, (area.h * 0.74) / 1.22);
    polaroidCx = area.w / 2;
    polaroidCy = area.h * 0.585;
  }

  drawPolaroid(ctx, polaroidCx, polaroidCy, polaroidW, input.tilt, {
    mode: input.mode,
    plate: input.plate,
    photo: input.photo,
    caption: input.caption,
    fonts: input.fonts,
  });

  /* --- type ------------------------------------------------------------- */
  ctx.save();
  ctx.textBaseline = "alphabetic";
  if (wide) {
    const tx = area.w * 0.52;
    const maxW = area.w - tx - pad;
    ctx.fillStyle = PALETTE.lime;
    ctx.font = `${unit * 0.038}px ${input.fonts.pixel}`;
    ctx.fillText(`${SITE_NAME.toUpperCase()} · ${SITE_YEAR}`, tx, area.h * 0.34, maxW);

    const headSize = Math.min(
      fitText(ctx, "THE UGLIEST", maxW, unit * 0.1, input.fonts.display),
      fitText(ctx, `SWEATER OF ${SITE_YEAR}`, maxW, unit * 0.1, input.fonts.display),
    );
    ctx.font = `${headSize}px ${input.fonts.display}`;
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText("THE UGLIEST", tx, area.h * 0.49);
    ctx.fillStyle = PALETTE.pink;
    ctx.fillText(`SWEATER OF ${SITE_YEAR}`, tx, area.h * 0.49 + headSize * 1.12);

    ctx.fillStyle = "rgba(255,244,230,0.62)";
    ctx.font = `${unit * 0.04}px ${input.fonts.body}`;
    ctx.fillText("15 jokes. One hideous garment.", tx, area.h * 0.73, maxW);
  } else {
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.lime;
    ctx.font = `${unit * 0.034}px ${input.fonts.pixel}`;
    ctx.fillText(`${SITE_NAME.toUpperCase()} · ${SITE_YEAR}`, area.w / 2, area.h * 0.072);

    ctx.fillStyle = PALETTE.cream;
    fitText(ctx, "THE UGLIEST SWEATER", area.w - pad * 2, unit * 0.072, input.fonts.display);
    ctx.fillText("THE UGLIEST SWEATER", area.w / 2, area.h * 0.135);
    ctx.textAlign = "left";
  }
  ctx.restore();

  /* --- stickers, over everything ---------------------------------------- */
  for (const s of input.stickers) {
    const px = s.x * area.w;
    const py = s.y * area.h;
    drawSticker(ctx, s.id, px, py, unit * 0.18 * s.scale, s.rotation);

    if (input.highlight === s.uid) {
      ctx.strokeStyle = PALETTE.lime;
      ctx.lineWidth = Math.max(2, unit * 0.005);
      ctx.setLineDash([unit * 0.018, unit * 0.013]);
      ctx.beginPath();
      ctx.arc(px, py, unit * 0.18 * s.scale * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  /* --- footer ----------------------------------------------------------- */
  checkerBand(ctx, 0, area.h - Math.max(5, unit * 0.008), canvasW, Math.max(5, unit * 0.008), Math.round(unit * 0.018));

  await drawFooter(ctx, {
    x: 0,
    y: canvasH - area.footer,
    w: canvasW,
    h: area.footer,
    fonts: input.fonts,
    url: input.url,
  });
}

/** Topmost sticker under a normalised point, or null. */
export function stickerAt(
  stickers: Placed[],
  nx: number,
  ny: number,
  preset: PresetId,
): Placed | null {
  const area = cardArea(preset);
  const unit = Math.min(area.w, area.h);
  for (let i = stickers.length - 1; i >= 0; i--) {
    const s = stickers[i];
    const dx = (nx - s.x) * area.w;
    const dy = (ny - s.y) * area.h;
    if (Math.hypot(dx, dy) < unit * 0.18 * s.scale * 0.85) return s;
  }
  return null;
}
