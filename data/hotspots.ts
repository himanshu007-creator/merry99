/**
 * The fifteen jokes knitted into the sweater.
 *
 * This array is the single source of truth. It renders four things, so they
 * can never drift apart:
 *   1. the pins floating over the garment in the 3D scene
 *   2. the list underneath it (SEO, screen readers, mobile)
 *   3. the thumbnail crops, cut from the artwork by scripts/build-thumbs.mjs
 *   4. /llms.txt and the JSON-LD ItemList
 *
 * `uv` is a point on the artwork — u runs left→right, v runs bottom→top,
 * measured against public/sweater.png (1510x1080). Storing UV rather than
 * world coordinates is what lets the garment be swapped for a new photo or a
 * new 3D scan without re-placing fifteen pins.
 *
 * `thumbW` is the crop width as a fraction of the artwork, for the thumbnail.
 */

export type Reference = {
  label: string;
  url: string;
  /** Shown as a muted byline under the link. */
  source: string;
};

export type Hotspot = {
  id: string;
  n: number;
  part: string;
  /** What is physically knitted there. */
  has: string;
  /** The joke, in one line. */
  joke: string;
  /** Two sentences on what it is actually about. */
  blurb: string;
  uv: [number, number];
  thumbW?: number;
  refs: Reference[];
};

