import { Suspense } from "react";
import type { Metadata } from "next";
import { HOTSPOTS } from "@/data/hotspots";
import { CARD_PARAM, cardSerial, decodeCard, isBlankCard } from "@/lib/postcard-link";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import Scene from "@/components/Scene";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Breakdown from "@/components/Breakdown";
import Postcard from "@/components/Postcard";
import Photobooth from "@/components/Photobooth";
import Credits from "@/components/Credits";
import Radio from "@/components/Radio";
import Splash from "@/components/Splash";
import FaviconMood from "@/components/FaviconMood";

const cardParam = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

/**
 * A shared postcard is its own page as far as a link unfurl is concerned:
 * the title names the recipient and the preview image is drawn for that card.
 * Without `?c=` this falls through to the site's own metadata in layout.tsx.
 */
export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const raw = cardParam((await searchParams)[CARD_PARAM]);
  const card = await decodeCard(raw);
  if (!card || isBlankCard(card)) return {};

  const to = card.to || "you";
  const from = card.from || "someone with great taste";
  const title = `A postcard for ${to}`;
  const description = card.message
    ? `${card.message} — from ${from}.`
    : `${from} sent you a postcard from the ugliest sweater of 2026.`;

  const image = new URL("/og", SITE_URL);
  if (raw) image.searchParams.set(CARD_PARAM, raw);

  return {
    title,
    description,
    openGraph: {
      type: "website",
      title,
      description,
      images: [{ url: image.toString(), width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.toString()],
    },
  };
}

/**
 * Structured data. The ItemList matters as much as the WebSite entry here:
 * it gives answer engines a name, an explanation and a primary source for
 * each of the fifteen jokes, rather than one undifferentiated page.
 */
async function StructuredData({
  searchParams,
}: {
  /** Taken unawaited: awaiting it in the page body would make the whole
   *  route dynamic. Resolved here, inside a Suspense boundary, so the rest
   *  of the page still prerenders. */
  searchParams: PageProps<"/">["searchParams"];
}) {
  const raw = cardParam((await searchParams)[CARD_PARAM]);
  const card = await decodeCard(raw);
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: SITE_TAGLINE,
      inLanguage: "en",
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: `${SITE_NAME} postcard and photobooth`,
      url: SITE_URL,
      applicationCategory: "DesignApplication",
      operatingSystem: "Any browser",
      browserRequirements: "Requires JavaScript and WebGL",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "Annotated breakdown of fifteen 2026 tech and meme references",
        "Shareable postcard encoded entirely in its own URL",
        "On-device face cutout with no photo upload",
        "Social exports for Instagram, Stories, X and LinkedIn",
      ],
    },
    {
      "@type": "ItemList",
      "@id": `${SITE_URL}/#references`,
      name: "The fifteen references knitted into the sweater",
      numberOfItems: HOTSPOTS.length,
      itemListElement: HOTSPOTS.map((h) => ({
        "@type": "ListItem",
        position: h.n,
        url: `${SITE_URL}/#h/${h.id}`,
        name: `${h.part}: ${h.joke}`,
        description: h.blurb,
      })),
    },
  ];

  if (card && !isBlankCard(card)) {
    graph.push({
      "@type": "CreativeWork",
      "@id": `${SITE_URL}/#card-${cardSerial(card)}`,
      name: `A postcard for ${card.to || "you"}`,
      text: card.message || undefined,
      creator: card.from ? { "@type": "Person", name: card.from } : undefined,
      isPartOf: { "@id": `${SITE_URL}/#website` },
    });
  }

  const jsonLd = { "@context": "https://schema.org", "@graph": graph };

  return (
    <script
      type="application/ld+json"
      // Serialised server-side from our own data, and from user input that
      // has already been through decodeCard's clamping.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
    />
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <StructuredData searchParams={searchParams} />
      </Suspense>
      <Splash />
      <Scene />
      <Nav />
      <main className="relative z-10">
        <Hero />
        <Breakdown />
        <Postcard />
        <Photobooth />
        <Credits />
      </main>
      <Radio />
      <FaviconMood />
    </>
  );
}
