"use client";

import { useEffect, useState } from "react";
import { useProgress } from "@react-three/drei";
import { SITE_NAME } from "@/lib/site";

/**
 * Covers the first paint while the 24 MB garment scan downloads.
 *
 * `useProgress` is fed by three.js's DefaultLoadingManager, so this is real
 * byte progress rather than a decorative spinner.
 *
 * Two escape hatches, because a loading screen that can trap someone is
 * worse than no loading screen: it dismisses itself after MAX_WAIT whatever
 * the network is doing, and there is a skip button from the first second.
 * The page is fully usable underneath either way — the lightweight traced
 * garment is already on screen, and the scan swaps in whenever it lands.
 */

const MAX_WAIT = 14000;

export default function Splash() {
  const { progress, active } = useProgress();
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const bail = window.setTimeout(() => setDismissed(true), MAX_WAIT);
    return () => window.clearTimeout(bail);
  }, []);

  // Give the scene a beat to settle after the last asset resolves.
  useEffect(() => {
    if (active || progress < 100) return;
    const t = window.setTimeout(() => setDismissed(true), 450);
    return () => window.clearTimeout(t);
  }, [active, progress]);

  const hidden = dismissed || !mounted;

  return (
    <div
      aria-hidden={hidden}
      role="status"
      aria-live="polite"
      className={[
        "fixed inset-0 z-[90] grid place-items-center bg-ink transition-opacity duration-700",
        hidden ? "pointer-events-none opacity-0" : "opacity-100",
      ].join(" ")}
    >
      <div className="w-[min(26rem,calc(100vw-3rem))] px-6 text-center">
        <p className="font-pixel text-[11px] tracking-[0.4em] text-lime uppercase">
          {SITE_NAME}
        </p>
        <p className="mt-4 font-display text-2xl leading-tight text-cream">
          Knitting the sweater
        </p>
        <p className="mt-2 text-sm text-cream/55">
          Twenty-four megabytes of photogrammetry. Nothing was simplified away —
          that cable around the collar is real geometry.
        </p>

        <div className="knit mt-6 h-3 w-full overflow-hidden rounded-full border-2 border-cream/25 bg-ink-2">
          <div
            className="h-full rounded-full bg-lime transition-[width] duration-300 ease-out"
            style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
          />
        </div>
        <p className="mt-2 font-pixel text-[11px] text-cream/45">
          {Math.round(progress)}%
        </p>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="mt-6 rounded-full border-2 border-cream/25 px-5 py-2 font-pixel text-[11px] text-cream/70 transition-colors hover:border-lime hover:text-lime"
        >
          Skip — I'll take the light one
        </button>
      </div>
    </div>
  );
}
