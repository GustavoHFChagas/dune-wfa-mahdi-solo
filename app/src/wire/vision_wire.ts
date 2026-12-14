import { z } from 'zod';

export const point2DWireSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
});

export const quadCornersWireSchema = z.tuple([
  point2DWireSchema,
  point2DWireSchema,
  point2DWireSchema,
  point2DWireSchema,
]);

export const visionThresholdsWireSchema = z.object({
  minSaturation: z.number().min(0.05).max(0.95),
  minValue: z.number().min(0.05).max(0.95),
  minCoverageRatio: z.number().min(0.005).max(0.5),
});

export const areaVisionSampleWireSchema = z.object({
  areaId: z.string().min(1),
  totalPixels: z.number().int().min(0),
  harkonnenPixels: z.number().int().min(0),
  atreidesPixels: z.number().int().min(0),
});

export const boardVisionScanWireSchema = z.object({
  samples: z.array(areaVisionSampleWireSchema),
});

export const cardScanFilterWireSchema = z.enum([
  'ALL',
  'BOT_PLANNING',
  'PRESCIENCE',
]);

export const cardOcrScanWireSchema = z.object({
  rawText: z.string().max(4000),
  filter: cardScanFilterWireSchema.default('ALL'),
  maxResults: z.number().int().min(1).max(10).default(3),
});

export const actionDieFaceWireSchema = z.enum([
  'LEADERSHIP',
  'STRATEGY',
  'DEPLOYMENT',
  'MENTAT',
  'HOUSE',
]);

export const diePatchWireSchema = z.array(z.number().finite()).length(256);

export const dieFaceTemplateWireSchema = z.object({
  face: actionDieFaceWireSchema,
  patch: diePatchWireSchema,
  previewDataUrl: z.string().max(60000).optional(),
  calibratedAtIso: z.string().min(1),
});

export const dieCalibrationListWireSchema = z.array(dieFaceTemplateWireSchema).max(20);

export const dieScanWireSchema = z.object({
  samplePatch: diePatchWireSchema,
  templates: dieCalibrationListWireSchema,
  maxResults: z.number().int().min(1).max(5).default(2),
});

export type QuadCornersWire = z.infer<typeof quadCornersWireSchema>;
export type BoardVisionScanWire = z.infer<typeof boardVisionScanWireSchema>;
export type CardOcrScanWire = z.infer<typeof cardOcrScanWireSchema>;
export type DieFaceTemplateWire = z.infer<typeof dieFaceTemplateWireSchema>;
export type DieScanWire = z.infer<typeof dieScanWireSchema>;
