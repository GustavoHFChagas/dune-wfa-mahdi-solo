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
  ARRAKIS_IMPASSABLE_BORDERS,
  createInitialBoardState,
} from '../logic/arrakis_map';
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
  hasAtreidesSecretObjectiveVictory,
  removeRevealedPrescienceCard,
  setSecretObjectiveGoal,
  slotAtreidesBgToken,
} from '../logic/atreides_prescience';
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
  getHarkonnenStackingLimit,
  getImperiumBanSpec,
} from '../logic/imperium_bans';
import { appendMatchLog } from '../logic/match_log';
import {
  allocateHarkonnenCasualties,
  calculateReinforcementDiscard,
  shouldHarkonnenContinueAttack,
  type ContinueAttackDecision,
  type ReinforcementDicePlan,
} from '../logic/combat_criteria';
import { calculateCombatPower } from '../logic/combat_power';
import {
  applyCombatOutcomeToSession,
  buildCombatContextFromDecision,
  buildManualAtreidesCombatContext,
} from '../logic/combat_sync';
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
  CombatOutcomeInput,
  MapAreaSpec,
} from '../models/board';
import type {
  ActionDieFace,
  AtreidesLeaderSpec,
  BotBrainId,
  BotBrainProfile,
  BotLeaderAvailability,
  BotLeaderSpec,
  BotPlanningCardSpec,
  CardExecutionPreview,
  CasualtyAllocationResult,
  CombatPowerResult,
  CombatStrip,
  GameConfig,
  GameSession,
  HarkonnenNamedLeader,
  ImperiumBanSpec,
  ImperiumFaction,
  ImperiumStep,
  LegionComposition,
  PlanningDeckSide,
  PrescienceCardSpec,
  PrescienceEvaluation,
  PrescienceId,
  PrescienceTriple,
  RoundPhase,
  SietchId,
  SpiceHarvestPlan,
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
  getMapImpassableBorders(): readonly (readonly [string, string])[];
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

  return {
    async loadOrCreateSession(): Promise<GameSession> {
      const raw = await storage.loadSession(DEFAULT_SESSION_ID);
      const parsed = raw
        ? trySessionWireToModel(raw, createInitialBoardState())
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
      const drawn = drawRoundStartSetup(session);
      const hs = drawn.harvestingSectorCard?.harvestingSector ?? '-';
      const ts = drawn.targetSietchCard?.targetSietch.replace(/_/g, ' ') ?? '-';
      const logged = appendMatchLog(
        drawn,
        'ROUND',
        `Fase 0: [HS] ${hs} · [TS] ${ts} · +2 cartas ao Reinforcements Deck.`,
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
      return persist(next);
    },

    adjustSupremacy(session, delta) {
      const nextSupremacy = Math.max(0, Math.min(10, session.supremacy + delta));
      const next: GameSession = {
        ...session,
        supremacy: nextSupremacy,
        atreides: applyAtreidesSupremacyMilestones(
          session.atreides,
          nextSupremacy,
        ),
      };
      if (nextSupremacy >= 10 && session.supremacy < 10) {
        playCue(next, 'win');
      }
      return persist(next);
    },

    toggleSpiceReserve(session) {
      const nextReserve: 0 | 1 = session.spiceReserve === 1 ? 0 : 1;
      return persist({ ...session, spiceReserve: nextReserve });
    },

    setImperiumLevel(session, faction, step) {
      return persist(setImperiumLevel(session, faction, step));
    },

    toggleImperiumBan(session, faction) {
      return persist(toggleImperiumBan(session, faction));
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
      const nextCount = Math.max(0, session.reinforcementsDeckCount + delta);
      return persist({ ...session, reinforcementsDeckCount: nextCount });
    },

    recordPlanningDiscard(session, side) {
      return persist({ ...session, lastDiscardDeck: side });
    },

    toggleHawatScheming(session) {
      const nextCount = session.hawatSchemingCount > 0 ? 0 : 1;
      return persist(setHawatSchemingCount(session, nextCount));
    },

    setHawatSchemingCount(session, count) {
      return persist(setHawatSchemingCount(session, count));
    },

    toggleSpentLeader(session, leader) {
      return persist(toggleSpentLeaderCard(session, leader));
    },

    toggleEmperorShaddamInPlay(session) {
      return persist(toggleEmperorShaddamInPlay(session));
    },

    toggleFeydEnteredEarly(session) {
      return persist(toggleFeydEnteredEarly(session));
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
      return persist(next);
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
      return persist(next);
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

    getPrescienceCatalog: () => PRESCIENCE_CARDS,
    evaluatePrescienceCard: evaluatePrescienceRequirement,
    getAtreidesDicePool: (session) => getAtreidesDicePool(session.atreides),
    getAtreidesRemainingDice: (session) =>
      getAtreidesRemainingDice(session.atreides),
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
      return persist(logged);
    },

    // === FASE 2: MAPA & BOT AUTÔNOMO ===
    getMapAreas: () => ARRAKIS_AREAS,
    getMapAirZones: () => ARRAKIS_AIR_ZONES,
    getMapImpassableBorders: () => ARRAKIS_IMPASSABLE_BORDERS,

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
        'Jogada do Bot aplicada no Mapa de Arrakis.',
      );
      playCue(logged, 'apply');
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
      return planHarvestersPlacement(
        session.board,
        hs,
        tsSector,
        session.destroyedSietches,
        activeRow.harvesters,
      );
    },

    planAutonomousAirVehicles(session) {
      const activeRow = getTsmfActiveRow(session.imperiumLevels);
      const tsId = session.targetSietchCard?.targetSietch ?? null;
      return planAirVehiclesPlacement(
        session.board,
        tsId,
        session.destroyedSietches,
        activeRow.carryalls,
        activeRow.ornithopters,
      );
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
      return persist(logged);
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
    searchBotCards,
    getBotPlanningCardById: getBotCardById,
    getBotCardAlerts: getCardDynamicSoloAlerts,
    previewBotCardExecution,
    async applyBotCardExecution(cardId, session) {
      const preview = previewBotCardExecution(cardId, session);
      if (!preview) return session;
      playCue(preview.proposedSession, 'apply');
      return persist(preview.proposedSession);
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
        const model = trySessionWireToModel(parsed, createInitialBoardState());
        if (!model) return null;
        return persist(model);
      } catch {
        return null;
      }
    },
  };
}
