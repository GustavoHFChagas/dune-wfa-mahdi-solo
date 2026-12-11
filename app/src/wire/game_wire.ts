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

export const actionDieFaceWireSchema = z.enum([
  'STRATEGY',
  'LEADERSHIP',
  'DEPLOYMENT',
  'MENTAT',
  'HOUSE',
]);

export const imperiumFactionWireSchema = z.enum([
  'CHOAM',
  'SPACING_GUILD',
  'LANDSRAAD',
]);

export const imperiumStepWireSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
]);

export const sectorIdWireSchema = z.enum([
  'OUTER_NW',
  'OUTER_NE',
  'OUTER_SE',
  'OUTER_SW',
  'CENTRAL',
]);

export const sietchIdWireSchema = z.enum([
  'ROCK_OUTCROPPINGS',
  'BIGHT_OF_THE_CLIFF',
  'SIHAYA_RIDGE',
  'GARA_KULON',
  'TASMIN_SINK',
  'HOBARS_GAP',
  'HABBANYA_RIDGE',
  'WIND_GAP',
]);

export const tacticalCardWireSchema = z.object({
  id: z.string().min(1),
  harvestingSector: sectorIdWireSchema,
  targetSietch: sietchIdWireSchema,
  targetSietchSector: sectorIdWireSchema,
});

export const namedLeaderWireSchema = z.enum([
  'BEAST_RABBAN',
  'FEYD_RAUTHA',
  'BARON_HARKONNEN',
  'THUFIR_HAWAT',
  'CAPTAIN_ARAMSHAM',
  'GAIUS_HELEN_MOHIAM',
]);

export const planningDeckSideWireSchema = z.enum(['HARKONNEN', 'CORRINO']);

export const gameSessionWireSchema = z.object({
  schemaVersion: z.literal(2),
  id: z.string().min(1),
  round: z.number().int().min(1),
  phase: roundPhaseWireSchema,
  supremacy: z.number().int().min(0).max(10),
  spiceReserve: z.union([z.literal(0), z.literal(1)]),
  imperiumLevels: z.object({
    CHOAM: imperiumStepWireSchema,
    SPACING_GUILD: imperiumStepWireSchema,
    LANDSRAAD: imperiumStepWireSchema,
  }),
  activeBans: z.array(imperiumFactionWireSchema),
  unlockedBonusDice: z.number().int().min(0).max(4),
  spentDice: z.array(actionDieFaceWireSchema),
  lastRolledDie: actionDieFaceWireSchema.nullable(),
  lastRollRerolls: z.number().int().min(0),
  regenerationTank: z.tuple([
    namedLeaderWireSchema.nullable(),
    namedLeaderWireSchema.nullable(),
    namedLeaderWireSchema.nullable(),
    namedLeaderWireSchema.nullable(),
  ]),
  recentlyExitedLeaders: z.array(namedLeaderWireSchema),
  reinforcementsDeckCount: z.number().int().min(0),
  lastDiscardDeck: planningDeckSideWireSchema.nullable(),
  tacticalDeck: z.array(tacticalCardWireSchema),
  tacticalDiscard: z.array(tacticalCardWireSchema),
  harvestingSectorCard: tacticalCardWireSchema.nullable(),
  targetSietchCard: tacticalCardWireSchema.nullable(),
  destroyedSietches: z.array(sietchIdWireSchema),
  hawatSchemingSetAside: z.boolean(),
  config: z.object({
    combatEndRule: z.enum(['OFFICIAL_HALF', 'FLOWCHART_STRICT']),
  }),
});

export type GameSessionWire = z.infer<typeof gameSessionWireSchema>;
