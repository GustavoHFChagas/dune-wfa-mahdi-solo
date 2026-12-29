import {
  sessionModelToWire,
  trySessionWireToModel,
} from '../adapters/game_adapter';
import {
  tryParseBoardVisionSamples,
  tryParseCardOcrScan,
  tryParseDieScan,
} from '../adapters/vision_adapter';
import type { RngPort } from '../diplomat/rng_out';
import {
  createNoopSoundPort,
  type SoundCue,
  type SoundPort,
} from '../diplomat/sound_out';
import type { StoragePort } from '../diplomat/storage_out';
import {
  createNoopWakeLock,
  type WakeLockPort,
} from '../diplomat/wake_lock_out';
import {
  ARRAKIS_AIR_ZONES,
  ARRAKIS_AREAS,
  FAMILY_ATOMICS_OPTIONS,
  createInitialBoardState,
  getEffectiveImpassableBorders,
  getFamilyAtomicsOptionSpec,
} from '../logic/arrakis_map';
import {
  canDetonateFamilyAtomics,
  detonateFamilyAtomics,
  inspectFamilyAtomicsDisplacement,
  isFamilyAtomicsUnlocked,
  type FamilyAtomicsDisplacementInfo,
} from '../logic/family_atomics';
import {
  PRESCIENCE_CARDS,
  addRevealedPrescienceCard,
  adjustAtreidesDiceUsed,
  adjustPrescienceMarker,
  applyAtreidesSupremacyMilestones,
  canUseDesertPower,
  claimPrescienceCard,
  evaluatePrescienceRequirement,
  getAtreidesDicePool,
  getAtreidesRemainingDice,
  getMaxPrescienceRow,
  hasAtreidesSecretObjectiveVictory,
  removeRevealedPrescienceCard,
  setSecretObjectiveGoal,
  slotAtreidesBgToken,
  toggleEyesOfIbad,
} from '../logic/atreides_prescience';
import {
  addVoluntaryRevealReinforcement,
  adjustReinforcementsDeckSession,
  createInitialBotDecks,
  previewNextMentatMode,
  resolveAllPendingMentatCards,
  resolveMentatQueueCard,
  startAndAutoResolveMentat,
  startAutomatedMentat,
  type MentatCardResolutionAction,
} from '../logic/bot_planning_decks';
import { previewBotCardExecution } from '../logic/bot_card_executor';
import {
  getBotCardById,
  getCardDynamicSoloAlerts,
  searchBotCards,
} from '../logic/bot_cards_catalog';
import {
  BOT_BRAIN_PROFILES,
  decideActionWithBrain,
  ensureBrainPlan,
  getBotBrainProfile,
} from '../logic/harkonnen_brains';
import {
  ATREIDES_LEADER_SPECS,
  BOT_LEADER_SPECS,
  calculateSpecialCombatConversion,
  getBotLeaderAvailability,
  getReadyBotLeadersForDie,
} from '../logic/bot_leaders';
import {
  planAirVehiclesPlacement,
  planHarvestersPlacement,
} from '../logic/bot_vehicles';
import {
  findHarkonnenStackingViolations,
  getHarkonnenStackingLimit,
  getImperiumBanSpec,
  trimHarkonnenStackingViolations,
} from '../logic/imperium_bans';
import {
  appendUnlockAlertsToMatchLog,
  detectSessionUnlockTriggers,
} from '../logic/leader_triggers';
import { appendMatchLog } from '../logic/match_log';
import {
  allocateHarkonnenCasualties,
  calculateAtreidesCombatDice,
  calculateReinforcementDiscard,
  shouldHarkonnenContinueAttack,
  type AtreidesCombatDicePlan,
  type ContinueAttackDecision,
  type ReinforcementDicePlan,
} from '../logic/combat_criteria';
import { calculateCombatPower } from '../logic/combat_power';
import {
  applyCombatOutcomeToSession,
  buildCombatContextFromDecision,
  buildCombatContextFromMentatTrigger,
  buildManualAtreidesCombatContext,
} from '../logic/combat_sync';
import {
  applyCoriolisStormToSession,
  assessCoriolisArea,
  listAllHarkonnenCoriolisTargets,
  listCoriolisVulnerableAreas,
  previewCoriolisStormImpact,
  rollCoriolisCombatDice,
} from '../logic/coriolis_storm';
import {
  applyRocketLauncherAttackToSession,
  augmentAirDecisionWithDesertWar,
  countDesertTroopersOnBoard,
  deployRocketLaunchersAtCamp,
  getRemainingDesertWarTokens,
  listAvailableFremenCampSymbols,
  listEligibleFremenCampAreas,
  placeFremenCamp,
  rollRocketLauncherAttack,
  spendBotDesertWarToken,
  suggestBotDesertWarAction,
  toggleSandridersCardSpent,
  type BotDesertWarSuggestion,
  type RocketLauncherAttackResult,
} from '../logic/expansions/desert_war';
import {
  SMUGGLER_DIE_ACTION_SPECS,
  allySmugglersWithAtreides,
  augmentAirDecisionWithSmugglers,
  augmentHarvestersDecisionWithSmugglers,
  captureSmugglerHarvester,
  countSmugglerHarvestersOnBoard,
  defeatSmugglersFaction,
  deploySmugglersAtBase,
  isSmugglersAllianceReady,
  listEligibleSmugglerBaseAreas,
  playDroneOrnithoptersCard,
  rollSmugglerActionDie,
  toggleSmugglerDieUsed,
  type SmugglerDieActionSpec,
} from '../logic/expansions/smugglers';
import {
  SPACING_GUILD_STAYS_IN_PLAY_CATALOG,
  applyAtreidesAerialBombardment,
  applyImperiumAction,
  getAerialBombardmentDiceCount,
  getSuperiorTransportRange,
  listEligibleLandingAreas,
  placeGuildNavigator,
  resolveAtreidesHeighlinerLanding,
  rollAerialBombardment,
  toggleSpacingGuildStaysInPlay,
  type AerialBombardmentRollResult,
  type StaysInPlayCardMeta,
} from '../logic/expansions/spacing_guild';
import {
  POSSIBLE_FUTURES_SCENARIOS,
  applyGameModeToSession,
  buildControlsForPreset,
  canSummonOldManOfTheDesert,
  countSandwormsOnBoard,
  detectAppControlPreset,
  dismissOldManForDesertHazards,
  executeOldManAttack,
  getActivePossibleFuturesLeaders,
  moveOldManSector,
  summonOldManOfTheDesert,
  syncBotDecksForPossibleFutures,
  toggleDrYuehLoyalty,
  toggleStretchGoalLeaderInPlay,
  type PossibleFuturesLeaderSpec,
  type PossibleFuturesScenarioSpec,
} from '../logic/expansions/stretch_goals';
import {
  getAtreidesReachOptions,
  moveAtreidesLegion,
  type AtreidesReachOptions,
} from '../logic/player_map_actions';
import {
  DEFAULT_SESSION_ID,
  advancePhase,
  applyBeneGesseritGain,
  applySpiceHarvestToSession,
  createInitialGameSession,
  drawRoundStartSetup,
  finishRoundAndStartNext,
  getNextMentatDeck,
  injureNamedLeader,
  recordManualHarkonnenDie,
  rollAndRecordHarkonnenDie,
  setImperiumLevel,
  setHawatSchemingCount,
  setPhase,
  toggleDestroyedSietch,
  toggleEmperorShaddamInPlay,
  toggleFeydEnteredEarly,
  toggleImperiumBan,
  toggleSpentLeaderCard,
} from '../logic/round_engine';
import {
  EXPANSION_MODULES_CATALOG,
  buildZeroManualSetupGuide,
  type ZeroManualSetupGuide,
} from '../logic/setup_guide';
import { calculateSpiceHarvestPlan } from '../logic/spice_harvest';
import {
  countSpentByFace,
  getHarkonnenRoundDiceBudget,
  getTsmfActiveRow,
} from '../logic/tsmf_and_dice';
import { matchScannedCardText } from '../logic/vision_card_matcher';
import { matchDieFacePatch } from '../logic/vision_die_matcher';
import {
  analyzeBoardVisionSamples,
  applyApprovedVisionProposals,
  classifyPlasticRgb,
  pointInPolygon,
  solveHomography,
} from '../logic/vision_geometry';
import {
  SPECIAL_RULES_CATALOG,
  getWizardEntryNode,
  getWizardNode,
  type SpecialRuleCard,
} from '../logic/wizard_engine';
import type {
  ActiveCombatContext,
  AirVehicleType,
  AirZoneId,
  AirZoneSpec,
  AreaBoardState,
  BoardState,
  BotAutonomousDecision,
  CombatDieFace,
  CombatOutcomeInput,
  CoriolisAreaAssessment,
  CoriolisImpactPreview,
  CoriolisRollResult,
  FamilyAtomicsOptionSpec,
  FamilyAtomicsTargetId,
  FremenCampSymbol,
  MapAreaSpec,
  MapSectorId,
  TerrainType,
} from '../models/board';
import type {
  ActionDieFace,
  AppControlPresetId,
  AppControlsConfig,
  AtreidesLeaderSpec,
  BotBrainId,
  BotBrainProfile,
  BotDeckMode,
  BotLeaderAvailability,
  BotLeaderSpec,
  BotPlanningCardSpec,
  CardExecutionPreview,
  CasualtyAllocationResult,
  CombatPowerResult,
  CombatStrip,
  ExpansionAutomationMode,
  ExpansionKey,
  ExpansionModuleSpec,
  GameConfig,
  GameModeId,
  GameSession,
  HarkonnenNamedLeader,
  ImperiumBanSpec,
  ImperiumFaction,
  ImperiumStep,
  LegionComposition,
  MentatCombatTrigger,
  MentatResolutionMode,
  OuterSectorId,
  PlanningDeckSide,
  PossibleFuturesConfig,
  PrescienceCardSpec,
  PrescienceEvaluation,
  PrescienceId,
  PrescienceTriple,
  RoundPhase,
  SessionUnlockAlert,
  SietchId,
  SpacingGuildStaysInPlayKey,
  SpiceHarvestPlan,
  StackingViolation,
  TsmfRowSpec,
  WizardFlowId,
  WizardNode,
} from '../models/game';
import type {
  BoardVisionAnalysis,
  CardVisionAnalysis,
  DieVisionAnalysis,
  HomographyMatrix,
  PlasticFactionClass,
  Point2D,
  QuadCorners,
  VisionCalibrationThresholds,
} from '../models/vision';

