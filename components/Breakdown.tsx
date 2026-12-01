"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { HOTSPOTS } from "@/data/hotspots";
import { outbound } from "@/lib/site";
import {
  focusHotspot,
  hotspotFromHash,
  selectHotspot,
  stepHotspot,
  useFocusedHotspot,
  useSelectedHotspot,
} from "@/lib/selection";

/**
 * The accessible, indexable copy of the 15 — and the thing that actually
 * drives the camera, since each row carries a `data-cam` marker.
 *
 * There is no separate drawer component: the row expands in place. One less
 * thing to keep in sync, and the open panel stays next to its own pin.
 */
export default function Breakdown() {
  const selected = useSelectedHotspot();
  const focused = useFocusedHotspot();
  const rows = useRef(new Map<string, HTMLElement>());
  const lastScrolled = useRef<string | null>(null);
  const section = useRef<HTMLElement>(null);
  /** Arrows only belong to the hotspots while the breakdown is on screen. */
  const inView = useRef(false);

  // Deep links: /#h/naughty-list opens that row on a cold load.
  useEffect(() => {
    const sync = () => selectHotspot(hotspotFromHash(), { updateHash: false });
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  // Arrows walk the garment; Escape closes. preventDefault only when the
  // step actually moved, so at either end — and anywhere outside the
  // breakdown — the browser scrolls the page as it normally would.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "Escape") {
        selectHotspot(null);
        return;
      }
      if (!inView.current) return;

      const delta =
        e.key === "ArrowDown" || e.key === "ArrowRight"
          ? 1
          : e.key === "ArrowUp" || e.key === "ArrowLeft"
            ? -1
            : 0;
      if (delta && stepHotspot(delta)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
      },
      { rootMargin: "-20% 0px -20% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /**
   * Tell the 3D pins which hotspot the scroll has arrived at, so the right one
   * labels itself. The rootMargin collapses the viewport to a thin band across
   * its middle, so exactly one row is ever intersecting.
   */
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) focusHotspot((entry.target as HTMLElement).id.slice(2));
        }
      },
      { rootMargin: "-48% 0px -48% 0px" },
    );
    rows.current.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Selecting from a 3D pin (or a deep link) should bring the row into view.
  useEffect(() => {
    if (!selected || lastScrolled.current === selected) {
      lastScrolled.current = selected;
      return;
    }
    lastScrolled.current = selected;

    const row = rows.current.get(selected);
    if (!row) return;
    const box = row.getBoundingClientRect();
    const offscreen = box.top < 0 || box.bottom > window.innerHeight;
    if (offscreen) row.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [selected]);

  return (
    <section
      id="breakdown"
      ref={section}
      aria-labelledby="breakdown-heading"
      className="relative"
    >
      <header className="mx-auto max-w-3xl px-5 py-[14vh] text-center sm:py-[18vh]" data-cam="wide">
        <p className="font-pixel text-sm tracking-[0.35em] text-lime uppercase">
          Fifteen jokes, one garment
        </p>
        <h2
          id="breakdown-heading"
          className="mt-4 font-display text-4xl leading-[1.05] text-cream sm:text-6xl"
        >
          Every stitch is
          <span className="text-pink"> a reference</span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-pretty text-base text-cream/70">
          Scroll and the camera walks the sweater from collar to hem. Tap any number to
          read what it is actually about, and follow the link out to the source.
        </p>
        <p className="mt-4 font-pixel text-xs text-cream/40">
          Arrow keys step between them · Esc closes · they hand back to the page at the end
        </p>
      </header>

      <ol className="relative">
        {HOTSPOTS.map((spot) => {
          const isOpen = selected === spot.id;
          const panelId = `panel-${spot.id}`;
          // Keep the card clear of its own pin.
          const onRight = spot.uv[0] < 0.5;

          return (
            <li
              key={spot.id}
              id={`h-${spot.id}`}
              ref={(el) => {
                if (el) rows.current.set(spot.id, el);
                else rows.current.delete(spot.id);
              }}
              data-cam={`hotspot:${spot.id}`}
              className={[
                "flex min-h-[80svh] items-end px-4 pb-10 sm:min-h-[64vh] sm:items-center sm:px-10 sm:pb-0",
                onRight ? "justify-end" : "justify-start",
              ].join(" ")}
            >
              <div className="w-full max-w-[26rem]">
                <button
                  type="button"
                  onClick={() => selectHotspot(isOpen ? null : spot.id)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className={[
                    "group w-full rounded-2xl border-2 p-5 text-left backdrop-blur-xl transition-colors duration-300",
                    isOpen
                      ? "border-lime bg-ink/92"
                      : focused === spot.id
                        ? "border-pink/70 bg-ink/88"
                        : "border-cream/20 bg-ink/82 hover:border-pink hover:bg-ink/90",
                  ].join(" ")}
                >
                  <div className="flex gap-3.5">
                    {/* Cropped straight out of the artwork by
                        scripts/build-thumbs.mjs, so it always shows the real
                        stitch rather than an illustration of it. */}
                    <Image
                      src={`/refs/${spot.id}.png`}
                      alt=""
                      width={300}
                      height={300}
                      sizes="88px"
                      className={[
                        "h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl border-2 object-cover sm:h-20 sm:w-20",
                        isOpen ? "border-lime" : "border-cream/25",
                      ].join(" ")}
                    />

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={[
                            "knit grid h-6 w-6 shrink-0 place-items-center rounded-full font-display text-[10px]",
                            isOpen ? "bg-lime text-ink" : "bg-pink text-cream",
                          ].join(" ")}
                        >
                          {spot.n}
                        </span>
                        <span className="truncate font-pixel text-[11px] tracking-[0.2em] text-mustard uppercase">
                          {spot.part}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-lg leading-tight text-cream">
                        {spot.joke}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-cream/60">{spot.has}</p>

                  <span className="mt-3 inline-block font-pixel text-xs text-lime">
                    {isOpen ? "— close" : "+ what this means"}
                  </span>
                </button>

                {/* 0fr -> 1fr animates height with no JS measurement. */}
                <div
                  id={panelId}
                  className={[
                    "grid transition-[grid-template-rows,opacity] duration-500 ease-out",
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                  ].join(" ")}
                >
                  <div className="overflow-hidden" {...(!isOpen && { inert: true })}>
                    <div className="mt-2 rounded-2xl border-2 border-cream/15 bg-ink/94 p-5 backdrop-blur-xl">
                      <p className="text-pretty text-sm leading-relaxed text-cream/85">
                        {spot.blurb}
                      </p>

                      <ul className="mt-4 space-y-2 border-t border-cream/10 pt-4">
                        {spot.refs.map((ref) => (
                          <li key={ref.url}>
                            <a
                              href={outbound(ref.url, spot.id)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group/link block rounded-lg px-2 py-1.5 -mx-2 transition-colors hover:bg-pink/15"
                            >
                              <span className="text-sm text-lime underline decoration-lime/40 underline-offset-4 group-hover/link:decoration-lime">
                                {ref.label}
                              </span>
                              <span className="ml-2 font-pixel text-[11px] text-cream/40">
                                {ref.source} ↗
                              </span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
