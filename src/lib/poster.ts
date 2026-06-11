/**
 * Live-Loot poster generation — ported from the standalone POSTER GENERATOR.html.
 * Calls the Cloudflare Worker directly from the browser (CORS is open; the
 * worker holds the image-model keys). Client-only (uses Image/canvas).
 */

const WORKER_URL = process.env.NEXT_PUBLIC_POSTER_WORKER_URL ?? "";
const ACCESS_CODE = process.env.NEXT_PUBLIC_POSTER_ACCESS_CODE ?? "";

export const POSTER_THEMES = [
  "ZOOP Theme", "Soft", "Mega Sale Blast", "Pastel Fresh",
  "Sasta Dhamaka", "Premium Luxe", "Festive Lights",
] as const;
export type PosterTheme = (typeof POSTER_THEMES)[number];

export const POSTER_CATEGORIES = [
  "Women's Apparel", "Ethnic Wear / Sarees", "Kurti / Suit Sets", "Western Wear",
  "Kids Wear", "Jewellery", "Accessories / Bags", "Home Decor",
  "Beauty / Skincare", "Mixed / General Fashion",
] as const;

export const SUBCATS: Record<string, string[]> = {
  "Women's Apparel": ["Kurti", "Co-ord Sets", "Western", "Sarees", "Suit Sets", "Tops", "Dresses", "Plus Size", "Night Wear"],
  "Ethnic Wear / Sarees": ["Banarasi", "Silk Sarees", "Cotton Sarees", "Georgette", "Designer", "Daily Wear", "Party Wear"],
  "Kurti / Suit Sets": ["Anarkali", "Straight Kurti", "A-Line", "Palazzo Sets", "Unstitched", "Cotton Suits", "Festive Suits"],
  "Western Wear": ["Tops", "Dresses", "Jeans", "Co-ords", "Jumpsuits", "Skirts", "Shrugs"],
  "Kids Wear": ["Frocks", "Ethnic Sets", "T-shirts", "Party Wear", "Newborn", "Boys Wear", "Girls Wear"],
  "Jewellery": ["Earrings", "Necklace Sets", "Bangles", "Oxidised", "Temple Jewellery", "AD Sets", "Mangalsutra"],
  "Accessories / Bags": ["Handbags", "Clutches", "Dupattas", "Stoles", "Footwear", "Belts", "Watches"],
  "Home Decor": ["Bedsheets", "Cushions", "Wall Decor", "Kitchen", "Pooja Items", "Curtains"],
  "Beauty / Skincare": ["Makeup", "Skincare", "Haircare", "Combos", "Fragrance"],
  "Mixed / General Fashion": ["Kurti", "Sarees", "Western", "Jewellery", "Bags", "Kids Wear", "Home Decor"],
};

const STYLE_BASE = `DESIGN LANGUAGE: modern Indian e-commerce sale banner in the style of Nykaa Pink Friday Sale and Myntra End Of Reason Sale campaigns — clean flat graphic design, bold confident typography, smooth gradients, generous breathing space, maximum 2-3 decorative elements, NOT a cluttered photorealistic scene. Ultra-sharp professional advertising agency quality. Crisp vector-style graphics and lettering.`;

