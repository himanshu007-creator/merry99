"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A Lottie slot that never blocks on the Lottie existing.
 *
 * It probes /lottie/<name>.json. If the file is there it lazily pulls in
 * lottie-react and plays it; if it isn't, the CSS fallback renders and the
 * player never enters the bundle. Drop files in public/lottie/ and they light
 * up with no code change.
 *
 * Generate them with the LottieFiles Creator MCP:
 *   claude mcp add --transport http --scope user creator-mcp \
 *     https://creator.mcp.lottiefiles.com/mcp
 */

type AccentName = "snow" | "countdown" | "confetti";

export default function Accent({
  name,
  className,
  fallback,
}: {
  name: AccentName;
  className?: string;
  fallback: React.ReactNode;
}) {
  const [data, setData] = useState<object | null>(null);
  const [Player, setPlayer] = useState<React.ComponentType<{
    src: object;
    loop?: boolean;
    autoplay?: boolean;
    className?: string;
  }> | null>(null);
  const cancelled = useRef(false);

  useEffect(() => {
    cancelled.current = false;

    (async () => {
      try {
        const res = await fetch(`/lottie/${name}.json`, { cache: "force-cache" });
        // A dev server may answer 404s with an HTML page, so check the type too.
        if (!res.ok || !res.headers.get("content-type")?.includes("json")) return;
        const json = await res.json();
        if (cancelled.current) return;

        const { Lottie } = await import("lottie-react");
        if (cancelled.current) return;
        setPlayer(() => Lottie as never);
        setData(json);
      } catch {
        // No Lottie for this slot. The fallback is already on screen.
      }
    })();

    return () => {
      cancelled.current = true;
    };
  }, [name]);

  if (Player && data) {
    return <Player src={data} loop autoplay className={className} />;
  }
  return <div className={className}>{fallback}</div>;
}

/** CSS snow: 40 drifting flakes, no library, no layout cost. */
export function SnowFallback() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 40 }, (_, i) => {
        // Deterministic from the index, so SSR and the client agree.
        const left = (i * 37) % 100;
        const delay = (i * 0.37) % 9;
        const duration = 9 + ((i * 13) % 11);
        const size = 2 + (i % 4);
        return (
          <span
            key={i}
            className="absolute top-[-10px] rounded-full bg-cream/45"
            style={{
              left: `${left}%`,
              width: size,
              height: size,
              animation: `snow-fall ${duration}s linear ${delay}s infinite`,
            }}
          />
        );
      })}
    </div>
  );
}
