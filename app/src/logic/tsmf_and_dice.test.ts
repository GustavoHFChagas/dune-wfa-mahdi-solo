import { describe, expect, it } from 'vitest';
import type {
  ActionDieFace,
  ImperiumTrackLevels,
  RegenerationTankSlots,
} from '../models/game';
import {
  advanceRegenerationTank,
  canAcceptHarkonnenDieFace,
  getHarkonnenRoundDiceBudget,
  getTsmfActiveRow,
  placeLeaderInRegenerationTank,
  resolveHarkonnenBeneGesseritGain,
  rollHarkonnenActionDie,
} from './tsmf_and_dice';

describe('tsmf_and_dice (TSMF, Dados Harkonnen, Regen Tank e BG Token)', () => {
  it('usa o marcador Imperium mais baixo para determinar a linha ativa do TSMF', () => {
    const levels: ImperiumTrackLevels = {
      CHOAM: 4,
      SPACING_GUILD: 3,
      LANDSRAAD: 1,
    };

    const row = getTsmfActiveRow(levels);
    expect(row.step).toBe(1);
    expect(row.lockedDice).toBe(3);
    expect(row.availableDice).toBe(5);
    expect(row.harvesters).toBe(5);
    expect(row.ornithopters).toBe(2);
    expect(row.carryalls).toBe(2);
  });

  it('rejeita face quando já existem 3 dados gastos iguais e força reroll automático', () => {
    const spent: readonly ActionDieFace[] = ['STRATEGY', 'STRATEGY', 'STRATEGY'];
    expect(canAcceptHarkonnenDieFace(spent, 'STRATEGY')).toBe(false);
    expect(canAcceptHarkonnenDieFace(spent, 'MENTAT')).toBe(true);

    // Faces: [STRATEGY, STRATEGY, LEADERSHIP, DEPLOYMENT, MENTAT, HOUSE]
    const sequence = [0, 1, 4]; // STRATEGY, STRATEGY, MENTAT
    let idx = 0;
    const result = rollHarkonnenActionDie(spent, () => {
      const val = sequence[idx] ?? 4;
      idx += 1;
      return val;
    });

    expect(result.face).toBe('MENTAT');
    expect(result.rerolls).toBe(2);
  });

  it('avança líderes no Regeneration Tank e sinaliza quem saiu do tanque', () => {
    const tank: RegenerationTankSlots = [
      'BEAST_RABBAN',
      null,
      'BARON_HARKONNEN',
      'FEYD_RAUTHA',
    ];

    const { nextTank, exitedLeaders } = advanceRegenerationTank(tank);
    expect(nextTank).toEqual([null, 'BEAST_RABBAN', null, 'BARON_HARKONNEN']);
    expect(exitedLeaders).toEqual(['FEYD_RAUTHA']);
  });

  it('empurra (bump) líderes contíguos ao inserir no slot START HERE do Regeneration Tank', () => {
    const tank: RegenerationTankSlots = [
      'BEAST_RABBAN',
      'BARON_HARKONNEN',
      null,
      'FEYD_RAUTHA',
    ];

    const { nextTank, exitedLeaders } = placeLeaderInRegenerationTank(
      tank,
      'CAPTAIN_ARAMSHAM',
    );
    expect(nextTank).toEqual([
      'CAPTAIN_ARAMSHAM',
      'BEAST_RABBAN',
      'BARON_HARKONNEN',
      'FEYD_RAUTHA',
    ]);
    expect(exitedLeaders).toEqual([]);
  });

  it('converte Bene Gesserit Token em Action Die destravado ou +1 Supremacy se não houver dados travados', () => {
    const lockedLevels: ImperiumTrackLevels = {
      CHOAM: 4,
      SPACING_GUILD: 2,
      LANDSRAAD: 4,
    };
    const unlocked = resolveHarkonnenBeneGesseritGain(lockedLevels, 0, 3);
    expect(unlocked.outcome).toBe('UNLOCKED_DIE');
    expect(unlocked.unlockedBonusDice).toBe(1);
    expect(unlocked.supremacy).toBe(3);
    expect(getHarkonnenRoundDiceBudget(lockedLevels, unlocked.unlockedBonusDice)).toEqual({
      lockedDice: 1,
      availableDice: 7,
    });

    const topLevels: ImperiumTrackLevels = {
      CHOAM: 4,
      SPACING_GUILD: 4,
      LANDSRAAD: 4,
    };
    const sup = resolveHarkonnenBeneGesseritGain(topLevels, 0, 3);
    expect(sup.outcome).toBe('ADVANCED_SUPREMACY');
    expect(sup.supremacy).toBe(4);
  });
});
