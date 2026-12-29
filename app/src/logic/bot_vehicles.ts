import type {
  AirZoneId,
  BoardState,
  BotAutonomousDecision,
  MapAreaSpec,
} from '../models/board';
import type { SectorId, SietchId } from '../models/game';
import {
  ARRAKIS_AIR_ZONES,
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
  SIETCH_AREA_ID_BY_SIETCH,
  areaMatchesTacticalSector,
  getAdjacentTacticalSectors,
  getConnectedAirZonesForArea,
  getConnectedAirZonesForTacticalSector,
  getEffectiveAreaNeighbors,
  getEffectiveAreaTerrain,
  hasAnyAtreidesForces,
  hasAnyHarkonnenForces,
  isAreaEmpty,
  isAreaFreeForHarkonnen,
  isDesertTerrain,
} from './arrakis_map';
import { compareCombatPower } from './combat_power';
import { getAreasExactlyTwoStepsAway } from './pathfinding';

function isAdjacentToEnemyOrSietch(
  area: MapAreaSpec,
  board: BoardState,
  destroyedSietches: readonly SietchId[],
): boolean {
  for (const neighborId of getEffectiveAreaNeighbors(area.id, board)) {
    const nSpec = ARRAKIS_AREA_BY_ID[neighborId];
    const nState = board.areas[neighborId];
    if (!nSpec || !nState) continue;
    const hasActiveSietch =
      nSpec.sietchId !== undefined && !destroyedSietches.includes(nSpec.sietchId);
    if (hasActiveSietch || hasAnyAtreidesForces(nState)) {
      return true;
    }
  }
  return false;
}

/**
 * Seleciona a melhor área de deserto para colocar 1 Harvester dentro de um setor tático
 * seguindo a ordem estrita 1a (Mahdi Solo Mode):
 * 1. Deep Desert vazio NÃO adjacente a Atreides/Sietch
 * 2. Desert vazio NÃO adjacente a Atreides/Sietch
 * 3. Deep Desert livre restante (sem Harvester)
 * 4. Desert livre restante (sem Harvester)
 */
function pickBestHarvesterAreaInSector(
  sector: SectorId,
  board: BoardState,
  destroyedSietches: readonly SietchId[],
): { readonly area: MapAreaSpec; readonly tier: number } | null {
  const candidates = ARRAKIS_AREAS.filter((area) => {
    if (!areaMatchesTacticalSector(area, sector)) return false;
    if (!isDesertTerrain(getEffectiveAreaTerrain(area, board))) return false;
    const state = board.areas[area.id];
    if (!state || state.hasHarvester) return false;
    return isAreaFreeForHarkonnen(area, state, destroyedSietches);
  });

  if (candidates.length === 0) return null;

  const scored = candidates.map((area) => {
    const state = board.areas[area.id]!;
    const empty = isAreaEmpty(area, state, destroyedSietches);
    const safe = !isAdjacentToEnemyOrSietch(area, board, destroyedSietches);
    const isDeep = getEffectiveAreaTerrain(area, board) === 'DEEP_DESERT';

    let tier = 4;
    if (empty && safe && isDeep) tier = 1;
    else if (empty && safe && !isDeep) tier = 2;
    else if (isDeep) tier = 3;
    else tier = 4;

    return { area, tier };
  });

  scored.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    return a.area.id.localeCompare(b.area.id);
  });

  return scored[0] ?? null;
}

/**
 * Fase 1a (Mahdi Solo Mode): Posicionamento autônomo de Harvesters.
 */
