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

export const prescienceIdWireSchema = z.enum([
  'fremen_call_mahdi',
  'paul_drinks_water',
  'tahaddi_challenge',
  'stunted_worms',
  'ya_hya_chouhada',
  'mudir_sandride',
  'lisan_al_gaib',
  'jessica_trains_paul',
  'young_men_razzia',
  'hidden_wind_traps',
  'desert_war',
  'families_flee',
  'dew_collectors',
  'bloody_swords',
  'water_discipline',
  'new_sayyadina',
]);

export const prescienceTripleWireSchema = z.object({
  kwisatzHaderach: z.number().int().min(0).max(10),
  sandDwellers: z.number().int().min(0).max(10),
  jihad: z.number().int().min(0).max(10),
});

export const botBrainWireSchema = z.enum([
  'MAHDI',
  'RECRUIT',
  'BASHAR',
  'BARON',
  'MENTAT',
]);

export const brainPlanWireSchema = z.object({
  brain: z.enum(['RECRUIT', 'BASHAR', 'BARON', 'MENTAT']),
  kind: z.enum(['PUSH_SIETCH', 'DEFEND_SETTLEMENT']),
  targetAreaId: z.string().min(1),
  createdAtRound: z.number().int().min(1),
});

export const matchLogEntryWireSchema = z.object({
  id: z.string().min(1),
  round: z.number().int().min(1),
  phase: roundPhaseWireSchema,
  category: z.enum([
    'ROUND',
    'BOT_DIE',
    'BOT_CARD',
    'MAP',
    'COMBAT',
    'ATREIDES',
    'SPICE',
  ]),
  text: z.string(),
});

export const atreidesStateWireSchema = z.object({
  prescience: prescienceTripleWireSchema,
  secretObjective: prescienceTripleWireSchema,
  revealedPrescience: z.array(prescienceIdWireSchema),
  claimedPrescienceThisRound: z.array(prescienceIdWireSchema),
  bgTokensHeld: z.number().int().min(0).max(5),
  bgTokensReserve: z.number().int().min(0).max(5),
  bgTokenSlotted: z.boolean(),
  atreidesDiceUsed: z.number().int().min(0).max(5),
  awardedBgMilestones: z.array(z.union([z.literal(4), z.literal(7)])),
  eyesOfIbadActive: z.boolean().optional(),
});

export const legionCompositionWireSchema = z.object({
  regularUnits: z.number().int().min(0),
  eliteUnits: z.number().int().min(0),
  specialEliteUnits: z.number().int().min(0),
  genericLeaders: z.number().int().min(0),
  namedLeaders: z.number().int().min(0),
  deploymentTokens: z.number().int().min(0),
});

export const fremenCampSymbolWireSchema = z.enum(['KH', 'SD', 'JH']);

export const areaBoardStateWireSchema = z.object({
  harkonnenLegion: legionCompositionWireSchema.nullable(),
  atreidesLegion: legionCompositionWireSchema.nullable(),
  hasHarvester: z.boolean(),
  hasSmugglerHarvester: z.boolean().optional(),
  hasWormsign: z.boolean(),
  hasSandworm: z.boolean(),
  fremenCampSymbol: fremenCampSymbolWireSchema.nullable().optional(),
  suspensorTroopers: z.number().int().min(0).max(6).optional(),
  rocketLaunchers: z.number().int().min(0).max(6).optional(),
  sandriders: z.number().int().min(0).max(2).optional(),
  settlementDestroyed: z.boolean(),
  sietchRank: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

export const airVehicleWireSchema = z
  .enum([
    'CARRYALL',
    'ORNITHOPTER',
    'ESCORT_ORNITHOPTER',
    'SMUGGLER_CARRYALL',
    'SMUGGLER_ORNITHOPTER',
    'HARKONNEN_FRIGATE',
    'ATREIDES_FRIGATE',
    'GUILD_NAVIGATOR',
  ])
  .nullable();

export const familyAtomicsTargetWireSchema = z.enum([
  'splintered-rock',
  'hole-in-the-rock',
  'rimwall-west',
]);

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
  familyAtomicsTarget: familyAtomicsTargetWireSchema.nullable().optional(),
});

export const botPlanningDecksWireSchema = z.object({
  harkonnenDeck: z.array(z.string()),
  corrinoDeck: z.array(z.string()),
  reinforcementsDeck: z.array(z.string()),
  harkonnenDiscard: z.array(z.string()),
  corrinoDiscard: z.array(z.string()),
});

export const mentatCombatTriggerWireSchema = z.object({
  attackerAreaId: z.string().min(1),
  attackerAreaName: z.string().min(1),
  defenderAreaId: z.string().min(1),
  defenderAreaName: z.string().min(1),
  isSurpriseAttack: z.boolean(),
  noSietchContinueHit: z.boolean().optional(),
  labelPt: z.string(),
});

export const mentatDrawnCardWireSchema = z.object({
  instanceId: z.string().min(1),
  cardId: z.string().min(1),
  deck: planningDeckSideWireSchema,
  status: z.enum([
    'PENDING',
    'APPLIED',
    'SENT_TO_REINFORCEMENTS',
    'SET_ASIDE_HAWAT',
  ]),
  chainedFrom: z.string().optional(),
  appliedStepsPt: z.array(z.string()).optional(),
  manualFollowUpPt: z.array(z.string()).optional(),
  combatTrigger: mentatCombatTriggerWireSchema.optional(),
});

