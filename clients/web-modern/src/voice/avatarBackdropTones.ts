import { SOFT_AVATAR_COLORS } from '../avatars';
import { fullAssetUrl, sizedAssetUrl } from '../media';

export type BackdropTones = [string, string];

/** Soft palette without the washed gray/white stops. */
const PRETTY_FALLBACK = SOFT_AVATAR_COLORS.filter((hex) => {
  const { s, l } = hexToHsl(hex);
  return s >= 0.18 && l <= 0.82;
}) as unknown as string[];

const FALLBACK: string[] =
  PRETTY_FALLBACK.length >= 2
    ? PRETTY_FALLBACK
    : ['#7c9deb', '#f0a58c', '#e8c361', '#57f287'];

const cache = new Map<string, BackdropTones>();

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const raw = hex.replace('#', '');
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return rgbToHsl(r, g, b);
}

function rgbToHsl(
  r: number,
  g: number,
  b: number,
): { h: number; s: number; l: number } {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  switch (max) {
    case r:
      h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      break;
    case g:
      h = ((b - r) / d + 2) / 6;
      break;
    default:
      h = ((r - g) / d + 4) / 6;
      break;
  }
  return { h: h * 360, s, l };
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (n: number) =>
    Math.round(clamp01(n) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/**
 * Prefer lively chroma over washed gray/white.
 * Still respects the source — only reweights among real samples.
 */
function beautyScore(r: number, g: number, b: number): number {
  const { h, s, l } = rgbToHsl(r, g, b);
  if (l > 0.9 || l < 0.06) return -Infinity;
  if (s < 0.1) return -Infinity;

  const satBoost = s * 2.6;
  const lightSweet = 1.15 - Math.abs(l - 0.44) * 1.8;
  // Soft bias toward greens / warm reds / clear blues over muddy browns.
  let hueBias = 0.08;
  if (h >= 85 && h < 165)
    hueBias = 0.28; // greens
  else if (h < 40 || h >= 340)
    hueBias = 0.24; // reds
  else if (h >= 40 && h < 75)
    hueBias = 0.16; // warm golds
  else if (h >= 185 && h < 255)
    hueBias = 0.18; // blues
  else if (h >= 280 && h < 340) hueBias = 0.14; // magentas

  // Extra penalty for near-gray even if sat squeaks above floor.
  const grayness = 1 - s;
  const grayPenalty = grayness > 0.7 ? grayness * 1.4 : grayness * 0.35;

  return satBoost + lightSweet + hueBias - grayPenalty;
}

function hashTone(seed: string): BackdropTones {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const a = FALLBACK[h % FALLBACK.length]!;
  const b = FALLBACK[(h >> 3) % FALLBACK.length]!;
  return a === b ? [a, FALLBACK[(h + 1) % FALLBACK.length]!] : [a, b];
}

type Bucket = {
  r: number;
  g: number;
  b: number;
  weight: number;
  score: number;
};

function pickFromBuckets(buckets: Map<number, Bucket>): BackdropTones | null {
  const ranked = [...buckets.values()]
    .filter((b) => Number.isFinite(b.score) && b.weight > 0)
    .map((b) => ({
      ...b,
      // Blend beauty with how often the color appeared.
      rank: b.score * 1.35 + Math.log2(1 + b.weight) * 0.55,
    }))
    .sort((a, b) => b.rank - a.rank);

  if (ranked.length === 0) return null;
  const first = ranked[0]!;
  const second =
    ranked.find((row) => {
      const dh = Math.abs(
        rgbToHsl(row.r, row.g, row.b).h - rgbToHsl(first.r, first.g, first.b).h,
      );
      return Math.min(dh, 360 - dh) > 28;
    }) ??
    ranked[1] ??
    first;

  return [
    rgbToHex(
      first.r / first.weight,
      first.g / first.weight,
      first.b / first.weight,
    ),
    rgbToHex(
      second.r / second.weight,
      second.g / second.weight,
      second.b / second.weight,
    ),
  ];
}

function sampleImage(img: HTMLImageElement): BackdropTones | null {
  const size = 48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, size, size);
  let data: ImageData;
  try {
    data = ctx.getImageData(0, 0, size, size);
  } catch {
    // Cross-origin / tainted canvas — fall back.
    return null;
  }

  const buckets = new Map<number, Bucket>();
  const { data: pixels } = data;
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3]!;
    if (a < 200) continue;
    const r = pixels[i]! / 255;
    const g = pixels[i + 1]! / 255;
    const b = pixels[i + 2]! / 255;
    const score = beautyScore(r, g, b);
    if (!Number.isFinite(score) || score < 0) continue;

    const { h } = rgbToHsl(r, g, b);
    // 18° hue buckets keep related tones together.
    const key = Math.round(h / 18);
    const prev = buckets.get(key);
    const w = 0.65 + score; // prettier pixels count more
    if (prev) {
      prev.r += r * w;
      prev.g += g * w;
      prev.b += b * w;
      prev.weight += w;
      prev.score = Math.max(prev.score, score);
    } else {
      buckets.set(key, { r: r * w, g: g * w, b: b * w, weight: w, score });
    }
  }

  return pickFromBuckets(buckets);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('avatar load failed'));
    // Same-origin public assets; leave anonymous to allow canvas reads.
    img.crossOrigin = 'anonymous';
    img.src = url;
  });
}

/** Seed fallback when no avatar image is available. */
export function tonesFromSeed(seed: string): BackdropTones {
  return hashTone(seed);
}

/**
 * Extract two backdrop tones from an avatar URL, biased toward saturated
 * “pretty” colors and away from washed gray/white.
 */
export async function tonesFromAvatar(
  src: string,
  seed: string,
): Promise<BackdropTones> {
  const cached = cache.get(src);
  if (cached) return cached;

  const fallback = hashTone(seed);
  const candidates = [
    sizedAssetUrl(src, 64),
    sizedAssetUrl(src, 128),
    fullAssetUrl(src),
    src,
  ];

  for (const url of candidates) {
    try {
      const img = await loadImage(url);
      const tones = sampleImage(img);
      if (tones) {
        cache.set(src, tones);
        return tones;
      }
    } catch {
      // try next candidate
    }
  }

  cache.set(src, fallback);
  return fallback;
}

export function backdropGradient(a: string, b: string): string {
  return `
    radial-gradient(circle at 28% 22%, ${a} 0%, transparent 58%),
    radial-gradient(circle at 78% 78%, ${b} 0%, transparent 60%),
    linear-gradient(
      145deg,
      color-mix(in srgb, ${a} 42%, #10131a) 0%,
      color-mix(in srgb, ${b} 28%, #10131a) 100%
    )
  `;
}
