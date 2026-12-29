import type { BoardState, FremenCampSymbol } from './board';

export type RoundPhase =
  | 'ROUND_START'
  | 'VEHICLE_PLACEMENT_HARVESTERS'
  | 'VEHICLE_PLACEMENT_AIR'
  | 'ACTION_RESOLUTION'
  | 'DESERT_HAZARDS'
  | 'SPICE_HARVESTING'
  | 'ROUND_END';

export const ROUND_PHASE_ORDER: readonly RoundPhase[] = [
  'ROUND_START',
  'VEHICLE_PLACEMENT_HARVESTERS',
  'VEHICLE_PLACEMENT_AIR',
  'ACTION_RESOLUTION',
  'DESERT_HAZARDS',
  'SPICE_HARVESTING',
  'ROUND_END',
] as const;

export type ActionDieFace =
  | 'STRATEGY'
  | 'LEADERSHIP'
  | 'DEPLOYMENT'
  | 'MENTAT'
  | 'HOUSE';

export const HARKONNEN_ACTION_DIE_FACES: readonly ActionDieFace[] = [
  'STRATEGY',
  'STRATEGY',
  'LEADERSHIP',
  'DEPLOYMENT',
  'MENTAT',
  'HOUSE',
] as const;

export const ALL_ACTION_DIE_FACES: readonly ActionDieFace[] = [
  'LEADERSHIP',
  'STRATEGY',
  'DEPLOYMENT',
  'MENTAT',
  'HOUSE',
] as const;

export const TOTAL_HARKONNEN_DICE = 8;
export const MAX_SPENT_DICE_PER_FACE = 3;

export type ImperiumFaction = 'CHOAM' | 'SPACING_GUILD' | 'LANDSRAAD';

export const IMPERIUM_FACTIONS: readonly ImperiumFaction[] = [
  'CHOAM',
  'SPACING_GUILD',
  'LANDSRAAD',
] as const;

/**
 * Passos da trilha The Spice Must Flow:
 * 4 = Topo (0 dados travados) ... 0 = Fundo (4 dados travados / Imperium Ban permanente)
 */
export type ImperiumStep = 0 | 1 | 2 | 3 | 4;

export interface ImperiumTrackLevels {
  readonly CHOAM: ImperiumStep;
  readonly SPACING_GUILD: ImperiumStep;
  readonly LANDSRAAD: ImperiumStep;
}

export interface TsmfRowSpec {
  readonly step: ImperiumStep;
  readonly lockedDice: number;
  readonly availableDice: number;
  readonly harvesters: number;
  readonly ornithopters: number;
  readonly carryalls: number;
}

export const TSMF_ROWS: readonly TsmfRowSpec[] = [
  { step: 4, lockedDice: 0, availableDice: 8, harvesters: 3, ornithopters: 2, carryalls: 0 },
  { step: 3, lockedDice: 1, availableDice: 7, harvesters: 4, ornithopters: 2, carryalls: 1 },
  { step: 2, lockedDice: 2, availableDice: 6, harvesters: 5, ornithopters: 2, carryalls: 1 },
  { step: 1, lockedDice: 3, availableDice: 5, harvesters: 5, ornithopters: 2, carryalls: 2 },
  { step: 0, lockedDice: 4, availableDice: 4, harvesters: 6, ornithopters: 2, carryalls: 2 },
] as const;

export type SectorId =
  | 'OUTER_NW'
  | 'OUTER_NE'
  | 'OUTER_SE'
  | 'OUTER_SW'
  | 'CENTRAL';

export type SietchId =
  | 'ROCK_OUTCROPPINGS'
  | 'BIGHT_OF_THE_CLIFF'
  | 'SIHAYA_RIDGE'
  | 'GARA_KULON'
  | 'TASMIN_SINK'
  | 'HOBARS_GAP'
  | 'HABBANYA_RIDGE'
  | 'WIND_GAP';

export interface TacticalCard {
  readonly id: string;
  readonly harvestingSector: SectorId;
  readonly targetSietch: SietchId;
  readonly targetSietchSector: SectorId;
}

