import { hotspotById } from "./hotspots";
import { uvToLocal } from "@/components/sweater/geometry";

export type CamKey = {
  pos: [number, number, number];
  target: [number, number, number];
  /**
   * How far the rig may pull back on a narrow viewport.
   *
   * `pos` is tuned for a ~16:9 window. A portrait phone has roughly a third
   * of that horizontal field at the same distance, so without this the
   * camera sits inside the knitwear and you see one stitch. 1 means "this
   * station is already far enough away".
   */
  maxZoomOut?: number;
  /** 1 = solid garment, 0 = gone. The studios fade it out so it stops
   *  competing with their forms and stops costing GPU next to a webcam. */
  reveal?: number;
};

/**
 * Named camera stations. Sections in page.tsx declare which one they want via
 * `data-cam`, and the rig lerps between whichever two the viewport sits
 * between — so the path stretches automatically when copy gets longer,
 * instead of drifting out of sync with hardcoded scroll fractions.
 *
 * `data-cam="hotspot:<id>"` is resolved from the hotspot's UV instead, which
 * is how the breakdown walks the camera down the garment for free.
 */
const STATIONS: Record<string, CamKey> = {
  hero: { pos: [0, 1.05, 10.2], target: [0, -0.85, 0], maxZoomOut: 1.3 },
  intro: { pos: [0.8, 0.4, 5.6], target: [0, 0.1, 0], maxZoomOut: 1.7 },
  wide: { pos: [0, 0, 7.8], target: [0, 0, 0], maxZoomOut: 1.5 },
  // Drift the garment off to one side so the DOM panels own the screen.
  postcard: { pos: [4.2, 0.3, 7.4], target: [1.4, 0, 0], reveal: 0.07, maxZoomOut: 1 },
  booth: { pos: [-4.4, -0.2, 7.6], target: [-1.5, 0, 0], reveal: 0.07, maxZoomOut: 1 },
  credits: { pos: [0, -0.4, 10.4], target: [0, 0, 0], reveal: 0.18, maxZoomOut: 1.2 },
};

const HOTSPOT_PREFIX = "hotspot:";

export function resolveStation(name: string): CamKey | null {
  if (name.startsWith(HOTSPOT_PREFIX)) {
    const spot = hotspotById(name.slice(HOTSPOT_PREFIX.length));
    if (!spot) return null;
    const [x, y] = uvToLocal(spot.uv[0], spot.uv[1], 0);
    const z = 0;
    return {
      // 4.3 units back at fov 38 frames ~2.9 units of garment — the hotspot
      // plus enough neighbours to see where you are. Closer than this and the
      // screen is just a wall of knit texture.
      // Biased toward centre so the extreme cuffs don't swing the camera.
      pos: [x * 0.7, y * 0.85, z + 4.6],
      target: [x, y, z],
      maxZoomOut: 1.95,
    };
  }
  return STATIONS[name] ?? null;
}
