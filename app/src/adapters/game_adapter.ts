import type { BoardState } from '../models/board';
import {
  DEFAULT_APP_CONTROLS,
  DEFAULT_DESERT_WAR_STATE,
  DEFAULT_POSSIBLE_FUTURES_CONFIG,
  DEFAULT_SMUGGLERS_STATE,
  DEFAULT_SPACING_GUILD_STATE,
  DEFAULT_STRETCH_GOALS_STATE,
  type AtreidesState,
  type BotPlanningDecksState,
  type ExpansionsConfig,
  type GameSession,
} from '../models/game';

const DEFAULT_EXPANSIONS_CONFIG: ExpansionsConfig = {
  stretchGoals: false,
  smugglers: false,
  desertWar: false,
  spacingGuild: false,
};
import { gameSessionWireSchema, type GameSessionWire } from '../wire/game_wire';

const EMPTY_BOT_DECKS: BotPlanningDecksState = {
  harkonnenDeck: [],
  corrinoDeck: [],
  reinforcementsDeck: [],
  harkonnenDiscard: [],
  corrinoDiscard: [],
};

const DEFAULT_ATREIDES_STATE: AtreidesState = {
  prescience: { kwisatzHaderach: 0, sandDwellers: 0, jihad: 0 },
  secretObjective: { kwisatzHaderach: 0, sandDwellers: 0, jihad: 0 },
  revealedPrescience: [],
  claimedPrescienceThisRound: [],
  bgTokensHeld: 1,
  bgTokensReserve: 4,
  bgTokenSlotted: false,
  atreidesDiceUsed: 0,
  awardedBgMilestones: [],
  eyesOfIbadActive: false,
};

