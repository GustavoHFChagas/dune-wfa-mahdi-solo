import {
  EMPTY_LEGION_COMPOSITION,
  type ActiveCombatContext,
  type BotAutonomousDecision,
  type CombatOutcomeInput,
} from '../models/board';
import type { GameSession, LegionComposition } from '../models/game';
import { ARRAKIS_AREA_BY_ID, countLegionUnits } from './arrakis_map';
import { drawValidTargetSietch } from './tactical_deck';

function normalizeSurvivingLegion(
  legion: LegionComposition,
): LegionComposition | null {
  return countLegionUnits(legion) > 0 ? legion : null;
}

/**
 * Constrói o contexto de combate vinculado ao mapa a partir de uma decisão A1/A2 do Bot.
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
    attackerAreaId: attackerSpec.id,
    attackerAreaName: attackerSpec.name,
    defenderAreaId: defenderSpec.id,
    defenderAreaName: defenderSpec.name,
    isSietchAttack,
    sietchId: isSietchAttack ? (defenderSpec.sietchId ?? null) : null,
    sietchRank: defenderState.sietchRank,
    usedOrnithopterAirZone: decision.highlightedAirZoneIds[0] ?? null,
    initialHarkonnen: attackerState.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION,
    initialAtreides: defenderState.atreidesLegion ?? EMPTY_LEGION_COMPOSITION,
  };
}

/**
 * Aplica o resultado de um combate da Calculadora E de volta ao GameSession & Mapa:
 * - Atualiza baixas das legiões Harkonnen e Atreides.
 * - Consome Ornithopter na Air Zone caso tenha sido usado no ataque A1.
 * - Se `advanceHarkonnenIntoTarget` for true e houver sobreviventes Harkonnen:
 *   - Move a legião Harkonnen para a área alvo (e coloca 2 Deployment Tokens se deixou Settlement Harkonnen ativo!).
 *   - Se a área alvo continha um Sietch ativo: marca como destruído, soma `sietchRank` em Supremacy (máx. 10)
 *     e, se era o [TS] atual, sorteia automaticamente um novo [TS] válido!
 */
export function applyCombatOutcomeToSession(
  session: GameSession,
  outcome: CombatOutcomeInput,
): GameSession {
  const { context, advanceHarkonnenIntoTarget } = outcome;
  const attackerSpec = ARRAKIS_AREA_BY_ID[context.attackerAreaId];
  const defenderSpec = ARRAKIS_AREA_BY_ID[context.defenderAreaId];
  const prevAttackerState = session.board.areas[context.attackerAreaId];
  const prevDefenderState = session.board.areas[context.defenderAreaId];

  if (!attackerSpec || !defenderSpec || !prevAttackerState || !prevDefenderState) {
    return session;
  }

  const survivingHarkonnen = normalizeSurvivingLegion(outcome.finalHarkonnen);
  const survivingAtreides = normalizeSurvivingLegion(outcome.finalAtreides);

  const nextAirZones = context.usedOrnithopterAirZone
    ? { ...session.board.airZones, [context.usedOrnithopterAirZone]: null }
    : session.board.airZones;

  const canAdvance =
    advanceHarkonnenIntoTarget &&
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
    // Move legião Harkonnen para a área conquistada
    nextDefenderHarkonnen = survivingHarkonnen;

    // Se deixou um Settlement Harkonnen ativo, coloca 2 Harkonnen Deployment Tokens lá
    const leftActiveSettlement =
      attackerSpec.settlement !== undefined &&
      !prevAttackerState.settlementDestroyed;
    nextAttackerLegion = leftActiveSettlement
      ? { ...EMPTY_LEGION_COMPOSITION, deploymentTokens: 2 }
      : null;

    // Se conquistou um Sietch ativo: destrói Sietch, soma Rank em Supremacy e troca [TS] se necessário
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
    destroyedSietches: nextDestroyedSietches,
    targetSietchCard: nextTargetSietchCard,
    tacticalDeck: nextTacticalDeck,
    tacticalDiscard: nextTacticalDiscard,
    board: {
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
