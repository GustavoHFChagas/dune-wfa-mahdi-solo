import {
  STACKING_LIMIT,
  type AirZoneId,
  type BoardState,
  type MapAreaSpec,
} from '../models/board';
import type { SietchId } from '../models/game';
import {
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
  countLegionUnits,
  getConnectedAirZonesForArea,
  getEffectiveAreaNeighbors,
  getEffectiveAreaTerrain,
  isAreaFreeForHarkonnen,
} from './arrakis_map';

/**
 * Distância BFS mínima entre duas áreas (ignorando bordas intransponíveis,
 * conforme regra solo Harkonnen). Se `respectFreeAreas` for true, apenas
 * áreas intermediárias livres para Harkonnen são atravessadas (destino sempre permitido).
 */
export function computeAreaDistance(
  fromId: string,
  toId: string,
  board: BoardState,
  destroyedSietches: readonly SietchId[],
  respectFreeAreas: boolean,
): number {
  if (fromId === toId) return 0;

  const visited = new Set<string>([fromId]);
  const queue: { id: string; dist: number }[] = [{ id: fromId, dist: 0 }];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const area = ARRAKIS_AREA_BY_ID[current.id];
    if (!area) continue;

    for (const neighborId of getEffectiveAreaNeighbors(current.id, board)) {
      if (neighborId === toId) {
        return current.dist + 1;
      }
      if (visited.has(neighborId)) continue;

      const neighborSpec = ARRAKIS_AREA_BY_ID[neighborId];
      const neighborState = board.areas[neighborId];
      if (!neighborSpec || !neighborState) continue;

      if (
        respectFreeAreas &&
        !isAreaFreeForHarkonnen(neighborSpec, neighborState, destroyedSietches)
      ) {
        continue;
      }

      visited.add(neighborId);
      queue.push({ id: neighborId, dist: current.dist + 1 });
    }
  }

  return Number.POSITIVE_INFINITY;
}

/**
 * Retorna todas as áreas alcançáveis em exatamente 2 passos a partir de `fromId`
 * (usado para Troop-Transport via Ornithopter, que ignora obstáculos no caminho).
 */
export function getAreasExactlyTwoStepsAway(
  fromId: string,
  board?: Pick<BoardState, 'familyAtomicsTarget'>,
): readonly string[] {
  const start = ARRAKIS_AREA_BY_ID[fromId];
  if (!start) return [];

  const firstRing = getEffectiveAreaNeighbors(fromId, board);
  const directNeighbors = new Set<string>([fromId, ...firstRing]);
  const twoAway = new Set<string>();

  for (const n1 of firstRing) {
    for (const n2 of getEffectiveAreaNeighbors(n1, board)) {
      if (!directNeighbors.has(n2)) {
        twoAway.add(n2);
      }
    }
  }

  return [...twoAway];
}

export function findAvailableOrnithopterForArea(
  areaId: string,
  board: BoardState,
): AirZoneId | null {
  const area = ARRAKIS_AREA_BY_ID[areaId];
  if (!area) return null;
  const connected = getConnectedAirZonesForArea(area);
  const withOrni = connected.find((az) => board.airZones[az.id] === 'ORNITHOPTER');
  return withOrni ? withOrni.id : null;
}

function getDistanceToNearestActiveSietch(
  areaId: string,
  board: BoardState,
  destroyedSietches: readonly SietchId[],
): number {
  let best = Number.POSITIVE_INFINITY;
  for (const area of ARRAKIS_AREAS) {
    if (!area.sietchId || destroyedSietches.includes(area.sietchId)) continue;
    const d = computeAreaDistance(areaId, area.id, board, destroyedSietches, false);
    if (d < best) best = d;
  }
  return best;
}

function getTerrainTieScore(
  area: MapAreaSpec,
  board: BoardState,
  hasWormsign: boolean,
): number {
  // Maior é melhor segundo prioridades 3, 4 e 5 do A3:
  // 3. Mountain (30) -> 4. Plateau/Minor Erg (20) -> 5. Desert sem Wormsign (10) -> Desert com Wormsign (0)
  const effectiveTerrain = getEffectiveAreaTerrain(area, board);
  if (effectiveTerrain === 'MOUNTAIN') return 30;
  if (effectiveTerrain === 'PLATEAU' || effectiveTerrain === 'MINOR_ERG') return 20;
  return hasWormsign ? 0 : 10;
}

export interface PlannedMoveStep {
  readonly destinationId: string;
  readonly usedOrnithopterAirZone: AirZoneId | null;
  readonly newDistanceToTarget: number;
  readonly reason: string;
}

