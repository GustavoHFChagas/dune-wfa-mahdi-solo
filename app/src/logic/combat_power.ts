import type { CombatPowerResult, LegionComposition } from '../models/game';

/**
 * Calcula o Combat Power de uma legião segundo as regras do Mahdi Solo Mode:
 * - Base: Unit (qualquer tipo) = 1 pt, Leader (Generic ou Named) = 1 pt, Deployment Token = 2 pts.
 * - Desempate (valor individual): Generic Leader = 1, Regular Unit ou Named Leader = 2,
 *   Elite Unit = 3, Sardaukar/Fedaykin = 4, Deployment Token = 2.
 */
export function calculateCombatPower(legion: LegionComposition): CombatPowerResult {
  const totalUnits =
    legion.regularUnits + legion.eliteUnits + legion.specialEliteUnits;
  const totalLeaders = legion.genericLeaders + legion.namedLeaders;

  const basePower = totalUnits + totalLeaders + legion.deploymentTokens * 2;

  const tieBreakerPower =
    legion.genericLeaders * 1 +
    (legion.regularUnits + legion.namedLeaders) * 2 +
    legion.eliteUnits * 3 +
    legion.specialEliteUnits * 4 +
    legion.deploymentTokens * 2;

  return { basePower, tieBreakerPower };
}

/**
 * Compara o Combat Power entre duas legiões usando basePower e tieBreakerPower.
 * Retorna > 0 se A > B, < 0 se A < B, ou 0 em empate absoluto.
 */
export function compareCombatPower(
  legionA: LegionComposition,
  legionB: LegionComposition,
): number {
  const powerA = calculateCombatPower(legionA);
  const powerB = calculateCombatPower(legionB);

  if (powerA.basePower !== powerB.basePower) {
    return powerA.basePower - powerB.basePower;
  }
  return powerA.tieBreakerPower - powerB.tieBreakerPower;
}
