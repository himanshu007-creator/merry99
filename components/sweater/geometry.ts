/**
 * Where things sit on the garment.
 *
 * The artwork is 1510x1080 (1.398:1) and every model — the traced
 * placeholder and the photogrammetry scan — is normalised into this same
 * box, so a UV from data/hotspots.ts lands in the same place whichever one
 * is on screen.
 */

export const SWEATER_W = 5.0;
export const SWEATER_H = 3.58;

/** The final artwork is a clean flat-lay, so the whole frame is garment. */
export const TEXTURE_CROP_V = 1.0;

/**
 * How far in front of the garment the pins float.
 *
 * Flat, not contoured. The scan is roughly 0.87 units deep once fitted, and
 * an earlier parabolic "cloth bend" — written for a flat plane — pushed the
 * outer pins behind the sleeves, where they vanished.
 */
export const PIN_LIFT = 0.62;

/** A point on the artwork -> a point in the model's local space. */
export function uvToLocal(u: number, v: number, lift = PIN_LIFT): [number, number, number] {
  return [(u - 0.5) * SWEATER_W, (v - 0.5) * SWEATER_H, lift];
}
