import { EMPTY_LEGION_COMPOSITION, type BoardState } from '../models/board';
import type { GameSession } from '../models/game';
import {
  DEFAULT_VISION_THRESHOLDS,
  type AreaVisionSample,
  type BoardVisionAnalysis,
  type HomographyMatrix,
  type HsvColor,
  type PlasticFactionClass,
  type Point2D,
  type QuadCorners,
  type VisionAreaChangeProposal,
  type VisionCalibrationThresholds,
} from '../models/vision';
import {
  ARRAKIS_AREA_BY_ID,
  hasAnyAtreidesForces,
  hasAnyHarkonnenForces,
} from './arrakis_map';
import { appendMatchLog } from './match_log';

/**
 * Resolve sistema linear 8x8 via eliminação gaussiana com pivoteamento parcial
 * para obter a matriz projetiva (Homografia 3x3) que mapeia `src` -> `dst`.
 */
export function solveHomography(
  src: QuadCorners,
  dst: QuadCorners,
): HomographyMatrix | null {
  const rows: number[][] = [];
  const rhs: number[] = [];

  for (let i = 0; i < 4; i += 1) {
    const { x, y } = src[i]!;
    const { x: u, y: v } = dst[i]!;
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    rhs.push(u);
    rows.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    rhs.push(v);
  }

  const n = 8;
  for (let col = 0; col < n; col += 1) {
    let pivotRow = col;
    let maxAbs = Math.abs(rows[col]![col]!);
    for (let r = col + 1; r < n; r += 1) {
      const val = Math.abs(rows[r]![col]!);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-10) return null;

    if (pivotRow !== col) {
      const tmpRow = rows[col]!;
      rows[col] = rows[pivotRow]!;
      rows[pivotRow] = tmpRow;
      const tmpRhs = rhs[col]!;
      rhs[col] = rhs[pivotRow]!;
      rhs[pivotRow] = tmpRhs;
    }

    const pivot = rows[col]![col]!;
    for (let c = col; c < n; c += 1) {
      rows[col]![c]! /= pivot;
    }
    rhs[col]! /= pivot;

    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = rows[r]![col]!;
      if (Math.abs(factor) < 1e-12) continue;
      for (let c = col; c < n; c += 1) {
        rows[r]![c]! -= factor * rows[col]![c]!;
      }
      rhs[r]! -= factor * rhs[col]!;
    }
  }

  return [
    rhs[0]!,
    rhs[1]!,
    rhs[2]!,
    rhs[3]!,
    rhs[4]!,
    rhs[5]!,
    rhs[6]!,
    rhs[7]!,
    1,
  ];
}

export function projectPoint(h: HomographyMatrix, p: Point2D): Point2D {
  const w = h[6] * p.x + h[7] * p.y + h[8];
  const safeW = Math.abs(w) < 1e-10 ? 1e-10 : w;
  return {
    x: (h[0] * p.x + h[1] * p.y + h[2]) / safeW,
    y: (h[3] * p.x + h[4] * p.y + h[5]) / safeW,
  };
}

/**
 * Ray-casting puro para testar se um ponto (x, y) pertence a um polígono fechado.
 */
export function pointInPolygon(
  point: Point2D,
  polygon: readonly (readonly [number, number])[],
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i]![0];
    const yi = polygon[i]![1];
    const xj = polygon[j]![0];
    const yj = polygon[j]![1];

    const intersects =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

export function rgbToHsv(r: number, g: number, b: number): HsvColor {
  const rn = Math.max(0, Math.min(255, r)) / 255;
  const gn = Math.max(0, Math.min(255, g)) / 255;
  const bn = Math.max(0, Math.min(255, b)) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta > 1e-6) {
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2);
    } else {
      h = 60 * ((rn - gn) / delta + 4);
    }
    if (h < 0) h += 360;
  }

  const s = max <= 1e-6 ? 0 : delta / max;
  return { h, s, v: max };
}

/**
 * Classifica um pixel RGB como plástico Harkonnen (vermelho/carmesim),
 * Atreides (verde-esmeralda/turquesa) ou fundo neutro/tabuleiro.
 */
export function classifyPlasticRgb(
  r: number,
  g: number,
  b: number,
  thresholds: VisionCalibrationThresholds = DEFAULT_VISION_THRESHOLDS,
): PlasticFactionClass {
  const { h, s, v } = rgbToHsv(r, g, b);
  if (s < thresholds.minSaturation || v < thresholds.minValue) {
    return 'NONE';
  }
  // Vermelho/Carmesim (Harkonnen/Corrino): evita ocre/areia do tabuleiro (H ~ 25..55)
  if (h <= 18 || h >= 332) {
    return 'HARKONNEN';
  }
  // Verde-Esmeralda/Turquesa (Atreides/Fremen): não existe no relevo de Arrakis
  if (h >= 112 && h <= 188) {
    return 'ATREIDES';
  }
  return 'NONE';
}

/**
 * Compara as amostras de cor extraídas das 101 áreas com o estado atual do tabuleiro
 * e gera um conjunto de propostas revisáveis (Human-in-the-Loop).
 */