export const CANONICAL_TACTICAL_DECK: readonly TacticalCard[] = [
  {
    id: 'tc-nw-1',
    harvestingSector: 'OUTER_NW',
    targetSietch: 'ROCK_OUTCROPPINGS',
    targetSietchSector: 'OUTER_NW',
  },
  {
    id: 'tc-nw-2',
    harvestingSector: 'OUTER_NW',
    targetSietch: 'BIGHT_OF_THE_CLIFF',
    targetSietchSector: 'OUTER_NW',
  },
  {
    id: 'tc-ne-1',
    harvestingSector: 'OUTER_NE',
    targetSietch: 'SIHAYA_RIDGE',
    targetSietchSector: 'OUTER_NE',
  },
  {
    id: 'tc-ne-2',
    harvestingSector: 'OUTER_NE',
    targetSietch: 'GARA_KULON',
    targetSietchSector: 'OUTER_NE',
  },
  {
    id: 'tc-se-1',
    harvestingSector: 'OUTER_SE',
    targetSietch: 'TASMIN_SINK',
    targetSietchSector: 'OUTER_SE',
  },
  {
    id: 'tc-se-2',
    harvestingSector: 'CENTRAL',
    targetSietch: 'HOBARS_GAP',
    targetSietchSector: 'OUTER_SE',
  },
  {
    id: 'tc-sw-1',
    harvestingSector: 'OUTER_SW',
    targetSietch: 'HABBANYA_RIDGE',
    targetSietchSector: 'OUTER_SW',
  },
  {
    id: 'tc-central-1',
    harvestingSector: 'CENTRAL',
    targetSietch: 'WIND_GAP',
    targetSietchSector: 'CENTRAL',
  },
] as const;

export type HarkonnenNamedLeader =
  | 'BEAST_RABBAN'
  | 'FEYD_RAUTHA'
  | 'BARON_HARKONNEN'
  | 'THUFIR_HAWAT'
  | 'CAPTAIN_ARAMSHAM'
  | 'GAIUS_HELEN_MOHIAM'
  | 'EMPEROR_SHADDAM_IV';

export const HARKONNEN_NAMED_LEADERS: readonly HarkonnenNamedLeader[] = [
  'BEAST_RABBAN',
  'FEYD_RAUTHA',
  'BARON_HARKONNEN',
  'THUFIR_HAWAT',
  'CAPTAIN_ARAMSHAM',
  'GAIUS_HELEN_MOHIAM',
  'EMPEROR_SHADDAM_IV',
] as const;

export type AtreidesNamedLeader =
  | 'PAUL_ATREIDES'
  | 'LADY_JESSICA'
  | 'GURNEY_HALLECK'
  | 'REVEREND_MOTHER_JESSICA'
  | 'ALIA'
  | 'STILGAR'
  | 'CHANI'
  | 'PAUL_MUADDIB';

export const ATREIDES_NAMED_LEADERS: readonly AtreidesNamedLeader[] = [
  'PAUL_ATREIDES',
  'LADY_JESSICA',
  'GURNEY_HALLECK',
  'REVEREND_MOTHER_JESSICA',
  'ALIA',
  'STILGAR',
  'CHANI',
  'PAUL_MUADDIB',
] as const;

export interface CombatStrip {
  readonly hits: number;
  readonly shields: number;
}

export type BotLeaderAvailability =
  | 'READY'
  | 'SPENT'
  | 'IN_TANK'
  | 'NOT_YET_IN_PLAY'
  | 'REMOVED';

export interface BotLeaderSpec {
  readonly id: HarkonnenNamedLeader;
  readonly name: string;
  readonly faction: PlanningDeckSide;
  readonly slot: ActionDieFace;
  readonly entrySummaryPt: string;
  readonly entrySupremacyStep?: number;
  readonly replacesLeader?: HarkonnenNamedLeader;
  readonly specialActionEn: string;
  readonly specialActionPt: string;
  readonly soloNotePt: string;
  readonly combatStrip: CombatStrip;
}

export interface AtreidesLeaderSpec {
  readonly id: AtreidesNamedLeader;
  readonly name: string;
  readonly faction: 'ATREIDES' | 'FREMEN';
  readonly entrySummaryPt: string;
  readonly combatStrip: CombatStrip;
}

