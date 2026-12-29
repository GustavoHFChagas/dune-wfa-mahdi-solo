import type {
  CasualtyAllocationResult,
  GameConfig,
  LegionComposition,
} from '../models/game';
import { calculateCombatPower } from './combat_power';

export const MAX_COMBAT_DICE = 6;

export interface ReinforcementDicePlan {
  readonly baseDice: number;
  readonly cardsToDiscard: number;
  readonly finalCombatDice: number;
  readonly blockedByLandsraadBan: boolean;
}

export interface AtreidesCombatDicePlan {
  readonly unitsDice: number;
  readonly sietchBonus: number;
  readonly baseDice: number;
  readonly planningCardsBonus: number;
  readonly surpriseAttackBonus: 0 | 1;
  readonly rawTotal: number;
  readonly finalCombatDice: number;
  readonly cappedAtMax: boolean;
}

/**
 * Regra oficial de Combat Dice do jogador Atreides:
 * Unidades na Legião + Rank do Sietch (se defendendo Sietch) + Planning Cards descartadas
 * + 1 dado se Surprise Attack (apenas 1º round). Limite absoluto de 6 Combat Dice.
 */
export function calculateAtreidesCombatDice(
  atreidesUnitsCount: number,
  defendingSietchRank: number,
  discardedPlanningCards: number = 0,
  isSurpriseAttack: boolean = false,
): AtreidesCombatDicePlan {
  const unitsDice = Math.max(0, Math.floor(atreidesUnitsCount));
  const sietchBonus = Math.max(0, Math.min(3, Math.floor(defendingSietchRank)));
  const planningCardsBonus = Math.max(
    0,
    Math.min(MAX_COMBAT_DICE, Math.floor(discardedPlanningCards)),
  );
  const surpriseAttackBonus: 0 | 1 = isSurpriseAttack ? 1 : 0;
  const baseDice = Math.min(MAX_COMBAT_DICE, unitsDice + sietchBonus);
  const rawTotal =
    unitsDice + sietchBonus + planningCardsBonus + surpriseAttackBonus;
  const finalCombatDice = Math.min(MAX_COMBAT_DICE, rawTotal);

  return {
    unitsDice,
    sietchBonus,
    baseDice,
    planningCardsBonus,
    surpriseAttackBonus,
    rawTotal,
    finalCombatDice,
    cappedAtMax: rawTotal > MAX_COMBAT_DICE,
  };
}

/**
 * Critério E (Combate):
 * Descarta cartas do Reinforcements Deck suficientes para Harkonnen rolar 6 Combat Dice
 * (unidades na legião + rank do Settlement se defendendo).
 * Se Landsraad Ban estiver ativo, NÃO descarta cartas de reforço.
 */
export function calculateReinforcementDiscard(
  harkonnenUnitsCount: number,
  defendingSettlementRank: number,
  reinforcementsDeckCount: number,
  landsraadBanActive: boolean,
): ReinforcementDicePlan {
  const baseDice = Math.min(
    MAX_COMBAT_DICE,
    Math.max(0, harkonnenUnitsCount + defendingSettlementRank),
  );
  const missingToSix = Math.max(0, MAX_COMBAT_DICE - baseDice);

  if (landsraadBanActive) {
    return {
      baseDice,
      cardsToDiscard: 0,
      finalCombatDice: baseDice,
      blockedByLandsraadBan: missingToSix > 0 && reinforcementsDeckCount > 0,
    };
  }

  const cardsToDiscard = Math.min(missingToSix, Math.max(0, reinforcementsDeckCount));
  return {
    baseDice,
    cardsToDiscard,
    finalCombatDice: baseDice + cardsToDiscard,
    blockedByLandsraadBan: false,
  };
}

/**
 * Critério E (Prioridade de Baixas Harkonnen):
 * 1. Eliminar Leaders (Bashar primeiro) até restar apenas 1 Leader (idealmente Named).
 * 2. Substituir Elite Units por Regular Units.
 * 3. Substituir Sardaukar Units por Regular Units.
 * 4. Eliminar Regular Units — EXCEÇÃO: se sobraria apenas 1 Leader sem nenhuma unidade,
 *    elimina o Leader antes da última Regular Unit (ou troca Leader por Regular Unit).
 */
