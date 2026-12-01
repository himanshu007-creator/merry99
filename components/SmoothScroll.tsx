"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Lenis drives the page scroll so the 3D camera and the DOM move as one.
 *
 * Mounted as a sibling rather than a wrapper: Lenis works on the document
 * scroller, so wrapping children in a div would only add a layout node — and
 * a transformed wrapper would break `position: fixed` on the canvas.
 */
export default function SmoothScroll() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;

    // lerp, not duration+easing: duration restarts its easing curve on every
    // wheel tick, which reads as stepping. A per-frame lerp toward the target
    // is one continuous glide, and the camera rig follows the same way.
    const lenis = new Lenis({
      lerp: 0.075,
      wheelMultiplier: 0.9,
      // syncTouch hijacks touch scrolling and fights iOS momentum, which
      // reads as lag. Native touch scrolling is already smooth.
      syncTouch: false,
    });

    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, []);

  return null;
}
