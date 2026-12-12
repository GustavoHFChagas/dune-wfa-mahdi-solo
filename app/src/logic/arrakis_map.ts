import {
  EMPTY_LEGION_COMPOSITION,
  type AirVehicleType,
  type AirZoneId,
  type AirZoneSpec,
  type AreaBoardState,
  type BoardState,
  type MapAreaSpec,
  type MapSectorId,
} from '../models/board';
import type { LegionComposition, SectorId, SietchId } from '../models/game';

export const ARRAKIS_AIR_ZONES: readonly AirZoneSpec[] = [
  {
    id: 'AZ_NW_BORDER',
    name: 'Air Zone NW',
    x: 286,
    y: 244,
    connectedSectors: ['OUTER_NW', 'CENTRAL_NW'],
    isCentralToCentral: false,
  },
  {
    id: 'AZ_NE_BORDER',
    name: 'Air Zone NE',
    x: 706,
    y: 200,
    connectedSectors: ['OUTER_NE', 'CENTRAL_NE'],
    isCentralToCentral: false,
  },
  {
    id: 'AZ_SE_BORDER',
    name: 'Air Zone SE',
    x: 662,
    y: 618,
    connectedSectors: ['OUTER_SE', 'CENTRAL_SE'],
    isCentralToCentral: false,
  },
  {
    id: 'AZ_SW_BORDER',
    name: 'Air Zone SW',
    x: 304,
    y: 604,
    connectedSectors: ['OUTER_SW', 'CENTRAL_SW'],
    isCentralToCentral: false,
  },
  {
    id: 'AZ_CENTRAL_N',
    name: 'Air Zone Central N',
    x: 473,
    y: 268,
    connectedSectors: ['CENTRAL_NW', 'CENTRAL_NE'],
    isCentralToCentral: true,
  },
  {
    id: 'AZ_CENTRAL_E',
    name: 'Air Zone Central E',
    x: 638,
    y: 432,
    connectedSectors: ['CENTRAL_NE', 'CENTRAL_SE'],
    isCentralToCentral: true,
  },
  {
    id: 'AZ_CENTRAL_S',
    name: 'Air Zone Central S',
    x: 473,
    y: 598,
    connectedSectors: ['CENTRAL_SW', 'CENTRAL_SE'],
    isCentralToCentral: true,
  },
  {
    id: 'AZ_CENTRAL_W',
    name: 'Air Zone Central W',
    x: 310,
    y: 432,
    connectedSectors: ['CENTRAL_NW', 'CENTRAL_SW'],
    isCentralToCentral: true,
  },
] as const;