export interface ImperiumBanSpec {
  readonly faction: ImperiumFaction;
  readonly cardNameEn: string;
  readonly officialTextEn: string;
  readonly soloEffectPt: string;
  readonly mechanicalNotePt: string;
}

export type BotCardTag =
  | 'DEPLOY'
  | 'MOVE'
  | 'ATTACK'
  | 'SURPRISE'
  | 'LEADER'
  | 'VEHICLES'
  | 'WORMSIGN'
  | 'DRAW'
  | 'PLAY_EXTRA'
  | 'BG_TOKEN'
  | 'SPECIAL';

export interface BotPlanningCardSpec {
  readonly id: string;
  readonly deck: PlanningDeckSide;
  readonly nameEn: string;
  readonly copies: number;
  readonly printedTextEn: string;
  readonly summaryPt: string;
  readonly soloStepsPt: readonly string[];
  readonly tags: readonly BotCardTag[];
  readonly chainsExtraCard?: boolean;
  readonly grantsBgToken?: boolean;
  readonly entersLeader?: HarkonnenNamedLeader;
}

/**
 * Regeneration Tank com 4 espaços (índice 0 = START HERE, 1 = 3>, 2 = 2>, 3 = 1>).
 */
export type RegenerationTankSlots = readonly [
  HarkonnenNamedLeader | null,
  HarkonnenNamedLeader | null,
  HarkonnenNamedLeader | null,
  HarkonnenNamedLeader | null,
];

export interface LegionComposition {
  readonly regularUnits: number;
  readonly eliteUnits: number;
  readonly specialEliteUnits: number; // Sardaukar or Fedaykin
  readonly genericLeaders: number; // Bashar or Naib
  readonly namedLeaders: number;
  readonly deploymentTokens: number;
}

export interface CombatPowerResult {
  readonly basePower: number;
  readonly tieBreakerPower: number;
}

export interface CasualtyAllocationResult {
  readonly remainingLegion: LegionComposition;
  readonly hitsApplied: number;
  readonly hitsUnapplied: number;
  readonly eliminated: boolean;
  readonly steps: readonly string[];
}

export interface SpiceHarvestPlan {
  readonly totalSpiceAvailable: number;
  readonly spentToMaintain: number;
  readonly spentToRaise: number;
  readonly spentForSupremacy: number;
  readonly supremacyGained: number;
  readonly newLevels: ImperiumTrackLevels;
  readonly droppedFactions: readonly ImperiumFaction[];
  readonly activeBans: readonly ImperiumFaction[];
  readonly newSpiceReserve: 0 | 1;
  readonly summarySteps: readonly string[];
}

export type PrescienceId =
  | 'fremen_call_mahdi'
  | 'paul_drinks_water'
  | 'tahaddi_challenge'
  | 'stunted_worms'
  | 'ya_hya_chouhada'
  | 'mudir_sandride'
  | 'lisan_al_gaib'
  | 'jessica_trains_paul'
  | 'young_men_razzia'
  | 'hidden_wind_traps'
  | 'desert_war'
  | 'families_flee'
  | 'dew_collectors'
  | 'bloody_swords'
  | 'water_discipline'
  | 'new_sayyadina';

export type PresciencePhase = 'ACTION_RESOLUTION' | 'ROUND_END';
export type PrescienceKind = 'BOARD' | 'SPEND' | 'EVENT' | 'REVEAL' | 'REMOVE';

export interface PrescienceTriple {
  readonly kwisatzHaderach: number;
  readonly sandDwellers: number;
  readonly jihad: number;
}

export interface PrescienceCardSpec {
  readonly id: PrescienceId;
  readonly titleEn: string;
  readonly phase: PresciencePhase;
  readonly kind: PrescienceKind;
  readonly advance: PrescienceTriple;
  readonly textEn: string;
  readonly summaryPt: string;
}

export type PrescienceEvalStatus = 'MET' | 'UNMET' | 'WATCH' | 'LIMIT_REACHED';

export interface PrescienceEvaluation {
  readonly status: PrescienceEvalStatus;
  readonly reasonPt: string;
  readonly matchingAreaIds: readonly string[];
}

