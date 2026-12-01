import { HOTSPOTS } from "@/data/hotspots";
import { STATIONS } from "@/data/stations";
import {
  AUTHOR_NAME,
  AUTHOR_URL,
  REPO_URL,
  SITE_LABEL,
  SITE_NAME,
  SITE_YEAR,
  outbound,
} from "@/lib/site";
import Icon from "./icons/Icon";
import Wordmark from "./Wordmark";

const ABOUT = [
  {
    label: "Deck the Pixels hackathon",
    url: "https://deckthepixels.devpost.com/",
    note: "Devpost",
  },
  {
    label: "The ultimate prompting guide for Nano Banana",
    url: "https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana",
    note: "Google Cloud",
  },
  {
    label: "Nano Banana Pro in Photoshop and Firefly",
    url: "https://blog.adobe.com/en/publish/2025/11/20/google-gemini-3-nano-banana-pro-firefly-photoshop",
    note: "Adobe",
  },
];

const BUILT_WITH = [
  {
    label: "NoelCast",
    url: "https://github.com/edsel77/noelcast",
    note: "the Christmas radio this one is modelled on",
  },
  {
    label: "Radio Browser",
    url: "https://www.radio-browser.info/",
    note: "where the stations come from",
  },
  {
    label: "SomaFM",
    url: "https://somafm.com/",
    note: "listener-supported, no ads",
  },
  {
    label: "Generative Icons",
    url: "https://generativeicons.com/",
    note: "the animated icons, by LottieFiles",
  },
];

export default function Credits() {
  return (
    <footer
      data-cam="credits"
      className="relative border-t border-cream/10 px-5 pt-[12vh] sm:px-10"
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <h2 className="font-display text-3xl leading-tight text-cream sm:text-4xl">
              That&rsquo;s the whole sweater.
            </h2>
            <p className="mt-4 max-w-md text-pretty text-cream/65">
              Fifteen references, a postcard that travels as a link, a photobooth that
              puts your face in the knitwear, and a radio playing department-store muzak
              from 1958. Built for the Deck the Pixels hackathon.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#postcard"
                className="knit rounded-full bg-pink px-6 py-3 font-display text-sm text-cream transition-transform hover:scale-105"
              >
                Send a postcard
              </a>
              <a
                href="#photobooth"
                className="knit rounded-full bg-lime px-6 py-3 font-display text-sm text-ink transition-transform hover:scale-105"
              >
                Open the photobooth
              </a>
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-1 lg:gap-7">
            <div>
              <h3 className="font-pixel text-xs tracking-[0.3em] text-mustard uppercase">
                About
              </h3>
              <ul className="mt-3 space-y-2.5">
                {ABOUT.map((t) => (
                  <li key={t.url}>
                    <a
                      href={outbound(t.url, "footer")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-lime underline decoration-lime/30 underline-offset-4 hover:decoration-lime"
                    >
                      {t.label}
                    </a>
                    <span className="ml-2 font-pixel text-[11px] text-cream/40">
                      {t.note} ↗
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="flex items-center gap-2 font-pixel text-xs tracking-[0.3em] text-mustard uppercase">
                <Icon name="sparkle" size={14} /> Standing on
              </h3>
              <ul className="mt-3 space-y-2.5">
                {BUILT_WITH.map((t) => (
                  <li key={t.url}>
                    <a
                      href={outbound(t.url, "footer-credit")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-cream underline decoration-cream/25 underline-offset-4 hover:text-lime hover:decoration-lime"
                    >
                      {t.label}
                    </a>
                    <span className="ml-2 text-[11px] text-cream/40">{t.note} ↗</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] leading-relaxed text-cream/35">
                {STATIONS.length} Christmas stations, all streamed straight from their
                broadcasters. Nothing is rehosted here.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14">
          <h3 className="font-pixel text-xs tracking-[0.3em] text-mustard uppercase">
            Jump to a joke
          </h3>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {HOTSPOTS.map((spot) => (
              <li key={spot.id}>
                <a
                  href={`#h-${spot.id}`}
                  className="font-pixel text-[11px] text-cream/50 hover:text-pink"
                >
                  {String(spot.n).padStart(2, "0")} {spot.part}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* --- signature --- */}
      <div className="mt-16 px-4 sm:px-8">
        <a
          href={outbound(AUTHOR_URL, "signature")}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${AUTHOR_NAME} on GitHub`}
          className="group block rounded-3xl transition-opacity hover:opacity-90 focus-visible:outline-offset-8"
        >
          <Wordmark>{AUTHOR_NAME}</Wordmark>
          <span className="mt-1 flex items-center justify-center gap-2 font-pixel text-[11px] tracking-[0.3em] text-cream/35 uppercase transition-colors group-hover:text-lime">
            Built by {AUTHOR_NAME} · github.com/himanshu007-creator ↗
          </span>
        </a>
      </div>

      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-start justify-between gap-4 border-t border-cream/10 py-6 pb-28 sm:flex-row sm:items-center sm:pb-6">
          <p className="font-pixel text-[11px] text-cream/40">
            © {SITE_YEAR} {SITE_NAME} · {SITE_LABEL}
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            <a href="#breakdown" className="font-pixel text-[11px] text-cream/50 hover:text-lime">
              The 15
            </a>
            <a href="#postcard" className="font-pixel text-[11px] text-cream/50 hover:text-lime">
              Postcard
            </a>
            <a href="#photobooth" className="font-pixel text-[11px] text-cream/50 hover:text-lime">
              Photobooth
            </a>
            <a
              href={outbound(REPO_URL, "footer-nav")}
              target="_blank"
              rel="noopener noreferrer"
              className="font-pixel text-[11px] text-cream/50 hover:text-lime"
            >
              Source ↗
            </a>
            <a
              href={outbound("https://github.com/edsel77/noelcast", "footer-nav")}
              target="_blank"
              rel="noopener noreferrer"
              className="font-pixel text-[11px] text-cream/50 hover:text-lime"
            >
              Radio by NoelCast ↗
            </a>
          </nav>
        </div>
      </div>
      <div className="tinsel" aria-hidden />
    </footer>
  );
}
