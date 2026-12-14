import type {
  AreaVisionSample,
  CardScanFilter,
  QuadCorners,
} from '../models/vision';
import {
  boardVisionScanWireSchema,
  cardOcrScanWireSchema,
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
