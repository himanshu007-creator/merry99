"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cutOutHead, preloadFaceModels, type HeadCutout } from "@/lib/face";
import Icon from "./icons/Icon";

/**
 * Camera-or-upload, then head detection. Shared by both studios.
 *
 * The circle is not decoration: it is the framing guide. The detector wants a
 * face that is reasonably large and roughly front-on, and people fill whatever
 * frame you give them — so the frame says where the face should go, and the
 * area outside it is dimmed to make that unambiguous.
 */

export type CaptureResult = {
  head: HeadCutout | null;
  /** The full frame, for anything that wants the whole picture. */
  frame: HTMLCanvasElement;
};

type Stage = "idle" | "live" | "working";

/**
 * Longest edge we keep from an uploaded photo.
 *
 * A modern phone shoots 48 MP. Drawing that into a canvas costs ~190 MB of
 * RGBA and exceeds Safari's canvas area limit outright, and none of it buys
 * anything: the detector sees a 512px crop and the largest export is 1920px
 * tall. Downscaling first is the difference between "works on a phone" and
 * "the tab dies".
 */
const MAX_EDGE = 2048;

/** Formats a browser cannot decode, however willing the file picker is. */
const UNDECODABLE = /\.(heic|heif|avif|tiff?|raw|cr2|nef|arw|dng)$/i;

type LoadFailure = "format" | "decode";

/**
 * A user's file as a canvas: EXIF-rotated, downscaled, ready to work on.
 *
 * createImageBitmap rather than <img>, because it decodes off the main
 * thread and takes an explicit orientation flag — an iPhone portrait shot
 * carries its rotation in EXIF, and getting that wrong turns every face
 * sideways, where the detector simply will not find it.
 */
async function loadUserImage(file: File): Promise<HTMLCanvasElement> {
  if (UNDECODABLE.test(file.name) && !file.type.startsWith("image/jpeg")) {
    throw new Error("format" satisfies LoadFailure);
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("decode" satisfies LoadFailure);
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

export default function FaceCapture({
  onResult,
  onWorkingChange,
  compact = false,
}: {
  onResult: (result: CaptureResult) => void;
  onWorkingChange?: (working: boolean) => void;
  /** Smaller controls, for sitting inside a form rather than being the stage. */
  compact?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  // Warm the models on approach, so the first capture isn't the one that
  // waits on several MB of wasm.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        preloadFaceModels();
        io.disconnect();
      },
      { rootMargin: "500px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1920 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStage("live");
    } catch (err) {
      setError(
        (err as Error)?.name === "NotAllowedError"
          ? "Camera permission was denied. Upload a photo instead — it works exactly the same."
          : "No camera available. Upload a photo instead — it works exactly the same.",
      );
    }
  };

  /** Mirror on capture too, so the result matches the preview they posed in. */
  const grabFrame = (source: HTMLVideoElement | HTMLImageElement, mirror: boolean) => {
    const w = "videoWidth" in source ? source.videoWidth : source.naturalWidth;
    const h = "videoHeight" in source ? source.videoHeight : source.naturalHeight;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    if (mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, 0, 0, w, h);
    return canvas;
  };

  const process = async (frame: HTMLCanvasElement) => {
    setStage("working");
    onWorkingChange?.(true);
    try {
      onResult({ head: await cutOutHead(frame), frame });
    } catch {
      onResult({ head: null, frame });
    } finally {
      onWorkingChange?.(false);
      setStage("idle");
    }
  };

  const capture = async () => {
    for (let n = 3; n > 0; n--) {
      setCountdown(n);
      await new Promise((r) => setTimeout(r, 700));
    }
    setCountdown(null);
    setFlash(true);
    setTimeout(() => setFlash(false), 220);

    if (!videoRef.current) return;
    const frame = grabFrame(videoRef.current, true);
    stopCamera();
    await process(frame);
  };

  const onUpload = async (file: File) => {
    setError(null);
    setStage("working");
    onWorkingChange?.(true);
    try {
      const frame = await loadUserImage(file);
      setError(null);
      await process(frame);
    } catch (err) {
      onWorkingChange?.(false);
      setStage("idle");
      setError(
        (err as Error)?.message === "format"
          ? "Your browser can't open that format — iPhone HEIC photos are the usual culprit. Export it as JPEG, or just use the camera."
          : "That file could not be read as an image. Try a JPEG or PNG.",
      );
    }
  };

  return (
    <div ref={rootRef}>
      <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-2xl border-2 border-cream/20 bg-ink">
        <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" />

        {/* The framing guide: everything outside the circle is dimmed. */}
        {stage === "live" && (
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div
              className="absolute inset-0 bg-ink/65"
              style={{
                WebkitMaskImage:
                  "radial-gradient(circle at 50% 44%, transparent 0 32%, #000 34%)",
                maskImage: "radial-gradient(circle at 50% 44%, transparent 0 32%, #000 34%)",
              }}
            />
            <div className="absolute left-1/2 top-[44%] aspect-square w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-lime/80" />
            <p className="absolute inset-x-0 bottom-5 text-center font-pixel text-[11px] tracking-[0.2em] text-cream/80 uppercase">
              Fill the circle with your face
            </p>
          </div>
        )}

        {stage === "idle" && (
          <div className="absolute inset-0 grid place-items-center bg-ink/85 p-6 text-center">
            <div>
              <Icon name="camera" size={compact ? 28 : 40} className="text-lime" />
              <p className={`mt-3 font-display text-cream ${compact ? "text-base" : "text-lg"}`}>
                Camera is off
              </p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-cream/60">
                Start it, or upload a photo — both give you the same result.
              </p>
              <button
                type="button"
                onClick={startCamera}
                className="knit mt-5 inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3 font-display text-sm text-ink transition-transform hover:scale-105"
              >
                <Icon name="camera" size={18} /> Start camera
              </button>
            </div>
          </div>
        )}

        {stage === "working" && (
          <div className="absolute inset-0 grid place-items-center bg-ink/85 p-6 text-center">
            <div>
              <Icon name="face-authentication" size={40} className="text-lime" />
              <p className="mt-3 font-display text-lg text-cream">Cutting you out…</p>
              <p className="mt-1 font-pixel text-xs text-cream/50">running on-device</p>
            </div>
          </div>
        )}

        {countdown !== null && (
          <div className="absolute inset-0 grid place-items-center bg-ink/45">
            <span className="font-display text-[6rem] text-lime drop-shadow-[0_0_30px_rgba(182,255,46,0.6)]">
              {countdown}
            </span>
          </div>
        )}

        {flash && <div className="absolute inset-0 bg-cream" />}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {stage === "live" && (
          <button
            type="button"
            onClick={capture}
            disabled={countdown !== null}
            className="knit inline-flex items-center gap-2 rounded-full bg-pink px-7 py-3 font-display text-sm text-cream transition-transform hover:scale-105 disabled:opacity-50"
          >
            <Icon name="camera" size={18} />
            {countdown !== null ? "Hold it…" : "Take the shot"}
          </button>
        )}

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-cream/25 px-5 py-2.5 font-pixel text-xs text-cream/80 hover:border-lime">
          <Icon name="image" size={15} /> Upload a photo
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-center text-sm text-mustard">
          {error}
        </p>
      )}
    </div>
  );
}
