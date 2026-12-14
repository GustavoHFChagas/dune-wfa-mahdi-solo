import type { AreaVisionSample, QuadCorners } from '../models/vision';
import {
  boardVisionScanWireSchema,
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
