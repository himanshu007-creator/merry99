/**
 * The Christmas radio.
 *
 * Found the way Vyral and NoelCast both find stations — the Radio Browser
 * directory (radio-browser.info) — but pinned to a hardcoded list rather than
 * queried live. A demo should not depend on a third-party API being up, and
 * Radio Browser's top results churn: half of them are plain `http://`, which
 * a TLS page blocks outright as mixed content.
 *
 * Every URL below was checked over HTTPS and returned audio. The player
 * advances to the next station on error, so a stream going dark degrades
 * instead of breaking.
 */

export type Station = {
  id: string;
  name: string;
  /** What you are actually in for. */
  blurb: string;
  url: string;
  /** Shown as a small byline. */
  source: string;
};

export const STATIONS: Station[] = [
  {
    id: "deptstore",
    name: "Department Store Christmas",
    blurb: "1940s–60s holiday muzak, as heard over a tannoy",
    url: "https://ice1.somafm.com/deptstore-128-mp3",
    source: "SomaFM",
  },
  {
    id: "lounge",
    name: "Christmas Lounge",
    blurb: "Chilled, downtempo, faintly unsettling",
    url: "https://ice2.somafm.com/christmas-256-mp3",
    source: "SomaFM",
  },
  {
    id: "vinyl",
    name: "Christmas Vinyl HD",
    blurb: "78rpm records, crackle included",
    url: "https://icecast.walmradio.com:8443/christmas",
    source: "WALM Radio",
  },
  {
    id: "classical",
    name: "Classical Christmas",
    blurb: "Carols and orchestras, no sleigh bells",
    url: "https://christmasfm.cdnstream1.com/2550_128.mp3",
    source: "Christmas FM",
  },
  {
    id: "0n",
    name: "0N Christmas",
    blurb: "Straight-down-the-line Christmas pop",
    url: "https://0n-christmas.radionetz.de/0n-christmas.mp3",
    source: "0N Radio",
  },
];

/** Vintage department-store muzak suits a deliberately ugly sweater best. */
export const DEFAULT_STATION = 0;
