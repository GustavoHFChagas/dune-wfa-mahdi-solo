import type {
  BoardState,
  FamilyAtomicsTargetId,
} from '../models/board';
import type { GameSession } from '../models/game';
import {
  ARRAKIS_AREA_BY_ID,
  getEffectiveAreaNeighbors,
  getFamilyAtomicsOptionSpec,
  hasAnyAtreidesForces,
  hasAnyHarkonnenForces,
  isAreaFreeForHarkonnen,
} from './arrakis_map';
import { appendMatchLog } from './match_log';

export const FAMILY_ATOMICS_PRESCIENCE_THRESHOLD = 8;

export interface FamilyAtomicsDisplacementInfo {
  readonly target: FamilyAtomicsTargetId;
  readonly occupantFaction: 'HARKONNEN' | 'ATREIDES' | null;
  readonly freeNeighborIds: readonly string[];
  readonly willBeDestroyedIfDetonated: boolean;
}

export function isFamilyAtomicsUnlocked(session: GameSession): boolean {
  const p = session.atreides.prescience;
  return (
    Math.max(p.kwisatzHaderach, p.sandDwellers, p.jihad) >=
    FAMILY_ATOMICS_PRESCIENCE_THRESHOLD
  );
}

export function canDetonateFamilyAtomics(session: GameSession): boolean {
  return (
    isFamilyAtomicsUnlocked(session) &&
    !session.board.familyAtomicsTarget
  );
}

function isAreaFreeForAtreidesDisplacement(
  board: BoardState,
  areaId: string,
): boolean {
  const spec = ARRAKIS_AREA_BY_ID[areaId];
  const state = board.areas[areaId];
  if (!spec || !state) return false;
  const hasActiveSettlement =
    spec.settlement !== undefined && !state.settlementDestroyed;
  return (
    !hasActiveSettlement &&
    !hasAnyHarkonnenForces(state) &&
    !state.hasSandworm
  );
}

/**
 * Inspeciona se há alguma Legião ocupando a Montanha alvo das Family Atomics
 * e lista as áreas livres adjacentes válidas para deslocamento (regra oficial p. 29).
 */
export function inspectFamilyAtomicsDisplacement(
  session: GameSession,
  target: FamilyAtomicsTargetId,
): FamilyAtomicsDisplacementInfo {
  const areaState = session.board.areas[target];
  const occupantFaction: 'HARKONNEN' | 'ATREIDES' | null =
    hasAnyHarkonnenForces(areaState)
      ? 'HARKONNEN'
      : hasAnyAtreidesForces(areaState)
        ? 'ATREIDES'
        : null;

  if (!occupantFaction) {
    return {
      target,
      occupantFaction: null,
      freeNeighborIds: [],
      willBeDestroyedIfDetonated: false,
    };
  }

  // Usa os vizinhos pós-detonação (o token é colocado sobre a área e a legião é deslocada)
  const postDetonationBoard: BoardState = {
    ...session.board,
    familyAtomicsTarget: target,
  };
  const neighbors = getEffectiveAreaNeighbors(target, postDetonationBoard);
  const freeNeighborIds = neighbors.filter((nId) => {
    const nSpec = ARRAKIS_AREA_BY_ID[nId];
    const nState = session.board.areas[nId];
    if (!nSpec || !nState) return false;
    return occupantFaction === 'HARKONNEN'
      ? isAreaFreeForHarkonnen(nSpec, nState, session.destroyedSietches)
      : isAreaFreeForAtreidesDisplacement(session.board, nId);
  });

  return {
    target,
    occupantFaction,
    freeNeighborIds,
    willBeDestroyedIfDetonated: freeNeighborIds.length === 0,
  };
}

/**
 * Detona permanentemente 1 dos 3 tokens de Family Atomics (Splintered Rock, Hole in the Rock ou Rimwall West):
 * - Altera o terreno efetivo da Montanha para DESERT (aceita Wormsigns e Sandworms)
 * - Se Rimwall West: remove as bordas vermelhas intransponíveis com s1-4 e s1-5
 * - Expõe automaticamente os Platôs Centrais correspondentes a Coriolis Storms e ataques de Sandworms
 * - Desloca eventual Legião presente na área detonada para área livre adjacente (ou destrói se cercada)
 */
