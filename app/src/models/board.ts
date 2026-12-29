import type {
  CasualtyAllocationResult,
  LegionComposition,
  SectorId,
  SietchId,
} from './game';

export type MapSectorId =
  | 'OUTER_NW'
  | 'OUTER_NE'
  | 'OUTER_SE'
  | 'OUTER_SW'
  | 'CENTRAL_NW'
  | 'CENTRAL_NE'
  | 'CENTRAL_SE'
  | 'CENTRAL_SW';

export type TerrainType =
  | 'DEEP_DESERT'
  | 'DESERT'
  | 'MINOR_ERG'
  | 'MOUNTAIN'
  | 'PLATEAU';

export type AirZoneId =
  | 'AZ_NW_BORDER'
  | 'AZ_NE_BORDER'
  | 'AZ_SE_BORDER'
  | 'AZ_SW_BORDER'
  | 'AZ_CENTRAL_N'
  | 'AZ_CENTRAL_E'
  | 'AZ_CENTRAL_S'
  | 'AZ_CENTRAL_W';

export type AirVehicleType =
  | 'CARRYALL'
  | 'ORNITHOPTER'
  | 'ESCORT_ORNITHOPTER'
  | 'SMUGGLER_CARRYALL'
  | 'SMUGGLER_ORNITHOPTER'
  | 'HARKONNEN_FRIGATE'
  | 'ATREIDES_FRIGATE'
  | 'GUILD_NAVIGATOR'
  | null;

export interface MapAreaSpec {
  readonly id: string;
  readonly name: string;
  readonly isNamed?: boolean;
  readonly sector: MapSectorId;
  /** Polo Norte pertence simultaneamente aos 4 setores centrais */
  readonly isAllCentral?: boolean;
  readonly terrain: TerrainType;
  /** Coordenadas do centróide no espaço SVG 1000x700 */
  readonly x: number;
  readonly y: number;
  /** Polígono real traçado da área no espaço SVG 1000x700 */
  readonly polygon: readonly (readonly [number, number])[];
  readonly neighbors: readonly string[];
  readonly hasTestingStation?: boolean;
  readonly settlement?: {
    readonly name: string;
    readonly rank: 1 | 2 | 3;
  };
  readonly sietchId?: SietchId;
}

export interface AirZoneSpec {
  readonly id: AirZoneId;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly connectedSectors: readonly [MapSectorId, MapSectorId];
  readonly isCentralToCentral: boolean;
}

export type FremenCampSymbol = 'KH' | 'SD' | 'JH';

export interface AreaBoardState {
  readonly harkonnenLegion: LegionComposition | null;
  readonly atreidesLegion: LegionComposition | null;
  readonly hasHarvester: boolean;
  readonly hasSmugglerHarvester?: boolean | undefined;
  readonly hasWormsign: boolean;
  readonly hasSandworm: boolean;
  readonly fremenCampSymbol?: FremenCampSymbol | null | undefined;
  readonly suspensorTroopers?: number | undefined;
  readonly rocketLaunchers?: number | undefined;
  readonly sandriders?: number | undefined;
  readonly settlementDestroyed: boolean;
  readonly sietchRank: 1 | 2 | 3;
}

export type FamilyAtomicsTargetId =
  | 'splintered-rock'
  | 'hole-in-the-rock'
  | 'rimwall-west';

export interface FamilyAtomicsOptionSpec {
  readonly id: FamilyAtomicsTargetId;
  readonly nameEn: string;
  readonly exposedPlateauIds: readonly string[];
  readonly exposedPlateauNamesPt: readonly string[];
  readonly breachedBorders: readonly (readonly [string, string])[];
  readonly summaryPt: string;
}

export interface BoardState {
  readonly areas: Readonly<Record<string, AreaBoardState>>;
  readonly airZones: Readonly<Record<AirZoneId, AirVehicleType>>;
  /** Token de Family Atomics detonado permanentemente sobre o tabuleiro (1x por partida) */
  readonly familyAtomicsTarget?: FamilyAtomicsTargetId | null | undefined;
}

