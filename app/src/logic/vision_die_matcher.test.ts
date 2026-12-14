import { describe, expect, it } from 'vitest';
import {
  DIE_PATCH_SIZE,
  type DieFaceTemplate,
} from '../models/vision';
import {
  computeNormalizedPatchNcc,
  matchDieFacePatch,
  normalizeDiePatch,
  rotateDiePatch90,
} from './vision_die_matcher';

function makePatch(painter: (x: number, y: number) => boolean): number[] {
  const out = new Array<number>(DIE_PATCH_SIZE * DIE_PATCH_SIZE).fill(30);
  for (let y = 0; y < DIE_PATCH_SIZE; y += 1) {
    for (let x = 0; x < DIE_PATCH_SIZE; x += 1) {
      if (painter(x, y)) {
        out[y * DIE_PATCH_SIZE + x] = 225;
      }
    }
  }
  return out;
}

const SYNTHETIC_PATCHES = {
  // Espada vertical assimétrica (Leadership)
  LEADERSHIP: makePatch((x, y) => (x >= 7 && x <= 8 && y >= 2 && y <= 13) || (y === 10 && x >= 4 && x <= 11) || (x === 9 && y >= 3 && y <= 5)),
  // Diamante / seta dupla diagonal (Strategy)
  STRATEGY: makePatch((x, y) => Math.abs(x - y) <= 1 && x >= 2 && x <= 13),
  // Três barras horizontais (Deployment)
  DEPLOYMENT: makePatch((x, y) => x >= 3 && x <= 12 && (y === 3 || y === 4 || y === 8 || y === 12 || y === 13)),
  // Olho / círculo central (Mentat)
  MENTAT: makePatch((x, y) => {
    const dx = x - 7.5;
    const dy = y - 7.5;
    const r = Math.sqrt(dx * dx + dy * dy);
    return r >= 3.2 && r <= 5.5;
  }),
  // Brasão U-shape (House)
  HOUSE: makePatch((x, y) => (y >= 3 && y <= 12 && (x === 3 || x === 4 || x === 11 || x === 12)) || (y >= 11 && y <= 13 && x >= 3 && x <= 12)),
} as const;

const CALIBRATED_TEMPLATES: readonly DieFaceTemplate[] = (
  Object.entries(SYNTHETIC_PATCHES) as [keyof typeof SYNTHETIC_PATCHES, number[]][]
).map(([face, patch]) => ({
  face,
  patch,
  calibratedAtIso: '2026-12-14T00:00:00.000Z',
}));

describe('vision_die_matcher (PR 2C — Few-Shot 16x16 Rotation-Invariant NCC)', () => {
  it('normalizes brightness and contrast shifts to the same unit descriptor', () => {
    const base = normalizeDiePatch(SYNTHETIC_PATCHES.LEADERSHIP);
    const brighterLowerContrast = SYNTHETIC_PATCHES.LEADERSHIP.map(
      (v) => v * 0.55 + 60,
    );
    const shifted = normalizeDiePatch(brighterLowerContrast);

    expect(computeNormalizedPatchNcc(base, shifted)).toBeCloseTo(1, 5);
  });

  it('recognizes all 5 Harkonnen die faces across 0°, 90°, 180°, and 270° rotations', () => {
    for (const [face, basePatch] of Object.entries(SYNTHETIC_PATCHES) as [
      keyof typeof SYNTHETIC_PATCHES,
      number[],
    ][]) {
      for (const turns of [0, 1, 2, 3] as const) {
        const rotatedSample = rotateDiePatch90(basePatch, turns, DIE_PATCH_SIZE);
        const result = matchDieFacePatch(rotatedSample, CALIBRATED_TEMPLATES, 2);
        expect(result.bestFace).toBe(face);
        expect(result.topConfidence).toBe(100);
        expect(result.calibratedFacesCount).toBe(5);
      }
    }
  });

  it('remains accurate under deterministic lighting gradient and mild noise', () => {
    const rotated = rotateDiePatch90(SYNTHETIC_PATCHES.HOUSE, 1, DIE_PATCH_SIZE);
    const noisy = rotated.map((v, idx) => {
      const gradient = (idx % DIE_PATCH_SIZE) * 2.5;
      const deterministicRipple = ((idx * 17) % 19) - 9;
      return Math.max(0, Math.min(255, v * 0.8 + gradient + deterministicRipple));
    });

    const result = matchDieFacePatch(noisy, CALIBRATED_TEMPLATES, 2);
    expect(result.bestFace).toBe('HOUSE');
    expect(result.topConfidence).toBeGreaterThanOrEqual(85);
    expect(result.marginToSecond).toBeGreaterThanOrEqual(20);
  });

  it('handles uncalibrated state and blank flat patches safely', () => {
    const uncalibrated = matchDieFacePatch(SYNTHETIC_PATCHES.MENTAT, []);
    expect(uncalibrated.bestFace).toBeNull();
    expect(uncalibrated.topConfidence).toBe(0);

    const flatPatch = new Array<number>(DIE_PATCH_SIZE * DIE_PATCH_SIZE).fill(128);
    const flatResult = matchDieFacePatch(flatPatch, CALIBRATED_TEMPLATES);
    expect(flatResult.bestFace).toBeNull();
    expect(flatResult.topConfidence).toBe(0);
  });
});