export interface DerivedRoundStats {
  readonly activeRow: TsmfRowSpec;
  readonly lockedDice: number;
  readonly availableDice: number;
  readonly remainingDice: number;
  readonly spentByFace: Record<ActionDieFace, number>;
  readonly nextMentatDeck: PlanningDeckSide;
}

export interface GameController {
  loadOrCreateSession(): Promise<GameSession>;
  resetSession(): Promise<GameSession>;
  commitUpdate(nextSession: GameSession): Promise<GameSession>;

  // Round & Trackers
  setPhase(session: GameSession, phase: RoundPhase): Promise<GameSession>;
  advancePhase(session: GameSession): Promise<GameSession>;
  drawRoundStart(session: GameSession): Promise<GameSession>;
  finishRound(session: GameSession): Promise<GameSession>;
  adjustSupremacy(session: GameSession, delta: number): Promise<GameSession>;
  toggleSpiceReserve(session: GameSession): Promise<GameSession>;
  setImperiumLevel(
    session: GameSession,
    faction: ImperiumFaction,
    step: ImperiumStep,
  ): Promise<GameSession>;
  toggleImperiumBan(
    session: GameSession,
    faction: ImperiumFaction,
  ): Promise<GameSession>;
  toggleDestroyedSietch(
    session: GameSession,
    sietch: SietchId,
  ): Promise<GameSession>;

