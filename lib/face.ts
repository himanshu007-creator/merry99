"use client";

/**
 * Finds a face, cuts the whole head out along its real silhouette, and
 * samples the skin tone.
 *
 * Two small models, both self-hosted in public/mediapipe/ and both run
 * on-device — no frame is uploaded anywhere:
 *
 *   BlazeFace short-range  (230 KB)  where the face is, and its tilt
 *   Selfie segmenter       (250 KB)  person-vs-background, for the alpha
 *
 * The segmenter is run on a CROP around the head rather than the whole
 * frame. Its output is a fixed 256x256 mask, so cropping first is what buys
 * the resolution: a head filling the crop gets the full 256 px, where a head
 * in a wide shot would get a few dozen and come back as a blob.
 *
 * The person mask alone is not enough: it includes shoulders, and a jacket
 * collar pasted over a knitted one looks exactly as wrong as it sounds. The
 * mask is therefore intersected with a head-shaped falloff built from the
 * face box — generous upward so tall hair survives, tight at the sides, and
 * fading out just below the chin so the neck dissolves into the sweater's
 * collar instead of ending on a straight cut.
 *
 * An elliptical mask ALONE was the first approach and it looked like a
 * sticker: hair clipped, background halo. The intersection keeps the real
 * hair silhouette from the segmenter and takes only the extent from the
 * ellipse.
 */

/** Pinned to the installed @mediapipe/tasks-vision. Bump both together. */
const WASM_CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const FACE_MODEL = "/mediapipe/blaze_face_short_range.tflite";
const SEG_MODEL = "/mediapipe/selfie_segmenter.tflite";

export type HeadCutout = {
  /** Hair, face and neck on transparency, cut to the real silhouette. */
  canvas: HTMLCanvasElement;
  /** The detected face box, in the cutout's own pixels. Drives alignment. */
  face: { x: number; y: number; w: number; h: number };
  /** Head tilt in radians, from the eye line. */
  roll: number;
  /** Mean skin colour, for matching the garment's hands. */
  skin: { r: number; g: number; b: number };
};

type FaceDetectorLike = {
  detect: (source: CanvasImageSource) => {
    detections: {
      boundingBox?: { originX: number; originY: number; width: number; height: number };
      keypoints?: { x: number; y: number }[];
    }[];
  };
};

type SegmenterLike = {
  segment: (source: CanvasImageSource) => {
    confidenceMasks?: { getAsFloat32Array: () => Float32Array; width: number; height: number; close: () => void }[];
    categoryMask?: { getAsUint8Array: () => Uint8Array; width: number; height: number; close: () => void };
    close?: () => void;
  };
};

let modelsPromise: Promise<{ detector: FaceDetectorLike; segmenter: SegmenterLike }> | null = null;

function loadModels() {
  modelsPromise ??= (async () => {
    const { FilesetResolver, FaceDetector, ImageSegmenter } = await import(
      "@mediapipe/tasks-vision"
    );
    const vision = await FilesetResolver.forVisionTasks(WASM_CDN);
    const [detector, segmenter] = await Promise.all([
      FaceDetector.createFromOptions(vision, {
        baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.4,
      }),
      ImageSegmenter.createFromOptions(vision, {
        baseOptions: { modelAssetPath: SEG_MODEL, delegate: "GPU" },
        runningMode: "IMAGE",
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      }),
    ]);
    return {
      detector: detector as unknown as FaceDetectorLike,
      segmenter: segmenter as unknown as SegmenterLike,
    };
  })().catch((err) => {
    // Let the next attempt retry rather than caching a failure forever.
    modelsPromise = null;
    throw err;
  });
  return modelsPromise;
}

/** Warm the models up so the first capture isn't the one that waits. */
export function preloadFaceModels() {
  loadModels().catch(() => {});
}

/** How far past the face box to crop, to take in hair, ears and neck. */
const CROP_SIDES = 0.95;
const CROP_TOP = 1.15;
const CROP_BOTTOM = 0.85;

