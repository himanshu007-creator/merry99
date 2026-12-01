/**
 * The oversized signature across the bottom of the page.
 *
 * The letters are filled with a tiled knit stitch rather than a flat colour,
 * then masked by a gradient so the word fades as it runs right — a
 * letterpress watermark, which keeps a very large word from shouting louder
 * than the content above it.
 *
 * CSS `background-clip: text` rather than SVG `<text>`: SVG can pin a word to
 * an exact width, but `lengthAdjust="spacing"` only moves the gaps between
 * glyphs, so a size that overflows stays overflowing and one that underflows
 * comes out as l o o s e   c a p i t a l s.
 *
 * Sized in `cqw` — percent of this element's own container — rather than
 * `vw`. A viewport unit does not know the layout is capped at a max width,
 * so on a wide screen the word is sized for 1440px inside a 1280px column
 * and runs off the end.
 */

/** One knit stitch, two offset rows — the same motif as the `.knit` class. */
const KNIT_TILE = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">
     <g fill="none" stroke="#ff2e88" stroke-width="2.6" stroke-linecap="round">
       <path d="M2 4 L6 10 L10 4"/><path d="M12 4 L16 10 L20 4"/>
       <path d="M-3 14 L1 20 L5 14"/><path d="M7 14 L11 20 L15 14"/>
       <path d="M17 14 L21 20 L25 14"/>
     </g>
   </svg>`.replace(/\s+/g, " "),
);

/** Fades, but never to nothing: at 0.1 the last two letters vanished and the
 *  word read as truncated rather than watermarked. */
const FADE = "linear-gradient(100deg, #000 0%, rgba(0,0,0,0.78) 55%, rgba(0,0,0,0.36) 100%)";

export default function Wordmark({ children }: { children: string }) {
  // Rubik Mono One advances ~0.80em per glyph; 0.84 leaves a little air so a
  // font fallback cannot push the word past the edge.
  const size = 100 / (Math.max(children.length, 1) * 0.84);

  return (
    <div style={{ containerType: "inline-size" }} className="w-full overflow-hidden">
      <p
        aria-hidden
        className="font-display block w-full select-none text-center leading-[0.78] whitespace-nowrap"
        style={{
          fontSize: `clamp(2.5rem, ${size.toFixed(2)}cqw, 15rem)`,
          backgroundImage: `url("data:image/svg+xml,${KNIT_TILE}")`,
          backgroundSize: "20px 20px",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          WebkitMaskImage: FADE,
          maskImage: FADE,
        }}
      >
        {children}
      </p>
    </div>
  );
}
