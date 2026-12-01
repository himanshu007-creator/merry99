"use client";

import { useState } from "react";
import { downloadBlob } from "@/lib/export";
import Icon from "./icons/Icon";

/**
 * Download, and for the postcard a copy-link.
 *
 * There used to be Instagram / X / LinkedIn / WhatsApp buttons here. They
 * are gone on purpose: no web intent on any of those can attach an image,
 * so the best they could ever do was save the file, copy a caption and open
 * a compose window for you to finish by hand. That is three steps dressed
 * up as one, and it read as broken. Saving a PNG is one step that works
 * everywhere.
 *
 * The copy-link stays because it is not that kind of share — the postcard
 * genuinely lives in its URL, and the link rebuilds the whole card.
 */
export default function DownloadBar({
  getBlob,
  filename,
  disabled,
  link,
}: {
  getBlob: () => Promise<Blob>;
  filename: string;
  disabled?: boolean;
  /** When set, offers a copy-link button — the card rebuilds from the URL. */
  link?: string;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const announce = (message: string) => {
    setStatus(message);
    window.setTimeout(() => setStatus((s) => (s === message ? null : s)), 4000);
  };

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch {
      announce("That didn't work — try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            run(async () => {
              downloadBlob(await getBlob(), filename);
              announce(`Saved ${filename}`);
            })
          }
          disabled={disabled || busy}
          className="knit inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3 font-display text-sm text-ink transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon name="download" size={17} /> Download PNG
        </button>

        {link && (
          <button
            type="button"
            onClick={() =>
              run(async () => {
                await navigator.clipboard.writeText(link);
                announce("Link copied — open it anywhere and the card rebuilds itself.");
              })
            }
            disabled={disabled || busy}
            className="knit inline-flex items-center gap-2 rounded-full bg-mustard px-6 py-3 font-display text-sm text-ink transition-transform hover:scale-105 disabled:opacity-40"
          >
            <Icon name="share" size={17} /> Copy link
          </button>
        )}
      </div>

      <p role="status" aria-live="polite" className="min-h-[1.25rem] font-pixel text-xs text-lime">
        {status}
      </p>
    </div>
  );
}