const THEMES: Record<string, { bg: string; headline: string; badges: string; mood: string }> = {
  "ZOOP Theme": {
    bg: "vibrant Zoop blue gradient background, from deep blue #006ee5 at edges to brighter blue #3a94f5 at center glow, completely clean with only 3-4 small white sparkle stars, smooth studio gradient like a Hostinger flash sale poster",
    headline: 'huge glossy 3D extruded block letters: "LIVE" in bright glossy yellow #FFDC22 with darker blue #00408a extrusion and outline, "LOOT" in glossy white with subtle silver shine and the same blue extrusion — exactly like premium flash-sale poster typography, slightly tilted, punchy',
    badges: "clean white rounded-rectangle card with bold blue #006EE5 text — the discount number in large black bold with a small blue circle percent mark",
    mood: "bold, branded, unmistakably Zoop — blue and yellow only, high contrast, zero clutter",
  },
  "Soft": {
    bg: "soft Light pink gradient background #fdf0ec to #f5d5c8, delicate thin gold foil floral line-art only in two corners, airy and light",
    headline: "elegant serif display in deep rose gold #b06a4a with subtle shine",
    badges: "soft white pills with thin champagne gold border, deep brown text",
    mood: "light, elegant, modern Indian wedding glam — airy not heavy",
  },
  "Mega Sale Blast": {
    bg: "bright coral-to-warm-orange gradient #ff5a3c to #ffc46b with clean white sunburst rays from behind the headline, 4-5 small flat confetti pieces, nothing else",
    headline: "huge bold 3D block letters in white with coral outline and hard drop shadow",
    badges: "white pills with bold coral-red text",
    mood: "energetic sale urgency, clean and punchy like Myntra EORS",
  },
  "Pastel Fresh": {
    bg: "soft lavender-to-sky-blue pastel gradient #d8c8f5 to #b8d8f8, 2-3 floating soft rounded shapes with slight blur, dreamy and minimal",
    headline: "modern rounded bold sans-serif in deep violet #5a3a9a, clean",
    badges: "frosted white pills with violet text",
    mood: "fresh, soft, premium — Nykaa-style beauty campaign feel",
  },
  "Sasta Dhamaka": {
    bg: "cheerful light yellow background #fff3b8 with flat orange and blue confetti shapes scattered sparsely, bright and happy",
    headline: "chunky bold rounded letters in Zoop blue #006EE5 with white outline",
    badges: "white pills with bold orange text and thin blue border",
    mood: "value-for-money joy, light and playful, not loud",
  },
  "Premium Luxe": {
    bg: "maroon background with one soft violet-gold light gradient from top corner and subtle fine gold shimmer particles, minimal",
    headline: "elegant thin-to-bold serif in champagne gold with soft glow",
    badges: "dark translucent pills with thin gold border and warm white text",
    mood: "exclusive designer boutique, evening elegance",
  },
  "Festive Lights": {
    bg: "warm peach-to-soft-gold gradient #ffe8c8 to #ffc06b, a row of small glowing diyas along the bottom edge and delicate marigold accents only at top corners, light and warm",
    headline: "festive bold display font in deep warm orange #c84a0a with soft golden glow",
    badges: "cream pills with warm orange border and deep brown text",
    mood: "festival warmth — light, glowing, not dark or heavy",
  },
};

function identityBlock() {
  return `IDENTITY LOCK — HIGHEST PRIORITY INSTRUCTION:
The reference image shows a real woman. Her face MUST be preserved with photographic accuracy:
- EXACT same face shape, skin tone, complexion, and facial features as the reference
- EXACT same eyes, nose, lips, eyebrows — do NOT beautify, slim, lighten, or idealize her
- Same hairstyle and hair color as the reference
- Natural realistic skin texture — no airbrushed AI-glow, no plastic smoothness
What MAY change: her pose, the background behind her, lighting to match the scene, and her outfit may be adjusted to complement the theme colors while staying realistic Indian ethnic wear.
What MUST NOT change: her face, her identity, her body proportions.`;
}

export function fmtTime(t: string): string {
  if (!t) return "";
  const [h, m] = t.split(":");
  const hr = parseInt(h);
  return `${hr % 12 || 12}:${m} ${hr >= 12 ? "PM" : "AM"}`;
}

