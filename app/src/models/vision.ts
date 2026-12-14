import type { ActionDieFace, PlanningDeckSide } from './game';

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

/**
 * 4 cantos do tabuleiro na imagem capturada (normalizados 0..1):
 * [topLeft, topRight, bottomRight, bottomLeft]
 */
export type QuadCorners = readonly [Point2D, Point2D, Point2D, Point2D];

/**
 * Matriz projetiva 3x3 em row-major (9 números) mapeando (x, y, 1) -> (x', y', w').
 */
export type HomographyMatrix = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface HsvColor {
  /** Matiz em graus [0..360) */
  readonly h: number;
  /** Saturação [0..1] */
  readonly s: number;
  /** Valor/Brilho [0..1] */
  readonly v: number;
}

export interface VisionCalibrationThresholds {
  /** Saturação mínima para diferenciar plástico colorido do tabuleiro terroso (padrão 0.34) */
  readonly minSaturation: number;
  /** Brilho mínimo para ignorar sombras muito escuras (padrão 0.18) */
  readonly minValue: number;
  /** Fração mínima de pixels classificados dentro da área para acusar presença (padrão 0.025) */
  readonly minCoverageRatio: number;
}

export type PlasticFactionClass = 'HARKONNEN' | 'ATREIDES' | 'NONE';

export interface AreaVisionSample {
  readonly areaId: string;
  readonly totalPixels: number;
  readonly harkonnenPixels: number;
  readonly atreidesPixels: number;
}

export type VisionDiffAction =
  | 'ADD_HARKONNEN'
  | 'REMOVE_HARKONNEN'
  | 'ADD_ATREIDES'
  | 'REMOVE_ATREIDES';

export interface VisionAreaChangeProposal {
  readonly id: string;
  readonly areaId: string;
  readonly areaName: string;
  readonly action: VisionDiffAction;
  readonly confidence: number; // 0..1
  readonly coveragePercent: number;
  readonly summaryPt: string;
}

export interface BoardVisionAnalysis {
  readonly detectedHarkonnenAreaIds: readonly string[];
  readonly detectedAtreidesAreaIds: readonly string[];
  readonly proposals: readonly VisionAreaChangeProposal[];
  readonly sampledAreasCount: number;
}

export const DEFAULT_BOARD_QUAD: QuadCorners = [
  { x: 0.06, y: 0.08 },
  { x: 0.94, y: 0.08 },
  { x: 0.94, y: 0.92 },
  { x: 0.06, y: 0.92 },
] as const;

export const DEFAULT_VISION_THRESHOLDS: VisionCalibrationThresholds = {
  minSaturation: 0.34,
  minValue: 0.18,
  minCoverageRatio: 0.025,
} as const;

export type ScannedCardKind = 'BOT_PLANNING' | 'PRESCIENCE';

export type CardScanFilter = 'ALL' | ScannedCardKind;

export type CardMatchMethod = 'EXACT' | 'TOKEN' | 'FUZZY';

export interface CardVisionCandidate {
  readonly id: string;
  readonly kind: ScannedCardKind;
  readonly titleEn: string;
  readonly subtitlePt: string;
  readonly deck?: PlanningDeckSide;
  /** Confiança normalizada 0..100 */
  readonly confidence: number;
  readonly matchedVia: CardMatchMethod;
}

export interface CardVisionAnalysis {
  readonly rawText: string;
  readonly normalizedText: string;
  readonly filter: CardScanFilter;
  readonly candidates: readonly CardVisionCandidate[];
  readonly topConfidence: number;
}

export const DIE_PATCH_SIZE = 16;
export const DIE_PATCH_LENGTH = DIE_PATCH_SIZE * DIE_PATCH_SIZE;

export type DieRotationDeg = 0 | 90 | 180 | 270;

export interface DieFaceTemplate {
  readonly face: ActionDieFace;
  /** Patch 16x16 (256 valores) em tons de cinza [0..255] ou já normalizado */
  readonly patch: readonly number[];
  readonly previewDataUrl?: string;
  readonly calibratedAtIso: string;
}

export interface DieVisionCandidate {
  readonly face: ActionDieFace;
  /** Correlação normalizada (NCC) [-1..1] */
  readonly ncc: number;
  /** Confiança intuitiva [0..100] */
  readonly confidence: number;
  readonly bestRotationDeg: DieRotationDeg;
}

export interface DieVisionAnalysis {
  readonly candidates: readonly DieVisionCandidate[];
  readonly bestFace: ActionDieFace | null;
  readonly topConfidence: number;
  readonly calibratedFacesCount: number;
  readonly marginToSecond: number;
}
