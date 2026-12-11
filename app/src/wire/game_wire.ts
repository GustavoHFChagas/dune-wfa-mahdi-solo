import { z } from 'zod';

export const roundPhaseWireSchema = z.enum([
  'ROUND_START',
  'VEHICLE_PLACEMENT_HARVESTERS',
  'VEHICLE_PLACEMENT_AIR',
  'ACTION_RESOLUTION',
  'DESERT_HAZARDS',
  'SPICE_HARVESTING',
  'ROUND_END',
]);

export const gameSessionWireSchema = z.object({
  id: z.string().min(1),
  round: z.number().int().min(1),
  phase: roundPhaseWireSchema,
  supremacy: z.number().int().min(0).max(10),
  spiceReserve: z.number().int().min(0).max(1),
  config: z.object({
    combatEndRule: z.enum(['OFFICIAL_HALF', 'FLOWCHART_STRICT']),
  }),
});

export type GameSessionWire = z.infer<typeof gameSessionWireSchema>;