function buildAppPrompt(seller: string, day: string, time: string, disc: string, extra: string, theme: string, subs: string[], hasPhoto: boolean) {
  const tg = THEMES[theme] ?? THEMES["ZOOP Theme"];
  const subLine = subs.join("  |  ");
  const extraLine = extra ? `\n6. EXTRA OFFER pill below the discount badge: "${extra}"` : "";
  const sellerBlock = hasPhoto
    ? identityBlock() + `\n\nPlace her on the RIGHT 42% of the frame, 3/4 portrait, facing slightly left toward the text. Keep her full head including any maang tikka or jewellery comfortably inside the frame with a small margin from the top and bottom edges. No text overlapping her.`
    : `SELLER FIGURE (right 42% of the frame): a realistic Indian woman aged 35-45, warm genuine smile, natural realistic skin with texture, NOT a polished model — a real home-business seller. Ethnic attire complementing the theme. Facing slightly left. Keep her full head comfortably inside the frame with a small margin from the edges. No text over her.`;

  return `Professional promotional banner for an Indian live shopping app. NO app logos anywhere — this banner appears inside the app already.

${STYLE_BASE}

CANVAS: 1536 x 864 px — a full 16:9 widescreen banner. Compose edge to edge using the ENTIRE frame. Absolutely NO black bars, NO letterboxing, NO cinematic top/bottom bars, NO framing border — the artwork (background, gradient, decorative elements) fills the whole rectangle right out to all four edges. Keep all text and the seller's full head safely within the frame with even, comfortable margins from every edge so nothing is clipped.

${sellerBlock}

THEME — ${theme}:
Background: ${tg.bg}
Mood: ${tg.mood}

LAYOUT: Left 58% = text zone. Right 42% = seller only. Generous spacing, no clutter, premium composition.

TEXT ELEMENTS on the left (render exactly, sharp and legible — all comfortably within the frame with even margins):
1. SELLER NAME in a stylish decorative treatment — an elegant ribbon badge or graceful script lettering that matches the theme, NOT plain small text: "${seller}"
2. MAIN HEADLINE below it, biggest element, stacked: "LIVE" / "LOOT" — ${tg.headline}
3. Sub-category strip below headline, separated by thin dividers: "${subLine}"
4. Time pill with calendar icon: "${day} · ${fmtTime(time)}" — ${tg.badges}
5. DISCOUNT badge, second biggest element: "UPTO ${disc}% OFF" — number extra large — ${tg.badges}${extraLine}

NO-DUPLICATION RULE (critical): every piece of information appears EXACTLY ONCE. The discount "${disc}%" appears ONLY inside the discount badge — never repeated anywhere else on the banner. The seller name appears only once. The date/time appears only once. Do NOT write the word "zoop" anywhere. Do not add any text not listed above.

QUALITY: every word spelled correctly, crisp sharp lettering at thumbnail size, high contrast text-vs-background, must pop on a dark app feed. No watermarks, no logos, no extra random text, no blur.`;
}

function buildWaPrompt(seller: string, day: string, time: string, disc: string, theme: string, subs: string[], hasPhoto: boolean) {
  const tg = THEMES[theme] ?? THEMES["ZOOP Theme"];
  const subLine = subs.join("  |  ");
  const sellerBlock = hasPhoto
    ? identityBlock() + `\n\nPlace her in the UPPER-RIGHT area of the frame, half-body portrait — her head and jewellery stay clear of the top edge with a comfortable margin. No text overlapping her face.`
    : `SELLER FIGURE (upper-right area of the frame, head clear of the top edge with margin): realistic Indian woman aged 35-45, warm genuine smile, natural skin texture, real home-business seller look, ethnic attire matching theme.`;

  return `Professional portrait promotional poster for WhatsApp sharing, for an Indian live shopping seller.

${STYLE_BASE}

CANVAS: 1056 x 1408 px — a full 3:4 portrait poster. Compose edge to edge using the ENTIRE frame. Absolutely NO black bars, NO letterboxing, NO cinematic top/bottom bars, NO framing border — the artwork fills the whole rectangle out to all four edges. Keep the logo, all text and the seller safely within the frame with even, comfortable margins so nothing is clipped.

LOGO INSTRUCTION (critical): the LAST provided reference image is the official Zoop brand logo. Place it near the TOP of the frame with a comfortable margin from the top edge. Size: about 30% of canvas width. Reproduce it EXACTLY as provided — identical colors, identical letterforms, identical proportions. Do NOT redraw, restyle, recolor, outline, or distort the logo. Nothing overlaps it.

${sellerBlock}

THEME — ${theme}:
Background: ${tg.bg}
Mood: ${tg.mood}

TEXT ELEMENTS top-to-bottom (render exactly, sharp — all within the frame with even margins):
1. Zoop logo (from the provided logo image, positioned as instructed above)
2. SELLER NAME below the logo in a stylish decorative treatment — elegant ribbon badge or graceful script matching the theme, NOT plain small text: "${seller}"
3. Sub-category strip: "${subLine}"
4. MAIN HEADLINE, biggest element, stacked: "LIVE" / "LOOT" — ${tg.headline}
5. Offer block: "UPTO ${disc}% OFF" with below it " Use Code 'ZOOP10'" — ${tg.badges}
6. Time pill: "📅 ${day} · ${fmtTime(time)}"
7. CTA strip, prominent: "FOLLOW ME ON ZOOP" in bold — fully inside the frame, sitting near the bottom with a comfortable margin below it so it is never clipped.

NO-DUPLICATION RULE (critical): every piece of information appears EXACTLY ONCE. "${disc}%" appears ONLY in the offer block. "ZOOP10" appears only once. The logo appears only once. Do not add any text not listed above.

QUALITY: every word spelled correctly, crisp sharp lettering, high contrast. No watermarks, no extra text, no blur.`;
}

