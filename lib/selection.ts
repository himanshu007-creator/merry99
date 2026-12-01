"use client";

import { useSyncExternalStore } from "react";
import { HOTSPOT_IDS } from "@/data/hotspots";

/**
 * Which hotspot is open.
 *
 * An external store rather than React context because the 3D pins live inside
 * <Canvas>, which is a separate reconciler — context does not cross that
 * boundary. useSyncExternalStore does, in ~20 lines, with no extra dependency.
 *
 * The selection is mirrored into location.hash so every hotspot is a
 * shareable link.
 */

const HASH_PREFIX = "#h/";

let current: string | null = null;

/**
 * The hotspot the scroll position is currently sitting on, as distinct from
 * the one the visitor opened. Scrolling always moves `focused` — it is what
 * labels the pin the camera has arrived at — while `selected` only changes on
 * a click, and is what expands a panel.
 */
let focused: string | null = null;

const listeners = new Set<() => void>();

function emit() {
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getFocused() {
  return focused;
}

export function focusHotspot(id: string | null) {
  const next = id && HOTSPOT_IDS.includes(id) ? id : null;
  if (next === focused) return;
  focused = next;
  emit();
}

export function useFocusedHotspot(): string | null {
  return useSyncExternalStore(subscribe, getFocused, () => null);
}

export function getSelected() {
  return current;
}

export function selectHotspot(id: string | null, { updateHash = true } = {}) {
  const next = id && HOTSPOT_IDS.includes(id) ? id : null;
  if (next === current) return;
  current = next;

  if (updateHash && typeof window !== "undefined") {
    const url = new URL(window.location.href);
    url.hash = next ? `${HASH_PREFIX}${next}` : "";
    // replaceState: a drawer open shouldn't trap the browser Back button.
    window.history.replaceState(null, "", url.toString() || window.location.pathname);
  }

  emit();
}

/**
 * Step through the hotspots with the arrow keys.
 *
 * Deliberately does NOT wrap, and reports whether it moved. Past the
 * fifteenth, Down has to fall through to the browser so the page keeps
 * scrolling — a reader who reaches the end of the list and finds the arrow
 * keys looping them back to the collar has been trapped by the page.
 *
 * @returns true if the selection moved, false at either end.
 */
export function stepHotspot(delta: number): boolean {
  const at = current ? HOTSPOT_IDS.indexOf(current) : -1;
  // Nothing selected yet: Down takes the first, Up takes the last.
  const next = at === -1 ? (delta > 0 ? 0 : HOTSPOT_IDS.length - 1) : at + delta;
  if (next < 0 || next >= HOTSPOT_IDS.length) return false;
  selectHotspot(HOTSPOT_IDS[next]);
  return true;
}

export function hotspotFromHash(): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash;
  return hash.startsWith(HASH_PREFIX) ? hash.slice(HASH_PREFIX.length) : null;
}

export function useSelectedHotspot(): string | null {
  return useSyncExternalStore(
    subscribe,
    getSelected,
    () => null, // nothing is selected during SSR
  );
}