export interface AtreidesState {
  readonly prescience: PrescienceTriple;
  readonly secretObjective: PrescienceTriple;
  readonly revealedPrescience: readonly PrescienceId[];
  readonly claimedPrescienceThisRound: readonly PrescienceId[];
  readonly bgTokensHeld: number;
  readonly bgTokensReserve: number;
  readonly bgTokenSlotted: boolean;
  readonly atreidesDiceUsed: number;
  readonly awardedBgMilestones: readonly (4 | 7)[];
  /** FAQ 3.1: Carta de Prescience com Eyes of Ibad anexado libera 4ª vaga simultânea */
  readonly eyesOfIbadActive: boolean;
}

export type PlanningDeckSide = 'HARKONNEN' | 'CORRINO';

export type BotBrainId = 'MAHDI' | 'RECRUIT' | 'BASHAR' | 'BARON' | 'MENTAT';

export interface BotBrainProfile {
  readonly id: BotBrainId;
  readonly namePt: string;
  readonly taglinePt: string;
  readonly descriptionPt: string;
  readonly temperature: number;
  readonly threatWeight: number;
  readonly attackCaution: number;
  readonly useOrnithopter: boolean;
  readonly planWeight: number;
  readonly planHorizon: number;
  readonly lookahead: boolean;
}

export interface BrainPlan {
  readonly brain: Exclude<BotBrainId, 'MAHDI'>;
  readonly kind: 'PUSH_SIETCH' | 'DEFEND_SETTLEMENT';
  readonly targetAreaId: string;
  readonly createdAtRound: number;
}

export type MatchLogCategory =
  | 'ROUND'
  | 'BOT_DIE'
  | 'BOT_CARD'
  | 'MAP'
  | 'COMBAT'
  | 'ATREIDES'
  | 'SPICE';

export interface MatchLogEntry {
  readonly id: string;
  readonly round: number;
  readonly phase: RoundPhase;
  readonly category: MatchLogCategory;
  readonly text: string;
}

export interface MentatCombatTrigger {
  readonly attackerAreaId: string;
  readonly attackerAreaName: string;
  readonly defenderAreaId: string;
  readonly defenderAreaName: string;
  readonly isSurpriseAttack: boolean;
  readonly noSietchContinueHit?: boolean | undefined;
  readonly labelPt: string;
}

export interface CardExecutionPreview {
  readonly cardId: string;
  readonly canAutoApply: boolean;
  readonly summaryPt: string;
  readonly appliedStepsPt: readonly string[];
  readonly manualFollowUpPt: readonly string[];
  readonly combatTrigger?: MentatCombatTrigger | undefined;
  readonly proposedSession: GameSession;
}

export type SessionUnlockSeverity =
  | 'HARKONNEN'
  | 'ATREIDES'
  | 'WARNING'
  | 'VICTORY';

export interface SessionUnlockAlert {
  readonly id: string;
  readonly severity: SessionUnlockSeverity;
  readonly titlePt: string;
  readonly detailPt: string;
  readonly faq31?: boolean;
  readonly actionKind?: 'TRIM_CHOAM_STACKING';
}

export interface StackingViolation {
  readonly areaId: string;
  readonly areaName: string;
  readonly currentUnits: number;
  readonly limit: number;
  readonly excessUnits: number;
}

export type BotDeckMode = 'DIGITAL' | 'PHYSICAL';

export interface BotPlanningDecksState {
  /** Baralho House Harkonnen face-down (18 cartas físicas) */
  readonly harkonnenDeck: readonly string[];
  /** Baralho Corrino Ally face-down (18 cartas físicas) */
  readonly corrinoDeck: readonly string[];
  /** Pilha real de Reinforcements Deck do Bot (face-down) */
  readonly reinforcementsDeck: readonly string[];
  /** Pilha de descarte House Harkonnen (último elemento = topo) */
  readonly harkonnenDiscard: readonly string[];
  /** Pilha de descarte Corrino Ally (último elemento = topo) */
  readonly corrinoDiscard: readonly string[];
}