export async function cutOutHead(
  source: HTMLCanvasElement | HTMLImageElement,
): Promise<HeadCutout | null> {
  const { detector, segmenter } = await loadModels();

  const sw = "naturalWidth" in source ? source.naturalWidth || source.width : source.width;
  const sh = "naturalHeight" in source ? source.naturalHeight || source.height : source.height;

  const { detections } = detector.detect(source);
  // Biggest face wins — if several people are in frame, take the subject.
  const best = detections
    .filter((d) => d.boundingBox)
    .sort(
      (a, b) =>
        b.boundingBox!.width * b.boundingBox!.height -
        a.boundingBox!.width * a.boundingBox!.height,
    )[0];
  if (!best?.boundingBox) return null;

  const box = best.boundingBox;
  const cropX = Math.max(0, box.originX - box.width * CROP_SIDES);
  const cropY = Math.max(0, box.originY - box.height * CROP_TOP);
  const cropW = Math.min(sw - cropX, box.width * (1 + CROP_SIDES * 2));
  const cropH = Math.min(sh - cropY, box.height * (1 + CROP_TOP + CROP_BOTTOM));
  if (cropW < 32 || cropH < 32) return null;

  // Square and a round number: the segmenter resamples to 256 anyway, and a
  // square crop keeps the person's aspect ratio through that round trip.
  const size = 512;
  const crop = document.createElement("canvas");
  crop.width = size;
  crop.height = size;
  const cropCtx = crop.getContext("2d", { willReadFrequently: true })!;
  const side = Math.max(cropW, cropH);
  const offX = cropX - (side - cropW) / 2;
  const offY = cropY - (side - cropH) / 2;
  cropCtx.drawImage(source, offX, offY, side, side, 0, 0, size, size);

  /* --- person mask ------------------------------------------------------ */
  const result = segmenter.segment(crop);
  const mask = result.confidenceMasks?.[0];
  if (!mask) {
    result.close?.();
    return null;
  }
  const conf = mask.getAsFloat32Array();
  const mw = mask.width;
  const mh = mask.height;

  const image = cropCtx.getImageData(0, 0, size, size);
  const px = image.data;

  // Bilinear sample of the mask, so the alpha edge is smooth rather than
  // showing the 256-grid as stair-steps around the hair.
  const sampleMask = (x: number, y: number) => {
    const fx = (x / size) * (mw - 1);
    const fy = (y / size) * (mh - 1);
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(mw - 1, x0 + 1);
    const y1 = Math.min(mh - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const a = conf[y0 * mw + x0];
    const b = conf[y0 * mw + x1];
    const c = conf[y1 * mw + x0];
    const d = conf[y1 * mw + x1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };

  /* --- head-shaped falloff --------------------------------------------- */
  const faceX = ((box.originX - offX) / side) * size;
  const faceY = ((box.originY - offY) / side) * size;
  const faceW = (box.width / side) * size;
  const faceH = (box.height / side) * size;

  const cx = faceX + faceW / 2;
  // Above the box's middle: the box starts at the brow, and hair lives above.
  const cy = faceY + faceH * 0.42;
  const rx = faceW * 0.8;
  const ryUp = faceH * 1.3;
  /**
   * The ellipse is centred at 0.42 of the way down the face box, so this
   * puts its lower edge almost exactly on the chin — and the soft edge has
   * faded out by the time it gets there.
   *
   * Face only: no neck, no bust. The cutout is stamped ON TOP of the
   * garment, so anything below the jaw is the visitor's own collar sitting
   * over a knitted one. Every value that left room for a neck also left
   * room for a jacket.
   */
  const ryDown = faceH * 0.6;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = sampleMask(x, y);
      // Push the soft middle of the mask toward 0 or 1: the raw confidence
      // leaves a wide translucent fringe that reads as a halo.
      let alpha = Math.max(0, Math.min(1, (v - 0.35) / 0.3));

      if (alpha > 0) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / (y < cy ? ryUp : ryDown);
        const dist = Math.hypot(dx, dy);
        // Soft-edged, so the oval blends into the knitwear instead of
        // showing a cut line around the jaw.
        alpha *= 1 - smoothstep(0.82, 1.06, dist);
      }

      px[(y * size + x) * 4 + 3] = Math.round(alpha * 255);
    }
  }

  /* --- skin tone, from the middle of the face --------------------------- */
  const faceInCrop = { x: faceX, y: faceY, w: faceW, h: faceH };
  const skin = sampleSkin(px, size, faceInCrop);

  mask.close();
  result.close?.();

  const out = document.createElement("canvas");
  out.width = size;
  out.height = size;
  out.getContext("2d")!.putImageData(image, 0, 0);

  /* --- tilt, from the eye line ------------------------------------------ */
  let roll = 0;
  const eyes = best.keypoints?.slice(0, 2);
  if (eyes?.length === 2) {
    const [a, b] = eyes;
    const angle = Math.atan2((b.y - a.y) * sh, (b.x - a.x) * sw);
    // The pair can come back in either order; fold onto the nearer axis so a
    // level head never reads as 180 degrees of tilt.
    const folded = Math.abs(angle) > Math.PI / 2 ? angle - Math.sign(angle) * Math.PI : angle;
    roll = Math.max(-0.45, Math.min(0.45, folded));
  }

  return { canvas: out, face: faceInCrop, roll, skin };
}

/**
 * Median-ish skin colour from the cheeks and forehead.
 *
 * Samples the middle half of the face box, skips anything the mask called
 * background, and skips the darkest and brightest fifths so hair, nostrils,
 * glasses and specular highlights don't drag the average.
 */
function sampleSkin(
  px: Uint8ClampedArray,
  size: number,
  face: { x: number; y: number; w: number; h: number },
): { r: number; g: number; b: number } {
  const x0 = Math.max(0, Math.round(face.x + face.w * 0.25));
  const x1 = Math.min(size, Math.round(face.x + face.w * 0.75));
  const y0 = Math.max(0, Math.round(face.y + face.h * 0.25));
  const y1 = Math.min(size, Math.round(face.y + face.h * 0.7));

  const lum: { l: number; r: number; g: number; b: number }[] = [];
  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      const i = (y * size + x) * 4;
      if (px[i + 3] < 200) continue;
      const r = px[i];
      const g = px[i + 1];
      const b = px[i + 2];
      // Skin is warm. This drops stray background and dark hair.
      if (r <= g || g < b - 6) continue;
      lum.push({ l: 0.299 * r + 0.587 * g + 0.114 * b, r, g, b });
    }
  }
  if (lum.length < 24) return { r: 198, g: 152, b: 122 };

  lum.sort((a, b) => a.l - b.l);
  const lo = Math.floor(lum.length * 0.2);
  const hi = Math.ceil(lum.length * 0.8);
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = lo; i < hi; i++) {
    r += lum[i].r;
    g += lum[i].g;
    b += lum[i].b;
  }
  const n = hi - lo;
  return { r: r / n, g: g / n, b: b / n };
}

const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