export function sessionModelToWire(model: GameSession): GameSessionWire {
  return {
    schemaVersion: 17,
    id: model.id,
    round: model.round,
    phase: model.phase,
    supremacy: model.supremacy,
    spiceReserve: model.spiceReserve,
    imperiumLevels: {
      CHOAM: model.imperiumLevels.CHOAM,
      SPACING_GUILD: model.imperiumLevels.SPACING_GUILD,
      LANDSRAAD: model.imperiumLevels.LANDSRAAD,
    },
    activeBans: [...model.activeBans],
    unlockedBonusDice: model.unlockedBonusDice,
    spentDice: [...model.spentDice],
    lastRolledDie: model.lastRolledDie,
    lastRollRerolls: model.lastRollRerolls,
    regenerationTank: [
      model.regenerationTank[0],
      model.regenerationTank[1],
      model.regenerationTank[2],
      model.regenerationTank[3],
    ],
    recentlyExitedLeaders: [...model.recentlyExitedLeaders],
    reinforcementsDeckCount: model.reinforcementsDeckCount,
    lastDiscardDeck: model.lastDiscardDeck,
    botDecks: {
      harkonnenDeck: [...model.botDecks.harkonnenDeck],
      corrinoDeck: [...model.botDecks.corrinoDeck],
      reinforcementsDeck: [...model.botDecks.reinforcementsDeck],
      harkonnenDiscard: [...model.botDecks.harkonnenDiscard],
      corrinoDiscard: [...model.botDecks.corrinoDiscard],
    },
    activeMentat: model.activeMentat
      ? {
          mode: model.activeMentat.mode,
          modeLabelPt: model.activeMentat.modeLabelPt,
          queue: model.activeMentat.queue.map((item) => ({
            instanceId: item.instanceId,
            cardId: item.cardId,
            deck: item.deck,
            status: item.status,
            ...(item.chainedFrom ? { chainedFrom: item.chainedFrom } : {}),
            ...(item.appliedStepsPt
              ? { appliedStepsPt: [...item.appliedStepsPt] }
              : {}),
            ...(item.manualFollowUpPt
              ? { manualFollowUpPt: [...item.manualFollowUpPt] }
              : {}),
            ...(item.combatTrigger
              ? { combatTrigger: { ...item.combatTrigger } }
              : {}),
          })),
        }
      : null,
    tacticalDeck: model.tacticalDeck.map((c) => ({ ...c })),
    tacticalDiscard: model.tacticalDiscard.map((c) => ({ ...c })),
    harvestingSectorCard: model.harvestingSectorCard
      ? { ...model.harvestingSectorCard }
      : null,
    targetSietchCard: model.targetSietchCard ? { ...model.targetSietchCard } : null,
    destroyedSietches: [...model.destroyedSietches],
    hawatSchemingSetAside: model.hawatSchemingSetAside,
    hawatSchemingCount: model.hawatSchemingCount,
    spentLeaderCards: [...model.spentLeaderCards],
    emperorShaddamInPlay: model.emperorShaddamInPlay,
    feydEnteredEarly: model.feydEnteredEarly,
    brainPlan: model.brainPlan ? { ...model.brainPlan } : null,
    atreides: {
      prescience: { ...model.atreides.prescience },
      secretObjective: { ...model.atreides.secretObjective },
      revealedPrescience: [...model.atreides.revealedPrescience],
      claimedPrescienceThisRound: [...model.atreides.claimedPrescienceThisRound],
      bgTokensHeld: model.atreides.bgTokensHeld,
      bgTokensReserve: model.atreides.bgTokensReserve,
      bgTokenSlotted: model.atreides.bgTokenSlotted,
      atreidesDiceUsed: model.atreides.atreidesDiceUsed,
      awardedBgMilestones: [...model.atreides.awardedBgMilestones],
      eyesOfIbadActive: model.atreides.eyesOfIbadActive,
    },
    stretchGoals: {
      oldMan: { ...model.stretchGoals.oldMan },
      iakinNefudInPlay: model.stretchGoals.iakinNefudInPlay,
      ladyFenringInPlay: model.stretchGoals.ladyFenringInPlay,
      drYuehLoyalty: model.stretchGoals.drYuehLoyalty,
    },
    smugglers: { ...model.smugglers },
    desertWar: {
      harkonnenTokensTotal: model.desertWar.harkonnenTokensTotal,
      harkonnenTokensSpent: model.desertWar.harkonnenTokensSpent,
      removedFremenCamps: [...model.desertWar.removedFremenCamps],
      sandridersCardSpent: model.desertWar.sandridersCardSpent,
      escortInLegionAreaId: model.desertWar.escortInLegionAreaId,
    },
    spacingGuild: {
      harkonnenHeighliner: { ...model.spacingGuild.harkonnenHeighliner },
      atreidesHeighliner: { ...model.spacingGuild.atreidesHeighliner },
      staysInPlay: [...model.spacingGuild.staysInPlay],
      pendingAtreidesLanding: model.spacingGuild.pendingAtreidesLanding,
    },
    matchLog: model.matchLog.map((entry) => ({ ...entry })),
    board: {
      areas: Object.fromEntries(
        Object.entries(model.board.areas).map(([id, area]) => [
          id,
          {
            harkonnenLegion: area.harkonnenLegion
              ? { ...area.harkonnenLegion }
              : null,
            atreidesLegion: area.atreidesLegion ? { ...area.atreidesLegion } : null,
            hasHarvester: area.hasHarvester,
            ...(area.hasSmugglerHarvester
              ? { hasSmugglerHarvester: true }
              : {}),
            hasWormsign: area.hasWormsign,
            hasSandworm: area.hasSandworm,
            ...(area.fremenCampSymbol
              ? { fremenCampSymbol: area.fremenCampSymbol }
              : {}),
            ...(area.suspensorTroopers
              ? { suspensorTroopers: area.suspensorTroopers }
              : {}),
            ...(area.rocketLaunchers
              ? { rocketLaunchers: area.rocketLaunchers }
              : {}),
            ...(area.sandriders ? { sandriders: area.sandriders } : {}),
            settlementDestroyed: area.settlementDestroyed,
            sietchRank: area.sietchRank,
          },
        ]),
      ),
      airZones: { ...model.board.airZones },
      familyAtomicsTarget: model.board.familyAtomicsTarget ?? null,
    },
    config: {
      combatEndRule: model.config.combatEndRule,
      soundEnabled: model.config.soundEnabled,
      botBrain: model.config.botBrain,
      botDeckMode: model.config.botDeckMode,
      gameMode: model.config.gameMode,
      expansionAutomationMode: model.config.expansionAutomationMode,
      appControls: { ...model.config.appControls },
      expansions: { ...model.config.expansions },
      possibleFutures: { ...model.config.possibleFutures },
    },
  };
}

