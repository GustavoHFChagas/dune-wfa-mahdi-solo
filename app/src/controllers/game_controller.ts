import {
  sessionModelToWire,
  trySessionWireToModel,
} from '../adapters/game_adapter';
import type { RngPort } from '../diplomat/rng_out';
import type { StoragePort } from '../diplomat/storage_out';
import {
  allocateHarkonnenCasualties,
  calculateReinforcementDiscard,
  shouldHarkonnenContinueAttack,
  type ContinueAttackDecision,
  type ReinforcementDicePlan,
} from '../logic/combat_criteria';
import { calculateCombatPower } from '../logic/combat_power';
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
  setPhase,
  toggleDestroyedSietch,
  toggleImperiumBan,
} from '../logic/round_engine';
import { calculateSpiceHarvestPlan } from '../logic/spice_harvest';
import {
  countSpentByFace,
  getHarkonnenRoundDiceBudget,
  getTsmfActiveRow,
} from '../logic/tsmf_and_dice';
import {
  SPECIAL_RULES_CATALOG,
  getWizardEntryNode,
  getWizardNode,
  type SpecialRuleCard,
} from '../logic/wizard_engine';
import type {
  ActionDieFace,
  CasualtyAllocationResult,
  CombatPowerResult,
  GameConfig,
  GameSession,
  HarkonnenNamedLeader,
  ImperiumFaction,
  ImperiumStep,
  LegionComposition,
  PlanningDeckSide,
  RoundPhase,
  SietchId,
  SpiceHarvestPlan,
  TsmfRowSpec,
  WizardFlowId,
  WizardNode,
} from '../models/game';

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
  setCombatEndRule(
    session: GameSession,
    rule: GameConfig['combatEndRule'],
  ): Promise<GameSession>;

  // Spice Harvesting
  previewSpiceHarvest(
    session: GameSession,
    collectedSpice: number,
  ): SpiceHarvestPlan;
  applySpiceHarvest(
    session: GameSession,
    collectedSpice: number,
  ): Promise<GameSession>;

  // Consultas puras expostas para a UI (mantendo ui_in desacoplada de logic/)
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
  exportSessionJson(session: GameSession): string;
  importSessionJson(rawJson: string): Promise<GameSession | null>;
}

export function createGameController(
  storage: StoragePort,
  rng: RngPort,
): GameController {
  const nextInt = (maxExclusive: number) => rng.nextInt(maxExclusive);

  async function persist(session: GameSession): Promise<GameSession> {
    await storage.saveSession(sessionModelToWire(session));
    return session;
  }

  return {
    async loadOrCreateSession(): Promise<GameSession> {
      const raw = await storage.loadSession(DEFAULT_SESSION_ID);
      const parsed = raw ? trySessionWireToModel(raw) : null;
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
      return persist(drawRoundStartSetup(session));
    },

    finishRound(session) {
      return persist(finishRoundAndStartNext(session, nextInt));
    },

    adjustSupremacy(session, delta) {
      const nextSupremacy = Math.max(0, Math.min(10, session.supremacy + delta));
      return persist({ ...session, supremacy: nextSupremacy });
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
      return persist(rollAndRecordHarkonnenDie(session, nextInt));
    },

    async recordManualDie(session, face) {
      const res = recordManualHarkonnenDie(session, face);
      if (!res.accepted) return res;
      const saved = await persist(res.session);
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
      return persist({
        ...session,
        hawatSchemingSetAside: !session.hawatSchemingSetAside,
      });
    },

    setCombatEndRule(session, rule) {
      return persist({
        ...session,
        config: { ...session.config, combatEndRule: rule },
      });
    },

    previewSpiceHarvest(session, collectedSpice) {
      return calculateSpiceHarvestPlan(
        collectedSpice,
        session.spiceReserve,
        session.imperiumLevels,
      );
    },

    applySpiceHarvest(session, collectedSpice) {
      return persist(applySpiceHarvestToSession(session, collectedSpice));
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

    exportSessionJson(session) {
      return JSON.stringify(sessionModelToWire(session), null, 2);
    },

    async importSessionJson(rawJson) {
      try {
        const parsed = JSON.parse(rawJson) as unknown;
        const model = trySessionWireToModel(parsed);
        if (!model) return null;
        return persist(model);
      } catch {
        return null;
      }
    },
  };
}