export type MentatCardStatus =
  | 'PENDING'
  | 'APPLIED'
  | 'SENT_TO_REINFORCEMENTS'
  | 'SET_ASIDE_HAWAT';

export interface MentatDrawnCardItem {
  readonly instanceId: string;
  readonly cardId: string;
  readonly deck: PlanningDeckSide;
  readonly status: MentatCardStatus;
  readonly chainedFrom?: string;
  readonly appliedStepsPt?: readonly string[];
  readonly manualFollowUpPt?: readonly string[];
  readonly combatTrigger?: MentatCombatTrigger;
}

export type MentatResolutionMode =
  | 'REGULAR'
  | 'THUFIR_HAWAT'
  | 'GAIUS_HELEN_MOHIAM';

export interface MentatResolutionState {
  readonly mode: MentatResolutionMode;
  readonly modeLabelPt: string;
  readonly queue: readonly MentatDrawnCardItem[];
}

export type ExpansionKey =
  | 'stretchGoals'
  | 'smugglers'
  | 'desertWar'
  | 'spacingGuild';

export interface ExpansionsConfig {
  readonly stretchGoals: boolean;
  readonly smugglers: boolean;
  readonly desertWar: boolean;
  readonly spacingGuild: boolean;
}

export interface ExpansionModuleSpec {
  readonly key: ExpansionKey;
  readonly namePt: string;
  readonly officialSoloStatusPt: string;
  readonly summaryPt: string;
  readonly setupStepsPt: readonly string[];
}

export type GameModeId = 'CORE_PURE' | 'SOLO_EXPANDED';

export type ExpansionAutomationMode = 'AUTO' | 'ASSISTED';

export type AppControlPresetId = 'FULL_APP' | 'BOT_AND_TRACKERS' | 'CUSTOM';

export interface AppControlsConfig {
  /** Baralhos do Bot gerenciados digitalmente no app (vs físicos na mesa) */
  readonly botDecks: boolean;
  /** Peças das expansões controladas no Mapa SVG do app (vs apenas na mesa física) */
  readonly expansionMapPieces: boolean;
  /** Tabuleiros auxiliares digitais (Smugglers Board/Die, Heighliners, Desert War Tokens) */
  readonly auxiliaryBoards: boolean;
  /** Bot calcula e aplica decisões das expansões automaticamente (vs lembrete guiado) */
  readonly expansionBotAutomation: boolean;
}

export type PossibleFuturesPrimaryScenario =
  | 'NONE'
  | 'PF1_LONG_LIVE_THE_DUKE'
  | 'PF2_MASTER_OF_ASSASSINS'
  | 'PF3_JUDGE_OF_THE_CHANGE'
  | 'PF4_BARON_IS_DEAD';

export interface PossibleFuturesConfig {
  readonly primaryScenario: PossibleFuturesPrimaryScenario;
  /** #5 The Swordmaster of Ginaz (Duncan Idaho) — combinável com qualquer cenário */
  readonly includeDuncan: boolean;
  /** #6 The Redemption of Dr. Yueh — combinável com qualquer cenário */
  readonly includeYueh: boolean;
  /** #7 The Princess Steps In (Princess Irulan substitui Mohiam) — combinável */
  readonly includeIrulan: boolean;
  /** Regra opcional: Old Man of the Desert (verme colossal de Setor inteiro) */
  readonly oldManOfTheDesert: boolean;
}

export type OuterSectorId = 'OUTER_NW' | 'OUTER_NE' | 'OUTER_SE' | 'OUTER_SW';

export interface OldManOfTheDesertState {
  readonly activeSector: OuterSectorId | null;
  readonly storedSandworms: number;
}

export interface StretchGoalsSessionState {
  readonly oldMan: OldManOfTheDesertState;
  readonly iakinNefudInPlay: boolean;
  readonly ladyFenringInPlay: boolean;
  readonly drYuehLoyalty: 'ATREIDES' | 'HARKONNEN';
}

export type SmugglersStatus = 'NEUTRAL' | 'ALLIED' | 'DEFEATED';

