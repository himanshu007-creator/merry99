// ponytail: one runnable check for the branchy pure code — UTM tagging and
// the postcard's URL codec. Run: npm run check
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SITE_URL = "https://deckthepixels.vercel.app";
const { outbound, shareBackUrl } = await import("./site.ts");

const tagged = new URL(outbound("https://daniel.haxx.se/blog/x/", "naughty-list"));
assert.equal(tagged.searchParams.get("utm_source"), "deckthepixels.vercel.app");
assert.equal(tagged.searchParams.get("utm_medium"), "referral");
assert.equal(tagged.searchParams.get("utm_campaign"), "merry99");
assert.equal(tagged.searchParams.get("utm_content"), "naughty-list");

const keeps = new URL(outbound("https://example.com/a?ref=keep&q=1", "x"));
assert.equal(keeps.searchParams.get("ref"), "keep");
assert.equal(keeps.searchParams.get("q"), "1");

assert.equal(
  outbound("https://example.com/?utm_source=elsewhere"),
  "https://example.com/?utm_source=elsewhere",
);
assert.equal(outbound("https://deckthepixels.vercel.app/x"), "https://deckthepixels.vercel.app/x");
assert.equal(outbound("#h/collar"), "#h/collar");
assert.equal(outbound("mailto:a@b.c"), "mailto:a@b.c");

const back = new URL(shareBackUrl("x", "photobooth"));
assert.equal(back.searchParams.get("utm_source"), "x");
assert.equal(back.searchParams.get("utm_medium"), "social");

/* --- postcard link codec --------------------------------------------- */
// atob/btoa, Blob and CompressionStream are globals in Node 18+, as in the browser.
const { encodeCard, decodeCard, cardSerial, isBlankCard, DEFAULT_CARD } = await import(
  "./postcard-link.ts"
);

const card = {
  to: "Ada Lovelace",
  from: "Charles",
  message: "Merry slopmas, see you in 1843",
  caption: "certified ugly",
  variant: 2,
  tilt: 0.1,
};
const round = await decodeCard(await encodeCard(card));
assert.deepEqual(round, card, "a full card should survive the round trip exactly");

// Long messages take the compressed branch; both branches decode.
const wordy = {
  ...card,
  message:
    "Vibe coding is easy, vibe debugging is the hard part, and the context window is always exactly one message too small for the thing you need.",
};
const wordyEncoded = await encodeCard(wordy);
assert.equal(wordyEncoded[0], "2", "a long message should compress");
assert.deepEqual(await decodeCard(wordyEncoded), wordy);

// Short cards skip compression rather than paying deflate's framing.
const terse = await encodeCard({ ...DEFAULT_CARD, to: "Sam" });
assert.equal(terse[0], "1", "a short card should stay uncompressed");
assert.equal((await decodeCard(terse)).to, "Sam");

// Compression must actually pay for itself.
const plainLength = 1 + Math.ceil(new TextEncoder().encode(wordy.message).length / 3) * 4;
assert.ok(wordyEncoded.length < plainLength, "compressed link should beat the raw one");

assert.ok(isBlankCard(DEFAULT_CARD));
assert.ok(!isBlankCard({ ...DEFAULT_CARD, to: "x" }));
assert.ok((await encodeCard(DEFAULT_CARD)).length <= 2, "an empty card encodes to nothing");

// Unicode survives.
assert.equal((await decodeCard(await encodeCard({ ...DEFAULT_CARD, to: "Zoë 🎄" }))).to, "Zoë 🎄");

// An intentionally blank caption is distinct from an omitted one.
assert.equal((await decodeCard(await encodeCard({ ...DEFAULT_CARD, caption: "" }))).caption, "");
assert.equal((await decodeCard(await encodeCard(DEFAULT_CARD))).caption, DEFAULT_CARD.caption);

// Hostile input is refused or clamped, never thrown.
assert.equal(await decodeCard(null), null);
assert.equal(await decodeCard("9zzzz"), null, "unknown version is refused");
assert.equal(await decodeCard("1!!!not base64!!!"), null);
assert.equal(await decodeCard("2" + "A".repeat(64)), null, "undeflatable payload is refused");
assert.equal(await decodeCard("1" + "A".repeat(4000)), null, "oversized param is refused");

const abusive = await decodeCard(
  "1" + Buffer.from(["x".repeat(200), "", "", "", "99", "999999"].join("\u001f")).toString("base64url"),
);
assert.equal(abusive.to.length, 40, "over-long name is truncated");
assert.equal(abusive.variant, 2, "variant is clamped into range");
assert.equal(abusive.tilt, 0.22, "tilt is clamped into range");

// Serials are stable, four digits, and unaffected by which branch encoded.
assert.match(cardSerial(card), /^\d{4}$/);
assert.equal(cardSerial(card), cardSerial({ ...card }));
assert.notEqual(cardSerial(card), cardSerial(wordy));

console.log("site.ts + postcard-link.ts OK");
