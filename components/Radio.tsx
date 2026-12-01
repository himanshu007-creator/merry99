"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_STATION, STATIONS } from "@/data/stations";
import { setNowPlaying } from "@/lib/now-playing";
import Icon from "./icons/Icon";

/**
 * The Christmas radio.
 *
 * A plain HTML5 <audio>, deliberately: a bare media element does not need
 * CORS headers from the stream, where the Web Audio API would — and almost
 * no Icecast server sends them. That rules out a real spectrum analyser, so
 * the equaliser is three CSS bars. It is honest about being decorative.
 *
 * It never autoplays. Browsers block audio without a gesture, and a site
 * that starts singing at you unprompted deserves the back button.
 */
export default function Radio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [index, setIndex] = useState(DEFAULT_STATION);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [volume, setVolume] = useState(0.45);
  const [failed, setFailed] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const hovering = useRef(false);
  const closeTimer = useRef<number | undefined>(undefined);
  /** Stations already tried in this failover run, so we stop after a lap. */
  const tried = useRef(new Set<number>());

  const station = STATIONS[index];

  /**
   * The drawer shuts itself three seconds after you leave it.
   *
   * "Leave" means the pointer is outside AND nothing inside holds keyboard
   * focus. Focus is tested with `:focus-visible` rather than plain `:focus`
   * on purpose: clicking a button leaves it focused, so a plain focus test
   * would pin the drawer open for every mouse user who clicked once and
   * wandered off, while still closing under a keyboard user mid-tab.
   */
  const settle = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    const held = hovering.current || !!panelRef.current?.querySelector(":focus-visible");
    if (held) return;
    closeTimer.current = window.setTimeout(() => setOpen(false), 3000);
  }, []);

  useEffect(() => {
    if (!open) {
      window.clearTimeout(closeTimer.current);
      hovering.current = false;
      return;
    }
    settle();
    return () => window.clearTimeout(closeTimer.current);
  }, [open, settle]);

  // Publish for the favicon, which shows the station name when you tab away.
  useEffect(() => {
    setNowPlaying({ station: station.name, playing });
  }, [station.name, playing]);

  // Created lazily on first play: constructing it up front has Safari
  // reserving an audio session for a page that may never make a sound.
  const ensureAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio();
    audio.preload = "none";
    audio.volume = volume;
    audioRef.current = audio;
    return audio;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume]);

  useEffect(
    () => () => {
      audioRef.current?.pause();
      audioRef.current = null;
    },
    [],
  );

  const tune = useCallback(
    async (next: number, autoplay: boolean) => {
      const audio = ensureAudio();
      setIndex(next);
      setFailed(false);
      audio.src = STATIONS[next].url;
      if (!autoplay) return;

      setLoading(true);
      try {
        await audio.play();
        setPlaying(true);
        tried.current.clear();
      } catch {
        // Either the stream is down or the browser refused the gesture.
        setPlaying(false);
      } finally {
        setLoading(false);
      }
    },
    [ensureAudio],
  );

  // A dead stream should move along rather than sit there silently, but only
  // until every station has had a turn.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onError = () => {
      tried.current.add(index);
      if (tried.current.size >= STATIONS.length) {
        setPlaying(false);
        setLoading(false);
        setFailed(true);
        tried.current.clear();
        return;
      }
      void tune((index + 1) % STATIONS.length, true);
    };
    const onPlaying = () => {
      setLoading(false);
      setPlaying(true);
    };
    const onWaiting = () => setLoading(true);
    const onPause = () => setPlaying(false);

    audio.addEventListener("error", onError);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("pause", onPause);
    return () => {
      audio.removeEventListener("error", onError);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("pause", onPause);
    };
  }, [index, tune]);

  const toggle = () => {
    const audio = ensureAudio();
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    if (!audio.src) void tune(index, true);
    else {
      setLoading(true);
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false))
        .finally(() => setLoading(false));
    }
  };

  const step = (delta: number) =>
    void tune((index + delta + STATIONS.length) % STATIONS.length, playing || true);

  return (
    <div
      data-radio-root
      className="pointer-events-none fixed right-3 bottom-3 z-50 flex justify-end sm:right-5 sm:bottom-5"
    >
      <div
        ref={panelRef}
        onPointerEnter={() => {
          hovering.current = true;
          settle();
        }}
        onPointerLeave={() => {
          hovering.current = false;
          settle();
        }}
        // Capture phase: focus events do not bubble, so this is the only way
        // to hear about a child gaining or losing it.
        onFocusCapture={settle}
        onBlurCapture={() => {
          // Let the browser finish moving focus before asking where it went.
          window.setTimeout(settle, 0);
        }}
        className={[
          "pointer-events-auto overflow-hidden rounded-2xl border-2 backdrop-blur-xl transition-all duration-500 ease-out",
          open
            ? "w-[min(20rem,calc(100vw-1.5rem))] border-lime/50 bg-ink/92"
            : "w-auto border-cream/20 bg-ink/80",
        ].join(" ")}
      >
        {/* --- the always-visible bar --- */}
        <div className="flex items-center gap-2 p-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause the Christmas radio" : "Play the Christmas radio"}
            className={[
              "knit grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform hover:scale-105",
              playing ? "bg-lime text-ink" : "bg-pink text-cream",
            ].join(" ")}
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : playing ? (
              <Equaliser />
            ) : (
              <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden fill="currentColor">
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-1 text-left"
          >
            <span className="min-w-0">
              <span className="block font-pixel text-[10px] tracking-[0.2em] text-lime uppercase">
                {playing ? "On air" : failed ? "Off air" : "Xmas radio"}
              </span>
              <span className="block truncate font-display text-[11px] text-cream">
                {open || playing ? station.name : "Tune in"}
              </span>
            </span>
            <span
              aria-hidden
              className={`ml-auto shrink-0 text-cream/50 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
            >
              <Icon name="arrow-down" size={14} />
            </span>
          </button>
        </div>

        {/* --- the drawer --- */}
        <div
          className={[
            "grid transition-[grid-template-rows,opacity] duration-400 ease-out",
            open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          ].join(" ")}
        >
          <div className="overflow-hidden" {...(!open && { inert: true })}>
            <div className="space-y-3 border-t border-cream/10 px-3 pt-3 pb-3">
              <p className="text-[11px] leading-relaxed text-cream/60">
                {station.blurb}
                <span className="ml-1 text-cream/35">· {station.source}</span>
              </p>

              {failed && (
                <p role="alert" className="text-[11px] text-mustard">
                  Every station refused to play. They are live streams, so this happens —
                  try again in a minute.
                </p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous station"
                  className="rounded-lg border-2 border-cream/20 px-2.5 py-1.5 font-pixel text-[11px] text-cream/75 hover:border-pink"
                >
                  ◂ Prev
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next station"
                  className="rounded-lg border-2 border-cream/20 px-2.5 py-1.5 font-pixel text-[11px] text-cream/75 hover:border-pink"
                >
                  Next ▸
                </button>
                <span className="ml-auto font-pixel text-[10px] text-cream/35">
                  {index + 1}/{STATIONS.length}
                </span>
              </div>

              <label className="block">
                <span className="font-pixel text-[10px] tracking-[0.15em] text-cream/50 uppercase">
                  Volume
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="mt-1 w-full accent-lime"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Three bars. Decorative — see the note at the top about CORS. */
function Equaliser() {
  return (
    <span aria-hidden className="flex h-4 items-end gap-[2px]">
      <span className="eq-bar h-full w-[3px] rounded-full bg-current" />
      <span className="eq-bar h-full w-[3px] rounded-full bg-current" />
      <span className="eq-bar h-full w-[3px] rounded-full bg-current" />
    </span>
  );
}
