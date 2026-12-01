import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Rubik_Mono_One, Pixelify_Sans } from "next/font/google";
import { SITE_NAME, SITE_TAGLINE, SITE_URL, SITE_YEAR } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";
import SmoothScroll from "@/components/SmoothScroll";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Rubik_Mono_One({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});
const pixel = Pixelify_Sans({ variable: "--font-pixel", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — the ugliest sweater of ${SITE_YEAR}, annotated`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_TAGLINE,
  keywords: [
    "ugly christmas sweater",
    "Merry99",
    "Deck the Pixels",
    "Nano Banana",
    "AI slop",
    "tokenmaxxing",
    "2026 memes",
  ],
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — the ugliest sweater of ${SITE_YEAR}, annotated`,
    description: SITE_TAGLINE,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — the ugliest sweater of ${SITE_YEAR}, annotated`,
    description: SITE_TAGLINE,
  },
};

export const viewport: Viewport = {
  themeColor: "#07040e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} ${pixel.variable} h-full antialiased`}
    >
      {/*
        Extensions inject nodes into <body> before React hydrates — the
        reported mismatch was a `chromane-theme-root` div from a theme
        extension. Nothing we render here is non-deterministic, so the only
        honest fix is to stop React policing a subtree it does not own.
      */}
      <body suppressHydrationWarning className="grain min-h-full bg-ink text-cream">
        <SmoothScroll />
        <a
          href="#breakdown"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-lime focus:px-5 focus:py-2 focus:font-display focus:text-sm focus:text-ink"
        >
          Skip to the sweater breakdown
        </a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