export interface SmugglersSessionState {
  readonly status: SmugglersStatus;
  /** Passo atual de Staban Tuek na trilha de Prescience (inicia em 7; desce ao capturar Harvester ou jogar Drone Ornithopters) */
  readonly stabanTuekStep: number;
  /** Unidades Smuggler acumuladas no Smugglers Board (inicia em 1; +1 na Fase 0 enquanto neutros) */
  readonly smugglerRegularsOnBoard: number;
  /** Pool de Smuggler Harvesters ainda disponíveis para Harkonnen (inicia em 3; -1 permanente por captura Atreides) */
  readonly availableSmugglerHarvesters: number;
  /** Pool de Smuggler Ornithopters desbloqueados por Drone Ornithopters (0..3) */
  readonly availableSmugglerOrnithopters: number;
  /** Quantidade de cartas Drone Ornithopters jogadas (0..3) */
  readonly droneOrnithoptersPlayed: number;
  /** ID da área de Deserto nos 4 setores inferiores contendo a Smugglers Base (Rank 3) quando aliados */
  readonly smugglerBaseAreaId: string | null;
  /** Resultado rolado no Smuggler Action Die neste round (apenas quando aliados) */
  readonly smugglerDieFace: ActionDieFace | null;
  readonly smugglerDieUsed: boolean;
}

export const DEFAULT_SMUGGLERS_STATE: SmugglersSessionState = {
  status: 'NEUTRAL',
  stabanTuekStep: 7,
  smugglerRegularsOnBoard: 1,
  availableSmugglerHarvesters: 3,
  availableSmugglerOrnithopters: 0,
  droneOrnithoptersPlayed: 0,
  smugglerBaseAreaId: null,
  smugglerDieFace: null,
  smugglerDieUsed: false,
};

export interface DesertWarSessionState {
  /** Desert War tokens colocados nos slots vazios do TSMF na Fase 1 (0..4) */
  readonly harkonnenTokensTotal: number;
  readonly harkonnenTokensSpent: number;
  /** Fremen Camps removidos permanentemente do jogo para +1 Prescience após destruir Harvester com Rocket Launcher */
  readonly removedFremenCamps: readonly FremenCampSymbol[];
  /** Carta de Líder Sandriders (caixa Desert Power) gasta neste round */
  readonly sandridersCardSpent: boolean;
  /** Área onde o Escort Ornithopter se juntou a uma Legião Harkonnen como Generic Leader de 2 hits */
  readonly escortInLegionAreaId: string | null;
}

export const DEFAULT_DESERT_WAR_STATE: DesertWarSessionState = {
  harkonnenTokensTotal: 4,
  harkonnenTokensSpent: 0,
  removedFremenCamps: [],
  sandridersCardSpent: false,
  escortInLegionAreaId: null,
};

export type SpacingGuildStaysInPlayKey =
  | 'HARKONNEN_SWORDMASTERS'
  | 'HARKONNEN_CRUSHERS'
  | 'HARKONNEN_TROOP_CARRIERS'
  | 'ATREIDES_SWORDMASTERS'
  | 'ATREIDES_CRUSHERS'
  | 'ATREIDES_TROOP_CARRIERS'
  | 'SPACING_GUILD_BRIBES'
  | 'CHOAM_BRIBES'
  | 'LANDSRAAD_BRIBES';

export interface HeighlinerBoardState {
  /** Posição no Space Board (0 = Starting space, 1..3 = em trânsito, 4 = Arrakis → Landing Phase) */
  readonly step: number;
  /** Space Frigates carregadas no Heighliner (0..3) */
  readonly frigates: number;
  /** Houses Major Troops carregadas no Heighliner (Setup inicia com 2 por facção!) */
  readonly housesMajorTroops: number;
}

export interface SpacingGuildSessionState {
  readonly harkonnenHeighliner: HeighlinerBoardState;
  readonly atreidesHeighliner: HeighlinerBoardState;
  readonly staysInPlay: readonly SpacingGuildStaysInPlayKey[];
  readonly pendingAtreidesLanding: boolean;
}

export const DEFAULT_SPACING_GUILD_STATE: SpacingGuildSessionState = {
  harkonnenHeighliner: { step: 0, frigates: 0, housesMajorTroops: 2 },
  atreidesHeighliner: { step: 0, frigates: 0, housesMajorTroops: 2 },
  staysInPlay: [],
  pendingAtreidesLanding: false,
};