  // Bot Action Dice, Regen Tank, Reinforcements, Mentat
  rollHarkonnenDie(session: GameSession): Promise<GameSession>;
  recordManualDie(
    session: GameSession,
    face: ActionDieFace,
  ): Promise<{ readonly accepted: boolean; readonly session: GameSession }>;
  applyBeneGesseritToken(session: GameSession): Promise<GameSession>;
  injureLeader(
    session: GameSession,
    leader: HarkonnenNamedLeader,
  ): Promise<GameSession>;
  adjustReinforcementsDeck(
    session: GameSession,
    delta: number,
  ): Promise<GameSession>;
  addVoluntaryRevealReinforcement(
    session: GameSession,
  ): Promise<{
    readonly accepted: boolean;
    readonly reasonPt: string;
    readonly session: GameSession;
  }>;
  setBotDeckMode(session: GameSession, mode: BotDeckMode): Promise<GameSession>;
  setGameMode(session: GameSession, mode: GameModeId): Promise<GameSession>;
  setExpansionAutomationMode(
    session: GameSession,
    mode: ExpansionAutomationMode,
  ): Promise<GameSession>;
  applyAppControlPreset(
    session: GameSession,
    preset: Exclude<AppControlPresetId, 'CUSTOM'>,
  ): Promise<GameSession>;
  toggleAppControl(
    session: GameSession,
    key: keyof AppControlsConfig,
  ): Promise<GameSession>;
  detectAppControlPreset(session: GameSession): AppControlPresetId;
  toggleExpansion(
    session: GameSession,
    key: ExpansionKey,
  ): Promise<GameSession>;
  setPossibleFuturesConfig(
    session: GameSession,
    patch: Partial<PossibleFuturesConfig>,
  ): Promise<GameSession>;
  getPossibleFuturesScenarios(): readonly PossibleFuturesScenarioSpec[];
  getActivePossibleFuturesLeaders(
    session: GameSession,
  ): readonly PossibleFuturesLeaderSpec[];
  canSummonOldMan(session: GameSession): boolean;
  countSandwormsOnBoard(session: GameSession): number;
  summonOldMan(
    session: GameSession,
    sector: OuterSectorId,
  ): Promise<GameSession>;
  moveOldMan(
    session: GameSession,
    nextSector: OuterSectorId,
  ): Promise<GameSession>;
  executeOldManAttack(
    session: GameSession,
    kind: 'DESTROY_HARVESTER' | 'WILD_MAKER_ATTACK',
    targetAreaId?: string,
  ): Promise<GameSession>;
  dismissOldMan(session: GameSession): Promise<GameSession>;
  toggleDrYuehLoyalty(session: GameSession): Promise<GameSession>;
  toggleStretchGoalLeader(
    session: GameSession,
    leader: 'IAKIN_NEFUD' | 'LADY_FENRING',
  ): Promise<GameSession>;
  // Expansão The Smugglers
  isSmugglersAllianceReady(session: GameSession): boolean;
  listEligibleSmugglerBaseAreas(session: GameSession): readonly {
    readonly areaId: string;
    readonly areaName: string;
    readonly sector: string;
  }[];
  countSmugglerHarvesters(session: GameSession): number;
  getSmugglerDieSpec(face: ActionDieFace): SmugglerDieActionSpec;
  playDroneOrnithopters(session: GameSession): Promise<GameSession>;
  captureSmugglerHarvester(
    session: GameSession,
    areaId?: string,
  ): Promise<GameSession>;
  allySmugglers(
    session: GameSession,
    baseAreaId: string,
  ): Promise<GameSession>;
  rollSmugglerDie(session: GameSession): Promise<GameSession>;
  toggleSmugglerDieUsed(session: GameSession): Promise<GameSession>;
  deploySmugglersAtBase(session: GameSession): Promise<GameSession>;
  defeatSmugglers(session: GameSession): Promise<GameSession>;
  // Expansão The Desert War
  getRemainingDesertWarTokens(session: GameSession): number;
  countDesertTroopers(session: GameSession): {
    readonly suspensors: number;
    readonly rockets: number;
    readonly sandriders: number;
    readonly fremenCamps: number;
  };
  listAvailableFremenCampSymbols(session: GameSession): readonly FremenCampSymbol[];
  listEligibleFremenCampAreas(session: GameSession): readonly {
    readonly areaId: string;
    readonly areaName: string;
    readonly sector: MapSectorId;
  }[];
  placeFremenCamp(
    session: GameSession,
    areaId: string,
    symbol: FremenCampSymbol,
  ): Promise<GameSession>;
  deployRocketLaunchersAtCamp(
    session: GameSession,
    areaId: string,
    count?: number,
  ): Promise<GameSession>;
  rollRocketLauncherAttack(
    sector: MapSectorId,
    rocketCountInSector: number,
  ): RocketLauncherAttackResult;
  applyRocketLauncherAttack(
    session: GameSession,
    sector: MapSectorId,
    destroyedHarvesterAreaIds: readonly string[],
    destroyedAirZoneIds: readonly AirZoneId[],
    sacrificeCampAreaId?: string,
  ): Promise<GameSession>;
  suggestBotDesertWarAction(session: GameSession): BotDesertWarSuggestion;
  spendBotDesertWarToken(
    session: GameSession,
    autoApplyDeploy?: boolean,
  ): Promise<GameSession>;
  toggleSandridersCard(session: GameSession): Promise<GameSession>;
  // Expansão The Spacing Guild
  getSpacingGuildStaysInPlayCatalog(): readonly StaysInPlayCardMeta[];
  getAerialBombardmentDiceCount(
    session: GameSession,
    faction: 'HARKONNEN' | 'ATREIDES',
  ): 3 | 5;
  getSuperiorTransportRange(
    session: GameSession,
    faction: 'HARKONNEN' | 'ATREIDES',
  ): 3 | 4;
  listEligibleLandingAreas(
    session: GameSession,
    faction: 'HARKONNEN' | 'ATREIDES',
  ): readonly {
    readonly areaId: string;
    readonly areaName: string;
    readonly sector: string;
  }[];
  applyImperiumAction(
    session: GameSession,
    faction: 'HARKONNEN' | 'ATREIDES',
    imperium: ImperiumFaction,
  ): Promise<GameSession>;
  resolveAtreidesLanding(
    session: GameSession,
    landingAreaId: string,
  ): Promise<GameSession>;
  rollAerialBombardment(diceCount: 3 | 5): AerialBombardmentRollResult;
  applyAtreidesBombardment(
    session: GameSession,
    frigateAirZoneId: AirZoneId,
    targetAreaId: string,
    incomingHits: number,
  ): Promise<GameSession>;
  placeGuildNavigator(
    session: GameSession,
    airZoneId?: AirZoneId,
  ): Promise<GameSession>;
  toggleSpacingGuildStaysInPlay(
    session: GameSession,
    key: SpacingGuildStaysInPlayKey,
  ): Promise<GameSession>;
  getExpansionCatalog(): readonly ExpansionModuleSpec[];
  getZeroManualSetupGuide(session: GameSession): ZeroManualSetupGuide;
  drawRandomPrescienceForSetup(
    session: GameSession,
    count?: number,
  ): Promise<GameSession>;
  previewNextMentat(session: GameSession): {
    readonly mode: MentatResolutionMode;
    readonly labelPt: string;
    readonly drawPlan: readonly PlanningDeckSide[];
  };
  runAutomatedMentat(session: GameSession): Promise<GameSession>;
  runAndAutoResolveMentat(session: GameSession): Promise<GameSession>;
  resolveAllPendingMentat(session: GameSession): Promise<GameSession>;
  resolveMentatCard(
    session: GameSession,
    instanceId: string,
    action: MentatCardResolutionAction,
  ): Promise<GameSession>;
  buildMentatCombatContext(
    session: GameSession,
    trigger: MentatCombatTrigger,
  ): ActiveCombatContext | null;
  clearActiveMentat(session: GameSession): Promise<GameSession>;
  recordPlanningDiscard(
    session: GameSession,
    side: PlanningDeckSide,
  ): Promise<GameSession>;
  toggleHawatScheming(session: GameSession): Promise<GameSession>;
  setHawatSchemingCount(session: GameSession, count: number): Promise<GameSession>;
  toggleSpentLeader(
    session: GameSession,
    leader: HarkonnenNamedLeader,
  ): Promise<GameSession>;
  toggleEmperorShaddamInPlay(session: GameSession): Promise<GameSession>;
  toggleFeydEnteredEarly(session: GameSession): Promise<GameSession>;
  setCombatEndRule(
    session: GameSession,
    rule: GameConfig['combatEndRule'],
  ): Promise<GameSession>;
  setSoundEnabled(session: GameSession, enabled: boolean): Promise<GameSession>;
  setBotBrain(session: GameSession, brain: BotBrainId): Promise<GameSession>;
  getBotBrainProfiles(): readonly BotBrainProfile[];
  getActiveBrainProfile(session: GameSession): BotBrainProfile;

  // Lado Atreides — Prescience, Secret Objective, BG Tokens & Desert Power
  adjustPrescience(
    session: GameSession,
    key: keyof PrescienceTriple,
    delta: number,
  ): Promise<GameSession>;
  setSecretObjectiveGoal(
    session: GameSession,
    key: keyof PrescienceTriple,
    goal: number,
  ): Promise<GameSession>;
  addRevealedPrescience(
    session: GameSession,
    cardId: PrescienceId,
  ): Promise<GameSession>;
  removeRevealedPrescience(
    session: GameSession,
    cardId: PrescienceId,
  ): Promise<GameSession>;
  claimPrescience(
    session: GameSession,
    cardId: PrescienceId,
  ): Promise<GameSession>;
  slotAtreidesBg(session: GameSession): Promise<GameSession>;
  adjustAtreidesDiceUsed(
    session: GameSession,
    delta: number,
  ): Promise<GameSession>;
  toggleEyesOfIbad(session: GameSession): Promise<GameSession>;
  getMaxPrescienceRow(session: GameSession): number;
  getPrescienceCatalog(): readonly PrescienceCardSpec[];
  evaluatePrescienceCard(
    cardId: PrescienceId,
    session: GameSession,
  ): PrescienceEvaluation;
  getAtreidesDicePool(session: GameSession): number;
  getAtreidesRemainingDice(session: GameSession): number;
  canAtreidesUseDesertPower(session: GameSession): boolean;
  hasAtreidesVictory(session: GameSession): boolean;

  // Spice Harvesting
  previewSpiceHarvest(
    session: GameSession,
    collectedSpice: number,
  ): SpiceHarvestPlan;
  applySpiceHarvest(
    session: GameSession,
    collectedSpice: number,
  ): Promise<GameSession>;

  // Fase 2 — Mapa & Bot Autônomo
  getMapAreas(): readonly MapAreaSpec[];
  getMapAirZones(): readonly AirZoneSpec[];
  getMapImpassableBorders(
    session?: GameSession,
  ): readonly (readonly [string, string])[];
  // The Family Atomics (Prescience 8+)
  getFamilyAtomicsOptions(): readonly FamilyAtomicsOptionSpec[];
  getFamilyAtomicsOptionSpec(
    target: FamilyAtomicsTargetId,
  ): FamilyAtomicsOptionSpec;
  isFamilyAtomicsUnlocked(session: GameSession): boolean;
  canDetonateFamilyAtomics(session: GameSession): boolean;
  inspectFamilyAtomicsDisplacement(
    session: GameSession,
    target: FamilyAtomicsTargetId,
  ): FamilyAtomicsDisplacementInfo;
  detonateFamilyAtomics(
    session: GameSession,
    target: FamilyAtomicsTargetId,
    displacementAreaId?: string,
  ): Promise<GameSession>;
  updateAreaState(
    session: GameSession,
    areaId: string,
    nextArea: AreaBoardState,
  ): Promise<GameSession>;
  setAirZoneVehicle(
    session: GameSession,
    airZoneId: AirZoneId,
    vehicle: AirVehicleType,
  ): Promise<GameSession>;
  applyBoardState(
    session: GameSession,
    nextBoard: BoardState,
  ): Promise<GameSession>;
  applyBotDecision(
    session: GameSession,
    decision: BotAutonomousDecision,
  ): Promise<GameSession>;
  logBotAttackDecision(
    session: GameSession,
    decision: BotAutonomousDecision,
  ): Promise<GameSession>;
  resetBoardToSetup(session: GameSession): Promise<GameSession>;
  planAutonomousHarvesters(session: GameSession): BotAutonomousDecision;
  planAutonomousAirVehicles(session: GameSession): BotAutonomousDecision;
  planAutonomousActionForDie(
    session: GameSession,
    face: ActionDieFace,
  ): BotAutonomousDecision;
  buildCombatContext(
    session: GameSession,
    decision: BotAutonomousDecision,
  ): ActiveCombatContext | null;
  buildManualAtreidesCombat(
    session: GameSession,
    attackerAreaId: string,
    defenderAreaId: string,
  ): ActiveCombatContext | null;
  applyCombatOutcome(
    session: GameSession,
    outcome: CombatOutcomeInput,
  ): Promise<GameSession>;
  // Fase 3 — Tempestade de Coriolis no Mapa (Critério E automático)
  assessCoriolisArea(
    session: GameSession,
    areaId: string,
  ): CoriolisAreaAssessment | null;
  listCoriolisVulnerableAreas(
    session: GameSession,
  ): readonly CoriolisAreaAssessment[];
  listAllHarkonnenCoriolisTargets(
    session: GameSession,
  ): readonly CoriolisAreaAssessment[];
  rollCoriolisDice(
    terrain: TerrainType,
    diceCount?: number,
  ): CoriolisRollResult;
  previewCoriolisStorm(
    session: GameSession,
    areaId: string,
    incomingHits: number,
  ): CoriolisImpactPreview | null;
  applyCoriolisStorm(
    session: GameSession,
    areaId: string,
    incomingHits: number,
    rollFaces?: readonly CombatDieFace[],
  ): Promise<GameSession>;
  getAtreidesReach(
    session: GameSession,
    fromAreaId: string,
  ): AtreidesReachOptions;
  moveAtreides(
    session: GameSession,
    fromAreaId: string,
    toAreaId: string,
  ): Promise<GameSession>;
  isWakeLockSupported(): boolean;
  setWakeLockEnabled(enabled: boolean): Promise<boolean>;

