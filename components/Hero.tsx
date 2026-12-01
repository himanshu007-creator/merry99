import Accent, { SnowFallback } from "@/components/Accent";
import { HOTSPOTS } from "@/data/hotspots";
import { SITE_NAME, SITE_YEAR } from "@/lib/site";

const STATS = [
  { value: "15", label: "jokes knitted in" },
  { value: "4", label: "export shapes" },
  { value: "0", label: "tokens remaining" },
];

export default function Hero() {
  // Two copies so the marquee loops seamlessly at -50%.
  const ticker = [...HOTSPOTS, ...HOTSPOTS];

  return (
    <section
      id="top"
      data-cam="hero"
      className="relative flex min-h-[100svh] flex-col justify-between gap-8 overflow-hidden pt-20 pb-5"
    >
      <Accent
        name="snow"
        className="pointer-events-none absolute inset-0 z-[1]"
        fallback={<SnowFallback />}
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_64%_at_50%_44%,rgba(7,4,14,0.55),rgba(7,4,14,0.22)_70%,transparent_100%)]"
      />

      <div className="relative flex flex-1 flex-col items-center justify-center px-5 text-center [&>p]:w-fit">
        <p
          className="pop-in rounded-full bg-ink/70 px-4 py-1.5 font-pixel text-[11px] tracking-[0.45em] text-lime uppercase backdrop-blur-md sm:text-xs"
          style={{ animationDelay: "0.05s" }}
        >
          {SITE_NAME} · Holiday {SITE_YEAR}
        </p>

        <h1 className="mt-4 font-display leading-[0.86] tracking-tight">
          <span
            className="pop-in block text-[clamp(2.4rem,10vw,7rem)] text-cream"
            style={{ animationDelay: "0.12s" }}
          >
            THE UGLIEST
          </span>
          <span
            className="pop-in block text-[clamp(2.4rem,10vw,7rem)] text-pink"
            style={{ animationDelay: "0.22s" }}
          >
            SWEATER OF
          </span>
          <span
            className="pop-in relative block text-[clamp(2.4rem,10vw,7rem)] text-lime"
            style={{ animationDelay: "0.32s" }}
          >
            THE YEAR
            <span
              aria-hidden
              className="absolute -top-3 -right-5 hidden rotate-12 font-pixel text-base text-mustard sm:block"
            >
              ★ 99%
            </span>
          </span>
        </h1>

        <p
          className="pop-in mx-auto mt-6 max-w-xl rounded-2xl bg-ink/70 px-5 py-3 text-pretty text-base text-cream/90 backdrop-blur-md sm:text-lg"
          style={{ animationDelay: "0.42s" }}
        >
          Fifteen jokes about the year AI broke everything, knitted into one genuinely
          hideous garment — then annotated, so you get all of them.
        </p>

        <div
          className="pop-in mt-7 flex flex-wrap items-center justify-center gap-3"
          style={{ animationDelay: "0.52s" }}
        >
          <a
            href="#breakdown"
            className="knit rounded-full bg-pink px-7 py-3.5 font-display text-sm text-cream transition-transform hover:scale-105"
          >
            Read the sweater
          </a>
          <a
            href="#photobooth"
            className="rounded-full border-2 border-cream/30 px-7 py-3.5 font-display text-sm text-cream transition-colors hover:border-lime hover:text-lime"
          >
            Wear it yourself
          </a>
        </div>

        <dl
          className="pop-in mt-8 flex flex-wrap items-start justify-center gap-x-10 gap-y-4"
          style={{ animationDelay: "0.62s" }}
        >
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block font-display text-2xl text-mustard sm:text-3xl">{s.value}</span>
                <span className="mt-1 block font-pixel text-[11px] tracking-widest text-cream/45 uppercase">
                  {s.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Reference ticker — a preview of the 15 before you scroll into them. */}
      <div
        className="marquee relative w-full overflow-hidden border-y border-cream/10 bg-ink/40 py-3 backdrop-blur-sm"
        aria-hidden="true"
      >
        <div className="marquee-track">
          {ticker.map((spot, i) => (
            <span
              key={`${spot.id}-${i}`}
              className="flex shrink-0 items-center gap-3 px-6 font-pixel text-xs whitespace-nowrap text-cream/55"
            >
              <span className="text-pink">{String(spot.n).padStart(2, "0")}</span>
              {spot.joke}
              <span className="text-lime">✦</span>
            </span>
          ))}
        </div>
      </div>

      <p className="mt-4 text-center font-pixel text-[11px] tracking-widest text-cream/35">
        ↓ scroll · the camera follows
      </p>
    </section>
  );
}
