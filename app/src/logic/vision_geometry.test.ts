import { describe, expect, it } from 'vitest';
import { DEFAULT_VISION_THRESHOLDS, type QuadCorners } from '../models/vision';
import { createInitialGameSession } from './round_engine';
import {
  analyzeBoardVisionSamples,
  applyApprovedVisionProposals,
  classifyPlasticRgb,
  pointInPolygon,
  projectPoint,
  rgbToHsv,
  solveHomography,
} from './vision_geometry';

const deterministicRng = (max: number) => max - 1;

describe('vision_geometry (Homografia 3x3, HSV & Diff Human-in-the-Loop)', () => {
  it('calculates an exact 3x3 projective homography mapping a trapezoid to 1000x700', () => {
    const src: QuadCorners = [
      { x: 100, y: 80 },
      { x: 540, y: 90 },
      { x: 600, y: 420 },
      { x: 40, y: 410 },
    ];
    const dst: QuadCorners = [
      { x: 0, y: 0 },
      { x: 1000, y: 0 },
      { x: 1000, y: 700 },
      { x: 0, y: 700 },
    ];

    const H = solveHomography(src, dst);
    expect(H).not.toBeNull();
    for (let i = 0; i < 4; i += 1) {
      const projected = projectPoint(H!, src[i]!);
      expect(projected.x).toBeCloseTo(dst[i]!.x, 3);
      expect(projected.y).toBeCloseTo(dst[i]!.y, 3);
    }
  });

  it('classifies crimson Harkonnen plastic and emerald Atreides plastic while ignoring desert sand', () => {
    const crimsonHue = rgbToHsv(220, 30, 35).h;
    expect(crimsonHue > 350 || crimsonHue < 15).toBe(true);
    expect(rgbToHsv(220, 35, 30).h).toBeLessThan(15);
    expect(classifyPlasticRgb(205, 35, 42, DEFAULT_VISION_THRESHOLDS)).toBe(
      'HARKONNEN',
    );
    expect(classifyPlasticRgb(32, 165, 115, DEFAULT_VISION_THRESHOLDS)).toBe(
      'ATREIDES',
    );
    // Areia / deserto ocre / montanha marrom / sombra escura -> NONE
    expect(classifyPlasticRgb(195, 148, 82, DEFAULT_VISION_THRESHOLDS)).toBe(
      'NONE',
    );
    expect(classifyPlasticRgb(92, 74, 54, DEFAULT_VISION_THRESHOLDS)).toBe(
      'NONE',
    );
    expect(classifyPlasticRgb(20, 10, 10, DEFAULT_VISION_THRESHOLDS)).toBe(
      'NONE',
    );
  });

  it('tests pointInPolygon accurately', () => {
    const square = [
      [10, 10],
      [50, 10],
      [50, 50],
      [10, 50],
      [10, 10],
    ] as const;
    expect(pointInPolygon({ x: 30, y: 30 }, square)).toBe(true);
    expect(pointInPolygon({ x: 5, y: 30 }, square)).toBe(false);
  });

  it('generates Human-in-the-Loop proposals and applies only approved changes without clobbering unchanged areas', () => {
    const session = createInitialGameSession(deterministicRng);
    // Arrakeen já tem Harkonnen (3R+1E+1B), broken-land está vazio, s5-5 está vazio
    const analysis = analyzeBoardVisionSamples(
      [
        { areaId: 'arrakeen', totalPixels: 100, harkonnenPixels: 20, atreidesPixels: 0 },
        { areaId: 'broken-land', totalPixels: 100, harkonnenPixels: 15, atreidesPixels: 0 },
        { areaId: 's5-5', totalPixels: 100, harkonnenPixels: 0, atreidesPixels: 18 },
      ],
      session.board,
      DEFAULT_VISION_THRESHOLDS,
    );

    expect(analysis.detectedHarkonnenAreaIds).toEqual(['arrakeen', 'broken-land']);
    expect(analysis.detectedAtreidesAreaIds).toEqual(['s5-5']);
    // Arrakeen não gera proposta de mudança (já ocupado por Harkonnen -> preserva contagem 3R+1E!)
    expect(analysis.proposals.map((p) => p.id)).toContain('broken-land:ADD_HARKONNEN');
    expect(analysis.proposals.map((p) => p.id)).toContain('s5-5:ADD_ATREIDES');
    expect(analysis.proposals.some((p) => p.areaId === 'arrakeen')).toBe(false);

    // Aprova apenas s5-5:ADD_ATREIDES
    const updated = applyApprovedVisionProposals(session, analysis, ['s5-5:ADD_ATREIDES']);
    expect(updated.board.areas['s5-5']?.atreidesLegion?.regularUnits).toBe(1);
    expect(updated.board.areas['broken-land']?.harkonnenLegion).toBeNull();
    expect(updated.board.areas['arrakeen']?.harkonnenLegion?.regularUnits).toBe(3);
    expect(updated.matchLog.some((e) => e.text.includes('Scanner de Tabuleiro'))).toBe(true);
  });
});
