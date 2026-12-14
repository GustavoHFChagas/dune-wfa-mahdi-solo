import type {
  AreaVisionSample,
  CardScanFilter,
  DieFaceTemplate,
  QuadCorners,
} from '../models/vision';
import {
  boardVisionScanWireSchema,
  cardOcrScanWireSchema,
  dieCalibrationListWireSchema,
  dieScanWireSchema,
  quadCornersWireSchema,
} from '../wire/vision_wire';

export function tryParseQuadCorners(raw: unknown): QuadCorners | null {
  const parsed = quadCornersWireSchema.safeParse(raw);
  if (!parsed.success) return null;
  const [tl, tr, br, bl] = parsed.data;
  const inBounds = [tl, tr, br, bl].every(
    (pt) => pt.x >= 0 && pt.x <= 1 && pt.y >= 0 && pt.y <= 1,
  );
  return inBounds ? [tl, tr, br, bl] : null;
}

export function tryParseBoardVisionSamples(
  raw: unknown,
): readonly AreaVisionSample[] | null {
  const parsed = boardVisionScanWireSchema.safeParse(raw);
  if (!parsed.success) return null;
  return parsed.data.samples;
}

export interface ParsedCardOcrScan {
  readonly rawText: string;
  readonly filter: CardScanFilter;
  readonly maxResults: number;
}

export function tryParseCardOcrScan(raw: unknown): ParsedCardOcrScan | null {
  const parsed = cardOcrScanWireSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    rawText: parsed.data.rawText,
    filter: parsed.data.filter,
    maxResults: parsed.data.maxResults,
  };
}

export function tryParseDieTemplates(raw: unknown): readonly DieFaceTemplate[] {
  const parsed = dieCalibrationListWireSchema.safeParse(raw);
  if (!parsed.success) return [];
  return parsed.data.map((item) => ({
    face: item.face,
    patch: item.patch,
    ...(item.previewDataUrl ? { previewDataUrl: item.previewDataUrl } : {}),
    calibratedAtIso: item.calibratedAtIso,
  }));
}

export interface ParsedDieScan {
  readonly samplePatch: readonly number[];
  readonly templates: readonly DieFaceTemplate[];
  readonly maxResults: number;
}

export function tryParseDieScan(raw: unknown): ParsedDieScan | null {
  const parsed = dieScanWireSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    samplePatch: parsed.data.samplePatch,
    templates: parsed.data.templates.map((item) => ({
      face: item.face,
      patch: item.patch,
      ...(item.previewDataUrl ? { previewDataUrl: item.previewDataUrl } : {}),
      calibratedAtIso: item.calibratedAtIso,
    })),
    maxResults: parsed.data.maxResults,
  };
}