export function planHarvestersPlacement(
  board: BoardState,
  harvestingSector: SectorId,
  targetSietchSector: SectorId | null,
  destroyedSietches: readonly SietchId[],
  harvestersToPlace: number,
): BotAutonomousDecision {
  const nextAreas = { ...board.areas };
  let workingBoard: BoardState = { ...board, areas: nextAreas };

  const placedIds: string[] = [];
  const reasons: string[] = [];

  const adjacentSectors = getAdjacentTacticalSectors(harvestingSector).filter(
    (s) => s !== targetSietchSector,
  );
  const sectorSearchOrder: readonly SectorId[] = [
    harvestingSector,
    ...adjacentSectors,
  ];

  for (let i = 0; i < harvestersToPlace; i += 1) {
    let chosen: {
      readonly area: MapAreaSpec;
      readonly tier: number;
      readonly sector: SectorId;
    } | null = null;

    for (const sector of sectorSearchOrder) {
      const pick = pickBestHarvesterAreaInSector(
        sector,
        workingBoard,
        destroyedSietches,
      );
      if (pick) {
        chosen = { ...pick, sector };
        break;
      }
    }

    if (!chosen) {
      reasons.push(
        `Não há mais áreas de deserto elegíveis (${placedIds.length}/${harvestersToPlace} Harvesters colocados).`,
      );
      break;
    }

    const prevState = workingBoard.areas[chosen.area.id]!;
    nextAreas[chosen.area.id] = { ...prevState, hasHarvester: true };
    workingBoard = { ...workingBoard, areas: { ...nextAreas } };
    placedIds.push(chosen.area.id);

    const tierText =
      chosen.tier === 1
        ? 'prioridade 1 (Deep Desert vazio e seguro)'
        : chosen.tier === 2
          ? 'prioridade 2 (Desert vazio e seguro)'
          : chosen.tier === 3
            ? 'prioridade 3 (Deep Desert livre restante)'
            : 'prioridade 4 (Desert livre restante)';
    const fallbackNote =
      chosen.sector !== harvestingSector
        ? ` [setor adjacente ${chosen.sector}, excluindo setor de [TS]]`
        : '';
    reasons.push(`Harvester #${i + 1} → ${chosen.area.name}: ${tierText}${fallbackNote}.`);
  }

  return {
    kind: placedIds.length > 0 ? 'VEHICLE_HARVESTERS' : 'NO_ACTION',
    title: `1a · Posicionar ${placedIds.length} Harvester(s)`,
    summary:
      placedIds.length > 0
        ? `Colocar Harvesters em: ${placedIds.map((id) => ARRAKIS_AREA_BY_ID[id]?.name ?? id).join(', ')}.`
        : 'Nenhuma área livre elegível para posicionar Harvesters.',
    reasons,
    highlightedAreaIds: placedIds,
    highlightedAirZoneIds: [],
    arrows: [],
    proposedBoardState: workingBoard,
    targetSectorHint: harvestingSector,
  };
}

function countProtectedHarvestersInAirZone(
  airZoneId: AirZoneId,
  board: BoardState,
): { readonly total: number; readonly deepDesert: number } {
  const az = ARRAKIS_AIR_ZONES.find((z) => z.id === airZoneId);
  if (!az) return { total: 0, deepDesert: 0 };

  let total = 0;
  let deepDesert = 0;
  for (const area of ARRAKIS_AREAS) {
    const state = board.areas[area.id];
    if (!state?.hasHarvester) continue;
    const connected =
      area.isAllCentral || az.connectedSectors.includes(area.sector);
    if (connected) {
      total += 1;
      if (area.terrain === 'DEEP_DESERT') deepDesert += 1;
    }
  }
  return { total, deepDesert };
}

/**
 * Fase 1b (Mahdi Solo Mode): Posicionamento autônomo de Carryalls e Ornithopters.
 */
