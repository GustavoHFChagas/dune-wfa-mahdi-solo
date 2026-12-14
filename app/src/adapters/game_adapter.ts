import type { BoardState } from '../models/board';
import type { GameSession } from '../models/game';
import { gameSessionWireSchema, type GameSessionWire } from '../wire/game_wire';

export function sessionModelToWire(model: GameSession): GameSessionWire {
  return {
    schemaVersion: 5,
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
            hasWormsign: area.hasWormsign,
            hasSandworm: area.hasSandworm,
            settlementDestroyed: area.settlementDestroyed,
            sietchRank: area.sietchRank,
          },
        ]),
      ),
      airZones: { ...model.board.airZones },
    },
    config: {
      combatEndRule: model.config.combatEndRule,
    },
  };
}

export function trySessionWireToModel(
  raw: unknown,
  fallbackBoard: BoardState,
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
    board: resolvedBoard,
    config: {
      combatEndRule: parsed.config.combatEndRule,
    },
  };
}
