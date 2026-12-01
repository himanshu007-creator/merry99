"use client";

import { useSyncExternalStore } from "react";

/**
 * What the radio is doing, shared with anything that needs to know.
 *
 * An external store rather than context: the only other reader is the
 * favicon, which lives at the top of the tree while the player lives at the
 * bottom, and threading a provider between them to move two fields would be
 * more plumbing than the fields are worth.
 */

export type NowPlaying = { station: string | null; playing: boolean };

let state: NowPlaying = { station: null, playing: false };
const listeners = new Set<() => void>();
const SERVER: NowPlaying = { station: null, playing: false };

export function setNowPlaying(next: NowPlaying) {
  if (next.station === state.station && next.playing === state.playing) return;
  state = next;
  for (const fn of listeners) fn();
}

export function useNowPlaying(): NowPlaying {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => SERVER,
  );
}
