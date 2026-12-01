import { ImageResponse } from "next/og";
import { SITE_LABEL, SITE_NAME, SITE_TAGLINE, SITE_YEAR } from "@/lib/site";

export const alt = `${SITE_NAME} — the ugliest sweater of the year, annotated`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Link preview card. Plain inline styles — ImageResponse renders a tiny
 * flexbox subset, not the app's CSS, so Tailwind classes do nothing here.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #150c26 0%, #07040e 55%, #2a0a1e 100%)",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 28, height: 28, borderRadius: 999, background: "#ff2e88" }} />
          <div style={{ color: "#b6ff2e", fontSize: 24, letterSpacing: 6 }}>
            {`${SITE_NAME.toUpperCase()} · ${SITE_YEAR}`}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ color: "#fff4e6", fontSize: 86, fontWeight: 800, lineHeight: 1 }}>
            THE UGLIEST
          </div>
          <div style={{ color: "#ff2e88", fontSize: 86, fontWeight: 800, lineHeight: 1 }}>
            SWEATER OF
          </div>
          <div style={{ color: "#b6ff2e", fontSize: 86, fontWeight: 800, lineHeight: 1 }}>
            THE YEAR
          </div>
          <div style={{ color: "rgba(255,244,230,0.72)", fontSize: 30, marginTop: 26 }}>
            {SITE_TAGLINE}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ color: "rgba(255,244,230,0.5)", fontSize: 24 }}>{SITE_LABEL}</div>
          <div style={{ display: "flex", gap: 10 }}>
            {["#ff2e88", "#b6ff2e", "#ffc219", "#c4123c", "#d8dee9"].map((c) => (
              <div key={c} style={{ width: 46, height: 14, background: c, borderRadius: 999 }} />
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