  // Consultas puras expostas para a UI
  getDerivedStats(session: GameSession): DerivedRoundStats;
  calculateCombatPower(legion: LegionComposition): CombatPowerResult;
  calculateReinforcements(
    harkonnenUnits: number,
    settlementRank: number,
    reinforcementsDeckCount: number,
    landsraadBanActive: boolean,
  ): ReinforcementDicePlan;
  calculateAtreidesCombatDice(
    atreidesUnits: number,
    defendingSietchRank: number,
    discardedPlanningCards?: number,
    isSurpriseAttack?: boolean,
  ): AtreidesCombatDicePlan;
  simulateCasualties(
    legion: LegionComposition,
    hits: number,
  ): CasualtyAllocationResult;
  evaluateContinueAttack(
    harkonnen: LegionComposition,
    atreides: LegionComposition,
    config: GameConfig,
  ): ContinueAttackDecision;
  getWizardEntry(flowId: WizardFlowId): WizardNode;
  getWizardNode(nodeId: string): WizardNode;
  getSpecialRules(): readonly SpecialRuleCard[];
  getBotLeaders(): readonly BotLeaderSpec[];
  getAtreidesLeaders(): readonly AtreidesLeaderSpec[];
  getBotLeaderAvailability(
    leader: HarkonnenNamedLeader,
    session: GameSession,
  ): BotLeaderAvailability;
  getReadyBotLeadersForDie(
    face: ActionDieFace,
    session: GameSession,
  ): readonly BotLeaderSpec[];
  getImperiumBanSpec(faction: ImperiumFaction): ImperiumBanSpec;
  getHarkonnenStackingLimit(session: GameSession): number;
  getStackingViolations(session: GameSession): readonly StackingViolation[];
  trimStackingViolations(session: GameSession): Promise<GameSession>;
  detectUnlockAlerts(
    prev: GameSession,
    next: GameSession,
  ): readonly SessionUnlockAlert[];
  searchBotCards(
    query: string,
    deckFilter?: 'ALL' | PlanningDeckSide,
  ): readonly BotPlanningCardSpec[];
  getBotPlanningCardById(cardId: string): BotPlanningCardSpec | undefined;
  getBotCardAlerts(
    card: BotPlanningCardSpec,
    session: GameSession,
  ): readonly string[];
  previewBotCardExecution(
    cardId: string,
    session: GameSession,
  ): CardExecutionPreview | null;
  applyBotCardExecution(
    cardId: string,
    session: GameSession,
  ): Promise<GameSession>;
  clearMatchLog(session: GameSession): Promise<GameSession>;
  solveVisionHomography(
    src: QuadCorners,
    dst: QuadCorners,
  ): HomographyMatrix | null;
  classifyVisionPixelRgb(
    r: number,
    g: number,
    b: number,
    thresholds?: VisionCalibrationThresholds,
  ): PlasticFactionClass;
  isPointInPolygon(
    point: Point2D,
    polygon: readonly (readonly [number, number])[],
  ): boolean;
  analyzeVisionBoardScan(
    rawWire: unknown,
    session: GameSession,
    thresholds?: VisionCalibrationThresholds,
  ): BoardVisionAnalysis | null;
  applyVisionBoardProposals(
    session: GameSession,
    analysis: BoardVisionAnalysis,
    approvedProposalIds: readonly string[],
  ): Promise<GameSession>;
  matchVisionCardText(rawWire: unknown): CardVisionAnalysis | null;
  matchVisionDiePatch(rawWire: unknown): DieVisionAnalysis | null;
  calculateSpecialCombatConversion(
    specialRolls: number,
    namedLeaderStrips: readonly CombatStrip[],
    genericLeadersCount: number,
  ): {
    readonly hits: number;
    readonly shields: number;
    readonly conversionsUsed: number;
    readonly unconvertedSpecials: number;
  };
  exportSessionJson(session: GameSession): string;
  importSessionJson(rawJson: string): Promise<GameSession | null>;
}

