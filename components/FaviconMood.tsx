"use client";

import { useEffect, useRef } from "react";
import { useNowPlaying } from "@/lib/now-playing";

/**
 * Changes the tab icon and title when you leave, and again when you return.
 *
 * The icon is painted into a canvas and pushed into the <link> each frame,
 * not shipped as an animated GIF: Chrome has never animated GIF favicons,
 * and a canvas animates everywhere. It also means the record can spin at
 * whatever rate the browser is willing to give a background tab.
 *
 * Browsers throttle timers in hidden tabs — often to once a second — so the
 * record turns slowly while you are away. That is the platform working as
 * intended, not a bug to fight.
 */

const SIZE = 64;
const AWAY_DELAY = 400;
const BACK_DURATION = 2600;

export default function FaviconMood() {
  const { station, playing } = useNowPlaying();
  // Read inside the effect without making it a dependency: re-running the
  // whole listener setup every time a volume slider moves would be silly.
  const now = useRef({ station, playing });
  now.current = { station, playing };

  useEffect(() => {
    const link =
      document.querySelector<HTMLLinkElement>('link[rel~="icon"]') ??
      (() => {
        const el = document.createElement("link");
        el.rel = "icon";
        document.head.appendChild(el);
        return el;
      })();

    const originalIcon = link.getAttribute("href");
    const originalTitle = document.title;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext("2d")!;

    let frame = 0;
    let timer: number | undefined;
    let settle: number | undefined;

    const paint = (draw: (t: number) => void) => {
      draw(frame);
      link.href = canvas.toDataURL("image/png");
    };

    const restore = () => {
      window.clearInterval(timer);
      window.clearTimeout(settle);
      timer = undefined;
      settle = undefined;
      document.title = originalTitle;
      if (originalIcon) link.href = originalIcon;
    };

    const run = (draw: (t: number) => void, ms: number) => {
      window.clearInterval(timer);
      frame = 0;
      paint(draw);
      if (calm) return;
      timer = window.setInterval(() => {
        frame += 1;
        paint(draw);
      }, ms);
    };

    const onHidden = () => {
      const { station: name, playing: live } = now.current;
      document.title = live && name ? `♫ ${name}` : "🎄 Your sweater is waiting";
      run((t) => drawRecord(ctx, t, live), 90);
    };

    const onVisible = () => {
      window.clearInterval(timer);
      document.title = "👋 Oh good, you're back";
      run((t) => drawWave(ctx, t), 110);
      settle = window.setTimeout(restore, BACK_DURATION);
    };

    let hideTimer: number | undefined;
    const onChange = () => {
      window.clearTimeout(hideTimer);
      if (document.visibilityState === "hidden") {
        // A beat of delay, so flicking through tabs doesn't strobe the title.
        hideTimer = window.setTimeout(onHidden, AWAY_DELAY);
      } else {
        onVisible();
      }
    };

    document.addEventListener("visibilitychange", onChange);
    return () => {
      document.removeEventListener("visibilitychange", onChange);
      window.clearTimeout(hideTimer);
      restore();
    };
  }, []);

  return null;
}

/* ------------------------------------------------------------------ art */

/** A spinning 45. The off-centre label notch is what makes the spin read. */
function drawRecord(ctx: CanvasRenderingContext2D, frame: number, live: boolean) {
  const c = SIZE / 2;
  ctx.clearRect(0, 0, SIZE, SIZE);

  ctx.save();
  ctx.translate(c, c);
  ctx.rotate((frame * Math.PI) / 9);

  ctx.fillStyle = "#120a1f";
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,244,230,0.16)";
  ctx.lineWidth = 1.5;
  for (const r of [26, 22, 18]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // A highlight sweep, so it catches the light as it turns.
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 24, -0.5, 0.35);
  ctx.stroke();

  ctx.fillStyle = live ? "#b6ff2e" : "#ff2e88";
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#120a1f";
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  // The notch that proves it is turning.
  ctx.fillStyle = "rgba(7,4,14,0.55)";
  ctx.fillRect(5, -1.5, 6, 3);
  ctx.restore();
}

/** The tree again, with a star that bounces. Shown on the way back in. */
function drawWave(ctx: CanvasRenderingContext2D, frame: number) {
  ctx.clearRect(0, 0, SIZE, SIZE);

  ctx.fillStyle = "#ff2e88";
  ctx.beginPath();
  ctx.roundRect(1, 1, SIZE - 2, SIZE - 2, 15);
  ctx.fill();

  ctx.fillStyle = "#b6ff2e";
  ctx.beginPath();
  ctx.moveTo(32, 15);
  ctx.lineTo(53, 47);
  ctx.lineTo(11, 47);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#6b4a2f";
  ctx.fillRect(28, 45, 8, 12);

  const bounce = Math.sin(frame * 0.55) * 4;
  ctx.fillStyle = "#ffc219";
  ctx.beginPath();
  ctx.arc(32, 12 + bounce, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#07040e";
  ctx.beginPath();
  ctx.arc(32, 12 + bounce, 3, 0, Math.PI * 2);
  ctx.fill();
}
