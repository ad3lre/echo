export type PfpPalette = {
  solid: string;
};

const cache = new Map<string, PfpPalette>();

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function luma(r: number, g: number, b: number) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function sat(r: number, g: number, b: number) {
  return Math.max(r, g, b) - Math.min(r, g, b);
}

const FALLBACK: PfpPalette = { solid: '#2a3340' };

/** Sample a server PFP and derive an average solid color for the rail pill. */
export function paletteFromImage(img: HTMLImageElement): PfpPalette {
  const size = 48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return FALLBACK;
  }

  ctx.drawImage(img, 0, 0, size, size);
  let data: ImageData;
  try {
    data = ctx.getImageData(0, 0, size, size);
  } catch {
    // Cross-origin / tainted canvas — keep rail pill neutral.
    return FALLBACK;
  }
  const { data: pixels } = data;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let n = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i]!;
    const g = pixels[i + 1]!;
    const b = pixels[i + 2]!;
    const a = pixels[i + 3]!;
    if (a < 200) continue;
    const Y = luma(r, g, b);
    // Prefer chromatic midtones; skip near-white / near-black noise
    if (Y < 28 || Y > 245) continue;
    if (sat(r, g, b) < 12) continue;
    sumR += r;
    sumG += g;
    sumB += b;
    n += 1;
  }

  if (n === 0) {
    return FALLBACK;
  }

  return {
    solid: rgbToHex(
      Math.round(sumR / n),
      Math.round(sumG / n),
      Math.round(sumB / n),
    ),
  };
}

export function getCachedPalette(src: string): PfpPalette | undefined {
  return cache.get(src);
}

export function loadPalette(src: string): Promise<PfpPalette> {
  const hit = cache.get(src);
  if (hit) return Promise.resolve(hit);

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    // Same-origin read-through + CORS-enabled CDNs can be sampled; failures
    // fall back without throwing SecurityError into the console.
    if (/^https?:\/\//i.test(src) || src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        const palette = paletteFromImage(img);
        cache.set(src, palette);
        resolve(palette);
      } catch {
        cache.set(src, FALLBACK);
        resolve(FALLBACK);
      }
    };
    img.onerror = () => {
      cache.set(src, FALLBACK);
      resolve(FALLBACK);
    };
    img.src = src;
  });
}
