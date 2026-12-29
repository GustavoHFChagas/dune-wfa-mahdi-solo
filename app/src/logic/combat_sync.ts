import {
  EMPTY_LEGION_COMPOSITION,
  type ActiveCombatContext,
  type BotAutonomousDecision,
  type CombatOutcomeInput,
} from '../models/board';
import type {
  GameSession,
  LegionComposition,
  MentatCombatTrigger,
} from '../models/game';
import { ARRAKIS_AREA_BY_ID, countLegionUnits } from './arrakis_map';
import {
  advanceAllPrescienceMarkers,
  applyAtreidesSupremacyMilestones,
} from './atreides_prescience';
import { drawValidTargetSietch } from './tactical_deck';

function normalizeSurvivingLegion(
  legion: LegionComposition,
): LegionComposition | null {
  return countLegionUnits(legion) > 0 ? legion : null;
}

/**
 * Constrói o contexto de combate vinculado ao mapa a partir de uma decisão A1/A2 do Bot Harkonnen.
 */
export function buildCombatContextFromDecision(
  session: GameSession,
  decision: BotAutonomousDecision,
): ActiveCombatContext | null {
  if (
    decision.kind !== 'ATTACK_SIETCH' &&
    decision.kind !== 'ATTACK_LEGION'
  ) {
    return null;
  }

  const arrow = decision.arrows[0];
  if (!arrow) return null;

  const attackerSpec = ARRAKIS_AREA_BY_ID[arrow.fromAreaId];
  const defenderSpec = ARRAKIS_AREA_BY_ID[arrow.toAreaId];
  const attackerState = session.board.areas[arrow.fromAreaId];
  const defenderState = session.board.areas[arrow.toAreaId];

  if (!attackerSpec || !defenderSpec || !attackerState || !defenderState) {
    return null;
  }

  const isSietchAttack =
    decision.kind === 'ATTACK_SIETCH' &&
    defenderSpec.sietchId !== undefined &&
    !session.destroyedSietches.includes(defenderSpec.sietchId);

  return {
    attackerFaction: 'HARKONNEN',
    attackerAreaId: attackerSpec.id,
    attackerAreaName: attackerSpec.name,
    defenderAreaId: defenderSpec.id,
    defenderAreaName: defenderSpec.name,
    isSietchAttack,
    sietchId: isSietchAttack ? (defenderSpec.sietchId ?? null) : null,
    sietchRank: defenderState.sietchRank,
    defendingHarkonnenSettlementRank: 0,
    usedOrnithopterAirZone: decision.highlightedAirZoneIds[0] ?? null,
    initialHarkonnen: attackerState.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION,
    initialAtreides: defenderState.atreidesLegion ?? EMPTY_LEGION_COMPOSITION,
  };
}

/**
 * Constrói o contexto de combate vinculado ao mapa a partir de um ataque disparado
 * por uma Planning Card da Ação MENTAT do Bot.
 */
export function buildCombatContextFromMentatTrigger(
  session: GameSession,
  trigger: MentatCombatTrigger,
): ActiveCombatContext | null {
  const attackerSpec = ARRAKIS_AREA_BY_ID[trigger.attackerAreaId];
  const defenderSpec = ARRAKIS_AREA_BY_ID[trigger.defenderAreaId];
  const attackerState = session.board.areas[trigger.attackerAreaId];
  const defenderState = session.board.areas[trigger.defenderAreaId];
  if (!attackerSpec || !defenderSpec || !attackerState || !defenderState) {
    return null;
  }

  const isSietchAttack =
    defenderSpec.sietchId !== undefined &&
    !session.destroyedSietches.includes(defenderSpec.sietchId);

  return {
    attackerFaction: 'HARKONNEN',
    attackerAreaId: attackerSpec.id,
    attackerAreaName: attackerSpec.name,
    defenderAreaId: defenderSpec.id,
    defenderAreaName: defenderSpec.name,
    isSietchAttack,
    sietchId: isSietchAttack ? (defenderSpec.sietchId ?? null) : null,
    sietchRank: defenderState.sietchRank,
    defendingHarkonnenSettlementRank: 0,
    usedOrnithopterAirZone: null,
    initialHarkonnen: attackerState.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION,
    initialAtreides: defenderState.atreidesLegion ?? EMPTY_LEGION_COMPOSITION,
  };
}

