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
  'EMPEROR_SHADDAM_IV',
]);

export const planningDeckSideWireSchema = z.enum(['HARKONNEN', 'CORRINO']);

export const legionCompositionWireSchema = z.object({
  regularUnits: z.number().int().min(0),
  eliteUnits: z.number().int().min(0),
  specialEliteUnits: z.number().int().min(0),
  genericLeaders: z.number().int().min(0),
  namedLeaders: z.number().int().min(0),
  deploymentTokens: z.number().int().min(0),
});

export const areaBoardStateWireSchema = z.object({
  harkonnenLegion: legionCompositionWireSchema.nullable(),
  atreidesLegion: legionCompositionWireSchema.nullable(),
  hasHarvester: z.boolean(),
  hasWormsign: z.boolean(),
  hasSandworm: z.boolean(),
  settlementDestroyed: z.boolean(),
  sietchRank: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

export const airVehicleWireSchema = z
  .enum(['CARRYALL', 'ORNITHOPTER'])
  .nullable();

export const boardStateWireSchema = z.object({
  areas: z.record(z.string(), areaBoardStateWireSchema),
  airZones: z.object({
    AZ_NW_BORDER: airVehicleWireSchema,
    AZ_NE_BORDER: airVehicleWireSchema,
    AZ_SE_BORDER: airVehicleWireSchema,
    AZ_SW_BORDER: airVehicleWireSchema,
    AZ_CENTRAL_N: airVehicleWireSchema,
    AZ_CENTRAL_E: airVehicleWireSchema,
    AZ_CENTRAL_S: airVehicleWireSchema,
    AZ_CENTRAL_W: airVehicleWireSchema,
  }),
});

export const gameSessionWireSchema = z.object({
  schemaVersion: z.union([
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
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
  hawatSchemingCount: z.number().int().min(0).max(3).optional(),
  spentLeaderCards: z.array(namedLeaderWireSchema).optional(),
  emperorShaddamInPlay: z.boolean().optional(),
  feydEnteredEarly: z.boolean().optional(),
  board: boardStateWireSchema.optional(),
  config: z.object({
    combatEndRule: z.enum(['OFFICIAL_HALF', 'FLOWCHART_STRICT']),
  }),
});

export type GameSessionWire = z.infer<typeof gameSessionWireSchema>;
