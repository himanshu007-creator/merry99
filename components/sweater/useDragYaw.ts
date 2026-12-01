"use client";

import { useEffect, useRef } from "react";

/**
 * Click-and-hold anywhere on the background to swing the garment a few
 * degrees, then let go and it eases back.
 *
 * Listens on the window rather than the canvas, because the canvas sits at
 * z-0 under the whole page with `pointer-events: none` — it would never see
 * a pointer. Drags that start on anything interactive, selectable or
 * scrollable are ignored, so this can only ever claim genuinely empty space.
 *
 * @returns a ref holding the current yaw in radians, read in useFrame.
 */
export function useDragYaw(maxDegrees = 10) {
  const yaw = useRef(0);
  const target = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const limit = (maxDegrees * Math.PI) / 180;
    let startX = 0;
    let dragging = false;

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.pointerType !== "mouse") return;
      const el = e.target as HTMLElement | null;
      // Anything the page already has a use for wins.
      if (el?.closest("button, a, input, textarea, select, label, canvas, [role='button']")) {
        return;
      }
      dragging = true;
      startX = e.clientX;
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      // A full window-width drag reaches the limit; it is a nudge, not a
      // turntable, and the garment is a flat-lay with no interesting back.
      const fraction = (e.clientX - startX) / window.innerWidth;
      target.current = Math.max(-limit, Math.min(limit, fraction * limit * 2.4));
    };

    const onUp = () => {
      dragging = false;
      target.current = 0;
    };

    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [maxDegrees]);

  return { yaw, target };
}
