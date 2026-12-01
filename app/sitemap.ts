import type { MetadataRoute } from "next";
import { HOTSPOTS } from "@/data/hotspots";
import { SITE_URL } from "@/lib/site";

/**
 * One page, but fifteen addressable sections. Listing the hash permalinks
 * gives crawlers and answer engines a name for each reference rather than one
 * undifferentiated blob.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: SITE_URL, lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...HOTSPOTS.map((h) => ({
      url: `${SITE_URL}/#h/${h.id}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
