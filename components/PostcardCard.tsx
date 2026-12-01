"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { CARD_H, CARD_W } from "@/lib/draw-postcard";
import Icon from "./icons/Icon";

/**
 * The postcard as a physical object: it tilts toward the pointer, catches a
 * specular highlight, and flips to show the written side.
 *
 * CSS 3D rather than WebGL. The faces are already <canvas> elements, so a
 * `preserve-3d` wrapper turns them into a card for the price of two
 * transforms, keeps the text crisp at any zoom, and leaves the canvases
 * directly exportable. A textured plane in the R3F scene would mean reading
 * them back out again to download.
 */

const MAX_TILT = 13;

export default function PostcardCard({
  frontRef,
  backRef,
  flipped,
  onToggle,
  serial,
}: {
  frontRef: RefObject<HTMLCanvasElement | null>;
  backRef: RefObject<HTMLCanvasElement | null>;
  flipped: boolean;
  onToggle: () => void;
  serial: string;
}) {
  const shell = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50 });
  const [tracking, setTracking] = useState(false);
  const [allowTilt, setAllowTilt] = useState(false);

  useEffect(() => {
    // Pointer tilt is a mouse affordance and a motion effect: skip it for
    // touch (where it fights scrolling) and for reduced-motion.
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setAllowTilt(fine.matches && !calm.matches);
    sync();
    fine.addEventListener("change", sync);
    calm.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      calm.removeEventListener("change", sync);
    };
  }, []);

  const onMove = useCallback(
    (e: React.PointerEvent) => {
      if (!allowTilt || e.pointerType !== "mouse") return;
      const box = shell.current?.getBoundingClientRect();
      if (!box) return;
      const nx = (e.clientX - box.left) / box.width - 0.5;
      const ny = (e.clientY - box.top) / box.height - 0.5;
      setTilt({ x: -ny * MAX_TILT * 2, y: nx * MAX_TILT * 2 });
      setGlare({ x: (nx + 0.5) * 100, y: (ny + 0.5) * 100 });
      setTracking(true);
    },
    [allowTilt],
  );

  const onLeave = useCallback(() => {
    setTracking(false);
    setTilt({ x: 0, y: 0 });
    setGlare({ x: 50, y: 50 });
  }, []);

  return (
    <div className="[perspective:1700px]">
      <div
        ref={shell}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative w-full"
        style={{ aspectRatio: `${CARD_W} / ${CARD_H}` }}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={flipped}
          aria-label={flipped ? "Show the picture side" : "Show the written side"}
          className="relative block h-full w-full cursor-pointer rounded-2xl focus-visible:outline-offset-8"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y + (flipped ? 180 : 0)}deg)`,
            // Snap back slowly when the pointer leaves; track it instantly
            // while it's over the card, or the tilt lags behind the cursor.
            transition: tracking
              ? "transform 90ms linear"
              : "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <Face canvasRef={frontRef} glare={glare} lit={tracking} label="Picture side" />
          <Face canvasRef={backRef} glare={glare} lit={tracking} label="Written side" back />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="font-pixel text-[11px] tracking-[0.2em] text-cream/40 uppercase">
          No. {serial} · {flipped ? "written side" : "picture side"}
        </span>
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-2 rounded-full border-2 border-cream/25 px-4 py-2 font-pixel text-[11px] text-cream/80 transition-colors hover:border-lime hover:text-lime"
        >
          <Icon name="refresh" size={14} />
          Flip the card
        </button>
      </div>
    </div>
  );
}

function Face({
  canvasRef,
  glare,
  lit,
  label,
  back = false,
}: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  glare: { x: number; y: number };
  /** Pointer is over the card: brighten the highlight, but only then. */
  lit: boolean;
  label: string;
  back?: boolean;
}) {
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-2xl"
      style={{
        backfaceVisibility: "hidden",
        transform: back ? "rotateY(180deg)" : undefined,
        // Brushed-metal rim, as a 3px gradient frame around the artwork.
        padding: 3,
        background:
          "linear-gradient(145deg,#fdfdff 0%,#8d93a3 18%,#ffffff 38%,#666c7b 54%,#eef1f7 72%,#9aa1b0 88%,#f6f8fc 100%)",
        boxShadow:
          "0 30px 70px -24px rgba(0,0,0,0.75), 0 2px 0 rgba(255,255,255,0.35) inset",
      }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[13px] bg-ink">
        <canvas
          ref={canvasRef}
          width={CARD_W}
          height={CARD_H}
          role="img"
          aria-label={label}
          className="block h-full w-full"
        />

        {/* Specular highlight that follows the pointer. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.42), rgba(255,255,255,0.06) 38%, rgba(255,255,255,0) 62%)`,
            mixBlendMode: "soft-light",
            opacity: lit ? 1 : 0.3,
          }}
        />
        {/* A fixed diagonal sheen, so the card reads as laminated even at rest. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "linear-gradient(103deg, transparent 36%, rgba(255,255,255,0.2) 47%, rgba(255,255,255,0.03) 53%, transparent 62%)",
            mixBlendMode: "overlay",
          }}
        />
        {/* Faint prismatic edge, the way a laminated card throws colour. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            background: `linear-gradient(${glare.x * 1.6}deg, rgba(255,46,136,0.5), rgba(182,255,46,0.35) 40%, transparent 65%)`,
            mixBlendMode: "color-dodge",
          }}
        />
      </div>
    </div>
  );
}
