"use client";

import { useEffect, useState } from "react";
import { REPO_URL, SITE_NAME, outbound } from "@/lib/site";
import Icon from "./icons/Icon";

const LINKS = [
  { href: "#postcard", label: "Postcard", tint: "bg-pink text-cream hover:bg-mustard hover:text-ink" },
  { href: "#photobooth", label: "Photobooth", tint: "bg-lime text-ink hover:bg-cream" },
];

export default function Nav() {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={[
        "fixed inset-x-0 top-0 z-50 transition-colors duration-500",
        solid ? "bg-ink/75 backdrop-blur-xl" : "bg-transparent",
      ].join(" ")}
    >
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8"
      >
        <a
          href="#top"
          className="flex items-center gap-2.5 font-display text-sm text-cream transition-opacity hover:opacity-80"
        >
          <span aria-hidden className="knit h-6 w-6 shrink-0 rounded-full bg-pink" />
          <span className="hidden sm:inline">{SITE_NAME}</span>
        </a>

        <div className="flex items-center gap-2">
          <a
            href="#breakdown"
            className="hidden rounded-full px-4 py-2 font-pixel text-xs text-cream/70 transition-colors hover:text-lime sm:block"
          >
            The 15
          </a>
          <a
            href={outbound(REPO_URL, "nav")}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Source on GitHub"
            className="hidden items-center gap-1.5 rounded-full px-3 py-2 font-pixel text-xs text-cream/70 transition-colors hover:text-lime sm:inline-flex"
          >
            <Icon name="external-link" size={14} /> Source
          </a>
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={`knit rounded-full px-4 py-2 font-display text-xs transition-transform hover:scale-105 sm:px-5 sm:text-sm ${l.tint}`}
            >
              {l.label}
            </a>
          ))}
        </div>
      </nav>
      <div className={solid ? "tinsel opacity-70" : "tinsel opacity-0"} aria-hidden />
    </header>
  );
}
