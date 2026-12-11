import { describe, expect, it } from 'vitest';
import type { LegionComposition } from '../models/game';
import { calculateCombatPower, compareCombatPower } from './combat_power';

const EMPTY_LEGION: LegionComposition = {
  regularUnits: 0,
  eliteUnits: 0,
  specialEliteUnits: 0,
  genericLeaders: 0,
  namedLeaders: 0,
  deploymentTokens: 0,
};

describe('calculateCombatPower (Mahdi Solo Mode)', () => {
  it('calcula corretamente basePower e tieBreakerPower de uma legião mista', () => {
    const legion: LegionComposition = {
      regularUnits: 2,
      eliteUnits: 1,
      specialEliteUnits: 1,
      genericLeaders: 1,
      namedLeaders: 1,
      deploymentTokens: 1,
    };

    const result = calculateCombatPower(legion);
    // Base: 4 units + 2 leaders + 1 token*2 = 8
    expect(result.basePower).toBe(8);
    // Tie-breaker: 1*1 (generic) + (2+1)*2 (regular+named) + 1*3 (elite) + 1*4 (special) + 1*2 (token) = 16
    expect(result.tieBreakerPower).toBe(16);
  });

  it('desempata legiões com mesmo basePower usando valor individual das unidades', () => {
    const withSardaukar: LegionComposition = {
      ...EMPTY_LEGION,
      specialEliteUnits: 1,
      genericLeaders: 1,
    };
    const withRegularAndNamed: LegionComposition = {
      ...EMPTY_LEGION,
      regularUnits: 1,
      namedLeaders: 1,
    };

    // Ambos têm basePower = 2; tie-breaker: (4+1)=5 vs (2+2)=4
    expect(compareCombatPower(withSardaukar, withRegularAndNamed)).toBeGreaterThan(0);
  });
});