async function callWorker(prompt: string, size: string, photoB64: string | null, logoB64: string | null): Promise<string> {
  if (!WORKER_URL) throw new Error("Poster worker URL not configured");
  const resp = await fetch(WORKER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessCode: ACCESS_CODE, prompt, size, photoB64, logoB64 }),
  });
  const data = await resp.json();
  if (data.error) throw new Error(data.error);
  if (!data.b64) throw new Error("No image returned");
  return data.b64;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

/** Compress to a target size keeping aspect ratio; returns a base64 data URL. */
async function compress(b64: string, maxKb: number, format: "webp" | "jpg"): Promise<string> {
  const img = await loadImg("data:image/png;base64," + b64);
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  canvas.getContext("2d")!.drawImage(img, 0, 0);
  const mime = format === "jpg" ? "image/jpeg" : "image/webp";
  const blob = await new Promise<Blob>((resolve) => {
    const tryQ = (q: number) =>
      canvas.toBlob((b) => {
        if (!b) return resolve(new Blob());
        if (b.size <= maxKb * 1024 || q <= 0.2) return resolve(b);
        tryQ(parseFloat((q - 0.06).toFixed(2)));
      }, mime, q);
    tryQ(0.85);
  });
  return await new Promise<string>((r) => {
    const rd = new FileReader();
    rd.onload = (e) => r(e.target!.result as string);
    rd.readAsDataURL(blob);
  });
}

/** Downscale + recompress an uploaded photo to keep it small (<~300kb).
 *  Returns raw base64 (no data: prefix), matching the worker contract. */
export async function downscalePhoto(dataUrl: string, maxDim = 1100): Promise<string> {
  const img = await loadImg(dataUrl);
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  // white matte so transparent PNGs don't go black as JPEG
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const out = canvas.toDataURL("image/jpeg", 0.85);
  return out.split(",")[1];
}

export interface PosterInput {
  seller: string;
  day: string;       // "Today" / "Saturday" etc.
  time: string;      // HH:mm
  discount: string;  // "20"
  extra?: string;
  theme: string;
  subcats: string[];
  photoB64: string | null; // seller photo (no data: prefix)
  logoB64: string | null;  // zoop logo (no data: prefix) — enables WA banner
}

export type PosterStep = "app" | "compress-app" | "wa" | "compress-wa" | "done";

export interface PosterResult {
  appDataUrl: string;       // compressed webp data URL
  waDataUrl: string | null; // compressed jpg data URL (null if no logo)
}

/** Full pipeline: app banner (always) + WhatsApp banner (if logo provided).
 *  `onApp` fires the moment the app banner is ready so it can be saved/shown
 *  before the (slower) WhatsApp banner finishes. */
export async function generatePosters(
  input: PosterInput,
  onStep?: (step: PosterStep) => void,
  onApp?: (appDataUrl: string) => void,
): Promise<PosterResult> {
  const hasPhoto = !!input.photoB64;
  const subs = input.subcats.length ? input.subcats : ["New Arrivals"];

  onStep?.("app");
  const appPrompt = buildAppPrompt(input.seller, input.day, input.time, input.discount, input.extra ?? "", input.theme, subs, hasPhoto);
  const appB64 = await callWorker(appPrompt, "1536x864", input.photoB64, null);
  onStep?.("compress-app");
  const appDataUrl = await compress(appB64, 95, "webp");
  onApp?.(appDataUrl); // ← persist + show immediately

  let waDataUrl: string | null = null;
  if (input.logoB64) {
    onStep?.("wa");
    const waPrompt = buildWaPrompt(input.seller, input.day, input.time, input.discount, input.theme, subs, hasPhoto);
    const waB64 = await callWorker(waPrompt, "1056x1408", input.photoB64, input.logoB64);
    onStep?.("compress-wa");
    waDataUrl = await compress(waB64, 240, "jpg");
  }

  onStep?.("done");
  return { appDataUrl, waDataUrl };
}

/** "2026-06-13T…" → "Saturday" / "Today" / "Tomorrow" in IST-ish local terms. */
export function dayLabelFromISO(iso: string, todayKey: string, tomorrowKey: string, dateKey: string): string {
  if (dateKey === todayKey) return "Today";
  if (dateKey === tomorrowKey) return "Tomorrow";
  return new Date(iso).toLocaleDateString("en-US", { weekday: "long", timeZone: "Asia/Kolkata" });
}