export const mentatResolutionWireSchema = z.object({
  mode: z.enum(['REGULAR', 'THUFIR_HAWAT', 'GAIUS_HELEN_MOHIAM']),
  modeLabelPt: z.string(),
  queue: z.array(mentatDrawnCardWireSchema),
});

export const expansionsConfigWireSchema = z.object({
  stretchGoals: z.boolean(),
  smugglers: z.boolean(),
  desertWar: z.boolean(),
  spacingGuild: z.boolean(),
});

export const appControlsWireSchema = z.object({
  botDecks: z.boolean(),
  expansionMapPieces: z.boolean(),
  auxiliaryBoards: z.boolean(),
  expansionBotAutomation: z.boolean(),
});

export const possibleFuturesConfigWireSchema = z.object({
  primaryScenario: z.enum([
    'NONE',
    'PF1_LONG_LIVE_THE_DUKE',
    'PF2_MASTER_OF_ASSASSINS',
    'PF3_JUDGE_OF_THE_CHANGE',
    'PF4_BARON_IS_DEAD',
  ]),
  includeDuncan: z.boolean(),
  includeYueh: z.boolean(),
  includeIrulan: z.boolean(),
  oldManOfTheDesert: z.boolean(),
});

export const stretchGoalsSessionWireSchema = z.object({
  oldMan: z.object({
    activeSector: z
      .enum(['OUTER_NW', 'OUTER_NE', 'OUTER_SE', 'OUTER_SW'])
      .nullable(),
    storedSandworms: z.number().int().min(0),
  }),
  iakinNefudInPlay: z.boolean(),
  ladyFenringInPlay: z.boolean(),
  drYuehLoyalty: z.enum(['ATREIDES', 'HARKONNEN']),
});

export const smugglersSessionWireSchema = z.object({
  status: z.enum(['NEUTRAL', 'ALLIED', 'DEFEATED']),
  stabanTuekStep: z.number().int().min(1).max(7),
  smugglerRegularsOnBoard: z.number().int().min(0).max(12),
  availableSmugglerHarvesters: z.number().int().min(0).max(3),
  availableSmugglerOrnithopters: z.number().int().min(0).max(3),
  droneOrnithoptersPlayed: z.number().int().min(0).max(3),
  smugglerBaseAreaId: z.string().nullable(),
  smugglerDieFace: actionDieFaceWireSchema.nullable(),
  smugglerDieUsed: z.boolean(),
});

export const desertWarSessionWireSchema = z.object({
  harkonnenTokensTotal: z.number().int().min(0).max(4),
  harkonnenTokensSpent: z.number().int().min(0).max(4),
  removedFremenCamps: z.array(fremenCampSymbolWireSchema),
  sandridersCardSpent: z.boolean(),
  escortInLegionAreaId: z.string().nullable(),
});

export const spacingGuildStaysInPlayWireSchema = z.enum([
  'HARKONNEN_SWORDMASTERS',
  'HARKONNEN_CRUSHERS',
  'HARKONNEN_TROOP_CARRIERS',
  'ATREIDES_SWORDMASTERS',
  'ATREIDES_CRUSHERS',
  'ATREIDES_TROOP_CARRIERS',
  'SPACING_GUILD_BRIBES',
  'CHOAM_BRIBES',
  'LANDSRAAD_BRIBES',
]);

export const heighlinerBoardWireSchema = z.object({
  step: z.number().int().min(0).max(4),
  frigates: z.number().int().min(0).max(3),
  housesMajorTroops: z.number().int().min(0).max(12),
});

export const spacingGuildSessionWireSchema = z.object({
  harkonnenHeighliner: heighlinerBoardWireSchema,
  atreidesHeighliner: heighlinerBoardWireSchema,
  staysInPlay: z.array(spacingGuildStaysInPlayWireSchema),
  pendingAtreidesLanding: z.boolean(),
});

export const gameSessionWireSchema = z.object({
  schemaVersion: z.union([
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
    z.literal(8),
    z.literal(9),
    z.literal(10),
    z.literal(11),
    z.literal(12),
    z.literal(13),
    z.literal(14),
    z.literal(15),
    z.literal(16),
    z.literal(17),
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
  botDecks: botPlanningDecksWireSchema.optional(),
  activeMentat: mentatResolutionWireSchema.nullable().optional(),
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
  brainPlan: brainPlanWireSchema.nullable().optional(),
  atreides: atreidesStateWireSchema.optional(),
  stretchGoals: stretchGoalsSessionWireSchema.optional(),
  smugglers: smugglersSessionWireSchema.optional(),
  desertWar: desertWarSessionWireSchema.optional(),
  spacingGuild: spacingGuildSessionWireSchema.optional(),
  matchLog: z.array(matchLogEntryWireSchema).optional(),
  board: boardStateWireSchema.optional(),
  config: z.object({
    combatEndRule: z.enum(['OFFICIAL_HALF', 'FLOWCHART_STRICT']),
    soundEnabled: z.boolean().optional(),
    botBrain: botBrainWireSchema.optional(),
    botDeckMode: z.enum(['DIGITAL', 'PHYSICAL']).optional(),
    gameMode: z.enum(['CORE_PURE', 'SOLO_EXPANDED']).optional(),
    expansionAutomationMode: z.enum(['AUTO', 'ASSISTED']).optional(),
    appControls: appControlsWireSchema.optional(),
    expansions: expansionsConfigWireSchema.optional(),
    possibleFutures: possibleFuturesConfigWireSchema.optional(),
  }),
});

export type GameSessionWire = z.infer<typeof gameSessionWireSchema>;
