import {
  EMPTY_LEGION_COMPOSITION,
  type AirVehicleType,
  type AirZoneId,
  type AirZoneSpec,
  type AreaBoardState,
  type BoardState,
  type FamilyAtomicsOptionSpec,
  type FamilyAtomicsTargetId,
  type MapAreaSpec,
  type MapSectorId,
  type TerrainType,
} from '../models/board';
import type { LegionComposition, SectorId, SietchId } from '../models/game';
import {
  ARRAKIS_AREAS_DATA,
  ARRAKIS_IMPASSABLE_BORDERS,
} from './arrakis_map_data';

export { ARRAKIS_IMPASSABLE_BORDERS };

/**
 * 8 Air Zones reais de Arrakis (coordenadas no espaço SVG 1000x700 traçadas do tabuleiro).
 */
export const ARRAKIS_AIR_ZONES: readonly AirZoneSpec[] = [
  {
    id: 'AZ_NW_BORDER',
    name: 'Air Zone NW',
    x: 285.6,
    y: 242.8,
    connectedSectors: ['OUTER_NW', 'CENTRAL_NW'],
    isCentralToCentral: false,
  },
  {
    id: 'AZ_NE_BORDER',
    name: 'Air Zone NE',
    x: 706.2,
    y: 199.6,
    connectedSectors: ['OUTER_NE', 'CENTRAL_NE'],
    isCentralToCentral: false,
  },
  {
    id: 'AZ_SE_BORDER',
    name: 'Air Zone SE',
    x: 663.0,
    y: 622.7,
    connectedSectors: ['OUTER_SE', 'CENTRAL_SE'],
    isCentralToCentral: false,
  },
  {
    id: 'AZ_SW_BORDER',
    name: 'Air Zone SW',
    x: 302.1,
    y: 604.3,
    connectedSectors: ['OUTER_SW', 'CENTRAL_SW'],
    isCentralToCentral: false,
  },
  {
    id: 'AZ_CENTRAL_N',
    name: 'Air Zone Central N',
    x: 473.5,
    y: 269.4,
    connectedSectors: ['CENTRAL_NW', 'CENTRAL_NE'],
    isCentralToCentral: true,
  },
  {
    id: 'AZ_CENTRAL_E',
    name: 'Air Zone Central E',
    x: 637.6,
    y: 433.3,
    connectedSectors: ['CENTRAL_NE', 'CENTRAL_SE'],
    isCentralToCentral: true,
  },
  {
    id: 'AZ_CENTRAL_S',
    name: 'Air Zone Central S',
    x: 473.4,
    y: 597.2,
    connectedSectors: ['CENTRAL_SW', 'CENTRAL_SE'],
    isCentralToCentral: true,
  },
  {
    id: 'AZ_CENTRAL_W',
    name: 'Air Zone Central W',
    x: 310.4,
    y: 432.7,
    connectedSectors: ['CENTRAL_NW', 'CENTRAL_SW'],
    isCentralToCentral: true,
  },
] as const;

export const ARRAKIS_AREAS: readonly MapAreaSpec[] = ARRAKIS_AREAS_DATA;

export const ARRAKIS_AREA_BY_ID: Readonly<Record<string, MapAreaSpec>> =
  Object.fromEntries(ARRAKIS_AREAS.map((area) => [area.id, area]));

export const ARRAKIS_AIR_ZONE_BY_ID: Readonly<Record<AirZoneId, AirZoneSpec>> =
  Object.fromEntries(ARRAKIS_AIR_ZONES.map((az) => [az.id, az])) as Readonly<
    Record<AirZoneId, AirZoneSpec>
  >;

export const SIETCH_AREA_ID_BY_SIETCH: Readonly<Record<SietchId, string>> =
  Object.fromEntries(
    ARRAKIS_AREAS.filter((a) => a.sietchId !== undefined).map((a) => [
      a.sietchId!,
      a.id,
    ]),
  ) as Readonly<Record<SietchId, string>>;

export function toTacticalSector(sector: MapSectorId): SectorId {
  if (sector.startsWith('CENTRAL_')) return 'CENTRAL';
  return sector as SectorId;
}

export function areaMatchesTacticalSector(
  area: MapAreaSpec,
  tacticalSector: SectorId,
): boolean {
  if (area.isAllCentral) return tacticalSector === 'CENTRAL';
  return toTacticalSector(area.sector) === tacticalSector;
}

export function getAreaMapSectors(area: MapAreaSpec): readonly MapSectorId[] {
  if (area.isAllCentral) {
    return ['CENTRAL_NW', 'CENTRAL_NE', 'CENTRAL_SE', 'CENTRAL_SW'];
  }
  return [area.sector];
}

export function getConnectedAirZonesForArea(area: MapAreaSpec): readonly AirZoneSpec[] {
  if (area.isAllCentral) {
    // Regra oficial: North Pole é conectado a todas as Air Zones
    return ARRAKIS_AIR_ZONES;
  }
  return ARRAKIS_AIR_ZONES.filter((az) =>
    az.connectedSectors.includes(area.sector),
  );
}

