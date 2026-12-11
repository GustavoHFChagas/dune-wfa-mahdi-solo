export type RoundPhase =
  | 'ROUND_START'
  | 'VEHICLE_PLACEMENT_HARVESTERS'
  | 'VEHICLE_PLACEMENT_AIR'
  | 'ACTION_RESOLUTION'
  | 'DESERT_HAZARDS'
  | 'SPICE_HARVESTING'
  | 'ROUND_END';

export type ActionDieFace =
  | 'STRATEGY'
  | 'LEADERSHIP'
  | 'DEPLOYMENT'
  | 'MENTAT'
  | 'HOUSE';

export interface LegionComposition {
  readonly regularUnits: number;
  readonly eliteUnits: number;
  readonly specialEliteUnits: number; // Sardaukar or Fedaykin
  readonly genericLeaders: number; // Bashar or Naib
  readonly namedLeaders: number;
  readonly deploymentTokens: number;
}

export interface CombatPowerResult {
  readonly basePower: number;
  readonly tieBreakerPower: number;
}

export interface GameConfig {
  readonly combatEndRule: 'OFFICIAL_HALF' | 'FLOWCHART_STRICT';
}

export interface GameSession {
  readonly id: string;
  readonly round: number;
  readonly phase: RoundPhase;
  readonly supremacy: number;
  readonly spiceReserve: number;
  readonly config: GameConfig;
}