export interface DecisionArrow {
  readonly fromAreaId: string;
  readonly toAreaId: string;
  readonly usedOrnithopter?: boolean;
  readonly label?: string;
}

export type BotDecisionKind =
  | 'VEHICLE_HARVESTERS'
  | 'VEHICLE_AIR'
  | 'ATTACK_SIETCH'
  | 'ATTACK_LEGION'
  | 'MOVE_LEGIONS'
  | 'DEPLOY'
  | 'HOUSE'
  | 'NO_ACTION';

export interface BotAutonomousDecision {
  readonly kind: BotDecisionKind;
  readonly title: string;
  readonly summary: string;
  readonly reasons: readonly string[];
  readonly highlightedAreaIds: readonly string[];
  readonly highlightedAirZoneIds: readonly AirZoneId[];
  readonly arrows: readonly DecisionArrow[];
  readonly proposedBoardState: BoardState;
  readonly targetSectorHint?: SectorId;
}

export type CombatAttackerFaction = 'HARKONNEN' | 'ATREIDES';

export interface ActiveCombatContext {
  readonly attackerFaction: CombatAttackerFaction;
  readonly attackerAreaId: string;
  readonly attackerAreaName: string;
  readonly defenderAreaId: string;
  readonly defenderAreaName: string;
  readonly isSietchAttack: boolean;
  readonly sietchId: SietchId | null;
  readonly sietchRank: 1 | 2 | 3;
  readonly defendingHarkonnenSettlementRank: 0 | 1 | 2 | 3;
  readonly usedOrnithopterAirZone: AirZoneId | null;
  readonly initialHarkonnen: LegionComposition;
  readonly initialAtreides: LegionComposition;
}

export interface CombatOutcomeInput {
  readonly context: ActiveCombatContext;
  readonly finalHarkonnen: LegionComposition;
  readonly finalAtreides: LegionComposition;
  readonly advanceWinnerIntoTarget: boolean;
}

export const STACKING_LIMIT = 6;

export const EMPTY_LEGION_COMPOSITION: LegionComposition = {
  regularUnits: 0,
  eliteUnits: 0,
  specialEliteUnits: 0,
  genericLeaders: 0,
  namedLeaders: 0,
  deploymentTokens: 0,
};

export type CombatDieFace = 'HIT' | 'SHIELD' | 'SPECIAL';

export type CoriolisVulnerabilityKind =
  | 'VULNERABLE'
  | 'PROTECTED_CENTRAL_PLATEAU'
  | 'PROTECTED_MOUNTAIN'
  | 'NO_HARKONNEN';

export interface CoriolisAreaAssessment {
  readonly areaId: string;
  readonly areaName: string;
  readonly terrain: TerrainType;
  readonly vulnerability: CoriolisVulnerabilityKind;
  readonly defaultDiceCount: number;
  readonly specialHitsEach: 0 | 1 | 2;
  readonly hasHarkonnenLegion: boolean;
  readonly currentLegion: LegionComposition | null;
  readonly hasSettlement: boolean;
  readonly hasHarvester: boolean;
  readonly reasonPt: string;
}

export interface CoriolisRollResult {
  readonly terrain: TerrainType;
  readonly faces: readonly CombatDieFace[];
  readonly hitFaces: number;
  readonly shieldFaces: number;
  readonly specialFaces: number;
  readonly specialHitsEach: 0 | 1 | 2;
  readonly totalHits: number;
  readonly breakdownPt: string;
}

export interface CoriolisImpactPreview {
  readonly areaId: string;
  readonly areaName: string;
  readonly terrain: TerrainType;
  readonly vulnerability: CoriolisVulnerabilityKind;
  readonly incomingHits: number;
  readonly previousLegion: LegionComposition;
  readonly casualtyResult: CasualtyAllocationResult;
  readonly nextLegion: LegionComposition | null;
  readonly namedLeadersLost: number;
  readonly basharLeadersLost: number;
  readonly eliminated: boolean;
  readonly settlementPreserved: boolean;
  readonly harvesterPreserved: boolean;
}