export function analyzeBoardVisionSamples(
  samples: readonly AreaVisionSample[],
  board: BoardState,
  thresholds: VisionCalibrationThresholds = DEFAULT_VISION_THRESHOLDS,
): BoardVisionAnalysis {
  const detectedHarkonnen: string[] = [];
  const detectedAtreides: string[] = [];
  const proposals: VisionAreaChangeProposal[] = [];

  const removalCeiling = thresholds.minCoverageRatio * 0.35;

  for (const sample of samples) {
    const spec = ARRAKIS_AREA_BY_ID[sample.areaId];
    const currentState = board.areas[sample.areaId];
    if (!spec || !currentState || sample.totalPixels <= 0) continue;

    const harkRatio = sample.harkonnenPixels / sample.totalPixels;
    const atrRatio = sample.atreidesPixels / sample.totalPixels;

    const hasHarkNow = hasAnyHarkonnenForces(currentState);
    const hasAtrNow = hasAnyAtreidesForces(currentState);

    if (harkRatio >= thresholds.minCoverageRatio) {
      detectedHarkonnen.push(spec.id);
      if (!hasHarkNow) {
        const confidence = Math.min(
          0.99,
          0.55 + (harkRatio / Math.max(0.01, thresholds.minCoverageRatio)) * 0.18,
        );
        proposals.push({
          id: `${spec.id}:ADD_HARKONNEN`,
          areaId: spec.id,
          areaName: spec.name,
          action: 'ADD_HARKONNEN',
          confidence,
          coveragePercent: Math.round(harkRatio * 1000) / 10,
          summaryPt: `Nova presença Harkonnen detectada em ${spec.name} (${(harkRatio * 100).toFixed(1)}% vermelho).`,
        });
      }
    } else if (hasHarkNow && harkRatio < removalCeiling) {
      proposals.push({
        id: `${spec.id}:REMOVE_HARKONNEN`,
        areaId: spec.id,
        areaName: spec.name,
        action: 'REMOVE_HARKONNEN',
        confidence: 0.72,
        coveragePercent: Math.round(harkRatio * 1000) / 10,
        summaryPt: `Legião Harkonnen não detectada mais em ${spec.name} (sugestão: remover).`,
      });
    }

    if (atrRatio >= thresholds.minCoverageRatio) {
      detectedAtreides.push(spec.id);
      if (!hasAtrNow) {
        const confidence = Math.min(
          0.99,
          0.55 + (atrRatio / Math.max(0.01, thresholds.minCoverageRatio)) * 0.18,
        );
        proposals.push({
          id: `${spec.id}:ADD_ATREIDES`,
          areaId: spec.id,
          areaName: spec.name,
          action: 'ADD_ATREIDES',
          confidence,
          coveragePercent: Math.round(atrRatio * 1000) / 10,
          summaryPt: `Nova presença Atreides detectada em ${spec.name} (${(atrRatio * 100).toFixed(1)}% verde).`,
        });
      }
    } else if (hasAtrNow && atrRatio < removalCeiling) {
      proposals.push({
        id: `${spec.id}:REMOVE_ATREIDES`,
        areaId: spec.id,
        areaName: spec.name,
        action: 'REMOVE_ATREIDES',
        confidence: 0.72,
        coveragePercent: Math.round(atrRatio * 1000) / 10,
        summaryPt: `Legião Atreides não detectada mais em ${spec.name} (sugestão: remover).`,
      });
    }
  }

  proposals.sort((a, b) => b.confidence - a.confidence || a.areaName.localeCompare(b.areaName));

  return {
    detectedHarkonnenAreaIds: detectedHarkonnen,
    detectedAtreidesAreaIds: detectedAtreides,
    proposals,
    sampledAreasCount: samples.length,
  };
}

/**
 * Aplica apenas as propostas aprovadas pelo jogador (Human-in-the-Loop) ao tabuleiro,
 * preservando intactas todas as áreas onde a mesma facção permaneceu ocupando o espaço.
 */
export function applyApprovedVisionProposals(
  session: GameSession,
  analysis: BoardVisionAnalysis,
  approvedProposalIds: readonly string[],
): GameSession {
  const approvedSet = new Set(approvedProposalIds);
  const selected = analysis.proposals.filter((p) => approvedSet.has(p.id));
  if (selected.length === 0) return session;

  const nextAreas = { ...session.board.areas };

  for (const proposal of selected) {
    const prev = nextAreas[proposal.areaId];
    if (!prev) continue;
    switch (proposal.action) {
      case 'ADD_HARKONNEN':
        nextAreas[proposal.areaId] = {
          ...prev,
          harkonnenLegion: prev.harkonnenLegion ?? {
            ...EMPTY_LEGION_COMPOSITION,
            regularUnits: 1,
          },
        };
        break;
      case 'REMOVE_HARKONNEN':
        nextAreas[proposal.areaId] = {
          ...prev,
          harkonnenLegion: null,
        };
        break;
      case 'ADD_ATREIDES':
        nextAreas[proposal.areaId] = {
          ...prev,
          atreidesLegion: prev.atreidesLegion ?? {
            ...EMPTY_LEGION_COMPOSITION,
            regularUnits: 1,
          },
        };
        break;
      case 'REMOVE_ATREIDES':
        nextAreas[proposal.areaId] = {
          ...prev,
          atreidesLegion: null,
        };
        break;
    }
  }

  const updated: GameSession = {
    ...session,
    board: {
      ...session.board,
      areas: nextAreas,
    },
  };

  return appendMatchLog(
    updated,
    'MAP',
    `Scanner de Tabuleiro (Câmera): ${selected.length} alteração(ões) aplicada(s) (${selected.map((s) => s.areaName).slice(0, 4).join(', ')}${selected.length > 4 ? '…' : ''}).`,
  );
}