export const ARRAKIS_AREAS: readonly MapAreaSpec[] = [
  // === CENTRAL HUB ===
  {
    id: 'north-pole',
    name: 'North Pole',
    sector: 'CENTRAL_NW',
    isAllCentral: true,
    terrain: 'MOUNTAIN',
    x: 473,
    y: 432,
    settlement: { name: 'North Pole', rank: 1 },
    neighbors: [
      'wind-pass',
      'splintered-rock',
      'central-ne-basin',
      'false-wall-east',
      'central-se-desert',
      'central-sw-inner',
    ],
  },

  // === CENTRAL NW ===
  {
    id: 'arsunt',
    name: 'Arsunt',
    sector: 'CENTRAL_NW',
    terrain: 'PLATEAU',
    x: 442,
    y: 196,
    settlement: { name: 'Arsunt', rank: 1 },
    neighbors: ['outer-nw-mountain', 'shield-wall-nw', 'hagga-basin', 'carthag', 'broken-land'],
  },
  {
    id: 'hagga-basin',
    name: 'Hagga Basin',
    sector: 'CENTRAL_NW',
    terrain: 'PLATEAU',
    x: 431,
    y: 260,
    settlement: { name: 'Hagga Basin', rank: 1 },
    neighbors: ['arsunt', 'shield-wall-nw', 'splintered-rock', 'carthag', 'hole-in-the-rock'],
  },
  {
    id: 'shield-wall-nw',
    name: 'Shield Wall (NW)',
    sector: 'CENTRAL_NW',
    terrain: 'MOUNTAIN',
    x: 356,
    y: 232,
    neighbors: ['outer-nw-mountain', 'arsunt', 'hagga-basin', 'splintered-rock', 'wind-pass-west', 'bight-of-the-cliff'],
  },
  {
    id: 'splintered-rock',
    name: 'Splintered Rock',
    sector: 'CENTRAL_NW',
    terrain: 'MOUNTAIN',
    x: 422,
    y: 344,
    neighbors: ['shield-wall-nw', 'hagga-basin', 'hole-in-the-rock', 'central-ne-basin', 'north-pole', 'wind-pass'],
  },
  {
    id: 'wind-pass-west',
    name: 'Wind Pass (West)',
    sector: 'CENTRAL_NW',
    terrain: 'DESERT',
    x: 292,
    y: 378,
    neighbors: ['shield-wall-nw', 'bight-of-the-cliff', 'wind-pass', 'central-sw-plateau', 'outer-sw-north-desert'],
  },
  {
    id: 'wind-pass',
    name: 'Wind Pass',
    sector: 'CENTRAL_NW',
    terrain: 'DESERT',
    x: 378,
    y: 398,
    neighbors: ['wind-pass-west', 'splintered-rock', 'north-pole', 'central-sw-inner', 'central-sw-plateau'],
  },

  // === CENTRAL NE ===
  {
    id: 'broken-land',
    name: 'Broken Land',
    sector: 'CENTRAL_NE',
    terrain: 'MOUNTAIN',
    x: 532,
    y: 134,
    neighbors: ['outer-nw-mountain', 'arsunt', 'carthag', 'arrakeen', 'rimwall-west', 'outer-ne-north-desert'],
  },
  {
    id: 'carthag',
    name: 'Carthag',
    sector: 'CENTRAL_NE',
    terrain: 'PLATEAU',
    x: 498,
    y: 214,
    settlement: { name: 'Carthag', rank: 2 },
    neighbors: ['broken-land', 'arsunt', 'hagga-basin', 'hole-in-the-rock', 'arrakeen', 'imperial-basin'],
  },
  {
    id: 'arrakeen',
    name: 'Arrakeen',
    sector: 'CENTRAL_NE',
    terrain: 'PLATEAU',
    x: 574,
    y: 204,
    settlement: { name: 'Arrakeen', rank: 3 },
    neighbors: ['broken-land', 'carthag', 'imperial-basin', 'rimwall-west'],
  },
  {
    id: 'rimwall-west',
    name: 'Rimwall West',
    sector: 'CENTRAL_NE',
    terrain: 'MOUNTAIN',
    x: 642,
    y: 194,
    neighbors: ['broken-land', 'arrakeen', 'imperial-basin', 'shield-wall-ne', 'outer-ne-north-desert', 'outer-ne-mid-desert'],
  },
  {
    id: 'imperial-basin',
    name: 'Imperial Basin',
    sector: 'CENTRAL_NE',
    terrain: 'PLATEAU',
    x: 594,
    y: 278,
    settlement: { name: 'Imperial Basin', rank: 1 },
    neighbors: ['carthag', 'arrakeen', 'rimwall-west', 'shield-wall-ne', 'hole-in-the-rock', 'minor-erg-north'],
  },
  {
    id: 'hole-in-the-rock',
    name: 'Hole in the Rock',
    sector: 'CENTRAL_NE',
    terrain: 'MOUNTAIN',
    x: 546,
    y: 326,
    neighbors: ['hagga-basin', 'splintered-rock', 'carthag', 'imperial-basin', 'minor-erg-north', 'central-ne-basin'],
  },
  {
    id: 'shield-wall-ne',
    name: 'Shield Wall (NE)',
    sector: 'CENTRAL_NE',
    terrain: 'MOUNTAIN',
    x: 718,
    y: 312,
    neighbors: ['rimwall-west', 'imperial-basin', 'minor-erg-north', 'outer-ne-mid-desert', 'gara-kulon', 'pasty-mesa'],
  },
  {
    id: 'minor-erg-north',
    name: 'Minor Erg (North)',
    sector: 'CENTRAL_NE',
    terrain: 'MINOR_ERG',
    x: 648,
    y: 392,
    neighbors: ['imperial-basin', 'hole-in-the-rock', 'shield-wall-ne', 'central-ne-basin', 'minor-erg-south', 'false-wall-east', 'pasty-mesa'],
  },
  {
    id: 'central-ne-basin',
    name: 'Central Basin (NE)',
    sector: 'CENTRAL_NE',
    terrain: 'DESERT',
    x: 534,
    y: 392,
    neighbors: ['splintered-rock', 'hole-in-the-rock', 'minor-erg-north', 'false-wall-east', 'north-pole'],
  },

  // === CENTRAL SE ===
  {
    id: 'false-wall-east',
    name: 'False Wall East',
    sector: 'CENTRAL_SE',
    terrain: 'MOUNTAIN',
    x: 566,
    y: 476,
    neighbors: ['north-pole', 'central-ne-basin', 'minor-erg-north', 'minor-erg-south', 'harg-pass', 'central-se-desert'],
  },
  {
    id: 'minor-erg-south',
    name: 'Minor Erg (South)',
    sector: 'CENTRAL_SE',
    terrain: 'MINOR_ERG',
    x: 666,
    y: 492,
    neighbors: ['minor-erg-north', 'false-wall-east', 'harg-pass', 'false-wall-south', 'pasty-mesa', 'tasmin-sink'],
  },
  {
    id: 'harg-pass',
    name: 'Harg Pass',
    sector: 'CENTRAL_SE',
    terrain: 'MINOR_ERG',
    x: 582,
    y: 548,
    neighbors: ['false-wall-east', 'minor-erg-south', 'false-wall-south', 'central-se-desert'],
  },
  {
    id: 'false-wall-south',
    name: 'False Wall South',
    sector: 'CENTRAL_SE',
    terrain: 'PLATEAU',
    x: 632,
    y: 594,
    neighbors: ['minor-erg-south', 'harg-pass', 'central-se-desert', 'hobars-gap', 'outer-se-desert-south', 'tasmin-sink'],
  },
  {
    id: 'central-se-desert',
    name: 'South Basin (SE)',
    sector: 'CENTRAL_SE',
    terrain: 'DESERT',
    x: 516,
    y: 536,
    neighbors: ['north-pole', 'false-wall-east', 'harg-pass', 'false-wall-south', 'hobars-gap', 'central-sw-inner', 'central-sw-south'],
  },

  // === CENTRAL SW ===
  {
    id: 'central-sw-plateau',
    name: 'False Wall West (N)',
    sector: 'CENTRAL_SW',
    terrain: 'PLATEAU',
    x: 322,
    y: 486,
    neighbors: ['wind-pass-west', 'wind-pass', 'central-sw-inner', 'false-wall-west', 'outer-sw-north-desert'],
  },
  {
    id: 'false-wall-west',
    name: 'False Wall West',
    sector: 'CENTRAL_SW',
    terrain: 'PLATEAU',
    x: 290,
    y: 548,
    neighbors: ['central-sw-plateau', 'central-sw-inner', 'wind-gap', 'outer-sw-plateau-tip', 'outer-sw-north-desert', 'habbanya-ridge'],
  },
  {
    id: 'central-sw-inner',
    name: 'Inner Sands (SW)',
    sector: 'CENTRAL_SW',
    terrain: 'DESERT',
    x: 418,
    y: 504,
    neighbors: ['north-pole', 'wind-pass', 'central-sw-plateau', 'false-wall-west', 'wind-gap', 'central-sw-south', 'central-se-desert'],
  },
  {
    id: 'wind-gap',
    name: 'Wind Gap',
    sector: 'CENTRAL_SW',
    terrain: 'DESERT',
    x: 344,
    y: 582,
    sietchId: 'WIND_GAP',
    neighbors: ['false-wall-west', 'central-sw-inner', 'central-sw-south', 'outer-sw-plateau-tip', 'outer-sw-south-desert'],
  },
  {
    id: 'central-sw-south',
    name: 'Southern Dunes (SW)',
    sector: 'CENTRAL_SW',
    terrain: 'DESERT',
    x: 428,
    y: 610,
    neighbors: ['central-sw-inner', 'wind-gap', 'central-se-desert', 'hobars-gap', 'outer-sw-south-desert'],
  },

  // === OUTER NW ===
  {
    id: 'rock-outcroppings',
    name: 'Rock Outcroppings',
    sector: 'OUTER_NW',
    terrain: 'DEEP_DESERT',
    x: 274,
    y: 54,
    sietchId: 'ROCK_OUTCROPPINGS',
    neighbors: ['outer-nw-north-desert', 'outer-nw-mountain', 'funeral-plain'],
  },
  {
    id: 'outer-nw-north-desert',
    name: 'North Dunes (NW)',
    sector: 'OUTER_NW',
    terrain: 'DESERT',
    x: 404,
    y: 78,
    neighbors: ['rock-outcroppings', 'outer-nw-mountain', 'outer-ne-north-desert'],
  },
  {
    id: 'outer-nw-mountain',
    name: 'North Shield Ridge',
    sector: 'OUTER_NW',
    terrain: 'MOUNTAIN',
    x: 368,
    y: 152,
    neighbors: ['rock-outcroppings', 'outer-nw-north-desert', 'broken-land', 'arsunt', 'shield-wall-nw', 'funeral-plain'],
  },
  {
    id: 'funeral-plain',
    name: 'The Funeral Plain',
    sector: 'OUTER_NW',
    terrain: 'DESERT',
    x: 150,
    y: 174,
    neighbors: ['rock-outcroppings', 'outer-nw-mountain', 'outer-nw-deep-west', 'bight-of-the-cliff'],
  },
  {
    id: 'outer-nw-deep-west',
    name: 'West Erg (NW)',
    sector: 'OUTER_NW',
    terrain: 'DEEP_DESERT',
    x: 56,
    y: 238,
    neighbors: ['funeral-plain', 'bight-of-the-cliff', 'the-great-flat'],
  },
  {
    id: 'bight-of-the-cliff',
    name: 'Bight of the Cliff',
    sector: 'OUTER_NW',
    terrain: 'DESERT',
    x: 184,
    y: 312,
    sietchId: 'BIGHT_OF_THE_CLIFF',
    neighbors: ['funeral-plain', 'outer-nw-deep-west', 'the-great-flat', 'shield-wall-nw', 'wind-pass-west', 'outer-sw-north-desert'],
  },
  {
    id: 'the-great-flat',
    name: 'The Great Flat',
    sector: 'OUTER_NW',
    terrain: 'DEEP_DESERT',
    x: 68,
    y: 376,
    neighbors: ['outer-nw-deep-west', 'bight-of-the-cliff', 'outer-sw-deep-west', 'outer-sw-north-desert'],
  },

  // === OUTER NE ===
  {
    id: 'outer-ne-north-desert',
    name: 'North Sands (NE)',
    sector: 'OUTER_NE',
    terrain: 'DESERT',
    x: 590,
    y: 86,
    neighbors: ['outer-nw-north-desert', 'broken-land', 'rimwall-west', 'sihaya-ridge', 'outer-ne-mid-desert'],
  },
  {
    id: 'sihaya-ridge',
    name: 'Sihaya Ridge',
    sector: 'OUTER_NE',
    terrain: 'DEEP_DESERT',
    x: 816,
    y: 52,
    sietchId: 'SIHAYA_RIDGE',
    neighbors: ['outer-ne-north-desert', 'outer-ne-mid-desert', 'outer-ne-deep-north'],
  },
  {
    id: 'outer-ne-deep-north',
    name: 'Far NE Deep Desert',
    sector: 'OUTER_NE',
    terrain: 'DEEP_DESERT',
    x: 936,
    y: 112,
    neighbors: ['sihaya-ridge', 'outer-ne-mid-desert', 'outer-ne-deep-east'],
  },
  {
    id: 'outer-ne-mid-desert',
    name: 'East Sands (NE)',
    sector: 'OUTER_NE',
    terrain: 'DESERT',
    x: 824,
    y: 198,
    neighbors: ['outer-ne-north-desert', 'sihaya-ridge', 'outer-ne-deep-north', 'outer-ne-deep-east', 'gara-kulon', 'rimwall-west', 'shield-wall-ne'],
  },
  {
    id: 'outer-ne-deep-east',
    name: 'East Deep Desert (NE)',
    sector: 'OUTER_NE',
    terrain: 'DEEP_DESERT',
    x: 944,
    y: 252,
    neighbors: ['outer-ne-deep-north', 'outer-ne-mid-desert', 'gara-kulon', 'outer-ne-deep-se'],
  },
  {
    id: 'gara-kulon',
    name: 'Gara Kulon',
    sector: 'OUTER_NE',
    terrain: 'DESERT',
    x: 834,
    y: 334,
    sietchId: 'GARA_KULON',
    neighbors: ['shield-wall-ne', 'outer-ne-mid-desert', 'outer-ne-deep-east', 'outer-ne-deep-se', 'pasty-mesa'],
  },
  {
    id: 'outer-ne-deep-se',
    name: 'Border Deep Desert (NE)',
    sector: 'OUTER_NE',
    terrain: 'DEEP_DESERT',
    x: 946,
    y: 374,
    neighbors: ['outer-ne-deep-east', 'gara-kulon', 'outer-se-deep-east', 'pasty-mesa'],
  },

  // === OUTER SE ===
  {
    id: 'pasty-mesa',
    name: 'Pasty Mesa',
    sector: 'OUTER_SE',
    terrain: 'PLATEAU',
    x: 794,
    y: 472,
    neighbors: ['shield-wall-ne', 'minor-erg-north', 'minor-erg-south', 'gara-kulon', 'outer-ne-deep-se', 'outer-se-deep-east', 'tasmin-sink'],
  },
  {
    id: 'outer-se-deep-east',
    name: 'Far East Deep (SE)',
    sector: 'OUTER_SE',
    terrain: 'DEEP_DESERT',
    x: 942,
    y: 498,
    neighbors: ['outer-ne-deep-se', 'pasty-mesa', 'tasmin-sink', 'outer-se-deep-south'],
  },
  {
    id: 'tasmin-sink',
    name: 'Tasmin Sink',
    sector: 'OUTER_SE',
    terrain: 'DESERT',
    x: 822,
    y: 566,
    sietchId: 'TASMIN_SINK',
    neighbors: ['pasty-mesa', 'minor-erg-south', 'false-wall-south', 'outer-se-deep-east', 'outer-se-deep-south', 'outer-se-desert-south'],
  },
  {
    id: 'outer-se-deep-south',
    name: 'South Deep Desert (SE)',
    sector: 'OUTER_SE',
    terrain: 'DEEP_DESERT',
    x: 912,
    y: 642,
    neighbors: ['outer-se-deep-east', 'tasmin-sink', 'outer-se-desert-south'],
  },
  {
    id: 'outer-se-desert-south',
    name: 'South Sands (SE)',
    sector: 'OUTER_SE',
    terrain: 'DESERT',
    x: 726,
    y: 650,
    neighbors: ['false-wall-south', 'tasmin-sink', 'outer-se-deep-south', 'hobars-gap'],
  },
  {
    id: 'hobars-gap',
    name: 'Hobars Gap',
    sector: 'OUTER_SE',
    terrain: 'DEEP_DESERT',
    x: 576,
    y: 654,
    sietchId: 'HOBARS_GAP',
    neighbors: ['false-wall-south', 'central-se-desert', 'central-sw-south', 'outer-se-desert-south', 'outer-sw-south-desert'],
  },

  // === OUTER SW ===
  {
    id: 'outer-sw-deep-west',
    name: 'West Deep Desert (SW)',
    sector: 'OUTER_SW',
    terrain: 'DEEP_DESERT',
    x: 58,
    y: 514,
    neighbors: ['the-great-flat', 'outer-sw-north-desert', 'habbanya-ridge'],
  },
  {
    id: 'outer-sw-north-desert',
    name: 'West Sands (SW)',
    sector: 'OUTER_SW',
    terrain: 'DESERT',
    x: 186,
    y: 492,
    neighbors: ['the-great-flat', 'bight-of-the-cliff', 'wind-pass-west', 'central-sw-plateau', 'false-wall-west', 'outer-sw-deep-west', 'habbanya-ridge'],
  },
  {
    id: 'habbanya-ridge',
    name: 'Habbanya Ridge',
    sector: 'OUTER_SW',
    terrain: 'DESERT',
    x: 132,
    y: 588,
    sietchId: 'HABBANYA_RIDGE',
    neighbors: ['outer-sw-deep-west', 'outer-sw-north-desert', 'false-wall-west', 'outer-sw-deep-south', 'outer-sw-plateau-tip'],
  },
  {
    id: 'outer-sw-deep-south',
    name: 'South Deep Desert (SW)',
    sector: 'OUTER_SW',
    terrain: 'DEEP_DESERT',
    x: 178,
    y: 666,
    neighbors: ['habbanya-ridge', 'outer-sw-plateau-tip'],
  },
  {
    id: 'outer-sw-plateau-tip',
    name: 'False Wall Tip (SW)',
    sector: 'OUTER_SW',
    terrain: 'PLATEAU',
    x: 292,
    y: 654,
    neighbors: ['false-wall-west', 'wind-gap', 'habbanya-ridge', 'outer-sw-deep-south', 'outer-sw-south-desert'],
  },
  {
    id: 'outer-sw-south-desert',
    name: 'Far SW Dunes',
    sector: 'OUTER_SW',
    terrain: 'DESERT',
    x: 398,
    y: 668,
    neighbors: ['wind-gap', 'central-sw-south', 'hobars-gap', 'outer-sw-plateau-tip'],
  },
] as const;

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
 * Cria o estado inicial padrão do tabuleiro (Setup 2p/Solo):
 * - 6 Settlements Harkonnen guarnecidos (2 Regular + 1 Elite/Bashar inicial editável)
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

  return { areas, airZones };
}