export function trySessionWireToModel(
  raw: unknown,
  fallbackBoard: BoardState,
  fallbackBotDecks: BotPlanningDecksState = EMPTY_BOT_DECKS,
): GameSession | null {
  const result = gameSessionWireSchema.safeParse(raw);
  if (!result.success) {
    return null;
  }
  const parsed = result.data;
  const resolvedBoard: BoardState = parsed.board
    ? {
        areas: {
          ...fallbackBoard.areas,
          ...Object.fromEntries(
            Object.entries(parsed.board.areas).filter(
              ([id]) => id in fallbackBoard.areas,
            ),
          ),
        },
        airZones: {
          ...fallbackBoard.airZones,
          ...parsed.board.airZones,
        },
        familyAtomicsTarget: parsed.board.familyAtomicsTarget ?? null,
      }
    : fallbackBoard;

  return {
    id: parsed.id,
    round: parsed.round,
    phase: parsed.phase,
    supremacy: parsed.supremacy,
    spiceReserve: parsed.spiceReserve,
    imperiumLevels: {
      CHOAM: parsed.imperiumLevels.CHOAM,
      SPACING_GUILD: parsed.imperiumLevels.SPACING_GUILD,
      LANDSRAAD: parsed.imperiumLevels.LANDSRAAD,
    },
    activeBans: parsed.activeBans,
    unlockedBonusDice: parsed.unlockedBonusDice,
    spentDice: parsed.spentDice,
    lastRolledDie: parsed.lastRolledDie,
    lastRollRerolls: parsed.lastRollRerolls,
    regenerationTank: parsed.regenerationTank,
    recentlyExitedLeaders: parsed.recentlyExitedLeaders,
    reinforcementsDeckCount: parsed.reinforcementsDeckCount,
    lastDiscardDeck: parsed.lastDiscardDeck,
    botDecks: parsed.botDecks ?? fallbackBotDecks,
    activeMentat: parsed.activeMentat
      ? {
          mode: parsed.activeMentat.mode,
          modeLabelPt: parsed.activeMentat.modeLabelPt,
          queue: parsed.activeMentat.queue.map((item) => ({
            instanceId: item.instanceId,
            cardId: item.cardId,
            deck: item.deck,
            status: item.status,
            ...(item.chainedFrom ? { chainedFrom: item.chainedFrom } : {}),
            ...(item.appliedStepsPt
              ? { appliedStepsPt: [...item.appliedStepsPt] }
              : {}),
            ...(item.manualFollowUpPt
              ? { manualFollowUpPt: [...item.manualFollowUpPt] }
              : {}),
            ...(item.combatTrigger
              ? { combatTrigger: { ...item.combatTrigger } }
              : {}),
          })),
        }
      : null,
    tacticalDeck: parsed.tacticalDeck,
    tacticalDiscard: parsed.tacticalDiscard,
    harvestingSectorCard: parsed.harvestingSectorCard,
    targetSietchCard: parsed.targetSietchCard,
    destroyedSietches: parsed.destroyedSietches,
    hawatSchemingSetAside: parsed.hawatSchemingSetAside,
    hawatSchemingCount:
      parsed.hawatSchemingCount ?? (parsed.hawatSchemingSetAside ? 1 : 0),
    spentLeaderCards: parsed.spentLeaderCards ?? [],
    emperorShaddamInPlay: parsed.emperorShaddamInPlay ?? false,
    feydEnteredEarly: parsed.feydEnteredEarly ?? false,
    brainPlan: parsed.brainPlan ?? null,
    atreides: parsed.atreides
      ? {
          ...parsed.atreides,
          eyesOfIbadActive: parsed.atreides.eyesOfIbadActive ?? false,
        }
      : DEFAULT_ATREIDES_STATE,
    stretchGoals: parsed.stretchGoals
      ? {
          oldMan: { ...parsed.stretchGoals.oldMan },
          iakinNefudInPlay: parsed.stretchGoals.iakinNefudInPlay,
          ladyFenringInPlay: parsed.stretchGoals.ladyFenringInPlay,
          drYuehLoyalty: parsed.stretchGoals.drYuehLoyalty,
        }
      : DEFAULT_STRETCH_GOALS_STATE,
    smugglers: parsed.smugglers
      ? { ...parsed.smugglers }
      : DEFAULT_SMUGGLERS_STATE,
    desertWar: parsed.desertWar
      ? {
          harkonnenTokensTotal: parsed.desertWar.harkonnenTokensTotal,
          harkonnenTokensSpent: parsed.desertWar.harkonnenTokensSpent,
          removedFremenCamps: [...parsed.desertWar.removedFremenCamps],
          sandridersCardSpent: parsed.desertWar.sandridersCardSpent,
          escortInLegionAreaId: parsed.desertWar.escortInLegionAreaId,
        }
      : DEFAULT_DESERT_WAR_STATE,
    spacingGuild: parsed.spacingGuild
      ? {
          harkonnenHeighliner: { ...parsed.spacingGuild.harkonnenHeighliner },
          atreidesHeighliner: { ...parsed.spacingGuild.atreidesHeighliner },
          staysInPlay: [...parsed.spacingGuild.staysInPlay],
          pendingAtreidesLanding: parsed.spacingGuild.pendingAtreidesLanding,
        }
      : DEFAULT_SPACING_GUILD_STATE,
    matchLog: parsed.matchLog ?? [],
    board: resolvedBoard,
    config: (() => {
      const expansions = parsed.config.expansions ?? DEFAULT_EXPANSIONS_CONFIG;
      const anyExpOn =
        expansions.stretchGoals ||
        expansions.smugglers ||
        expansions.desertWar ||
        expansions.spacingGuild;
      const botDeckMode = parsed.config.botDeckMode ?? 'DIGITAL';
      return {
        combatEndRule: parsed.config.combatEndRule,
        soundEnabled: parsed.config.soundEnabled ?? true,
        botBrain: parsed.config.botBrain ?? 'MAHDI',
        botDeckMode,
        gameMode: parsed.config.gameMode ?? (anyExpOn ? 'SOLO_EXPANDED' : 'CORE_PURE'),
        expansionAutomationMode: parsed.config.expansionAutomationMode ?? 'AUTO',
        appControls: parsed.config.appControls ?? {
          ...DEFAULT_APP_CONTROLS,
          botDecks: botDeckMode === 'DIGITAL',
        },
        expansions,
        possibleFutures:
          parsed.config.possibleFutures ?? DEFAULT_POSSIBLE_FUTURES_CONFIG,
      };
    })(),
  };
}
