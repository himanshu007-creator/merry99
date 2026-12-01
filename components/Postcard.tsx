"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CARD_H,
  CARD_W,
  DEFAULT_MESSAGE,
  GREETINGS,
  drawBack,
  drawFront,
} from "@/lib/draw-postcard";
import { canvasToBlob, loadImage, readyFonts, slug, type Fonts } from "@/lib/export";
import type { HeadCutout } from "@/lib/face";
import {
  CARD_LIMITS,
  CARD_PARAM,
  DEFAULT_CARD,
  cardSerial,
  decodeCard,
  encodeCard,
  isBlankCard,
  type CardState,
} from "@/lib/postcard-link";
import { SITE_URL, UTM_CAMPAIGN } from "@/lib/site";
import { SWEATER_CUTOUT, plateWithHead } from "@/lib/sweater-plate";
import FaceCapture, { type CaptureResult } from "./FaceCapture";
import Icon from "./icons/Icon";
import PostcardCard from "./PostcardCard";
import DownloadBar from "./DownloadBar";

export default function Postcard() {
  const frontRef = useRef<HTMLCanvasElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const fontsRef = useRef<Fonts | null>(null);
  const cutoutRef = useRef<HTMLImageElement | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const [card, setCard] = useState<CardState>(DEFAULT_CARD);
  const [flipped, setFlipped] = useState(false);
  const [head, setHead] = useState<HeadCutout | null>(null);
  const [faceBusy, setFaceBusy] = useState(false);
  const [faceNote, setFaceNote] = useState<string | null>(null);
  const [fromLink, setFromLink] = useState(false);
  const [ready, setReady] = useState(false);

  const set = <K extends keyof CardState>(field: K, value: CardState[K]) =>
    setCard((c) => ({ ...c, [field]: value }));

  /* --- the card IS the URL ---------------------------------------------- */
  useEffect(() => {
    let live = true;
    decodeCard(new URLSearchParams(window.location.search).get(CARD_PARAM)).then((incoming) => {
      if (!live || !incoming) return;
      setCard(incoming);
      setFromLink(true);
    });
    return () => {
      live = false;
    };
  }, []);

  // Encoding is async (it may deflate), so the link is state rather than a
  // derived value — and the QR on the back is drawn from it.
  const [shareLink, setShareLink] = useState(SITE_URL);

  useEffect(() => {
    let live = true;
    const t = window.setTimeout(async () => {
      const encoded = isBlankCard(card) ? "" : await encodeCard(card);
      if (!live) return;

      const here = new URL(window.location.href);
      if (encoded) here.searchParams.set(CARD_PARAM, encoded);
      else here.searchParams.delete(CARD_PARAM);
      // replaceState: typing a name should not stack up history entries.
      window.history.replaceState(null, "", here.toString());

      const share = new URL(SITE_URL);
      if (encoded) share.searchParams.set(CARD_PARAM, encoded);
      share.searchParams.set("utm_source", "postcard");
      share.searchParams.set("utm_medium", "share");
      share.searchParams.set("utm_campaign", UTM_CAMPAIGN);
      share.searchParams.set("utm_content", cardSerial(card));
      share.hash = "postcard";
      setShareLink(share.toString());
    }, 400);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [card]);

  /* --- draw both faces --------------------------------------------------- */
  const render = useCallback(async () => {
    const front = frontRef.current?.getContext("2d");
    const back = backRef.current?.getContext("2d");
    if (!front || !back) return;

    // Fonts must resolve before the first stroke or canvas silently falls
    // back, and the bug only shows up in the downloaded file.
    fontsRef.current ??= await readyFonts();
    cutoutRef.current ??= await loadImage(SWEATER_CUTOUT).catch(() => null);

    const input = {
      card,
      plate: cutoutRef.current ? plateWithHead(cutoutRef.current, head) : null,
      fonts: fontsRef.current,
    };
    drawFront(front, input);
    await drawBack(back, input, shareLink);
    setReady(true);
  }, [card, head, shareLink]);

  useEffect(() => {
    const t = window.setTimeout(() => void render(), 120);
    return () => window.clearTimeout(t);
  }, [render]);

  /* --- the face ---------------------------------------------------------- */
  const onCaptured = ({ head: cut }: CaptureResult) => {
    setHead(cut);
    setFaceNote(
      cut
        ? "Got you. Your head is wearing the sweater now — and it stays on this device, so it never travels with the link."
        : "No face found in that one. Try better light, or face the camera straight on.",
    );
  };

  const getBlob = useCallback(async () => {
    await render();
    return canvasToBlob((flipped ? backRef.current : frontRef.current)!);
  }, [render, flipped]);

  return (
    <section
      id="postcard"
      ref={sectionRef}
      data-cam="postcard"
      aria-labelledby="postcard-heading"
      className="relative px-5 py-[14vh] sm:px-10"
    >
      <div data-cam="postcard" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px" />

      <div className="mx-auto max-w-6xl">
        <header className="max-w-xl">
          <p className="flex items-center gap-2 font-pixel text-xs tracking-[0.35em] text-mustard uppercase">
            <Icon name="mail" size={16} /> Studio 01
          </p>
          <h2
            id="postcard-heading"
            className="mt-3 font-display text-4xl leading-[1.05] text-cream sm:text-5xl"
          >
            Send someone
            <span className="text-pink"> a postcard</span>
          </h2>
          <p className="mt-4 text-pretty text-base text-cream/70">
            Two sides, a banana stamp, and worth exactly zero tokens. The whole card lives
            in its own link — send that and it rebuilds itself in their browser.
          </p>
          {fromLink && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-lime/40 bg-lime/5 px-4 py-2 text-sm text-cream/80">
              <Icon name="mail" size={15} className="text-lime" />
              Someone sent you this card. Edit it and pass it on.
            </p>
          )}
        </header>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)]">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <PostcardCard
              frontRef={frontRef}
              backRef={backRef}
              flipped={flipped}
              onToggle={() => setFlipped((f) => !f)}
              serial={cardSerial(card)}
            />
          </div>

          <div className="space-y-6 rounded-3xl border-2 border-cream/10 bg-ink/70 p-4 backdrop-blur-xl sm:p-5">
            <div className="rounded-2xl border-2 border-cream/15 bg-ink/50 p-3">
              <span className="flex items-center gap-1.5 font-pixel text-[11px] tracking-[0.2em] text-cream/60 uppercase">
                <Icon name="face-authentication" size={14} />
                Step 1 · your face
              </span>
              <div className="mt-3">
                <FaceCapture onResult={onCaptured} onWorkingChange={setFaceBusy} compact />
              </div>
              {faceNote && (
                <p role="status" className="mt-3 text-xs leading-relaxed text-cream/65">
                  {faceNote}
                </p>
              )}
              {head && (
                <button
                  type="button"
                  onClick={() => {
                    setHead(null);
                    setFaceNote(null);
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border-2 border-cranberry px-4 py-1.5 font-pixel text-[11px] text-cranberry hover:bg-cranberry hover:text-cream"
                >
                  <Icon name="trash" size={13} /> Start over
                </button>
              )}
              <p className="mt-2 text-[11px] leading-relaxed text-cream/35">
                Detected and cut out in your browser. Nothing is uploaded.
              </p>
            </div>

            <fieldset className="space-y-4">
              <legend className="sr-only">Postcard details</legend>

              <Field
                label="To"
                value={card.to}
                onChange={(v) => set("to", v)}
                onFocus={() => setFlipped(true)}
                placeholder="Your favourite reviewer"
                maxLength={CARD_LIMITS.to}
              />
              <Field
                label="From"
                value={card.from}
                onChange={(v) => set("from", v)}
                onFocus={() => setFlipped(true)}
                placeholder="You"
                maxLength={CARD_LIMITS.from}
              />

              <label className="block">
                <span className="font-pixel text-xs tracking-[0.2em] text-cream/60 uppercase">
                  Message
                </span>
                <textarea
                  value={card.message}
                  onChange={(e) => set("message", e.target.value)}
                  onFocus={() => setFlipped(true)}
                  rows={4}
                  maxLength={CARD_LIMITS.message}
                  placeholder={DEFAULT_MESSAGE}
                  className="mt-2 w-full resize-none rounded-xl border-2 border-cream/20 bg-ink/70 px-4 py-3 text-sm text-cream placeholder:text-cream/30 focus:border-lime focus:outline-none"
                />
                <span className="mt-1 mb-1 block text-right font-pixel text-[11px] text-cream/35">
                  {card.message.length}/{CARD_LIMITS.message}
                </span>
              </label>

              <Field
                label="Caption on the Polaroid"
                value={card.caption}
                onChange={(v) => set("caption", v)}
                onFocus={() => setFlipped(false)}
                placeholder={DEFAULT_CARD.caption}
                maxLength={CARD_LIMITS.caption}
              />
            </fieldset>

            <div>
              <span className="font-pixel text-xs tracking-[0.2em] text-cream/60 uppercase">
                Greeting
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {GREETINGS.map((g, i) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      set("variant", i);
                      setFlipped(false);
                    }}
                    aria-pressed={card.variant === i}
                    className={[
                      "rounded-full border-2 px-4 py-2 font-pixel text-xs transition-colors",
                      card.variant === i
                        ? "border-lime bg-lime text-ink"
                        : "border-cream/20 text-cream/70 hover:border-pink",
                    ].join(" ")}
                  >
                    {g.headline.replace("\n", " ")}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="flex items-center gap-1.5 font-pixel text-[11px] text-cream/60">
                <Icon name="rotate-photo" size={13} /> Polaroid tilt
              </span>
              <input
                type="range"
                min={-0.22}
                max={0.22}
                step={0.005}
                value={card.tilt}
                onChange={(e) => {
                  set("tilt", Number(e.target.value));
                  setFlipped(false);
                }}
                className="mt-1 w-full accent-lime"
              />
            </label>

            {head ? (
              <>
                <DownloadBar
                  getBlob={getBlob}
                  filename={`deckthepixels-postcard-${flipped ? "back" : "front"}-${slug(card.to, "you")}.png`}
                  link={shareLink}
                  disabled={!ready}
                />
                <p className="-mt-3 text-[11px] text-cream/35">
                  Download saves the side you are looking at, at {CARD_W}×{CARD_H}. The link
                  carries the words, not your face.
                </p>
              </>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-cream/20 p-4 text-center">
                <Icon name="face-authentication" size={22} className="text-cream/40" />
                <p className="mt-2 text-sm text-cream/60">
                  Add your face above to unlock sharing.
                </p>
                <p className="mt-1 text-[11px] text-cream/35">
                  A card nobody is wearing isn&rsquo;t much of a card.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  onFocus,
  placeholder,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onFocus?: () => void;
  placeholder: string;
  maxLength: number;
}) {
  return (
    <label className="block">
      <span className="font-pixel text-xs tracking-[0.2em] text-cream/60 uppercase">
        {label}
      </span>
      <input
        type="text"
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        className="mt-2 w-full rounded-xl border-2 border-cream/20 bg-ink/70 px-4 py-3 text-sm text-cream placeholder:text-cream/30 focus:border-lime focus:outline-none"
      />
    </label>
  );
}
