"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  PRESETS,
  PRESET_IDS,
  cardArea,
  composeCard,
  stickerAt,
  type Placed,
  type PresetId,
} from "@/lib/compose-card";
import { canvasToBlob, downloadBlob, loadImage, readyFonts, type Fonts } from "@/lib/export";
import type { HeadCutout } from "@/lib/face";
import type { PolaroidMode } from "@/lib/polaroid";
import { shareBackUrl } from "@/lib/site";
import { STICKERS, type StickerId } from "@/lib/stickers";
import { SWEATER_CUTOUT, plateWithHead } from "@/lib/sweater-plate";
import FaceCapture, { type CaptureResult } from "./FaceCapture";
import Icon from "./icons/Icon";
import DownloadBar from "./DownloadBar";

const DEFAULT_CAPTION = "certified ugly";

const STICKER_ICON: Record<StickerId, "sparkle" | "sticker" | "image"> = {
  banana: "sparkle",
  tree: "sticker",
  eye: "image",
  loading: "sticker",
  bluescreen: "image",
  pompom: "sparkle",
};

export default function Photobooth() {
  const previewRef = useRef<HTMLCanvasElement>(null);
  /** The raw captured frame, kept full-resolution for every re-compose. */
  const photoRef = useRef<HTMLCanvasElement | null>(null);
  const cutoutRef = useRef<HTMLImageElement | null>(null);
  const fontsRef = useRef<Fonts | null>(null);
  const dragRef = useRef<number | null>(null);
  const uid = useRef(0);

  const [shot, setShot] = useState(false);
  const [head, setHead] = useState<HeadCutout | null>(null);
  const [mode, setMode] = useState<PolaroidMode>("face-on-sweater");
  const [preset, setPreset] = useState<PresetId>("square");
  const [stickers, setStickers] = useState<Placed[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [caption, setCaption] = useState(DEFAULT_CAPTION);
  const [tilt, setTilt] = useState(-0.045);

  const onCaptured = useCallback(({ head: cut, frame }: CaptureResult) => {
    photoRef.current = frame;
    setHead(cut);
    // No face is a normal outcome, not an error: fall back to the whole photo.
    setMode(cut ? "face-on-sweater" : "photo");
    setShot(true);
  }, []);

  const retake = () => {
    photoRef.current = null;
    setHead(null);
    setStickers([]);
    setSelected(null);
    setShot(false);
  };

  /* --- compose ---------------------------------------------------------- */
  const render = useCallback(
    async (target?: HTMLCanvasElement, forPreset?: PresetId, exporting = false) => {
      const canvas = target ?? previewRef.current;
      if (!canvas || !photoRef.current) return;

      const p = forPreset ?? preset;
      canvas.width = PRESETS[p].w;
      canvas.height = PRESETS[p].h;

      fontsRef.current ??= await readyFonts();
      cutoutRef.current ??= await loadImage(SWEATER_CUTOUT).catch(() => null);

      // The plate is cached by skin tone, so re-rendering for a slider or a
      // preset change costs nothing.
      await composeCard(canvas.getContext("2d")!, p, {
        mode,
        plate:
          mode === "face-on-sweater" && cutoutRef.current
            ? plateWithHead(cutoutRef.current, head)
            : null,
        photo: photoRef.current,
        stickers,
        caption,
        tilt,
        fonts: fontsRef.current,
        url: shareBackUrl("photobooth", p),
        highlight: exporting ? null : selected,
      });
    },
    [preset, mode, head, stickers, caption, tilt, selected],
  );

  useEffect(() => {
    if (shot) void render();
  }, [shot, render]);

  /* --- stickers --------------------------------------------------------- */
  const addSticker = (id: StickerId) => {
    const next: Placed = {
      uid: ++uid.current,
      id,
      x: 0.26 + Math.random() * 0.48,
      y: 0.22 + Math.random() * 0.5,
      scale: 1,
      rotation: (Math.random() - 0.5) * 0.5,
    };
    setStickers((s) => [...s, next]);
    setSelected(next.uid);
  };

  const update = (target: number, patch: Partial<Placed>) =>
    setStickers((s) => s.map((x) => (x.uid === target ? { ...x, ...patch } : x)));

  const removeSelected = useCallback(() => {
    if (selected === null) return;
    setStickers((s) => s.filter((x) => x.uid !== selected));
    setSelected(null);
  }, [selected]);

  // Delete removes the selected sticker.
  useEffect(() => {
    if (selected === null) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        removeSelected();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, removeSelected]);

  const toNormalised = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const area = cardArea(preset);
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    return { x: cx / area.w, y: cy / area.h };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toNormalised(e);
    const hit = stickerAt(stickers, x, y, preset);
    setSelected(hit?.uid ?? null);
    if (hit) {
      dragRef.current = hit.uid;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current === null) return;
    const { x, y } = toNormalised(e);
    update(dragRef.current, {
      x: Math.min(1.02, Math.max(-0.02, x)),
      y: Math.min(1.02, Math.max(-0.02, y)),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  /* --- export ------------------------------------------------------------ */
  const getBlob = useCallback(async () => {
    const off = document.createElement("canvas");
    await render(off, preset, true);
    return canvasToBlob(off);
  }, [render, preset]);

  const downloadAll = async () => {
    for (const id of PRESET_IDS) {
      const off = document.createElement("canvas");
      await render(off, id, true);
      downloadBlob(await canvasToBlob(off), `deckthepixels-${id}.png`);
      // Browsers throttle rapid-fire downloads; give each one room.
      await new Promise((r) => setTimeout(r, 400));
    }
  };

  const active = stickers.find((s) => s.uid === selected) ?? null;

  return (
    <section
      id="photobooth"
      data-cam="booth"
      aria-labelledby="photobooth-heading"
      className="relative px-5 py-[14vh] sm:px-10"
    >
      <div data-cam="booth" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px" />

      <div className="mx-auto max-w-6xl">
        <header className="max-w-xl">
          <p className="flex items-center gap-2 font-pixel text-xs tracking-[0.35em] text-lime uppercase">
            <Icon name="camera" size={16} /> Studio 02
          </p>
          <h2
            id="photobooth-heading"
            className="mt-3 font-display text-4xl leading-[1.05] text-cream sm:text-5xl"
          >
            Put your face
            <span className="text-lime"> in the sweater</span>
          </h2>
          <p className="mt-4 text-pretty text-base text-cream/70">
            We find your face, cut it out along its real edge, and graft it onto the
            garment — then frame the whole thing as a Polaroid. It all happens in your
            browser; no photo is uploaded anywhere.
          </p>
        </header>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)]">
          {/* --- stage --- */}
          <div className="relative overflow-hidden rounded-3xl border-2 border-cream/15 bg-ink-2/70 p-4 backdrop-blur-xl sm:p-6">
            {shot ? (
              <>
                <canvas
                  ref={previewRef}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  className="mx-auto block h-auto max-h-[70vh] w-auto max-w-full touch-none rounded-2xl shadow-[0_30px_80px_-20px_rgba(182,255,46,0.35)]"
                  role="img"
                  aria-label="Your photobooth card. Drag stickers to move them."
                />
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={retake}
                    className="inline-flex items-center gap-2 rounded-full border-2 border-cream/25 px-6 py-2.5 font-pixel text-xs text-cream/80 hover:border-pink"
                  >
                    <Icon name="refresh" size={15} /> Retake
                  </button>
                </div>
              </>
            ) : (
              <div className="mx-auto max-w-[32rem]">
                <FaceCapture onResult={onCaptured} />
              </div>
            )}
          </div>

          {/* --- editor --- */}
          <div className="space-y-6 rounded-3xl border-2 border-cream/10 bg-ink/70 p-4 backdrop-blur-xl sm:p-5">
            {shot && (
              <div
                className={[
                  "flex items-start gap-2.5 rounded-xl border-2 p-3",
                  head ? "border-lime/40 bg-lime/5" : "border-mustard/40 bg-mustard/5",
                ].join(" ")}
              >
                <Icon
                  name={head ? "check" : "face-authentication"}
                  size={18}
                  className={head ? "text-lime" : "text-mustard"}
                />
                <p className="text-xs leading-relaxed text-cream/75">
                  {head
                    ? "Face found and cut out. It's wearing the sweater now."
                    : "No face found in that shot — using your whole photo instead. Retake with better light, or face the camera straight on."}
                </p>
              </div>
            )}

            {head && (
              <Segmented
                label="Polaroid shows"
                value={mode}
                onChange={(v) => setMode(v as PolaroidMode)}
                options={[
                  { value: "face-on-sweater", label: "My face on the sweater" },
                  { value: "photo", label: "My whole photo" },
                ]}
              />
            )}

            <label className="block">
              <span className="font-pixel text-xs tracking-[0.2em] text-cream/60 uppercase">
                Caption on the Polaroid
              </span>
              <input
                type="text"
                value={caption}
                maxLength={30}
                onChange={(e) => setCaption(e.target.value)}
                disabled={!shot}
                className="mt-2 w-full rounded-xl border-2 border-cream/20 bg-ink/70 px-4 py-3 text-sm text-cream focus:border-lime focus:outline-none disabled:opacity-40"
              />
            </label>

            <Slider
              label="Polaroid tilt"
              icon="rotate-photo"
              min={-0.22}
              max={0.22}
              step={0.005}
              value={tilt}
              disabled={!shot}
              onChange={setTilt}
            />

            <div>
              <span className="flex items-center gap-2 font-pixel text-xs tracking-[0.2em] text-cream/60 uppercase">
                <Icon name="sticker" size={14} /> Stickers
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {STICKERS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!shot}
                    onClick={() => addSticker(s.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-cream/20 px-3.5 py-1.5 font-pixel text-[11px] text-cream/80 transition-colors hover:border-mustard hover:text-mustard disabled:opacity-30"
                  >
                    <Icon name={STICKER_ICON[s.id]} size={13} />+ {s.label}
                  </button>
                ))}
              </div>

              {active ? (
                <div className="mt-3 space-y-3 rounded-xl border-2 border-lime/40 bg-lime/5 p-3">
                  <p className="font-pixel text-[11px] text-lime">
                    Selected · drag it on the card, or press Delete
                  </p>
                  <Slider
                    label="Size"
                    icon="arrows-expand"
                    min={0.4}
                    max={2.4}
                    step={0.05}
                    value={active.scale}
                    onChange={(v) => update(active.uid, { scale: v })}
                  />
                  <Slider
                    label="Rotate"
                    icon="rotate-photo"
                    min={-Math.PI}
                    max={Math.PI}
                    step={0.05}
                    value={active.rotation}
                    onChange={(v) => update(active.uid, { rotation: v })}
                  />
                  <button
                    type="button"
                    onClick={removeSelected}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-cranberry px-4 py-1.5 font-pixel text-[11px] text-cranberry hover:bg-cranberry hover:text-cream"
                  >
                    <Icon name="trash" size={13} /> Remove
                  </button>
                </div>
              ) : (
                shot &&
                stickers.length > 0 && (
                  <p className="mt-3 font-pixel text-[11px] text-cream/40">
                    Tap a sticker on the card to adjust it.
                  </p>
                )
              )}
            </div>

            <div>
              <span className="font-pixel text-xs tracking-[0.2em] text-cream/60 uppercase">
                Export shape
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {PRESET_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPreset(id)}
                    aria-pressed={preset === id}
                    className={[
                      "rounded-xl border-2 px-3 py-2.5 text-left transition-colors",
                      preset === id ? "border-lime bg-lime/10" : "border-cream/20 hover:border-pink",
                    ].join(" ")}
                  >
                    <span className="block text-xs text-cream">{PRESETS[id].label}</span>
                    <span className="block font-pixel text-[11px] text-cream/45">
                      {PRESETS[id].hint} · {PRESETS[id].w}×{PRESETS[id].h}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {shot ? (
              <>
                <DownloadBar
                  getBlob={getBlob}
                  filename={`deckthepixels-${preset}.png`}
                />
                <button
                  type="button"
                  onClick={downloadAll}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-cream/25 px-6 py-3 font-pixel text-xs text-cream/80 hover:border-lime"
                >
                  <Icon name="download" size={15} /> Download all four shapes
                </button>
              </>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-cream/20 p-4 text-center">
                <Icon name="camera" size={22} className="text-cream/40" />
                <p className="mt-2 text-sm text-cream/60">
                  Take a shot or upload a photo to unlock sharing.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Segmented({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <span className="font-pixel text-xs tracking-[0.2em] text-cream/60 uppercase">{label}</span>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={value === o.value}
            className={[
              "rounded-xl border-2 px-3 py-2.5 text-xs transition-colors",
              value === o.value
                ? "border-lime bg-lime/10 text-cream"
                : "border-cream/20 text-cream/65 hover:border-pink",
            ].join(" ")}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Slider({
  label,
  icon,
  value,
  onChange,
  min,
  max,
  step,
  disabled,
}: {
  label: string;
  icon?: "arrows-expand" | "rotate-photo";
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="flex items-center gap-1.5 font-pixel text-[11px] text-cream/60">
        {icon && <Icon name={icon} size={13} />}
        {label}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-lime disabled:opacity-40"
      />
    </label>
  );
}
