import {
  EMPTY_LEGION_COMPOSITION,
  STACKING_LIMIT,
  type BoardState,
} from '../models/board';
import type { GameSession, LegionComposition } from '../models/game';
import {
  ARRAKIS_AREA_BY_ID,
  countLegionUnits,
  getEffectiveAreaNeighbors,
  hasAnyHarkonnenForces,
} from './arrakis_map';

export interface AtreidesReachOptions {
  readonly adjacentMoveIds: readonly string[];
  readonly sandridingMoveIds: readonly string[];
  readonly attackableTargetIds: readonly string[];
}

function isFreeForAtreidesMove(board: BoardState, areaId: string): boolean {
  const spec = ARRAKIS_AREA_BY_ID[areaId];
  const state = board.areas[areaId];
  if (!spec || !state) return false;
  const hasActiveHarkonnenSettlement =
    spec.settlement !== undefined && !state.settlementDestroyed;
  return (
    !hasActiveHarkonnenSettlement &&
    !hasAnyHarkonnenForces(state) &&
    !state.hasSandworm
  );
}

function isAttackableByAtreides(board: BoardState, areaId: string): boolean {
  const spec = ARRAKIS_AREA_BY_ID[areaId];
  const state = board.areas[areaId];
  if (!spec || !state) return false;
  const hasActiveHarkonnenSettlement =
    spec.settlement !== undefined && !state.settlementDestroyed;
  return hasAnyHarkonnenForces(state) || hasActiveHarkonnenSettlement;
}

/**
 * Calcula destinos válidos para uma legião Atreides em `fromAreaId`:
 * - Movimento adjacente (áreas livres de Harkonnen/Settlements/Sandworms)
 * - Sandriding (atravessa áreas consecutivas com Wormsign ou Sandworm, sem inimigos; destino final não pode ter Sandworm)
 * - Ataques (áreas adjacentes ou alcançáveis via Sandriding com forças ou Settlement Harkonnen)
 */
export function getAtreidesReachOptions(
  board: BoardState,
  fromAreaId: string,
): AtreidesReachOptions {
  const startSpec = ARRAKIS_AREA_BY_ID[fromAreaId];
  const startState = board.areas[fromAreaId];
  if (!startSpec || !startState || countLegionUnits(startState.atreidesLegion) === 0) {
    return { adjacentMoveIds: [], sandridingMoveIds: [], attackableTargetIds: [] };
  }

  const adjacentMoveSet = new Set<string>();
  const attackableSet = new Set<string>();

  const startNeighbors = getEffectiveAreaNeighbors(fromAreaId, board);
  for (const nId of startNeighbors) {
    if (isFreeForAtreidesMove(board, nId)) {
      adjacentMoveSet.add(nId);
    }
    if (isAttackableByAtreides(board, nId)) {
      attackableSet.add(nId);
    }
  }

  // BFS através de áreas consecutivas com Wormsign ou Sandworm (sem legiões Harkonnen)
  const sandVisited = new Set<string>();
  const queue: string[] = [];

  for (const nId of startNeighbors) {
    const nState = board.areas[nId];
    if (
      nState &&
      (nState.hasWormsign || nState.hasSandworm) &&
      !hasAnyHarkonnenForces(nState)
    ) {
      sandVisited.add(nId);
      queue.push(nId);
    }
  }

  const sandridingMoveSet = new Set<string>();
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    for (const nextId of getEffectiveAreaNeighbors(currentId, board)) {
      if (nextId === fromAreaId) continue;
      const nextState = board.areas[nextId];
      if (!nextState) continue;

      // Pode parar adjacente a um Wormsign/Sandworm (ou em cima de Wormsign sem Sandworm)
      if (isFreeForAtreidesMove(board, nextId) && !adjacentMoveSet.has(nextId)) {
        sandridingMoveSet.add(nextId);
      }
      if (isAttackableByAtreides(board, nextId)) {
        attackableSet.add(nextId);
      }

      if (
        !sandVisited.has(nextId) &&
        (nextState.hasWormsign || nextState.hasSandworm) &&
        !hasAnyHarkonnenForces(nextState)
      ) {
        sandVisited.add(nextId);
        queue.push(nextId);
      }
    }
  }

  return {
    adjacentMoveIds: [...adjacentMoveSet],
    sandridingMoveIds: [...sandridingMoveSet],
    attackableTargetIds: [...attackableSet],
  };
}

/**
 * Move uma legião Atreides de `fromAreaId` para `toAreaId` respeitando o Stacking Limit (6)
 * e removendo qualquer Harvester desprotegido no destino.
 */
export function moveAtreidesLegion(
  session: GameSession,
  fromAreaId: string,
  toAreaId: string,
): GameSession {
  if (fromAreaId === toAreaId) return session;
  const fromState = session.board.areas[fromAreaId];
  const toState = session.board.areas[toAreaId];
  if (!fromState || !toState || !fromState.atreidesLegion) return session;

  const incoming = fromState.atreidesLegion;
  const existingDest = toState.atreidesLegion ?? EMPTY_LEGION_COMPOSITION;
  const freeSlots = Math.max(0, STACKING_LIMIT - countLegionUnits(existingDest));

  const moveFedaykin = Math.min(incoming.specialEliteUnits, freeSlots);
  let slotsLeft = freeSlots - moveFedaykin;
  const moveElite = Math.min(incoming.eliteUnits, slotsLeft);
  slotsLeft -= moveElite;
  const moveRegular = Math.min(incoming.regularUnits, slotsLeft);
  slotsLeft -= moveRegular;
  const moveTokens = Math.min(incoming.deploymentTokens, slotsLeft);

  const remFedaykin = incoming.specialEliteUnits - moveFedaykin;
  const remElite = incoming.eliteUnits - moveElite;
  const remRegular = incoming.regularUnits - moveRegular;
  const remTokens = incoming.deploymentTokens - moveTokens;
  const hasLeftover = remFedaykin + remElite + remRegular + remTokens > 0;

  const mergedDest: LegionComposition = {
    regularUnits: existingDest.regularUnits + moveRegular,
    eliteUnits: existingDest.eliteUnits + moveElite,
    specialEliteUnits: existingDest.specialEliteUnits + moveFedaykin,
    deploymentTokens: existingDest.deploymentTokens + moveTokens,
    genericLeaders: existingDest.genericLeaders + incoming.genericLeaders,
    namedLeaders: existingDest.namedLeaders + incoming.namedLeaders,
  };

  const leftoverOrigin: LegionComposition | null = hasLeftover
    ? {
        regularUnits: remRegular,
        eliteUnits: remElite,
        specialEliteUnits: remFedaykin,
        deploymentTokens: remTokens,
        genericLeaders: 0,
        namedLeaders: 0,
      }
    : null;

  return {
    ...session,
    board: {
      ...session.board,
      areas: {
        ...session.board.areas,
        [fromAreaId]: {
          ...fromState,
          atreidesLegion: leftoverOrigin,
        },
        [toAreaId]: {
          ...toState,
          atreidesLegion: mergedDest,
          hasHarvester: false, // Entrar em área com Harvester desprotegido remove o Harvester
        },
      },
    },
  };
}