export function createGameController(
  storage: StoragePort,
  rng: RngPort,
  wakeLock: WakeLockPort = createNoopWakeLock(),
  sound: SoundPort = createNoopSoundPort(),
): GameController {
  const nextInt = (maxExclusive: number) => rng.nextInt(maxExclusive);

  function playCue(session: GameSession, cue: SoundCue) {
    if (session.config.soundEnabled) {
      sound.play(cue);
    }
  }

  async function persist(session: GameSession): Promise<GameSession> {
    await storage.saveSession(sessionModelToWire(session));
    return session;
  }

  async function persistTransition(
    prev: GameSession,
    next: GameSession,
  ): Promise<GameSession> {
    const alerts = detectSessionUnlockTriggers(prev, next);
    const enriched =
      alerts.length > 0 ? appendUnlockAlertsToMatchLog(next, alerts) : next;
    if (alerts.some((a) => a.severity === 'VICTORY')) {
      playCue(enriched, 'win');
    }
    return persist(enriched);
  }

  return {
    async loadOrCreateSession(): Promise<GameSession> {
      const raw = await storage.loadSession(DEFAULT_SESSION_ID);
      const parsed = raw
        ? trySessionWireToModel(
            raw,
            createInitialBoardState(),
            createInitialBotDecks(nextInt),
          )
        : null;
      if (parsed) {
        return parsed;
      }
      const initial = createInitialGameSession(nextInt);
      return persist(initial);
    },

    async resetSession(): Promise<GameSession> {
      const fresh = createInitialGameSession(nextInt);
      return persist(fresh);
    },

    commitUpdate(nextSession: GameSession): Promise<GameSession> {
      return persist(nextSession);
    },

    setPhase(session, phase) {
      return persist(setPhase(session, phase));
    },

    advancePhase(session) {
      return persist(advancePhase(session));
    },

    drawRoundStart(session) {
      const drawn = drawRoundStartSetup(session, nextInt);
      const hs = drawn.harvestingSectorCard?.harvestingSector ?? '-';
      const ts = drawn.targetSietchCard?.targetSietch.replace(/_/g, ' ') ?? '-';
      const logged = appendMatchLog(
        drawn,
        'ROUND',
        `Fase 0: [HS] ${hs} · [TS] ${ts} · +2 cartas ao Reinforcements Deck (${drawn.reinforcementsDeckCount} no deck).`,
      );
      return persist(logged);
    },

    finishRound(session) {
      const finished = finishRoundAndStartNext(session, nextInt);
      const withPlan: GameSession = {
        ...finished,
        brainPlan: ensureBrainPlan(finished),
      };
      const next = appendMatchLog(
        withPlan,
        'ROUND',
        `Round ${session.round} encerrado → Round ${withPlan.round} (Supremacy ${withPlan.supremacy}/10).`,
      );
      playCue(next, next.supremacy >= 10 ? 'win' : 'apply');
      return persistTransition(session, next);
    },

    adjustSupremacy(session, delta) {
      const nextSupremacy = Math.max(0, Math.min(10, session.supremacy + delta));
      const feydIn = nextSupremacy >= 6 || session.feydEnteredEarly;
      const nextTank: GameSession['regenerationTank'] = [
        feydIn && session.regenerationTank[0] === 'BEAST_RABBAN'
          ? null
          : session.regenerationTank[0],
        feydIn && session.regenerationTank[1] === 'BEAST_RABBAN'
          ? null
          : session.regenerationTank[1],
        feydIn && session.regenerationTank[2] === 'BEAST_RABBAN'
          ? null
          : session.regenerationTank[2],
        feydIn && session.regenerationTank[3] === 'BEAST_RABBAN'
          ? null
          : session.regenerationTank[3],
      ];
      const next: GameSession = {
        ...session,
        supremacy: nextSupremacy,
        regenerationTank: nextTank,
        atreides: applyAtreidesSupremacyMilestones(
          session.atreides,
          nextSupremacy,
        ),
      };
      if (nextSupremacy >= 10 && session.supremacy < 10) {
        playCue(next, 'win');
      }
      return persistTransition(session, next);
    },

    toggleSpiceReserve(session) {
      const nextReserve: 0 | 1 = session.spiceReserve === 1 ? 0 : 1;
      return persist({ ...session, spiceReserve: nextReserve });
    },

    setImperiumLevel(session, faction, step) {
      return persistTransition(session, setImperiumLevel(session, faction, step));
    },

    toggleImperiumBan(session, faction) {
      return persistTransition(session, toggleImperiumBan(session, faction));
    },

    toggleDestroyedSietch(session, sietch) {
      return persist(toggleDestroyedSietch(session, sietch));
    },

    rollHarkonnenDie(session) {
      const rolled = rollAndRecordHarkonnenDie(session, nextInt);
      const next = appendMatchLog(
        rolled,
        'BOT_DIE',
        `Bot rolou Action Die: ${rolled.lastRolledDie ?? '-'}${rolled.lastRollRerolls > 0 ? ` (${rolled.lastRollRerolls} reroll)` : ''}.`,
      );
      playCue(next, 'dice');
      return persist(next);
    },

    async recordManualDie(session, face) {
      const res = recordManualHarkonnenDie(session, face);
      if (!res.accepted) return res;
      const logged = appendMatchLog(
        res.session,
        'BOT_DIE',
        `Dado físico Harkonnen registrado: ${face}.`,
      );
      const saved = await persist(logged);
      return { accepted: true, session: saved };
    },

    applyBeneGesseritToken(session) {
      return persist(applyBeneGesseritGain(session));
    },

    injureLeader(session, leader) {
      return persist(injureNamedLeader(session, leader));
    },

    adjustReinforcementsDeck(session, delta) {
      const { session: updated } = adjustReinforcementsDeckSession(
        session,
        delta,
        nextInt,
      );
      return persist(updated);
    },

    async addVoluntaryRevealReinforcement(session) {
      const res = addVoluntaryRevealReinforcement(session, nextInt);
      if (!res.accepted) return res;
      playCue(res.session, 'apply');
      const saved = await persist(res.session);
      return { accepted: true, reasonPt: res.reasonPt, session: saved };
    },

    setBotDeckMode(session, mode) {
      const next: GameSession = {
        ...session,
        config: {
          ...session.config,
          botDeckMode: mode,
          appControls: {
            ...session.config.appControls,
            botDecks: mode === 'DIGITAL',
          },
        },
      };
      return persist(next);
    },

    setGameMode(session, mode) {
      const updated = applyGameModeToSession(session, mode);
      playCue(updated, 'apply');
      return persist(updated);
    },

    setExpansionAutomationMode(session, mode) {
      const next: GameSession = {
        ...session,
        config: {
          ...session.config,
          expansionAutomationMode: mode,
          appControls: {
            ...session.config.appControls,
            expansionBotAutomation: mode === 'AUTO',
          },
        },
      };
      return persist(next);
    },

    applyAppControlPreset(session, preset) {
      const controls = buildControlsForPreset(preset);
      const next: GameSession = {
        ...session,
        config: {
          ...session.config,
          appControls: controls,
          botDeckMode: controls.botDecks ? 'DIGITAL' : 'PHYSICAL',
          expansionAutomationMode: controls.expansionBotAutomation
            ? 'AUTO'
            : 'ASSISTED',
        },
      };
      return persist(next);
    },

    toggleAppControl(session, key) {
      const nextControls: AppControlsConfig = {
        ...session.config.appControls,
        [key]: !session.config.appControls[key],
      };
      const next: GameSession = {
        ...session,
        config: {
          ...session.config,
          appControls: nextControls,
          botDeckMode: nextControls.botDecks ? 'DIGITAL' : 'PHYSICAL',
          expansionAutomationMode: nextControls.expansionBotAutomation
            ? 'AUTO'
            : 'ASSISTED',
        },
      };
      return persist(next);
    },

    detectAppControlPreset(session) {
      return detectAppControlPreset(session.config.appControls);
    },

    toggleExpansion(session, key) {
      const enabled = !session.config.expansions[key];
      const spec = EXPANSION_MODULES_CATALOG.find((m) => m.key === key);
      const nextExpansions = {
        ...session.config.expansions,
        [key]: enabled,
      };
      const anyEnabled =
        nextExpansions.stretchGoals ||
        nextExpansions.smugglers ||
        nextExpansions.desertWar ||
        nextExpansions.spacingGuild;
      const baseUpdated: GameSession = {
        ...session,
        config: {
          ...session.config,
          gameMode: anyEnabled ? 'SOLO_EXPANDED' : 'CORE_PURE',
          expansions: nextExpansions,
        },
      };
      const synced =
        key === 'stretchGoals'
          ? syncBotDecksForPossibleFutures(baseUpdated)
          : baseUpdated;
      const logged = appendMatchLog(
        synced,
        'ROUND',
        `Expansão ${spec?.namePt ?? key}: ${enabled ? 'ATIVADA' : 'desativada'} no setup.`,
      );
      return persist(logged);
    },

    setPossibleFuturesConfig(session, patch) {
      const nextPf: PossibleFuturesConfig = {
        ...session.config.possibleFutures,
        ...patch,
      };
      const updated: GameSession = {
        ...session,
        config: {
          ...session.config,
          gameMode: 'SOLO_EXPANDED',
          expansions: {
            ...session.config.expansions,
            stretchGoals: true,
          },
          possibleFutures: nextPf,
        },
      };
      const synced = syncBotDecksForPossibleFutures(updated);
      const logged = appendMatchLog(
        synced,
        'ROUND',
        `Stretch Goals atualizado: Possible Futures (${nextPf.primaryScenario})${nextPf.includeDuncan ? ' + Duncan (#5)' : ''}${nextPf.includeYueh ? ' + Dr. Yueh (#6)' : ''}${nextPf.includeIrulan ? ' + Irulan (#7)' : ''}${nextPf.oldManOfTheDesert ? ' + Old Man of the Desert' : ''}.`,
      );
      return persist(logged);
    },

    getPossibleFuturesScenarios: () => POSSIBLE_FUTURES_SCENARIOS,
    getActivePossibleFuturesLeaders: (session) =>
      getActivePossibleFuturesLeaders(session.config),
    canSummonOldMan: canSummonOldManOfTheDesert,
    countSandwormsOnBoard: (session) => countSandwormsOnBoard(session.board),
    summonOldMan(session, sector) {
      const updated = summonOldManOfTheDesert(session, sector);
      if (updated === session) return Promise.resolve(session);
      playCue(updated, 'apply');
      return persist(updated);
    },
    moveOldMan(session, nextSector) {
      const updated = moveOldManSector(session, nextSector);
      if (updated === session) return Promise.resolve(session);
      playCue(updated, 'apply');
      return persist(updated);
    },
    executeOldManAttack(session, kind, targetAreaId) {
      const updated = executeOldManAttack(session, kind, targetAreaId);
      if (updated === session) return Promise.resolve(session);
      playCue(updated, 'apply');
      return persist(updated);
    },
    dismissOldMan(session) {
      const updated = dismissOldManForDesertHazards(session);
      if (updated === session) return Promise.resolve(session);
      return persist(updated);
    },
    toggleDrYuehLoyalty(session) {
      return persist(toggleDrYuehLoyalty(session));
    },
    toggleStretchGoalLeader(session, leader) {
      return persist(toggleStretchGoalLeaderInPlay(session, leader));
    },

    isSmugglersAllianceReady,
    listEligibleSmugglerBaseAreas: (session) =>
      listEligibleSmugglerBaseAreas(session.board),
    countSmugglerHarvesters: (session) =>
      countSmugglerHarvestersOnBoard(session.board),
    getSmugglerDieSpec: (face) => SMUGGLER_DIE_ACTION_SPECS[face],
    playDroneOrnithopters(session) {
      const updated = playDroneOrnithoptersCard(session);
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },
    captureSmugglerHarvester(session, areaId) {
      const updated = captureSmugglerHarvester(session, areaId);
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },
    allySmugglers(session, baseAreaId) {
      const updated = allySmugglersWithAtreides(session, baseAreaId);
      playCue(updated, 'win');
      return persistTransition(session, updated);
    },
    rollSmugglerDie(session) {
      const updated = rollSmugglerActionDie(session, () => nextInt(6));
      playCue(updated, 'dice');
      return persist(updated);
    },
    toggleSmugglerDieUsed(session) {
      return persist(toggleSmugglerDieUsed(session));
    },
    deploySmugglersAtBase(session) {
      const updated = deploySmugglersAtBase(session);
      playCue(updated, 'apply');
      return persist(updated);
    },
    defeatSmugglers(session) {
      const updated = defeatSmugglersFaction(session);
      playCue(updated, 'apply');
      return persist(updated);
    },

    getRemainingDesertWarTokens,
    countDesertTroopers: (session) => countDesertTroopersOnBoard(session.board),
    listAvailableFremenCampSymbols,
    listEligibleFremenCampAreas: (session) =>
      listEligibleFremenCampAreas(session.board),
    placeFremenCamp(session, areaId, symbol) {
      const updated = placeFremenCamp(session, areaId, symbol);
      playCue(updated, 'apply');
      return persist(updated);
    },
    deployRocketLaunchersAtCamp(session, areaId, count = 3) {
      const updated = deployRocketLaunchersAtCamp(session, areaId, count);
      playCue(updated, 'apply');
      return persist(updated);
    },
    rollRocketLauncherAttack(sector, rocketCountInSector) {
      return rollRocketLauncherAttack(sector, rocketCountInSector, () =>
        nextInt(6),
      );
    },
    applyRocketLauncherAttack(
      session,
      sector,
      destroyedHarvesterAreaIds,
      destroyedAirZoneIds,
      sacrificeCampAreaId,
    ) {
      const updated = applyRocketLauncherAttackToSession(
        session,
        sector,
        destroyedHarvesterAreaIds,
        destroyedAirZoneIds,
        sacrificeCampAreaId,
      );
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },
    suggestBotDesertWarAction,
    spendBotDesertWarToken(session, autoApplyDeploy = true) {
      const updated = spendBotDesertWarToken(session, autoApplyDeploy);
      playCue(updated, 'apply');
      return persist(updated);
    },
    toggleSandridersCard(session) {
      return persist(toggleSandridersCardSpent(session));
    },

    getSpacingGuildStaysInPlayCatalog: () => SPACING_GUILD_STAYS_IN_PLAY_CATALOG,
    getAerialBombardmentDiceCount,
    getSuperiorTransportRange,
    listEligibleLandingAreas: (session, faction) =>
      listEligibleLandingAreas(
        session.board,
        faction,
        session.destroyedSietches,
      ),
    applyImperiumAction(session, faction, imperium) {
      const updated = applyImperiumAction(session, faction, imperium);
      playCue(updated, 'apply');
      return persist(updated);
    },
    resolveAtreidesLanding(session, landingAreaId) {
      const updated = resolveAtreidesHeighlinerLanding(session, landingAreaId);
      playCue(updated, 'win');
      return persist(updated);
    },
    rollAerialBombardment(diceCount) {
      return rollAerialBombardment(diceCount, () => nextInt(6));
    },
    applyAtreidesBombardment(
      session,
      frigateAirZoneId,
      targetAreaId,
      incomingHits,
    ) {
      const updated = applyAtreidesAerialBombardment(
        session,
        frigateAirZoneId,
        targetAreaId,
        incomingHits,
      );
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },
    placeGuildNavigator(session, airZoneId) {
      const updated = placeGuildNavigator(session, airZoneId);
      playCue(updated, 'apply');
      return persist(updated);
    },
    toggleSpacingGuildStaysInPlay(session, key) {
      const updated = toggleSpacingGuildStaysInPlay(session, key);
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },

    getExpansionCatalog: () => EXPANSION_MODULES_CATALOG,

    getZeroManualSetupGuide: (session) =>
      buildZeroManualSetupGuide(
        session.config.expansions,
        session.config.possibleFutures,
      ),

    drawRandomPrescienceForSetup(session, count = 2) {
      let nextAtreides = session.atreides;
      const pool = PRESCIENCE_CARDS.map((c) => c.id).filter(
        (id) => !nextAtreides.revealedPrescience.includes(id),
      );
      const mutable = [...pool];
      const drawnTitles: string[] = [];

      for (let i = 0; i < count && mutable.length > 0; i += 1) {
        const idx = nextInt(mutable.length);
        const [picked] = mutable.splice(idx, 1);
        if (!picked) break;
        const after = addRevealedPrescienceCard(nextAtreides, picked);
        if (after !== nextAtreides) {
          nextAtreides = after;
          const spec = PRESCIENCE_CARDS.find((c) => c.id === picked);
          drawnTitles.push(spec?.titleEn ?? picked);
        }
      }

      if (drawnTitles.length === 0) return Promise.resolve(session);
      const logged = appendMatchLog(
        { ...session, atreides: nextAtreides },
        'ATREIDES',
        `Setup Fase 0: reveladas ${drawnTitles.length} cartas de Prescience (${drawnTitles.join(' · ')}).`,
      );
      playCue(logged, 'dice');
      return persist(logged);
    },

    previewNextMentat: previewNextMentatMode,

    runAutomatedMentat(session) {
      const updated = startAutomatedMentat(session, nextInt);
      playCue(updated, 'dice');
      return persistTransition(session, updated);
    },

    runAndAutoResolveMentat(session) {
      const updated = startAndAutoResolveMentat(session, nextInt);
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },

    resolveAllPendingMentat(session) {
      const updated = resolveAllPendingMentatCards(session, nextInt);
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },

    resolveMentatCard(session, instanceId, action) {
      const updated = resolveMentatQueueCard(session, instanceId, action, nextInt);
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },

    buildMentatCombatContext(session, trigger) {
      return buildCombatContextFromMentatTrigger(session, trigger);
    },

    clearActiveMentat(session) {
      return persist({ ...session, activeMentat: null });
    },

    recordPlanningDiscard(session, side) {
      return persist({ ...session, lastDiscardDeck: side });
    },

    toggleHawatScheming(session) {
      const nextCount = session.hawatSchemingCount > 0 ? 0 : 1;
      return persistTransition(session, setHawatSchemingCount(session, nextCount));
    },

    setHawatSchemingCount(session, count) {
      return persistTransition(session, setHawatSchemingCount(session, count));
    },

    toggleSpentLeader(session, leader) {
      return persist(toggleSpentLeaderCard(session, leader));
    },

    toggleEmperorShaddamInPlay(session) {
      return persistTransition(session, toggleEmperorShaddamInPlay(session));
    },

    toggleFeydEnteredEarly(session) {
      return persistTransition(session, toggleFeydEnteredEarly(session));
    },

    setCombatEndRule(session, rule) {
      return persist({
        ...session,
        config: { ...session.config, combatEndRule: rule },
      });
    },

    setSoundEnabled(session, enabled) {
      const next: GameSession = {
        ...session,
        config: { ...session.config, soundEnabled: enabled },
      };
      if (enabled) {
        sound.play('apply');
      }
      return persist(next);
    },

    setBotBrain(session, brain) {
      const updatedConfig: GameSession = {
        ...session,
        config: { ...session.config, botBrain: brain },
      };
      const withPlan: GameSession = {
        ...updatedConfig,
        brainPlan: ensureBrainPlan(updatedConfig),
      };
      const next = appendMatchLog(
        withPlan,
        'ROUND',
        `Cérebro do Bot alterado para ${getBotBrainProfile(brain).namePt}.`,
      );
      playCue(next, 'apply');
      return persist(next);
    },

    getBotBrainProfiles: () => BOT_BRAIN_PROFILES,
    getActiveBrainProfile: (session) =>
      getBotBrainProfile(session.config.botBrain),

    adjustPrescience(session, key, delta) {
      const nextAtreides = adjustPrescienceMarker(session.atreides, key, delta);
      const next: GameSession = { ...session, atreides: nextAtreides };
      if (
        hasAtreidesSecretObjectiveVictory(nextAtreides) &&
        !hasAtreidesSecretObjectiveVictory(session.atreides)
      ) {
        playCue(next, 'win');
      }
      return persistTransition(session, next);
    },

    setSecretObjectiveGoal(session, key, goal) {
      const nextAtreides = setSecretObjectiveGoal(session.atreides, key, goal);
      const next: GameSession = { ...session, atreides: nextAtreides };
      if (
        hasAtreidesSecretObjectiveVictory(nextAtreides) &&
        !hasAtreidesSecretObjectiveVictory(session.atreides)
      ) {
        playCue(next, 'win');
      }
      return persist(next);
    },

    addRevealedPrescience(session, cardId) {
      return persist({
        ...session,
        atreides: addRevealedPrescienceCard(session.atreides, cardId),
      });
    },

    removeRevealedPrescience(session, cardId) {
      return persist({
        ...session,
        atreides: removeRevealedPrescienceCard(session.atreides, cardId),
      });
    },

    claimPrescience(session, cardId) {
      const nextAtreides = claimPrescienceCard(session.atreides, cardId);
      const card = PRESCIENCE_CARDS.find((c) => c.id === cardId);
      const next = appendMatchLog(
        { ...session, atreides: nextAtreides },
        'ATREIDES',
        `Prescience reivindicada: "${card?.titleEn ?? cardId}" (KH ${nextAtreides.prescience.kwisatzHaderach} · SD ${nextAtreides.prescience.sandDwellers} · JH ${nextAtreides.prescience.jihad}).`,
      );
      playCue(
        next,
        hasAtreidesSecretObjectiveVictory(nextAtreides) ? 'win' : 'claim',
      );
      return persistTransition(session, next);
    },

    slotAtreidesBg(session) {
      const nextAtreides = slotAtreidesBgToken(session.atreides);
      const next: GameSession = { ...session, atreides: nextAtreides };
      if (nextAtreides !== session.atreides) {
        playCue(next, 'apply');
      }
      return persist(next);
    },

    adjustAtreidesDiceUsed(session, delta) {
      return persist({
        ...session,
        atreides: adjustAtreidesDiceUsed(session.atreides, delta),
      });
    },

    toggleEyesOfIbad(session) {
      const nextAtreides = toggleEyesOfIbad(session.atreides);
      const logged = appendMatchLog(
        { ...session, atreides: nextAtreides },
        'ATREIDES',
        nextAtreides.eyesOfIbadActive
          ? 'FAQ 3.1 · Eyes of Ibad ativado: fila de Prescience ampliada para até 4 cartas simultâneas.'
          : 'Eyes of Ibad desativado: fila de Prescience voltou para 3 cartas.',
      );
      return persist(logged);
    },

    getMaxPrescienceRow: (session) => getMaxPrescienceRow(session.atreides),

    getPrescienceCatalog: () => PRESCIENCE_CARDS,
    evaluatePrescienceCard: evaluatePrescienceRequirement,
    getAtreidesDicePool: (session) =>
      getAtreidesDicePool(session.atreides) +
      (session.config.expansions.smugglers &&
      session.smugglers.status === 'ALLIED'
        ? 1
        : 0),
    getAtreidesRemainingDice: (session) => {
      const baseRem = getAtreidesRemainingDice(session.atreides);
      const smgRem =
        session.config.expansions.smugglers &&
        session.smugglers.status === 'ALLIED' &&
        !session.smugglers.smugglerDieUsed
          ? 1
          : 0;
      return baseRem + smgRem;
    },
    canAtreidesUseDesertPower(session) {
      const { availableDice } = getHarkonnenRoundDiceBudget(
        session.imperiumLevels,
        session.unlockedBonusDice,
      );
      const harkRemaining = Math.max(0, availableDice - session.spentDice.length);
      return canUseDesertPower(session.atreides, harkRemaining);
    },
    hasAtreidesVictory: (session) =>
      hasAtreidesSecretObjectiveVictory(session.atreides),

    previewSpiceHarvest(session, collectedSpice) {
      return calculateSpiceHarvestPlan(
        collectedSpice,
        session.spiceReserve,
        session.imperiumLevels,
      );
    },

    applySpiceHarvest(session, collectedSpice) {
      const updated = applySpiceHarvestToSession(session, collectedSpice);
      const logged = appendMatchLog(
        updated,
        'SPICE',
        `Fase 4 Spice Harvesting (${collectedSpice} especiaria): CHOAM ${updated.imperiumLevels.CHOAM} · Guild ${updated.imperiumLevels.SPACING_GUILD} · Landsraad ${updated.imperiumLevels.LANDSRAAD} · Reserva ${updated.spiceReserve}.`,
      );
      playCue(logged, 'apply');
      return persistTransition(session, logged);
    },

    // === FASE 2: MAPA & BOT AUTÔNOMO ===
    getMapAreas: () => ARRAKIS_AREAS,
    getMapAirZones: () => ARRAKIS_AIR_ZONES,
    getMapImpassableBorders: (session) =>
      getEffectiveImpassableBorders(session?.board),
    getFamilyAtomicsOptions: () => FAMILY_ATOMICS_OPTIONS,
    getFamilyAtomicsOptionSpec,
    isFamilyAtomicsUnlocked,
    canDetonateFamilyAtomics,
    inspectFamilyAtomicsDisplacement,
    detonateFamilyAtomics(session, target, displacementAreaId) {
      const updated = detonateFamilyAtomics(session, target, displacementAreaId);
      if (updated === session) return Promise.resolve(session);
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },

    updateAreaState(session, areaId, nextArea) {
      return persist({
        ...session,
        board: {
          ...session.board,
          areas: {
            ...session.board.areas,
            [areaId]: nextArea,
          },
        },
      });
    },

    setAirZoneVehicle(session, airZoneId, vehicle) {
      return persist({
        ...session,
        board: {
          ...session.board,
          airZones: {
            ...session.board.airZones,
            [airZoneId]: vehicle,
          },
        },
      });
    },

    applyBoardState(session, nextBoard) {
      const logged = appendMatchLog(
        { ...session, board: nextBoard },
        'MAP',
        'Estado do Mapa de Arrakis atualizado.',
      );
      playCue(logged, 'apply');
      return persistTransition(session, logged);
    },

    applyBotDecision(session, decision) {
      const brainName = getBotBrainProfile(session.config.botBrain).namePt;
      const topReason = decision.reasons[0] ? ` (${decision.reasons[0]})` : '';
      const withBoard: GameSession = {
        ...session,
        board: decision.proposedBoardState,
      };
      const withPlan: GameSession = {
        ...withBoard,
        brainPlan: ensureBrainPlan(withBoard),
      };
      const logged = appendMatchLog(
        withPlan,
        'MAP',
        `Decisão Bot [${brainName}]: ${decision.title} — ${decision.summary}${topReason}`,
      );
      playCue(logged, 'apply');
      return persistTransition(session, logged);
    },

    logBotAttackDecision(session, decision) {
      const brainName = getBotBrainProfile(session.config.botBrain).namePt;
      const logged = appendMatchLog(
        session,
        'COMBAT',
        `Ataque planejado pelo Bot [${brainName}]: ${decision.title} — ${decision.summary}`,
      );
      return persist(logged);
    },

    resetBoardToSetup(session) {
      return persist({
        ...session,
        board: createInitialBoardState(),
      });
    },

    planAutonomousHarvesters(session) {
      const activeRow = getTsmfActiveRow(session.imperiumLevels);
      const hs = session.harvestingSectorCard?.harvestingSector ?? 'OUTER_NE';
      const tsSector = session.targetSietchCard?.targetSietchSector ?? null;
      const base = planHarvestersPlacement(
        session.board,
        hs,
        tsSector,
        session.destroyedSietches,
        activeRow.harvesters,
      );
      return augmentHarvestersDecisionWithSmugglers(base, session);
    },

    planAutonomousAirVehicles(session) {
      const activeRow = getTsmfActiveRow(session.imperiumLevels);
      const tsId = session.targetSietchCard?.targetSietch ?? null;
      const base = planAirVehiclesPlacement(
        session.board,
        tsId,
        session.destroyedSietches,
        activeRow.carryalls,
        activeRow.ornithopters,
      );
      const withSmg = augmentAirDecisionWithSmugglers(base, session);
      return augmentAirDecisionWithDesertWar(withSmg, session);
    },

    planAutonomousActionForDie(session, face) {
      const nextFloat = () => nextInt(10_000) / 10_000;
      const { decision } = decideActionWithBrain(session, face, nextFloat);
      return decision;
    },

    buildCombatContext(session, decision) {
      return buildCombatContextFromDecision(session, decision);
    },

    buildManualAtreidesCombat(session, attackerAreaId, defenderAreaId) {
      return buildManualAtreidesCombatContext(
        session,
        attackerAreaId,
        defenderAreaId,
      );
    },

    applyCombatOutcome(session, outcome) {
      const updated = applyCombatOutcomeToSession(session, outcome);
      const logged = appendMatchLog(
        updated,
        'COMBAT',
        `Combate sincronizado: ${outcome.context.attackerAreaName} → ${outcome.context.defenderAreaName}${outcome.advanceWinnerIntoTarget ? ' (vencedor avançou)' : ''}.`,
      );
      playCue(logged, updated.supremacy >= 10 ? 'win' : 'apply');
      return persistTransition(session, logged);
    },

    assessCoriolisArea(session, areaId) {
      return assessCoriolisArea(session.board, areaId);
    },

    listCoriolisVulnerableAreas(session) {
      return listCoriolisVulnerableAreas(session.board);
    },

    listAllHarkonnenCoriolisTargets(session) {
      return listAllHarkonnenCoriolisTargets(session.board);
    },

    rollCoriolisDice(terrain, diceCount) {
      return rollCoriolisCombatDice(terrain, () => nextInt(6), diceCount);
    },

    previewCoriolisStorm(session, areaId, incomingHits) {
      return previewCoriolisStormImpact(session.board, areaId, incomingHits);
    },

    applyCoriolisStorm(session, areaId, incomingHits, rollFaces) {
      const { session: updated, impact } = applyCoriolisStormToSession(
        session,
        areaId,
        incomingHits,
        rollFaces,
      );
      if (!impact) {
        return Promise.resolve(session);
      }
      playCue(updated, 'apply');
      return persistTransition(session, updated);
    },

    getAtreidesReach(session, fromAreaId) {
      return getAtreidesReachOptions(session.board, fromAreaId);
    },

    moveAtreides(session, fromAreaId, toAreaId) {
      return persist(moveAtreidesLegion(session, fromAreaId, toAreaId));
    },

    isWakeLockSupported() {
      return wakeLock.isSupported();
    },

    setWakeLockEnabled(enabled) {
      return wakeLock.setEnabled(enabled);
    },

    getDerivedStats(session) {
      const activeRow = getTsmfActiveRow(session.imperiumLevels);
      const { lockedDice, availableDice } = getHarkonnenRoundDiceBudget(
        session.imperiumLevels,
        session.unlockedBonusDice,
      );
      return {
        activeRow,
        lockedDice,
        availableDice,
        remainingDice: Math.max(0, availableDice - session.spentDice.length),
        spentByFace: countSpentByFace(session.spentDice),
        nextMentatDeck: getNextMentatDeck(session.lastDiscardDeck),
      };
    },

    calculateCombatPower,
    calculateReinforcements: calculateReinforcementDiscard,
    calculateAtreidesCombatDice,
    simulateCasualties: allocateHarkonnenCasualties,
    evaluateContinueAttack: shouldHarkonnenContinueAttack,
    getWizardEntry: getWizardEntryNode,
    getWizardNode,
    getSpecialRules: () => SPECIAL_RULES_CATALOG,
    getBotLeaders: () => BOT_LEADER_SPECS,
    getAtreidesLeaders: () => ATREIDES_LEADER_SPECS,
    getBotLeaderAvailability,
    getReadyBotLeadersForDie,
    getImperiumBanSpec,
    getHarkonnenStackingLimit: (session) =>
      getHarkonnenStackingLimit(session.activeBans),
    getStackingViolations: (session) =>
      findHarkonnenStackingViolations(session.board, session.activeBans),
    trimStackingViolations(session) {
      const trimmed = trimHarkonnenStackingViolations(
        session.board,
        session.activeBans,
      );
      if (trimmed.removedSummaryPt.length === 0) {
        return Promise.resolve(session);
      }
      const logged = appendMatchLog(
        { ...session, board: trimmed.nextBoard },
        'MAP',
        `FAQ 3.1 · CHOAM Ban (SL=5) aplicado: ${trimmed.removedSummaryPt.join(' · ')}.`,
      );
      playCue(logged, 'apply');
      return persist(logged);
    },
    detectUnlockAlerts: detectSessionUnlockTriggers,
    searchBotCards,
    getBotPlanningCardById: getBotCardById,
    getBotCardAlerts: getCardDynamicSoloAlerts,
    previewBotCardExecution,
    async applyBotCardExecution(cardId, session) {
      const preview = previewBotCardExecution(cardId, session);
      if (!preview) return session;
      playCue(preview.proposedSession, 'apply');
      return persistTransition(session, preview.proposedSession);
    },
    clearMatchLog(session) {
      return persist({ ...session, matchLog: [] });
    },

    solveVisionHomography: solveHomography,
    classifyVisionPixelRgb: classifyPlasticRgb,
    isPointInPolygon: pointInPolygon,

    analyzeVisionBoardScan(rawWire, session, thresholds) {
      const samples = tryParseBoardVisionSamples(rawWire);
      if (!samples) return null;
      return analyzeBoardVisionSamples(samples, session.board, thresholds);
    },

    applyVisionBoardProposals(session, analysis, approvedProposalIds) {
      const updated = applyApprovedVisionProposals(
        session,
        analysis,
        approvedProposalIds,
      );
      if (updated === session) return Promise.resolve(session);
      playCue(updated, 'apply');
      return persist(updated);
    },
    matchVisionCardText(rawWire) {
      const parsed = tryParseCardOcrScan(rawWire);
      if (!parsed) return null;
      return matchScannedCardText(
        parsed.rawText,
        parsed.filter,
        parsed.maxResults,
      );
    },
    matchVisionDiePatch(rawWire) {
      const parsed = tryParseDieScan(rawWire);
      if (!parsed) return null;
      return matchDieFacePatch(
        parsed.samplePatch,
        parsed.templates,
        parsed.maxResults,
      );
    },
    calculateSpecialCombatConversion,

    exportSessionJson(session) {
      return JSON.stringify(sessionModelToWire(session), null, 2);
    },

    async importSessionJson(rawJson) {
      try {
        const parsed = JSON.parse(rawJson) as unknown;
        const model = trySessionWireToModel(
          parsed,
          createInitialBoardState(),
          createInitialBotDecks(nextInt),
        );
        if (!model) return null;
        return persist(model);
      } catch {
        return null;
      }
    },
  };
}
