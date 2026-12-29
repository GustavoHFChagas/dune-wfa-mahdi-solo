import { describe, expect, it } from 'vitest';
import type { LegionComposition } from '../models/game';
import {
  allocateHarkonnenCasualties,
  calculateAtreidesCombatDice,
  calculateReinforcementDiscard,
  shouldHarkonnenContinueAttack,
} from './combat_criteria';

const EMPTY: LegionComposition = {
  regularUnits: 0,
  eliteUnits: 0,
  specialEliteUnits: 0,
  genericLeaders: 0,
  namedLeaders: 0,
  deploymentTokens: 0,
};

describe('combat_criteria (Mahdi Solo Mode Critério E)', () => {
  it('calcula cartas do Reinforcements Deck até 6 dados e respeita Landsraad Ban', () => {
    const normal = calculateReinforcementDiscard(3, 1, 5, false);
    expect(normal.baseDice).toBe(4);
    expect(normal.cardsToDiscard).toBe(2);
    expect(normal.finalCombatDice).toBe(6);
    expect(normal.blockedByLandsraadBan).toBe(false);

    const banned = calculateReinforcementDiscard(3, 1, 5, true);
    expect(banned.cardsToDiscard).toBe(0);
    expect(banned.finalCombatDice).toBe(4);
    expect(banned.blockedByLandsraadBan).toBe(true);
  });

  it('aplica baixas na ordem exata: Bashar extra -> Elite -> Sardaukar -> Regular -> último Leader antes da última Regular', () => {
    const legion: LegionComposition = {
      regularUnits: 1,
      eliteUnits: 1,
      specialEliteUnits: 1,
      genericLeaders: 1,
      namedLeaders: 1,
      deploymentTokens: 0,
    };

    // 3 hits: 1º elimina Bashar (sobra Named), 2º Elite->Regular, 3º Sardaukar->Regular
    const after3 = allocateHarkonnenCasualties(legion, 3);
    expect(after3.remainingLegion).toEqual({
      regularUnits: 3,
      eliteUnits: 0,
      specialEliteUnits: 0,
      genericLeaders: 0,
      namedLeaders: 1,
      deploymentTokens: 0,
    });
    expect(after3.eliminated).toBe(false);

    // 6 hits: além dos 3 acima, elimina 2 Regular (sobra 1 Regular + 1 Named) e o 6º elimina o Named antes da última Regular!
    const after6 = allocateHarkonnenCasualties(legion, 6);
    expect(after6.remainingLegion).toEqual({
      regularUnits: 1,
      eliteUnits: 0,
      specialEliteUnits: 0,
      genericLeaders: 0,
      namedLeaders: 0,
      deploymentTokens: 0,
    });
    expect(after6.eliminated).toBe(false);

    // 7 hits: elimina a última Regular Unit
    const after7 = allocateHarkonnenCasualties(legion, 7);
    expect(after7.eliminated).toBe(true);
    expect(after7.remainingLegion.regularUnits).toBe(0);
  });

  it('decide continuação de ataque nos modos OFFICIAL_HALF e FLOWCHART_STRICT', () => {
    const hark: LegionComposition = {
      ...EMPTY,
      regularUnits: 2,
      genericLeaders: 1,
    }; // base = 3, tieBreaker = 5
    const atr: LegionComposition = {
      ...EMPTY,
      regularUnits: 3,
      namedLeaders: 1,
    }; // base = 4, tieBreaker = 8 (metade = 4)

    // No modo oficial (metade): 5 > 4 -> continua!
    expect(
      shouldHarkonnenContinueAttack(hark, atr, { combatEndRule: 'OFFICIAL_HALF' })
        .shouldContinue,
    ).toBe(true);

    // No modo fluxograma estrito (<=): 3 <= 4 -> cessa!
    expect(
      shouldHarkonnenContinueAttack(hark, atr, { combatEndRule: 'FLOWCHART_STRICT' })
        .shouldContinue,
    ).toBe(false);
  });

  it('calcula Combat Dice Atreides com unidades, Sietch Rank, Planning Cards, Surprise Attack e teto de 6 dados', () => {
    const base = calculateAtreidesCombatDice(2, 0, 0, false);
    expect(base.unitsDice).toBe(2);
    expect(base.sietchBonus).toBe(0);
    expect(base.finalCombatDice).toBe(2);
    expect(base.cappedAtMax).toBe(false);

    const defendingSietch = calculateAtreidesCombatDice(2, 2, 1, false);
    expect(defendingSietch.baseDice).toBe(4);
    expect(defendingSietch.finalCombatDice).toBe(5);
    expect(defendingSietch.cappedAtMax).toBe(false);

    const surpriseCapped = calculateAtreidesCombatDice(4, 2, 1, true);
    expect(surpriseCapped.rawTotal).toBe(8);
    expect(surpriseCapped.finalCombatDice).toBe(6);
    expect(surpriseCapped.cappedAtMax).toBe(true);
  });
});