/**
 * Constrói o contexto de combate vinculado ao mapa para um ataque manual do jogador Atreides
 * contra uma legião ou Settlement Harkonnen.
 */
export function buildManualAtreidesCombatContext(
  session: GameSession,
  attackerAreaId: string,
  defenderAreaId: string,
): ActiveCombatContext | null {
  const attackerSpec = ARRAKIS_AREA_BY_ID[attackerAreaId];
  const defenderSpec = ARRAKIS_AREA_BY_ID[defenderAreaId];
  const attackerState = session.board.areas[attackerAreaId];
  const defenderState = session.board.areas[defenderAreaId];

  if (!attackerSpec || !defenderSpec || !attackerState || !defenderState) {
    return null;
  }
  if (countLegionUnits(attackerState.atreidesLegion) === 0) {
    return null;
  }

  const hasActiveHarkonnenSettlement =
    defenderSpec.settlement !== undefined && !defenderState.settlementDestroyed;

  return {
    attackerFaction: 'ATREIDES',
    attackerAreaId: attackerSpec.id,
    attackerAreaName: attackerSpec.name,
    defenderAreaId: defenderSpec.id,
    defenderAreaName: defenderSpec.name,
    isSietchAttack: false,
    sietchId: null,
    sietchRank: 1,
    defendingHarkonnenSettlementRank: hasActiveHarkonnenSettlement
      ? defenderSpec.settlement!.rank
      : 0,
    usedOrnithopterAirZone: null,
    initialHarkonnen: defenderState.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION,
    initialAtreides: attackerState.atreidesLegion ?? EMPTY_LEGION_COMPOSITION,
  };
}

/**
 * Aplica o resultado de um combate da Calculadora E de volta ao GameSession & Mapa.
 * Suporta ataques iniciados por HARKONNEN (A1/A2) e por ATREIDES (turno do jogador).
 */
