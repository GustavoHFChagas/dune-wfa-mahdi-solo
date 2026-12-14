import {
  DIE_PATCH_LENGTH,
  DIE_PATCH_SIZE,
  type DieFaceTemplate,
  type DieRotationDeg,
  type DieVisionAnalysis,
  type DieVisionCandidate,
} from '../models/vision';

const ROTATION_TURNS: readonly (readonly [0 | 1 | 2 | 3, DieRotationDeg])[] = [
  [0, 0],
  [1, 90],
  [2, 180],
  [3, 270],
];

/**
 * Normaliza um patch 16x16 (256 amostras) para média zero e norma L2 unitária.
 * Isso torna o descritor invariante a brilho aditivo (sombras) e ganho multiplicativo (exposição).
 */
export function normalizeDiePatch(
  rawPatch: readonly number[],
): readonly number[] {
  if (rawPatch.length !== DIE_PATCH_LENGTH) {
    return new Array<number>(DIE_PATCH_LENGTH).fill(0);
  }

  let sum = 0;
  for (let i = 0; i < DIE_PATCH_LENGTH; i += 1) {
    sum += rawPatch[i]!;
  }
  const mean = sum / DIE_PATCH_LENGTH;

  const centered = new Array<number>(DIE_PATCH_LENGTH);
  let sumSq = 0;
  for (let i = 0; i < DIE_PATCH_LENGTH; i += 1) {
    const v = rawPatch[i]! - mean;
    centered[i] = v;
    sumSq += v * v;
  }

  const norm = Math.sqrt(sumSq);
  if (norm < 1e-6) {
    return new Array<number>(DIE_PATCH_LENGTH).fill(0);
  }

  const invNorm = 1 / norm;
  for (let i = 0; i < DIE_PATCH_LENGTH; i += 1) {
    centered[i] = centered[i]! * invNorm;
  }
  return centered;
}

/**
 * Rotaciona um patch quadrado (size x size) em múltiplos de 90° no sentido horário.
 */
export function rotateDiePatch90(
  patch: readonly number[],
  clockwiseTurns: 0 | 1 | 2 | 3,
  size: number = DIE_PATCH_SIZE,
): readonly number[] {
  if (clockwiseTurns === 0 || patch.length !== size * size) {
    return [...patch];
  }

  const out = new Array<number>(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let dstX = x;
      let dstY = y;
      if (clockwiseTurns === 1) {
        dstX = size - 1 - y;
        dstY = x;
      } else if (clockwiseTurns === 2) {
        dstX = size - 1 - x;
        dstY = size - 1 - y;
      } else if (clockwiseTurns === 3) {
        dstX = y;
        dstY = size - 1 - x;
      }
      out[dstY * size + dstX] = patch[y * size + x]!;
    }
  }
  return out;
}

/**
 * Calcula a Normalized Cross-Correlation (NCC) entre dois patches já normalizados (norma unitária).
 */
export function computeNormalizedPatchNcc(
  normA: readonly number[],
  normB: readonly number[],
): number {
  if (normA.length !== normB.length || normA.length === 0) return 0;
  let dot = 0;
  for (let i = 0; i < normA.length; i += 1) {
    dot += normA[i]! * normB[i]!;
  }
  return Math.max(-1, Math.min(1, dot));
}

/**
 * Classifica um patch 16x16 capturado do Action Die contra os templates calibrados
 * na mesa (Few-Shot), testando as 4 orientações (0°, 90°, 180°, 270°) via NCC.
 */
export function matchDieFacePatch(
  sampleRawPatch: readonly number[],
  templates: readonly DieFaceTemplate[],
  maxResults = 2,
): DieVisionAnalysis {
  const uniqueFaces = new Set(templates.map((t) => t.face));
  if (templates.length === 0 || sampleRawPatch.length !== DIE_PATCH_LENGTH) {
    return {
      candidates: [],
      bestFace: null,
      topConfidence: 0,
      calibratedFacesCount: uniqueFaces.size,
      marginToSecond: 0,
    };
  }

  const normalizedSample = normalizeDiePatch(sampleRawPatch);
  const sampleHasSignal = normalizedSample.some((v) => Math.abs(v) > 1e-6);
  if (!sampleHasSignal) {
    return {
      candidates: [],
      bestFace: null,
      topConfidence: 0,
      calibratedFacesCount: uniqueFaces.size,
      marginToSecond: 0,
    };
  }

  // Pré-computa as 4 rotações do patch de amostra uma única vez
  const rotatedSamples = ROTATION_TURNS.map(([turns, deg]) => ({
    deg,
    patch: rotateDiePatch90(normalizedSample, turns, DIE_PATCH_SIZE),
  }));

  const bestByFace = new Map<
    DieFaceTemplate['face'],
    { readonly ncc: number; readonly bestRotationDeg: DieRotationDeg }
  >();

  for (const tpl of templates) {
    if (tpl.patch.length !== DIE_PATCH_LENGTH) continue;
    const normTpl = normalizeDiePatch(tpl.patch);

    for (const rot of rotatedSamples) {
      const ncc = computeNormalizedPatchNcc(rot.patch, normTpl);
      const current = bestByFace.get(tpl.face);
      if (!current || ncc > current.ncc) {
        bestByFace.set(tpl.face, { ncc, bestRotationDeg: rot.deg });
      }
    }
  }

  const candidates: DieVisionCandidate[] = [...bestByFace.entries()]
    .map(([face, match]) => ({
      face,
      ncc: Number(match.ncc.toFixed(4)),
      confidence: Math.max(0, Math.min(100, Math.round(Math.max(0, match.ncc) * 100))),
      bestRotationDeg: match.bestRotationDeg,
    }))
    .sort((a, b) => {
      if (b.ncc !== a.ncc) return b.ncc - a.ncc;
      return a.face.localeCompare(b.face);
    });

  const sliced = candidates.slice(0, Math.max(1, maxResults));
  const top = sliced[0];
  const second = sliced[1];

  return {
    candidates: sliced,
    bestFace: top && top.confidence > 0 ? top.face : null,
    topConfidence: top?.confidence ?? 0,
    calibratedFacesCount: uniqueFaces.size,
    marginToSecond: top && second ? Math.max(0, top.confidence - second.confidence) : top?.confidence ?? 0,
  };
}
