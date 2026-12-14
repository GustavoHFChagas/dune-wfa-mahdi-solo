// Texturas procedurais sem emenda para o mapa de Arrakis (fBm + dunas + hillshading em Canvas).
// Usadas como SVG <pattern> na camada diplomat/ui_in para zero peso extra no bundle offline.

export type TerrainTexKey =
  | 'desert'
  | 'deep'
  | 'erg'
  | 'plateau'
  | 'mountain'
  | 'pole';

export const TERRAIN_TEX_SIZE = 160;
const N = 256;

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fbm(
  seed: number,
  base: number,
  octaves: number,
  gain = 0.5,
  ridged = false,
): Float32Array {
  const out = new Float32Array(N * N);
  const r = makeRng(seed);
  let amp = 1;
  let total = 0;

  for (let o = 0; o < octaves; o += 1) {
    const cells = base << o;
    const lat = new Float32Array(cells * cells);
    for (let i = 0; i < lat.length; i += 1) {
      lat[i] = r();
    }
    for (let y = 0; y < N; y += 1) {
      const v = (y / N) * cells;
      const y0 = Math.floor(v);
      const fy = v - y0;
      const sy = fy * fy * (3 - 2 * fy);
      const y1 = (y0 + 1) % cells;
      for (let x = 0; x < N; x += 1) {
        const u = (x / N) * cells;
        const x0 = Math.floor(u);
        const fx = u - x0;
        const sx = fx * fx * (3 - 2 * fx);
        const x1 = (x0 + 1) % cells;
        const a = lat[y0 * cells + x0]!;
        const b = lat[y0 * cells + x1]!;
        const c = lat[y1 * cells + x0]!;
        const d = lat[y1 * cells + x1]!;
        let n = a + (b - a) * sx + (c + (d - c) * sx - (a + (b - a) * sx)) * sy;
        if (ridged) n = 1 - Math.abs(n * 2 - 1);
        out[y * N + x]! += n * amp;
      }
    }
    total += amp;
    amp *= gain;
  }

  for (let i = 0; i < out.length; i += 1) {
    out[i]! /= total;
  }
  return out;
}

function dunes(
  kx: number,
  ky: number,
  warp: Float32Array,
  warpAmt: number,
): Float32Array {
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      const idx = y * N + x;
      const ph = (2 * Math.PI * (kx * x + ky * y)) / N + warp[idx]! * warpAmt;
      const s = Math.sin(ph);
      out[idx] = 0.5 + 0.5 * Math.sign(s) * Math.pow(Math.abs(s), 0.7);
    }
  }
  return out;
}

type Rgb = readonly [number, number, number];
const parseHex = (h: string): Rgb => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

interface TerrainRecipe {
  readonly height: () => Float32Array;
  readonly low: string;
  readonly high: string;
  readonly relief: number;
  readonly shade: number;
  readonly grain: number;
}

const RECIPES: Record<TerrainTexKey, TerrainRecipe> = {
  desert: {
    height: () => {
      const w = fbm(11, 3, 4);
      const d = dunes(4, 2, w, 7);
      const n = fbm(12, 4, 5);
      return d.map((v, i) => v * 0.24 + n[i]! * 0.76);
    },
    low: '#a87c41',
    high: '#cca05d',
    relief: 4,
    shade: 0.18,
    grain: 8,
  },
  deep: {
    height: () => {
      const w = fbm(21, 2, 4);
      const d = dunes(6, 3, w, 6);
      const n = fbm(22, 4, 4);
      return d.map((v, i) => v * 0.58 + n[i]! * 0.42);
    },
    low: '#845622',
    high: '#a97434',
    relief: 6.5,
    shade: 0.24,
    grain: 8,
  },
  erg: {
    height: () => {
      const w = fbm(31, 2, 3);
      return dunes(3, 1, w, 3.5);
    },
    low: '#b9a268',
    high: '#d8c58b',
    relief: 6,
    shade: 0.24,
    grain: 6,
  },
  plateau: {
    height: () => {
      const a = fbm(41, 3, 5, 0.55);
      const r = fbm(42, 5, 3, 0.5, true);
      return a.map((v, i) => v * 0.7 + r[i]! * 0.3);
    },
    low: '#7c4720',
    high: '#a86734',
    relief: 14,
    shade: 0.38,
    grain: 9,
  },
  mountain: {
    height: () => {
      const r = fbm(51, 3, 5, 0.55, true);
      const a = fbm(52, 2, 4);
      return r.map((v, i) => v * 0.75 + a[i]! * 0.25);
    },
    low: '#392e24',
    high: '#74634e',
    relief: 20,
    shade: 0.5,
    grain: 9,
  },
  pole: {
    height: () => {
      const a = fbm(61, 3, 4);
      const r = fbm(62, 5, 3, 0.5, true);
      return a.map((v, i) => v * 0.65 + r[i]! * 0.35);
    },
    low: '#6e6a62',
    high: '#9e998e',
    relief: 12,
    shade: 0.32,
    grain: 7,
  },
};

function renderTextureDataUrl(key: TerrainTexKey): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const recipe = RECIPES[key];
  const h = recipe.height();
  const low = parseHex(recipe.low);
  const high = parseHex(recipe.high);
  const img = ctx.createImageData(N, N);
  const data = img.data;
  const rand = makeRng(key.charCodeAt(0) * 997);

  // Luz direcional NW (-0.6, -0.6, 0.52)
  const lx = -0.6;
  const ly = -0.6;
  const lz = 0.52;

  for (let y = 0; y < N; y += 1) {
    const ym = (y - 1 + N) % N;
    const yp = (y + 1) % N;
    for (let x = 0; x < N; x += 1) {
      const xm = (x - 1 + N) % N;
      const xp = (x + 1) % N;
      const idx = y * N + x;
      const dx = (h[y * N + xp]! - h[y * N + xm]!) * recipe.relief;
      const dy = (h[yp * N + x]! - h[ym * N + x]!) * recipe.relief;
      const invLen = 1 / Math.hypot(-dx, -dy, 1);
      const dot = (-dx * lx - dy * ly + lz) * invLen;
      const light = 1 + (dot - 0.55) * recipe.shade * 2;
      const base = mixRgb(low, high, h[idx]!);
      const speck = (rand() - 0.5) * recipe.grain;

      const o = idx * 4;
      data[o] = Math.max(0, Math.min(255, Math.round(base[0] * light + speck)));
      data[o + 1] = Math.max(
        0,
        Math.min(255, Math.round(base[1] * light + speck)),
      );
      data[o + 2] = Math.max(
        0,
        Math.min(255, Math.round(base[2] * light + speck)),
      );
      data[o + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

let cachedTextures: Partial<Record<TerrainTexKey, string>> | null = null;

export function getTerrainTextures(): Partial<Record<TerrainTexKey, string>> {
  if (cachedTextures) return cachedTextures;
  const out: Partial<Record<TerrainTexKey, string>> = {};
  (Object.keys(RECIPES) as TerrainTexKey[]).forEach((key) => {
    const url = renderTextureDataUrl(key);
    if (url) out[key] = url;
  });
  cachedTextures = out;
  return out;
}