export function applyCombatOutcomeToSession(
  session: GameSession,
  outcome: CombatOutcomeInput,
): GameSession {
  const { context, advanceWinnerIntoTarget } = outcome;
  const attackerSpec = ARRAKIS_AREA_BY_ID[context.attackerAreaId];
  const defenderSpec = ARRAKIS_AREA_BY_ID[context.defenderAreaId];
  const prevAttackerState = session.board.areas[context.attackerAreaId];
  const prevDefenderState = session.board.areas[context.defenderAreaId];

  if (!attackerSpec || !defenderSpec || !prevAttackerState || !prevDefenderState) {
    return session;
  }

  const survivingHarkonnen = normalizeSurvivingLegion(outcome.finalHarkonnen);
  const survivingAtreides = normalizeSurvivingLegion(outcome.finalAtreides);

  // === CASO 1: ATREIDES ATACOU HARKONNEN ===
  if (context.attackerFaction === 'ATREIDES') {
    const canAtreidesAdvance =
      advanceWinnerIntoTarget &&
      survivingAtreides !== null &&
      survivingHarkonnen === null;

    const nextAttackerAtreides = canAtreidesAdvance ? null : survivingAtreides;
    const nextDefenderAtreides = canAtreidesAdvance
      ? survivingAtreides
      : prevDefenderState.atreidesLegion;
    const destroyedSettlement =
      canAtreidesAdvance &&
      defenderSpec.settlement !== undefined &&
      !prevDefenderState.settlementDestroyed;

    // Regra Oficial & FAQ 3.1: destruir Settlement avança os 3 marcadores de Prescience pelo rank do Settlement
    const nextAtreides =
      destroyedSettlement && defenderSpec.settlement
        ? advanceAllPrescienceMarkers(
            session.atreides,
            defenderSpec.settlement.rank,
          )
        : session.atreides;

    return {
      ...session,
      atreides: nextAtreides,
      board: {
        ...session.board,
        areas: {
          ...session.board.areas,
          [context.attackerAreaId]: {
            ...prevAttackerState,
            atreidesLegion: nextAttackerAtreides,
          },
          [context.defenderAreaId]: {
            ...prevDefenderState,
            harkonnenLegion: survivingHarkonnen,
            atreidesLegion: nextDefenderAtreides,
            hasHarvester: canAtreidesAdvance ? false : prevDefenderState.hasHarvester,
            settlementDestroyed: destroyedSettlement
              ? true
              : prevDefenderState.settlementDestroyed,
          },
        },
      },
    };
  }

  // === CASO 2: HARKONNEN ATACOU ATREIDES / SIETCH (A1 / A2) ===
  const nextAirZones = context.usedOrnithopterAirZone
    ? { ...session.board.airZones, [context.usedOrnithopterAirZone]: null }
    : session.board.airZones;

  const canAdvance =
    advanceWinnerIntoTarget &&
    survivingHarkonnen !== null &&
    survivingAtreides === null;

  let nextAttackerLegion = survivingHarkonnen;
  let nextDefenderHarkonnen = prevDefenderState.harkonnenLegion;
  let nextSupremacy = session.supremacy;
  let nextDestroyedSietches = session.destroyedSietches;
  let nextTargetSietchCard = session.targetSietchCard;
  let nextTacticalDeck = session.tacticalDeck;
  let nextTacticalDiscard = session.tacticalDiscard;

  if (canAdvance) {
    nextDefenderHarkonnen = survivingHarkonnen;

    const leftActiveSettlement =
      attackerSpec.settlement !== undefined &&
      !prevAttackerState.settlementDestroyed;
    nextAttackerLegion = leftActiveSettlement
      ? { ...EMPTY_LEGION_COMPOSITION, deploymentTokens: 2 }
      : null;

    if (
      defenderSpec.sietchId !== undefined &&
      !session.destroyedSietches.includes(defenderSpec.sietchId)
    ) {
      const conqueredSietch = defenderSpec.sietchId;
      nextDestroyedSietches = [...session.destroyedSietches, conqueredSietch];
      nextSupremacy = Math.min(10, session.supremacy + prevDefenderState.sietchRank);

      if (
        session.targetSietchCard?.targetSietch === conqueredSietch &&
        session.harvestingSectorCard
      ) {
        const replacement = drawValidTargetSietch(
          session.tacticalDeck,
          session.harvestingSectorCard.harvestingSector,
          nextDestroyedSietches,
        );
        nextTacticalDiscard = [
          ...session.tacticalDiscard,
          session.targetSietchCard,
          ...replacement.discardedCards,
        ];
        nextTargetSietchCard = replacement.targetSietchCard;
        nextTacticalDeck = replacement.remainingDeck;
      }
    }
  }

  return {
    ...session,
    supremacy: nextSupremacy,
    atreides: applyAtreidesSupremacyMilestones(session.atreides, nextSupremacy),
    destroyedSietches: nextDestroyedSietches,
    targetSietchCard: nextTargetSietchCard,
    tacticalDeck: nextTacticalDeck,
    tacticalDiscard: nextTacticalDiscard,
    board: {
      ...session.board,
      airZones: nextAirZones,
      areas: {
        ...session.board.areas,
        [context.attackerAreaId]: {
          ...prevAttackerState,
          harkonnenLegion: nextAttackerLegion,
        },
        [context.defenderAreaId]: {
          ...prevDefenderState,
          harkonnenLegion: nextDefenderHarkonnen,
          atreidesLegion: survivingAtreides,
        },
      },
    },
  };
}
