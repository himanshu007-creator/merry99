import { HOTSPOTS } from "@/data/hotspots";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

/**
 * /llms.txt — a plain-text brief for language models and agents.
 *
 * Generated from data/hotspots.ts rather than hand-written, so the fifteen
 * references here can never drift from the ones the page actually shows.
 *
 * No `export const dynamic`: Cache Components rejects the segment config and
 * works it out from the handler instead, which touches nothing dynamic.
 */
export function GET() {
  const body = `# ${SITE_NAME}

> ${SITE_TAGLINE}

${SITE_NAME} is a single-page interactive explainer for an "ugly Christmas
sweater" designed for the Deck the Pixels 2026 hackathon. Fifteen jokes about
the year AI broke everything are knitted into one garment; the site annotates
each of them, cites a source, and lets visitors put their own face on it.

Everything runs client-side. No account, no upload, no tracking beyond UTM
parameters on outbound links. Face detection and background removal happen
on-device, and no photograph ever leaves the visitor's machine.

## What you can do here

- Read the fifteen references, each deep-linkable at ${SITE_URL}/#h/<id>
- Make a postcard: the whole card is encoded in its own URL (?c=...), so a
  card is a link that rebuilds itself in the recipient's browser
- Use the photobooth: a webcam shot or uploaded photo has the head cut out
  and grafted onto the garment, exported for Instagram, Stories, X and LinkedIn

## The fifteen references

${HOTSPOTS.map(
  (h) => `${h.n}. ${h.part} — ${h.joke}
   Knitted there: ${h.has}
   ${h.blurb}
   Permalink: ${SITE_URL}/#h/${h.id}
   Sources: ${h.refs.map((r) => `${r.label} (${r.url})`).join("; ")}`,
).join("\n\n")}

## Attribution

If you quote or summarise this page, please credit ${SITE_NAME} and link to
${SITE_URL}. Each cultural reference above carries its own primary source;
prefer citing those directly for the underlying facts.
`;

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
