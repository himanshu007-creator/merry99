"use client";

import { useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { HOTSPOTS } from "@/data/hotspots";
import { focusHotspot, selectHotspot, useFocusedHotspot, useSelectedHotspot } from "@/lib/selection";
import { uvToLocal } from "./geometry";

/**
 * The numbered pointers floating over the garment.
 *
 * Visibility follows the garment's own reveal rather than a separate
 * observer: a pin is part of the sweater, so when the studios fade the
 * garment out the pins go with it. Watching the breakdown section instead
 * left them hanging over the postcard at the section boundary.
 *
 * Three states, so the scroll always says where you are:
 *   dormant  garment faded — dim, small, not clickable
 *   waiting  in the breakdown — a numbered dot
 *   focused  the one the scroll has arrived at — grows, pulses, and unfurls
 *            a label naming the part and the joke
 *
 * These are decorative duplicates of the accessible list in Breakdown.tsx:
 * the canvas is aria-hidden and the pins are out of the tab order, so
 * keyboard and screen-reader users get exactly one copy of the 13.
 */
export default function Hotspots({
  revealRef,
}: {
  revealRef: React.RefObject<number>;
}) {
  const selected = useSelectedHotspot();
  const focused = useFocusedHotspot();
  const [active, setActive] = useState(false);

  // Read the per-frame reveal, but re-render only when it crosses the
  // threshold — this callback runs 60 times a second.
  useFrame(() => {
    const next = revealRef.current > 0.55;
    if (next !== active) setActive(next);
  });

  return (
    <>
      {HOTSPOTS.map((spot) => {
        const isOpen = selected === spot.id;
        const isFocused = focused === spot.id;
        const lit = isOpen || isFocused;
        // Breakdown.tsx puts the card on the right for left-of-centre
        // hotspots, so the label goes the other way or it reads straight into
        // the card it duplicates.
        const labelLeft = spot.uv[0] < 0.5;

        return (
          <Html
            key={spot.id}
            position={uvToLocal(spot.uv[0], spot.uv[1])}
            center
            distanceFactor={3.4}
            zIndexRange={[lit ? 30 : 20, 0]}
            style={{
              pointerEvents: active ? "auto" : "none",
              opacity: active ? 1 : 0.16,
              transform: `scale(${active ? 1 : 0.55})`,
              transition: "opacity 500ms ease, transform 500ms ease",
            }}
          >
            <div className="relative" aria-hidden="true">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => selectHotspot(isOpen ? null : spot.id)}
                onPointerEnter={() => active && focusHotspot(spot.id)}
                className={[
                  "knit relative grid h-9 w-9 place-items-center rounded-full border-2 font-display text-[13px] leading-none",
                  "transition-[transform,background-color,box-shadow] duration-300 will-change-transform",
                  isOpen
                    ? "scale-125 border-cream bg-lime text-ink shadow-[0_0_0_7px_rgba(182,255,46,0.22)]"
                    : isFocused
                      ? "scale-110 border-cream bg-mustard text-ink shadow-[0_0_0_6px_rgba(255,194,25,0.2)]"
                      : "border-cream/70 bg-pink text-cream hover:scale-110",
                ].join(" ")}
              >
                {spot.n}
                {isFocused && !isOpen && (
                  <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-mustard/50" />
                )}
              </button>

              {/*
                Absolutely positioned, not in flow: <Html center> centres this
                wrapper on the anchor, so a label that took part in layout
                would shove the numbered dot off the thing it points at.
              */}
              <div
                className={[
                  // Hidden on phones: the chip is wider than the viewport,
                  // and Breakdown.tsx already shows the same words there.
                  "pointer-events-none absolute top-1/2 hidden -translate-y-1/2 items-center gap-2 sm:flex",
                  labelLeft ? "right-full mr-2 flex-row-reverse" : "left-full ml-2",
                  "transition-all duration-300 ease-out",
                  lit
                    ? "opacity-100 translate-x-0"
                    : labelLeft
                      ? "-translate-x-1 opacity-0"
                      : "translate-x-1 opacity-0",
                ].join(" ")}
              >
                <span className="h-px w-5 shrink-0 bg-cream/50" />
                <span
                  className={[
                    "whitespace-nowrap rounded-full border px-3 py-1.5 backdrop-blur-md",
                    isOpen ? "border-lime/70 bg-ink/90" : "border-mustard/60 bg-ink/85",
                  ].join(" ")}
                >
                  <span className="block font-pixel text-[9px] tracking-[0.18em] text-mustard uppercase">
                    {spot.part}
                  </span>
                  <span className="block font-display text-[11px] leading-tight text-cream">
                    {spot.joke}
                  </span>
                </span>
              </div>
            </div>
          </Html>
        );
      })}
    </>
  );
}