export function planAirVehiclesPlacement(
  board: BoardState,
  targetSietchId: SietchId | null,
  destroyedSietches: readonly SietchId[],
  carryallsToPlace: number,
  ornithoptersToPlace: number,
): BotAutonomousDecision {
  const nextAirZones = { ...board.airZones };
  const placedZones: AirZoneId[] = [];
  const reasons: string[] = [];

  // 1. Carryalls nas Air Zones livres que protejam mais Harvesters (desempate: mais Deep Desert)
  for (let i = 0; i < carryallsToPlace; i += 1) {
    const freeZones = ARRAKIS_AIR_ZONES.filter((az) => nextAirZones[az.id] === null);
    if (freeZones.length === 0) break;

    const ranked = freeZones
      .map((az) => ({
        az,
        score: countProtectedHarvestersInAirZone(az.id, board),
      }))
      .sort((a, b) => {
        if (b.score.total !== a.score.total) return b.score.total - a.score.total;
        if (b.score.deepDesert !== a.score.deepDesert) {
          return b.score.deepDesert - a.score.deepDesert;
        }
        return a.az.id.localeCompare(b.az.id);
      });

    const best = ranked[0];
    if (!best) break;
    nextAirZones[best.az.id] = 'CARRYALL';
    placedZones.push(best.az.id);
    reasons.push(
      `Carryall #${i + 1} → ${best.az.name} (protege ${best.score.total} Harvester(s), ${best.score.deepDesert} em Deep Desert).`,
    );
  }

  // 2. Ornithopters:
  // (a) Legiões Harkonnen exatamente a 2 áreas de um Sietch que possam atacar (CP > defensor)
  let remainingOrnis = ornithoptersToPlace;
  const twoAwaySectors = new Set<string>();

  for (const area of ARRAKIS_AREAS) {
    const areaState = board.areas[area.id];
    if (!hasAnyHarkonnenForces(areaState)) continue;
    const harkLegion = areaState!.harkonnenLegion!;

    const twoAway = getAreasExactlyTwoStepsAway(area.id, board);
    const canAttackSietch = twoAway.some((destId) => {
      const destSpec = ARRAKIS_AREA_BY_ID[destId];
      const destState = board.areas[destId];
      if (!destSpec?.sietchId || destroyedSietches.includes(destSpec.sietchId)) {
        return false;
      }
      const defender = destState?.atreidesLegion;
      if (!defender) return true;
      return compareCombatPower(harkLegion, defender) > 0;
    });

    if (canAttackSietch) {
      twoAwaySectors.add(area.id);
    }
  }

  for (const areaId of twoAwaySectors) {
    if (remainingOrnis <= 0) break;
    const areaSpec = ARRAKIS_AREA_BY_ID[areaId]!;
    const freeZone = getConnectedAirZonesForArea(areaSpec).find(
      (az) => nextAirZones[az.id] === null,
    );
    if (freeZone) {
      nextAirZones[freeZone.id] = 'ORNITHOPTER';
      placedZones.push(freeZone.id);
      remainingOrnis -= 1;
      reasons.push(
        `Ornithopter → ${freeZone.name} (dá alcance de ataque de 2 áreas à legião em ${areaSpec.name}).`,
      );
    }
  }

  // (b) Air Zones livres conectadas ao setor do Target Sietch [TS]
  const tsArea = targetSietchId
    ? ARRAKIS_AREA_BY_ID[SIETCH_AREA_ID_BY_SIETCH[targetSietchId]]
    : undefined;
  if (tsArea && remainingOrnis > 0) {
    const tsZones = getConnectedAirZonesForArea(tsArea).filter(
      (az) => nextAirZones[az.id] === null,
    );
    for (const az of tsZones) {
      if (remainingOrnis <= 0) break;
      nextAirZones[az.id] = 'ORNITHOPTER';
      placedZones.push(az.id);
      remainingOrnis -= 1;
      reasons.push(
        `Ornithopter → ${az.name} (conectada ao setor do Target Sietch ${tsArea.name}).`,
      );
    }
  }

  // (c) Air Zones conectando setores adjacentes a [TS], priorizando Central↔Central
  if (remainingOrnis > 0) {
    const tsSector = tsArea
      ? tsArea.isAllCentral || tsArea.sector.startsWith('CENTRAL_')
        ? 'CENTRAL'
        : (tsArea.sector as SectorId)
      : 'CENTRAL';
    const adjSectors = getAdjacentTacticalSectors(tsSector);
    const candidateZones = ARRAKIS_AIR_ZONES.filter(
      (az) => nextAirZones[az.id] === null,
    ).sort((a, b) => {
      // Prioriza Central-to-Central
      if (a.isCentralToCentral !== b.isCentralToCentral) {
        return a.isCentralToCentral ? -1 : 1;
      }
      const aAdj = adjSectors.some((s) =>
        getConnectedAirZonesForTacticalSector(s).some((z) => z.id === a.id),
      );
      const bAdj = adjSectors.some((s) =>
        getConnectedAirZonesForTacticalSector(s).some((z) => z.id === b.id),
      );
      if (aAdj !== bAdj) return aAdj ? -1 : 1;
      return a.id.localeCompare(b.id);
    });

    for (const az of candidateZones) {
      if (remainingOrnis <= 0) break;
      nextAirZones[az.id] = 'ORNITHOPTER';
      placedZones.push(az.id);
      remainingOrnis -= 1;
      reasons.push(
        `Ornithopter → ${az.name} (${az.isCentralToCentral ? 'prioridade Central↔Central' : 'setor adjacente a [TS]'}).`,
      );
    }
  }

  return {
    kind: placedZones.length > 0 ? 'VEHICLE_AIR' : 'NO_ACTION',
    title: `1b · Posicionar ${placedZones.length} Veículo(s) Aéreo(s)`,
    summary:
      placedZones.length > 0
        ? `Air Zones atualizadas: ${placedZones.join(', ')}.`
        : 'Nenhuma Air Zone livre disponível.',
    reasons,
    highlightedAreaIds: [],
    highlightedAirZoneIds: placedZones,
    arrows: [],
    proposedBoardState: { ...board, airZones: nextAirZones },
  };
}