export function getConnectedAirZonesForTacticalSector(
  sector: SectorId,
): readonly AirZoneSpec[] {
  if (sector === 'CENTRAL') {
    return ARRAKIS_AIR_ZONES;
  }
  return ARRAKIS_AIR_ZONES.filter((az) =>
    az.connectedSectors.includes(sector as MapSectorId),
  );
}

export function getAdjacentTacticalSectors(sector: SectorId): readonly SectorId[] {
  switch (sector) {
    case 'OUTER_NW':
      return ['CENTRAL', 'OUTER_NE', 'OUTER_SW'];
    case 'OUTER_NE':
      return ['CENTRAL', 'OUTER_NW', 'OUTER_SE'];
    case 'OUTER_SE':
      return ['CENTRAL', 'OUTER_NE', 'OUTER_SW'];
    case 'OUTER_SW':
      return ['CENTRAL', 'OUTER_NW', 'OUTER_SE'];
    case 'CENTRAL':
      return ['OUTER_NW', 'OUTER_NE', 'OUTER_SE', 'OUTER_SW'];
  }
}

export function countLegionUnits(legion: LegionComposition | null): number {
  if (!legion) return 0;
  return (
    legion.regularUnits +
    legion.eliteUnits +
    legion.specialEliteUnits +
    legion.deploymentTokens
  );
}

export function countLegionLeaders(legion: LegionComposition | null): number {
  if (!legion) return 0;
  return legion.genericLeaders + legion.namedLeaders;
}

export function hasAnyHarkonnenForces(areaState: AreaBoardState | undefined): boolean {
  if (!areaState) return false;
  return countLegionUnits(areaState.harkonnenLegion) > 0;
}

export function hasAnyAtreidesForces(areaState: AreaBoardState | undefined): boolean {
  if (!areaState) return false;
  return countLegionUnits(areaState.atreidesLegion) > 0;
}

export function isDesertTerrain(terrain: MapAreaSpec['terrain']): boolean {
  return terrain === 'DESERT' || terrain === 'DEEP_DESERT';
}

/**
 * Especificação oficial dos 3 tokens de Family Atomics (Rulebook págs. 29–30).
 * Rimwall West também rompe as 2 bordas vermelhas intransponíveis (rimwall-west <-> s1-4 / s1-5).
 */
export const FAMILY_ATOMICS_OPTIONS: readonly FamilyAtomicsOptionSpec[] = [
  {
    id: 'splintered-rock',
    nameEn: 'Splintered Rock',
    exposedPlateauIds: ['hagga-basin'],
    exposedPlateauNamesPt: ['Hagga Basin'],
    breachedBorders: [],
    summaryPt:
      'Splintered Rock vira Deserto (aceita Wormsigns e Sandworms) e expõe Hagga Basin a Coriolis Storms e ataques de Sandworms.',
  },
  {
    id: 'hole-in-the-rock',
    nameEn: 'Hole in the Rock',
    exposedPlateauIds: ['imperial-basin'],
    exposedPlateauNamesPt: ['Imperial Basin'],
    breachedBorders: [],
    summaryPt:
      'Hole in the Rock vira Deserto (aceita Wormsigns e Sandworms) e expõe Imperial Basin a Coriolis Storms e ataques de Sandworms.',
  },
  {
    id: 'rimwall-west',
    nameEn: 'Rimwall West',
    exposedPlateauIds: ['imperial-basin', 'arrakeen'],
    exposedPlateauNamesPt: ['Imperial Basin', 'Arrakeen'],
    breachedBorders: [
      ['rimwall-west', 's1-4'],
      ['rimwall-west', 's1-5'],
    ],
    summaryPt:
      'Rimwall West vira Deserto, rompe a Shield Wall intransponível para S1-4 e S1-5, e expõe Imperial Basin e Arrakeen a Coriolis Storms e ataques de Sandworms.',
  },
] as const;

export function getFamilyAtomicsOptionSpec(
  target: FamilyAtomicsTargetId,
): FamilyAtomicsOptionSpec {
  return (
    FAMILY_ATOMICS_OPTIONS.find((opt) => opt.id === target) ??
    FAMILY_ATOMICS_OPTIONS[0]!
  );
}

/**
 * Retorna o terreno efetivo da área considerando Family Atomics
 * (a área de Montanha detonada passa a ser DESERT permanentemente).
 */
export function getEffectiveAreaTerrain(
  area: MapAreaSpec,
  board?: Pick<BoardState, 'familyAtomicsTarget'>,
): TerrainType {
  if (board?.familyAtomicsTarget === area.id) {
    return 'DESERT';
  }
  return area.terrain;
}

/**
 * Retorna os vizinhos terrestres efetivos de uma área considerando brechas de Family Atomics
 * (Rimwall West detonada abre passagem terrestre direta com s1-4 e s1-5).
 */