export const HOTSPOTS: Hotspot[] = [
  {
    id: "collar",
    n: 1,
    part: "Collar",
    has: "Knotted blue ethernet cable strung with fairy lights, plug left dangling",
    joke: "It's always DNS",
    blurb:
      "2026 was the year the cloud kept falling over: one tracker counted nineteen major outages across AWS, Azure, Google Cloud and Cloudflare by mid-November alone. The cause was DNS often enough to become a reflex, and the fix was usually the festive one — unplug it, plug it back in.",
    uv: [0.5, 0.894],
    thumbW: 0.26,
    refs: [
      {
        label: "November 2026 tech outages, a timeline",
        url: "https://www.techrepublic.com/article/news-november-2026-tech-outages-timeline/",
        source: "TechRepublic",
      },
      {
        label: "Cloudflare's own postmortem on the 18 November outage",
        url: "https://blog.cloudflare.com/18-november-2025-outage/",
        source: "blog.cloudflare.com",
      },
    ],
  },
  {
    id: "yoke",
    n: 2,
    part: "Yoke",
    has: "Chrome-silver butterflies and four-point sparkles",
    joke: "Y2K came back",
    blurb:
      "Chrome butterflies, frosted gradients and lens-flare sparkles returned about twenty-five years late, and nobody questioned it. The yoke is the part of the sweater that gave up on irony first.",
    uv: [0.368, 0.847],
    thumbW: 0.2,
    refs: [
      {
        label: "Y2K aesthetic",
        url: "https://knowyourmeme.com/memes/y2k-aesthetic",
        source: "Know Your Meme",
      },
    ],
  },
  {
    id: "token-stocking",
    n: 3,
    part: "Stocking, gauge and scissors",
    has: "Stocking overflowing with gold token coins, a red gauge at 100%, scissors poised to cut",
    joke: "Context window full",
    blurb:
      "The gauge is pinned and the scissors are context compaction — the trick where a model quietly summarises the older half of your conversation to make room. The stocking spilling coins is the other half of the joke: tokenmaxxing, 2026's status flex of how many you burned this week.",
    uv: [0.464, 0.685],
    thumbW: 0.3,
    refs: [
      {
        label: "How context windows and compaction actually work",
        url: "https://docs.claude.com/en/docs/build-with-claude/context-windows",
        source: "Claude Docs",
      },
      {
        label: "What is tokenmaxxing?",
        url: "https://www.ibm.com/think/topics/tokenmaxxing",
        source: "IBM",
      },
    ],
  },
  {
    id: "tree",
    n: 4,
    part: "The tree",
    has: "Low-poly pink and lime tree, blue sad-face ornaments, tangled cable garland, banana star",
    joke: "Blue screens, PS1 polygons, and one banana",
    blurb:
      "The hero of the garment carries three jokes at once: the ornaments are blue screens of death, the faceted geometry is PlayStation-1 nostalgia, and the star is a banana because the image model that drew half of this sweater is called Nano Banana. CrowdStrike's update blue-screened millions of Windows machines worldwide and set the template for the decade's outage anxiety.",
    uv: [0.523, 0.481],
    thumbW: 0.26,
    refs: [
      {
        label: "The CrowdStrike outage that blue-screened the world",
        url: "https://en.wikipedia.org/wiki/2024_CrowdStrike-related_IT_outages",
        source: "Wikipedia",
      },
      {
        label: "The ultimate prompting guide for Nano Banana",
        url: "https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana",
        source: "Google Cloud",
      },
    ],
  },
  {
    id: "broken-gift",
    n: 5,
    part: "Left patch",
    has: "A gift box rendered as a broken-image icon",
    joke: "The present failed to load",
    blurb:
      "A wrapped gift that came back as a broken-image placeholder, which is what most of the internet looked like during the cloud-failure season. Somewhere behind it, a 404 is being served with a cheerful illustration.",
    uv: [0.377, 0.435],
    thumbW: 0.2,
    refs: [
      {
        label: "HTTP 404",
        url: "https://en.wikipedia.org/wiki/HTTP_404",
        source: "Wikipedia",
      },
    ],
  },
  {
    id: "naughty-list",
    n: 6,
    part: "Right patch",
    has: "A bug in a Santa hat, struck through with a red slash",
    joke: "curl killed its bug bounty over AI slop",
    blurb:
      "In January 2026 the curl project shut down its bug bounty after six years, $86,000 paid out and 78 real vulnerabilities fixed. Maintainers were drowning in confident, fluent, entirely fictional AI-generated vulnerability reports, and the stated aim was simply to remove the incentive.",
    uv: [0.662, 0.44],
    thumbW: 0.2,
    refs: [
      {
        label: "The end of the curl bug bounty",
        url: "https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/",
        source: "daniel.haxx.se",
      },
      {
        label: "Curl shutters bug bounty to remove the incentive for AI slop",
        url: "https://www.theregister.com/2026/01/21/curl_ends_bug_bounty/",
        source: "The Register",
      },
    ],
  },
  {
    id: "ninety-nine",
    n: 7,
    part: "Belly",
    has: "Retro dialog box, candy-cane progress bar at 99%, spinner, cursor hand",
    joke: "Loading Christmas… 99%",
    blurb:
      "The progress bar that reaches 99% and stays there, in a grey Windows-98 dialog with a snowflake spinner going round forever. Nothing about this bar has ever been an estimate.",
    uv: [0.503, 0.248],
    thumbW: 0.3,
    refs: [
      {
        label: "Y2K aesthetic, dialog boxes included",
        url: "https://knowyourmeme.com/memes/y2k-aesthetic",
        source: "Know Your Meme",
      },
    ],
  },
  {
    id: "reindeer",
    n: 8,
    part: "Left sleeve",
    has: "A reindeer with seven legs, a six-fingered mitten and a red error-light nose",
    joke: "AI can't draw hands",
    blurb:
      "Seven legs, six fingers, and an error light where the nose should be — the oldest and most reliable tell that a picture came out of a model. It is also a neat portrait of hallucination generally: fluent, confident, anatomically impossible.",
    uv: [0.199, 0.537],
    thumbW: 0.22,
    refs: [
      {
        label: "Hallucination in artificial intelligence",
        url: "https://en.wikipedia.org/wiki/Hallucination_(artificial_intelligence)",
        source: "Wikipedia",
      },
      {
        label: "The AI-hands genre",
        url: "https://knowyourmeme.com/search?q=ai+hands",
        source: "Know Your Meme",
      },
    ],
  },
  {
    id: "swole-santa",
    n: 9,
    part: "Right sleeve, upper",
    has: "Muscle-bound Santa flexing under a glowing halo, beside a tower of gold tokens",
    joke: "Tokenmaxxing",
    blurb:
      "Developers spent 2026 comparing how many AI tokens they burned in a week, companies put it on internal leaderboards, and the flex got a name. The halo is aura farming, 2025's other great exercise in performing effort.",
    uv: [0.798, 0.62],
    thumbW: 0.2,
    refs: [
      {
        label: "Tokenmaxxer: AI should cost as much as your rent",
        url: "https://www.axios.com/2026/05/13/tokenmaxxer-ai-claude-code-codex",
        source: "Axios",
      },
      {
        label: "Aura farming",
        url: "https://knowyourmeme.com/memes/aura-farming",
        source: "Know Your Meme",
      },
    ],
  },
  {
    id: "vibe-debugging",
    n: 10,
    part: "Right sleeve, lower",
    has: "An elf beside cheerful flames, holding a mug and not moving",
    joke: "Vibe coding is easy. Vibe debugging is the hard part.",
    blurb:
      "The elf shipped it on vibes, the room is on fire, and the elf is fine. Everything that is burning is a feature of the prompt.",
    uv: [0.851, 0.394],
    thumbW: 0.2,
    refs: [
      {
        label: "Vibe coding",
        url: "https://knowyourmeme.com/memes/vibe-coding",
        source: "Know Your Meme",
      },
      {
        label: "This is fine",
        url: "https://knowyourmeme.com/memes/this-is-fine",
        source: "Know Your Meme",
      },
    ],
  },
  {
    id: "leaky-padlock",
    n: 11,
    part: "Left cuff",
    has: "An open padlock leaking gold tokens, pompoms dangling below",
    joke: "Moltbook left the database open",
    blurb:
      "Moltbook — a Reddit-for-AI-agents whose founder said he wrote none of the code himself — shipped with a misconfigured Supabase database open to the world. Researchers pulled roughly 1.5 million API tokens, 35,000 email addresses and private agent DMs, and it took them under three minutes.",
    uv: [0.129, 0.25],
    thumbW: 0.18,
    refs: [
      {
        label: "Hacking Moltbook: the AI social network any human can control",
        url: "https://www.wiz.io/blog/exposed-moltbook-database-reveals-millions-of-api-keys",
        source: "Wiz Research",
      },
      {
        label: "Moltbook exposed human credentials via a vibe-coded flaw",
        url: "https://www.engadget.com/ai/moltbook-the-ai-social-network-exposed-human-credentials-due-to-vibe-coded-security-flaw-230324567.html",
        source: "Engadget",
      },
    ],
  },
  {
    id: "ctrl-z",
    n: 12,
    part: "Right cuff",
    has: "Two knitted keycaps reading CTRL and Z",
    joke: "Ctrl+Z Christmas",
    blurb:
      "The only keyboard shortcut that matters in December. It was also the stated goal of the Great Meme Reset, which proposed that on 1 January 2026 all memes revert to 2016 — a mass undo for the internet's entire sense of humour.",
    uv: [0.904, 0.215],
    thumbW: 0.18,
    refs: [
      {
        label: "The Great Meme Reset of 2026",
        url: "https://knowyourmeme.com/memes/the-great-meme-reset-of-2026",
        source: "Know Your Meme",
      },
      { label: "Undo", url: "https://en.wikipedia.org/wiki/Undo", source: "Wikipedia" },
    ],
  },
  {
    id: "tinsel",
    n: 13,
    part: "Shoulders",
    has: "Clumps of silver tinsel shedding along both shoulder seams",
    joke: "Tacky glam, by tradition",
    blurb:
      "Tinsel glued along a seam is the oldest move in the ugly-sweater playbook, and it sheds into your keyboard for the rest of December. It is here because an ugly sweater that is merely clever is not actually ugly.",
    uv: [0.722, 0.769],
    thumbW: 0.18,
    refs: [
      {
        label: "The Christmas jumper",
        url: "https://en.wikipedia.org/wiki/Christmas_jumper",
        source: "Wikipedia",
      },
    ],
  },
  {
    id: "felt-stars",
    n: 14,
    part: "Felt stars",
    has: "Two puffy yellow felt stars glued either side of the dialog box",
    joke: "Glued on, visibly",
    blurb:
      "Cheap craft-shop felt, stuck on with far too much glue, exactly where it does the composition no favours. Every genuinely bad Christmas jumper has at least two of these.",
    uv: [0.702, 0.245],
    thumbW: 0.16,
    refs: [
      {
        label: "The Christmas jumper",
        url: "https://en.wikipedia.org/wiki/Christmas_jumper",
        source: "Wikipedia",
      },
    ],
  },
  {
    id: "hem",
    n: 15,
    part: "Hem",
    has: "A sequin and lurex zigzag band running the full width",
    joke: "Glitter, because why stop",
    blurb:
      "A band of sequins and lurex in a zigzag, catching the light from every angle at once. Y2K excess meeting holiday excess, with neither prepared to give way.",
    uv: [0.503, 0.116],
    thumbW: 0.3,
    refs: [
      {
        label: "Y2K aesthetic",
        url: "https://knowyourmeme.com/memes/y2k-aesthetic",
        source: "Know Your Meme",
      },
    ],
  },
];

export const HOTSPOT_IDS = HOTSPOTS.map((h) => h.id);

export function hotspotById(id: string | null | undefined): Hotspot | undefined {
  return id ? HOTSPOTS.find((h) => h.id === id) : undefined;
}
