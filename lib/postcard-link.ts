/**
 * The postcard's contents, packed into the URL so a card IS a link.
 *
 * No "use client": the server reads this too, to build per-card metadata and
 * Open Graph images.
 *
 * Wire format is `<version><base64url payload>`:
 *   1  the packed fields verbatim
 *   2  the packed fields through raw deflate
 * Whichever comes out shorter wins, and the version prefix means old links
 * keep working if the packing ever changes.
 *
 * Fields are a unit-separated list rather than JSON — no braces, quotes or
 * key names to pay for, which is about 30% off before compression even runs.
 *
 * What is deliberately NOT in the link is the sender's photo. A face is
 * hundreds of kilobytes, and a URL is a thing people paste into group chats.
 */

export const CARD_PARAM = "c";

export type CardState = {
  to: string;
  from: string;
  message: string;
  caption: string;
  variant: number;
  tilt: number;
};

export const CARD_LIMITS = {
  to: 40,
  from: 40,
  message: 200,
  caption: 28,
} as const;

/**
 * The caption carries the year, so it is computed rather than written in.
 * A link that matches the default encodes nothing for this field and picks
 * up whatever the default is when it is opened — which is what you want at
 * the turn of a year.
 */
export const DEFAULT_CARD: CardState = {
  to: "",
  from: "",
  message: "",
  caption: `merry99 '${String(new Date().getFullYear()).slice(-2)}`,
  variant: 0,
  tilt: -0.055,
};

const SEP = "\u001f";
/** Distinguishes "no caption, on purpose" from "field omitted". */
const EXPLICIT_EMPTY = "\u0002";
const MAX_PARAM = 2048;

/* ------------------------------------------------------------- packing */

function pack(state: CardState): string {
  const caption =
    state.caption === DEFAULT_CARD.caption
      ? ""
      : state.caption.trim() === ""
        ? EXPLICIT_EMPTY
        : state.caption;

  const fields = [
    state.to.trim(),
    state.from.trim(),
    state.message.trim(),
    caption,
    state.variant ? String(state.variant) : "",
    state.tilt === DEFAULT_CARD.tilt ? "" : String(Math.round(state.tilt * 1000)),
  ];
  while (fields.length && fields[fields.length - 1] === "") fields.pop();
  return fields.join(SEP);
}

function unpack(packed: string): CardState {
  const f = packed.split(SEP);
  const text = (value: string | undefined, max: number) =>
    // Strip control characters; a URL is attacker-controlled input.
    (value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

  const rawCaption = f[3] ?? "";
  const caption =
    rawCaption === "" ? DEFAULT_CARD.caption : rawCaption === EXPLICIT_EMPTY ? "" : text(rawCaption, CARD_LIMITS.caption);

  const variant = Number.parseInt(f[4] ?? "", 10);
  const tilt = Number.parseInt(f[5] ?? "", 10);

  return {
    to: text(f[0], CARD_LIMITS.to),
    from: text(f[1], CARD_LIMITS.from),
    message: text(f[2], CARD_LIMITS.message),
    caption,
    variant: Number.isFinite(variant) ? Math.max(0, Math.min(2, variant)) : 0,
    tilt: Number.isFinite(tilt) ? Math.max(-0.22, Math.min(0.22, tilt / 1000)) : DEFAULT_CARD.tilt,
  };
}

/* -------------------------------------------------------------- base64 */

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
}

/* ---------------------------------------------------------- compression */

async function squeeze(bytes: Uint8Array, mode: "deflate-raw"): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream(mode));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

async function expand(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const stream = new Blob([bytes as BlobPart])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

/* --------------------------------------------------------------- public */

export async function encodeCard(state: CardState): Promise<string> {
  const raw = new TextEncoder().encode(pack(state));
  const plain = "1" + bytesToBase64Url(raw);

  // Deflate wins on long messages and loses on short ones (its own framing
  // outweighs the saving), so take whichever is actually shorter.
  const squeezed = raw.length > 48 ? await squeeze(raw, "deflate-raw") : null;
  if (!squeezed) return plain;
  const compressed = "2" + bytesToBase64Url(squeezed);
  return compressed.length < plain.length ? compressed : plain;
}

export async function decodeCard(param: string | null | undefined): Promise<CardState | null> {
  if (!param || param.length > MAX_PARAM) return null;
  const version = param[0];
  const body = param.slice(1);
  if (version !== "1" && version !== "2") return null;

  try {
    let bytes = base64UrlToBytes(body);
    if (version === "2") {
      const inflated = await expand(bytes);
      if (!inflated) return null;
      // A hostile payload could inflate to something enormous.
      if (inflated.length > 8192) return null;
      bytes = inflated;
    }
    return unpack(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

/**
 * A stable four-digit serial printed on the card.
 *
 * Hashes the PACKED form, not the encoded one: the same card must get the
 * same number whether or not deflate happened to win.
 */
export function cardSerial(state: CardState): string {
  const seed = pack(state);
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return String(hash % 10000).padStart(4, "0");
}

/** True when the card has nothing worth putting in a link. */
export function isBlankCard(state: CardState): boolean {
  return pack(state) === "";
}