export function allocateHarkonnenCasualties(
  legion: LegionComposition,
  incomingHits: number,
): CasualtyAllocationResult {
  let regular = legion.regularUnits;
  let elite = legion.eliteUnits;
  let sardaukar = legion.specialEliteUnits;
  let bashar = legion.genericLeaders;
  let named = legion.namedLeaders;
  const tokens = legion.deploymentTokens;

  let hitsLeft = Math.max(0, Math.floor(incomingHits));
  const steps: string[] = [];

  const totalUnits = () => regular + elite + sardaukar + tokens;
  const totalLeaders = () => bashar + named;

  // Passo 1: Eliminar Leaders (Bashar primeiro) até sobrar apenas 1 (Named preferido)
  while (hitsLeft > 0 && totalLeaders() > 1) {
    if (bashar > 0) {
      bashar -= 1;
      hitsLeft -= 1;
      steps.push('1. Eliminar 1 Bashar Leader (mantendo 1 líder restante)');
    } else if (named > 1) {
      named -= 1;
      hitsLeft -= 1;
      steps.push('1. Eliminar 1 Named Leader (vai para o Regeneration Tank)');
    }
  }

  // Passo 2: Substituir Elite Units por Regular Units
  while (hitsLeft > 0 && elite > 0) {
    elite -= 1;
    regular += 1;
    hitsLeft -= 1;
    steps.push('2. Substituir 1 Elite Unit por 1 Regular Unit');
  }

  // Passo 3: Substituir Sardaukar Units por Regular Units
  while (hitsLeft > 0 && sardaukar > 0) {
    sardaukar -= 1;
    regular += 1;
    hitsLeft -= 1;
    steps.push('3. Substituir 1 Sardaukar Unit por 1 Regular Unit');
  }

  // Passo 4: Eliminar Regular Units (protegendo contra sobrar só Leader sem unidade!)
  while (hitsLeft > 0 && (regular > 0 || totalLeaders() > 0)) {
    if (regular > 1) {
      regular -= 1;
      hitsLeft -= 1;
      steps.push('4. Eliminar 1 Regular Unit');
    } else if (regular === 1 && totalLeaders() > 0) {
      // Regra especial: não deixar apenas 1 Leader sozinho; elimina o Leader primeiro!
      if (bashar > 0) {
        bashar -= 1;
        hitsLeft -= 1;
        steps.push('4. Eliminar último Bashar Leader antes da última Regular Unit');
      } else if (named > 0) {
        named -= 1;
        hitsLeft -= 1;
        steps.push(
          '4. Eliminar último Named Leader (vai para o Regeneration Tank) antes da última Regular Unit',
        );
      }
    } else if (regular === 1) {
      regular -= 1;
      hitsLeft -= 1;
      steps.push('4. Eliminar última Regular Unit');
    } else if (totalLeaders() > 0) {
      // Caso já tenha começado sem unidades regulares (ex.: só tokens ou só líder)
      if (bashar > 0) {
        bashar -= 1;
        hitsLeft -= 1;
        steps.push('4. Eliminar Bashar Leader restante');
      } else if (named > 0) {
        named -= 1;
        hitsLeft -= 1;
        steps.push('4. Eliminar Named Leader restante (Regeneration Tank)');
      }
    } else {
      break;
    }
  }

  // Se todas as unidades foram destruídas, qualquer líder remanescente também é eliminado
  if (totalUnits() === 0 && totalLeaders() > 0) {
    if (bashar > 0) {
      steps.push(`Remover ${bashar} Bashar Leader sem unidades na legião`);
      bashar = 0;
    }
    if (named > 0) {
      steps.push(
        `Enviar ${named} Named Leader para o Regeneration Tank (sem unidades restantes)`,
      );
      named = 0;
    }
  }

  const hitsApplied = Math.max(0, Math.floor(incomingHits)) - hitsLeft;

  return {
    remainingLegion: {
      regularUnits: regular,
      eliteUnits: elite,
      specialEliteUnits: sardaukar,
      genericLeaders: bashar,
      namedLeaders: named,
      deploymentTokens: tokens,
    },
    hitsApplied,
    hitsUnapplied: hitsLeft,
    eliminated: totalUnits() === 0,
    steps,
  };
}

export interface ContinueAttackDecision {
  readonly shouldContinue: boolean;
  readonly reason: string;
}

/**
 * Decide se a legião Harkonnen atacante continua o combate para um novo round.
 * - Harkonnen NUNCA recua e NÃO sofre 1 hit extra ao continuar ataque contra Sietch.
 * - OFFICIAL_HALF (EOG v2.1 p.9): cessa ataque se tieBreakerPower <= metade do Atreides.
 * - FLOWCHART_STRICT (Fluxograma p.E): cessa ataque se basePower <= basePower do Atreides.
 */
export function shouldHarkonnenContinueAttack(
  harkonnenLegion: LegionComposition,
  atreidesLegion: LegionComposition,
  config: Pick<GameConfig, 'combatEndRule'>,
): ContinueAttackDecision {
  const harkUnits =
    harkonnenLegion.regularUnits +
    harkonnenLegion.eliteUnits +
    harkonnenLegion.specialEliteUnits +
    harkonnenLegion.deploymentTokens;
  const atrUnits =
    atreidesLegion.regularUnits +
    atreidesLegion.eliteUnits +
    atreidesLegion.specialEliteUnits +
    atreidesLegion.deploymentTokens;

  if (harkUnits === 0) {
    return {
      shouldContinue: false,
      reason: 'A legião Harkonnen foi eliminada.',
    };
  }
  if (atrUnits === 0) {
    return {
      shouldContinue: false,
      reason: 'A legião Atreides foi eliminada — vitória Harkonnen! Avance para a área.',
    };
  }

  const harkPower = calculateCombatPower(harkonnenLegion);
  const atrPower = calculateCombatPower(atreidesLegion);

  if (config.combatEndRule === 'OFFICIAL_HALF') {
    const threshold = atrPower.tieBreakerPower / 2;
    if (harkPower.tieBreakerPower <= threshold) {
      return {
        shouldContinue: false,
        reason: `Cessa o ataque (Regra Oficial): poder individual Harkonnen (${harkPower.tieBreakerPower}) ≤ metade do Atreides (${threshold}).`,
      };
    }
    return {
      shouldContinue: true,
      reason: `Continua o ataque (sem custo de 1 hit em Sietch): poder individual Harkonnen (${harkPower.tieBreakerPower}) > metade do Atreides (${threshold}).`,
    };
  }

  if (harkPower.basePower <= atrPower.basePower) {
    return {
      shouldContinue: false,
      reason: `Cessa o ataque (Fluxograma Estrito): Combat Power Harkonnen (${harkPower.basePower}) ≤ Atreides (${atrPower.basePower}).`,
    };
  }
  return {
    shouldContinue: true,
    reason: `Continua o ataque (sem custo de 1 hit em Sietch): Combat Power Harkonnen (${harkPower.basePower}) > Atreides (${atrPower.basePower}).`,
  };
}
