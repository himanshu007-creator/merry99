/**
 * The deployment's identity, and every link into or out of it.
 *
 * Only NEXT_PUBLIC_* vars are inlined into the client bundle, so all three URL
 * candidates must carry that prefix — Vercel injects the latter two itself.
 */
const candidates = [
  process.env.NEXT_PUBLIC_SITE_URL,
  process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
  process.env.NEXT_PUBLIC_VERCEL_URL,
];

function resolveOrigin(): string {
  for (const raw of candidates) {
    const value = raw?.trim();
    if (!value) continue;
    const withProtocol = /^https?:\/\//.test(value) ? value : `https://${value}`;
    try {
      return new URL(withProtocol).origin;
    } catch {
      // Malformed value — fall through to the next candidate.
    }
  }
  return "http://localhost:3000";
}

export const SITE_URL = resolveOrigin();
export const SITE_HOST = new URL(SITE_URL).host;

/** What gets printed on exported images and pasted into captions. */
export const SITE_LABEL = SITE_HOST.replace(/^www\./, "");

export const SITE_NAME = "Merry99";
export const SITE_TAGLINE =
  "An ugly Christmas sweater with 15 jokes about the year AI broke everything.";

/**
 * The year shown in the site's chrome.
 *
 * Evaluated once per build on the server and once per load in the browser.
 * Only the furniture uses it — the hotspot write-ups name 2026 because they
 * describe things that happened in 2026, and those must not drift.
 */
export const SITE_YEAR = new Date().getFullYear();

/** This project's source, and the person who made it. */
export const REPO_URL = "https://github.com/himanshu007-creator/merry99";
export const AUTHOR_URL = "https://github.com/himanshu007-creator";
export const AUTHOR_NAME = "Himanshu";

export const UTM_CAMPAIGN = "merry99";

/* --------------------------------------------------------------------------
 * Two link directions, deliberately kept apart — conflating them makes the
 * analytics meaningless.
 *
 *   outbound()     links LEAVING us.     We are the source.
 *   shareBackUrl() links POINTING AT us. The network is the source.
 * ------------------------------------------------------------------------ */

/** Tag a link we send someone to, crediting this site as the referrer. */
export function outbound(href: string, content?: string): string {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return href; // relative or malformed — nothing to tag
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return href;
  if (url.host === SITE_HOST) return href;

  // Never clobber params a destination already relies on.
  if (!url.searchParams.has("utm_source")) {
    url.searchParams.set("utm_source", SITE_HOST);
    url.searchParams.set("utm_medium", "referral");
    url.searchParams.set("utm_campaign", UTM_CAMPAIGN);
    if (content) url.searchParams.set("utm_content", content);
  }
  return url.toString();
}

/**
 * A link back to this site, tagged with where it came from.
 *
 * Still here with the social buttons gone, because it is what gets printed
 * and QR-encoded into every exported image — those travel further than any
 * share button ever did.
 */
export function shareBackUrl(source: string, content?: string): string {
  const url = new URL(SITE_URL);
  url.searchParams.set("utm_source", source);
  url.searchParams.set("utm_medium", "social");
  url.searchParams.set("utm_campaign", UTM_CAMPAIGN);
  if (content) url.searchParams.set("utm_content", content);
  return url.toString();
}