/**
 * Escolhe o melhor passo (1 área a pé ou 2 áreas com 1 Ornithopter, se disponível)
 * aproximando a legião em `fromId` até `targetAreaId`, aplicando os 5 critérios
 * de desempate do fluxograma A3 (Mahdi Solo Mode).
 */
export function findBestMoveStepTowardsTarget(
  fromId: string,
  targetAreaId: string,
  board: BoardState,
  destroyedSietches: readonly SietchId[],
  allowOrnithopter: boolean,
  stackingLimit: number = STACKING_LIMIT,
): PlannedMoveStep | null {
  const startSpec = ARRAKIS_AREA_BY_ID[fromId];
  if (!startSpec) return null;

  const currentDistance = computeAreaDistance(
    fromId,
    targetAreaId,
    board,
    destroyedSietches,
    true,
  );
  if (currentDistance <= 1) {
    return null; // Já adjacente ao destino
  }

  interface Candidate {
    readonly destId: string;
    readonly orniZone: AirZoneId | null;
    readonly distToTarget: number;
    readonly endsOnMergeableLegion: boolean;
    readonly distToNearestSietch: number;
    readonly terrainScore: number;
  }

  const candidates: Candidate[] = [];

  const evaluateCandidate = (destId: string, orniZone: AirZoneId | null) => {
    const destSpec = ARRAKIS_AREA_BY_ID[destId];
    const destState = board.areas[destId];
    if (!destSpec || !destState) return;
    if (!isAreaFreeForHarkonnen(destSpec, destState, destroyedSietches)) return;

    const distToTarget = computeAreaDistance(
      destId,
      targetAreaId,
      board,
      destroyedSietches,
      true,
    );
    if (distToTarget >= currentDistance) return;

    const friendlyUnits = countLegionUnits(destState.harkonnenLegion);
    candidates.push({
      destId,
      orniZone,
      distToTarget,
      endsOnMergeableLegion: friendlyUnits > 0 && friendlyUnits < stackingLimit,
      distToNearestSietch: getDistanceToNearestActiveSietch(
        destId,
        board,
        destroyedSietches,
      ),
      terrainScore: getTerrainTieScore(destSpec, board, destState.hasWormsign),
    });
  };

  // Movimentos de 1 passo
  for (const neighborId of getEffectiveAreaNeighbors(fromId, board)) {
    evaluateCandidate(neighborId, null);
  }

  // Movimentos de 2 passos via Ornithopter (se disponível no setor)
  const orniZone = allowOrnithopter
    ? findAvailableOrnithopterForArea(fromId, board)
    : null;
  if (orniZone) {
    for (const twoAwayId of getAreasExactlyTwoStepsAway(fromId, board)) {
      evaluateCandidate(twoAwayId, orniZone);
    }
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    // 0. Menor distância restante até o destino (Shortest Path)
    if (a.distToTarget !== b.distToTarget) return a.distToTarget - b.distToTarget;
    // 1. Terminar em legião Harkonnen abaixo do Stacking Limit
    if (a.endsOnMergeableLegion !== b.endsOnMergeableLegion) {
      return a.endsOnMergeableLegion ? -1 : 1;
    }
    // 2. Mais próximo de qualquer Sietch
    if (a.distToNearestSietch !== b.distToNearestSietch) {
      return a.distToNearestSietch - b.distToNearestSietch;
    }
    // 3, 4, 5. Mountain > Plateau/Minor Erg > Desert sem Wormsign
    if (a.terrainScore !== b.terrainScore) return b.terrainScore - a.terrainScore;
    // Preferir não gastar Ornithopter se empatado em distância e critérios
    if ((a.orniZone !== null) !== (b.orniZone !== null)) {
      return a.orniZone === null ? -1 : 1;
    }
    return a.destId.localeCompare(b.destId);
  });

  const best = candidates[0]!;
  const destName = ARRAKIS_AREA_BY_ID[best.destId]?.name ?? best.destId;
  const reasonParts: string[] = [
    `reduz distância até alvo para ${best.distToTarget}`,
  ];
  if (best.orniZone) reasonParts.push(`usando Ornithopter (${best.orniZone})`);
  if (best.endsOnMergeableLegion) {
    reasonParts.push('prioridade 1: funde com legião abaixo do Stacking Limit');
  } else if (best.terrainScore === 30) {
    reasonParts.push('prioridade 3: termina em Mountain');
  } else if (best.terrainScore === 20) {
    reasonParts.push('prioridade 4: termina em Plateau/Minor Erg');
  } else if (best.terrainScore === 10) {
    reasonParts.push('prioridade 5: deserto sem Wormsign');
  }

  return {
    destinationId: best.destId,
    usedOrnithopterAirZone: best.orniZone,
    newDistanceToTarget: best.distToTarget,
    reason: `Mover para ${destName} (${reasonParts.join('; ')}).`,
  };
}