export function detonateFamilyAtomics(
  session: GameSession,
  target: FamilyAtomicsTargetId,
  displacementAreaId?: string,
): GameSession {
  if (!canDetonateFamilyAtomics(session)) {
    return session;
  }

  const spec = getFamilyAtomicsOptionSpec(target);
  const displacement = inspectFamilyAtomicsDisplacement(session, target);
  const nextAreas = { ...session.board.areas };
  const targetState = nextAreas[target];
  let displacementNotePt = '';

  if (targetState && displacement.occupantFaction) {
    const chosenDestId =
      displacementAreaId &&
      displacement.freeNeighborIds.includes(displacementAreaId)
        ? displacementAreaId
        : displacement.freeNeighborIds[0];

    if (displacement.occupantFaction === 'HARKONNEN' && targetState.harkonnenLegion) {
      const moving = targetState.harkonnenLegion;
      nextAreas[target] = { ...targetState, harkonnenLegion: null };
      if (chosenDestId && nextAreas[chosenDestId]) {
        const destState = nextAreas[chosenDestId]!;
        const existing = destState.harkonnenLegion;
        nextAreas[chosenDestId] = {
          ...destState,
          harkonnenLegion: existing
            ? {
                regularUnits: existing.regularUnits + moving.regularUnits,
                eliteUnits: existing.eliteUnits + moving.eliteUnits,
                specialEliteUnits:
                  existing.specialEliteUnits + moving.specialEliteUnits,
                genericLeaders: existing.genericLeaders + moving.genericLeaders,
                namedLeaders: existing.namedLeaders + moving.namedLeaders,
                deploymentTokens:
                  existing.deploymentTokens + moving.deploymentTokens,
              }
            : moving,
        };
        displacementNotePt = ` Legião Harkonnen deslocada para ${ARRAKIS_AREA_BY_ID[chosenDestId]?.name ?? chosenDestId}.`;
      } else {
        displacementNotePt =
          ' Legião Harkonnen destruída (sem área livre adjacente).';
      }
    } else if (
      displacement.occupantFaction === 'ATREIDES' &&
      targetState.atreidesLegion
    ) {
      const moving = targetState.atreidesLegion;
      nextAreas[target] = { ...targetState, atreidesLegion: null };
      if (chosenDestId && nextAreas[chosenDestId]) {
        const destState = nextAreas[chosenDestId]!;
        const existing = destState.atreidesLegion;
        nextAreas[chosenDestId] = {
          ...destState,
          atreidesLegion: existing
            ? {
                regularUnits: existing.regularUnits + moving.regularUnits,
                eliteUnits: existing.eliteUnits + moving.eliteUnits,
                specialEliteUnits:
                  existing.specialEliteUnits + moving.specialEliteUnits,
                genericLeaders: existing.genericLeaders + moving.genericLeaders,
                namedLeaders: existing.namedLeaders + moving.namedLeaders,
                deploymentTokens:
                  existing.deploymentTokens + moving.deploymentTokens,
              }
            : moving,
          hasHarvester: false,
        };
        displacementNotePt = ` Legião Atreides deslocada para ${ARRAKIS_AREA_BY_ID[chosenDestId]?.name ?? chosenDestId}.`;
      } else {
        displacementNotePt =
          ' Legião Atreides destruída (sem área livre adjacente).';
      }
    }
  }

  const nextBoard: BoardState = {
    ...session.board,
    areas: nextAreas,
    familyAtomicsTarget: target,
  };

  const breachNote =
    spec.breachedBorders.length > 0
      ? ' Shield Wall rompida (passagem aberta para S1-4 e S1-5).'
      : '';

  return appendMatchLog(
    {
      ...session,
      board: nextBoard,
    },
    'ATREIDES',
    `Family Atomics detonadas em ${spec.nameEn}! Terreno convertido em Deserto.${breachNote} Platôs expostos a Coriolis/Sandworms: ${spec.exposedPlateauNamesPt.join(' e ')}.${displacementNotePt}`,
  );
}