export const DEFAULT_APP_CONTROLS: AppControlsConfig = {
  botDecks: true,
  expansionMapPieces: true,
  auxiliaryBoards: true,
  expansionBotAutomation: true,
};

export const DEFAULT_POSSIBLE_FUTURES_CONFIG: PossibleFuturesConfig = {
  primaryScenario: 'NONE',
  includeDuncan: false,
  includeYueh: false,
  includeIrulan: false,
  oldManOfTheDesert: false,
};

export const DEFAULT_STRETCH_GOALS_STATE: StretchGoalsSessionState = {
  oldMan: {
    activeSector: null,
    storedSandworms: 0,
  },
  iakinNefudInPlay: false,
  ladyFenringInPlay: false,
  drYuehLoyalty: 'ATREIDES',
};

export interface GameConfig {
  readonly combatEndRule: 'OFFICIAL_HALF' | 'FLOWCHART_STRICT';
  readonly soundEnabled: boolean;
  readonly botBrain: BotBrainId;
  readonly botDeckMode: BotDeckMode;
  readonly gameMode: GameModeId;
  readonly expansionAutomationMode: ExpansionAutomationMode;
  readonly appControls: AppControlsConfig;
  readonly expansions: ExpansionsConfig;
  readonly possibleFutures: PossibleFuturesConfig;
}

export interface GameSession {
  readonly id: string;
  readonly round: number;
  readonly phase: RoundPhase;
  readonly supremacy: number;
  readonly spiceReserve: 0 | 1;
  readonly imperiumLevels: ImperiumTrackLevels;
  readonly activeBans: readonly ImperiumFaction[];
  readonly unlockedBonusDice: number; // Destravados via Bene Gesserit Token no round atual
  readonly spentDice: readonly ActionDieFace[];
  readonly lastRolledDie: ActionDieFace | null;
  readonly lastRollRerolls: number;
  readonly regenerationTank: RegenerationTankSlots;
  readonly recentlyExitedLeaders: readonly HarkonnenNamedLeader[];
  readonly reinforcementsDeckCount: number;
  readonly lastDiscardDeck: PlanningDeckSide | null;
  readonly botDecks: BotPlanningDecksState;
  readonly activeMentat: MentatResolutionState | null;
  readonly tacticalDeck: readonly TacticalCard[];
  readonly tacticalDiscard: readonly TacticalCard[];
  readonly harvestingSectorCard: TacticalCard | null;
  readonly targetSietchCard: TacticalCard | null;
  readonly destroyedSietches: readonly SietchId[];
  readonly hawatSchemingSetAside: boolean;
  readonly hawatSchemingCount: number;
  readonly spentLeaderCards: readonly HarkonnenNamedLeader[];
  readonly emperorShaddamInPlay: boolean;
  readonly feydEnteredEarly: boolean;
  readonly brainPlan: BrainPlan | null;
  readonly atreides: AtreidesState;
  readonly stretchGoals: StretchGoalsSessionState;
  readonly smugglers: SmugglersSessionState;
  readonly desertWar: DesertWarSessionState;
  readonly spacingGuild: SpacingGuildSessionState;
  readonly matchLog: readonly MatchLogEntry[];
  readonly board: BoardState;
  readonly config: GameConfig;
}

export type WizardFlowId =
  | '1A_HARVESTERS'
  | '1B_AIR_VEHICLES'
  | 'A_LEADERSHIP_STRATEGY'
  | 'B_DEPLOYMENT'
  | 'C_MENTAT'
  | 'D_HOUSE'
  | 'E_COMBAT';

export interface WizardOption {
  readonly label: string;
  readonly nextNodeId: string;
  readonly tone?: 'primary' | 'secondary' | 'danger';
}

export interface WizardNode {
  readonly id: string;
  readonly flowId: WizardFlowId;
  readonly badge: string;
  readonly title: string;
  readonly body: string;
  readonly bullets?: readonly string[];
  readonly reminder?: string;
  readonly options?: readonly WizardOption[];
  readonly isTerminal?: boolean;
}