export function getEffectiveAreaNeighbors(
  areaId: string,
  board?: Pick<BoardState, 'familyAtomicsTarget'>,
): readonly string[] {
  const spec = ARRAKIS_AREA_BY_ID[areaId];
  if (!spec) return [];
  if (board?.familyAtomicsTarget !== 'rimwall-west') {
    return spec.neighbors;
  }
  const extra: string[] = [];
  if (areaId === 'rimwall-west') {
    if (!spec.neighbors.includes('s1-4')) extra.push('s1-4');
    if (!spec.neighbors.includes('s1-5')) extra.push('s1-5');
  } else if (areaId === 's1-4' || areaId === 's1-5') {
    if (!spec.neighbors.includes('rimwall-west')) extra.push('rimwall-west');
  }
  return extra.length > 0 ? [...spec.neighbors, ...extra] : spec.neighbors;
}

/**
 * Retorna as bordas vermelhas intransponíveis ativas no tabuleiro
 * (remove rimwall-west <-> s1-4 e rimwall-west <-> s1-5 se Rimwall West foi detonada).
 */
export function getEffectiveImpassableBorders(
  board?: Pick<BoardState, 'familyAtomicsTarget'>,
): readonly (readonly [string, string])[] {
  if (board?.familyAtomicsTarget !== 'rimwall-west') {
    return ARRAKIS_IMPASSABLE_BORDERS;
  }
  return ARRAKIS_IMPASSABLE_BORDERS.filter(
    ([a, b]) =>
      !(
        (a === 'rimwall-west' && (b === 's1-4' || b === 's1-5')) ||
        (b === 'rimwall-west' && (a === 's1-4' || a === 's1-5'))
      ),
  );
}

/**
 * Retorna os IDs dos Platôs Centrais expostos permanentemente por Family Atomics.
 */
export function getExposedCentralPlateauIds(
  board?: Pick<BoardState, 'familyAtomicsTarget'>,
): readonly string[] {
  const target = board?.familyAtomicsTarget;
  if (!target) return [];
  return getFamilyAtomicsOptionSpec(target).exposedPlateauIds;
}

export function isAreaEmpty(
  area: MapAreaSpec,
  areaState: AreaBoardState,
  destroyedSietches: readonly SietchId[],
): boolean {
  const hasActiveSietch =
    area.sietchId !== undefined && !destroyedSietches.includes(area.sietchId);
  const hasActiveSettlement =
    area.settlement !== undefined && !areaState.settlementDestroyed;

  return (
    !hasActiveSietch &&
    !hasActiveSettlement &&
    !hasAnyHarkonnenForces(areaState) &&
    !hasAnyAtreidesForces(areaState) &&
    !areaState.hasHarvester &&
    !areaState.hasWormsign &&
    !areaState.hasSandworm
  );
}

export function isAreaFreeForHarkonnen(
  area: MapAreaSpec,
  areaState: AreaBoardState,
  destroyedSietches: readonly SietchId[],
): boolean {
  const hasActiveSietch =
    area.sietchId !== undefined && !destroyedSietches.includes(area.sietchId);
  return (
    !hasActiveSietch &&
    !hasAnyAtreidesForces(areaState) &&
    !areaState.hasSandworm
  );
}

export function createEmptyAreaState(): AreaBoardState {
  return {
    harkonnenLegion: null,
    atreidesLegion: null,
    hasHarvester: false,
    hasWormsign: false,
    hasSandworm: false,
    settlementDestroyed: false,
    sietchRank: 1,
  };
}

/**
 * Cria o estado inicial padrão do tabuleiro (Setup 2p/Solo) nas 101 áreas reais:
 * - 6 Settlements Harkonnen guarnecidos (Arrakeen 3R+1E+1B, Carthag 2R+1E+1B, Villages 2R+1B)
 * - 8 Sietches Atreides com 1 Deployment Token + 1 Naib Leader cada
 * - 8 Air Zones vazias
 */
export function createInitialBoardState(): BoardState {
  const areas: Record<string, AreaBoardState> = {};

  for (const area of ARRAKIS_AREAS) {
    let harkonnenLegion: LegionComposition | null = null;
    let atreidesLegion: LegionComposition | null = null;

    if (area.settlement) {
      harkonnenLegion = {
        ...EMPTY_LEGION_COMPOSITION,
        regularUnits: area.settlement.rank === 3 ? 3 : 2,
        eliteUnits: area.settlement.rank >= 2 ? 1 : 0,
        genericLeaders: 1,
      };
    }

    if (area.sietchId) {
      atreidesLegion = {
        ...EMPTY_LEGION_COMPOSITION,
        deploymentTokens: 1,
        genericLeaders: 1,
      };
    }

    areas[area.id] = {
      harkonnenLegion,
      atreidesLegion,
      hasHarvester: false,
      hasWormsign: false,
      hasSandworm: false,
      settlementDestroyed: false,
      sietchRank: 1,
    };
  }

  const airZones: Record<AirZoneId, AirVehicleType> = {
    AZ_NW_BORDER: null,
    AZ_NE_BORDER: null,
    AZ_SE_BORDER: null,
    AZ_SW_BORDER: null,
    AZ_CENTRAL_N: null,
    AZ_CENTRAL_E: null,
    AZ_CENTRAL_S: null,
    AZ_CENTRAL_W: null,
  };

  return { areas, airZones, familyAtomicsTarget: null };
}
