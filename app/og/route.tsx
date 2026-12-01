import { ImageResponse } from "next/og";
import { CARD_PARAM, cardSerial, decodeCard, isBlankCard } from "@/lib/postcard-link";
import { SITE_LABEL, SITE_NAME, SITE_TAGLINE, SITE_YEAR } from "@/lib/site";

export const alt = `A postcard from ${SITE_NAME}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Per-card link preview.
 *
 * A shared postcard gets its own image naming the recipient, so the unfurl in
 * a chat says who it is for rather than repeating the site's own blurb.
 * Plain inline styles: ImageResponse renders a small flexbox subset, not the
 * app's CSS.
 */
export async function GET(request: Request) {
  const param = new URL(request.url).searchParams.get(CARD_PARAM);
  const card = await decodeCard(param);
  const personal = card !== null && !isBlankCard(card);

  const heading = personal ? "A POSTCARD FOR" : "THE UGLIEST";
  const name = personal ? (card.to || "YOU").toUpperCase() : `SWEATER OF ${SITE_YEAR}`;
  const blurb = personal
    ? card.message || `From ${card.from || "someone with great taste"}.`
    : SITE_TAGLINE;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #2b1444 0%, #07040e 55%, #38102a 100%)",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 26, height: 26, borderRadius: 999, background: "#ff2e88" }} />
            <div style={{ color: "#b6ff2e", fontSize: 23, letterSpacing: 6 }}>
              {`${SITE_NAME.toUpperCase()} · ${SITE_YEAR}`}
            </div>
          </div>
          {/* One template string, not a literal plus an interpolation: Satori
              needs an explicit display on any div with several children, and
              text split across two nodes counts as several. */}
          {personal && (
            <div style={{ color: "rgba(255,244,230,0.45)", fontSize: 23, letterSpacing: 3 }}>
              {`No. ${cardSerial(card)}`}
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              color: "#fff4e6",
              fontSize: personal ? 54 : 84,
              fontWeight: 800,
              lineHeight: 1,
            }}
          >
            {heading}
          </div>
          <div
            style={{
              color: "#ff2e88",
              fontSize: 82,
              fontWeight: 800,
              lineHeight: 1.05,
              marginTop: 8,
            }}
          >
            {name}
          </div>
          <div
            style={{
              color: "rgba(255,244,230,0.72)",
              fontSize: 28,
              marginTop: 24,
              maxWidth: 980,
            }}
          >
            {blurb.length > 150 ? `${blurb.slice(0, 147)}…` : blurb}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ color: "rgba(255,244,230,0.5)", fontSize: 23 }}>{SITE_LABEL}</div>
          <div style={{ display: "flex", gap: 10 }}>
            {["#ff2e88", "#b6ff2e", "#ffc219", "#c4123c", "#d8dee9"].map((c) => (
              <div key={c} style={{ width: 44, height: 13, background: c, borderRadius: 999 }} />
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
