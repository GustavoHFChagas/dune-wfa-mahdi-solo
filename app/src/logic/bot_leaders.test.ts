import { describe, expect, it } from 'vitest';
import {
  ATREIDES_LEADER_SPECS,
  BOT_LEADER_SPECS,
  calculateSpecialCombatConversion,
  getBotLeaderAvailability,
  getReadyBotLeadersForDie,
} from './bot_leaders';

const BASE_SESSION_SLICE = {
  supremacy: 0,
  regenerationTank: [null, null, null, null] as const,
  spentLeaderCards: [] as const,
  hawatSchemingCount: 0,
  emperorShaddamInPlay: false,
  feydEnteredEarly: false,
};

describe('bot_leaders', () => {
  it('catalogs all 7 Harkonnen/Corrino leaders and 8 Atreides/Fremen leaders', () => {
    expect(BOT_LEADER_SPECS).toHaveLength(7);
    expect(ATREIDES_LEADER_SPECS).toHaveLength(8);
  });

  it('tracks starting leaders vs locked leaders at round 1 (Supremacy 0)', () => {
    expect(getBotLeaderAvailability('BARON_HARKONNEN', BASE_SESSION_SLICE)).toBe('READY');
    expect(getBotLeaderAvailability('BEAST_RABBAN', BASE_SESSION_SLICE)).toBe('READY');
    expect(getBotLeaderAvailability('CAPTAIN_ARAMSHAM', BASE_SESSION_SLICE)).toBe('READY');
    expect(getBotLeaderAvailability('THUFIR_HAWAT', BASE_SESSION_SLICE)).toBe('NOT_YET_IN_PLAY');
    expect(getBotLeaderAvailability('FEYD_RAUTHA', BASE_SESSION_SLICE)).toBe('NOT_YET_IN_PLAY');
    expect(getBotLeaderAvailability('GAIUS_HELEN_MOHIAM', BASE_SESSION_SLICE)).toBe('NOT_YET_IN_PLAY');
    expect(getBotLeaderAvailability('EMPEROR_SHADDAM_IV', BASE_SESSION_SLICE)).toBe('NOT_YET_IN_PLAY');
  });

  it('unlocks Thufir at Supremacy 1, replaces Rabban with Feyd at Supremacy 6, and Mohiam at 2 Hawat Scheming', () => {
    const sup1 = { ...BASE_SESSION_SLICE, supremacy: 1 };
    expect(getBotLeaderAvailability('THUFIR_HAWAT', sup1)).toBe('READY');

    const sup6 = { ...BASE_SESSION_SLICE, supremacy: 6 };
    expect(getBotLeaderAvailability('BEAST_RABBAN', sup6)).toBe('REMOVED');
    expect(getBotLeaderAvailability('FEYD_RAUTHA', sup6)).toBe('READY');

    const mohiamIn = { ...sup1, hawatSchemingCount: 2 };
    expect(getBotLeaderAvailability('THUFIR_HAWAT', mohiamIn)).toBe('REMOVED');
    expect(getBotLeaderAvailability('GAIUS_HELEN_MOHIAM', mohiamIn)).toBe('READY');
  });

  it('respects IN_TANK and SPENT states and finds ready leaders for a rolled die face', () => {
    const state = {
      ...BASE_SESSION_SLICE,
      supremacy: 2,
      regenerationTank: ['BEAST_RABBAN', null, null, null] as const,
      spentLeaderCards: ['BARON_HARKONNEN'] as const,
      emperorShaddamInPlay: true,
    };

    expect(getBotLeaderAvailability('BEAST_RABBAN', state)).toBe('IN_TANK');
    expect(getBotLeaderAvailability('BARON_HARKONNEN', state)).toBe('SPENT');
    expect(getReadyBotLeadersForDie('LEADERSHIP', state)).toHaveLength(0);
    expect(getReadyBotLeadersForDie('HOUSE', state)).toHaveLength(0);
    expect(getReadyBotLeadersForDie('MENTAT', state).map((l) => l.id)).toEqual(['THUFIR_HAWAT']);
    expect(getReadyBotLeadersForDie('STRATEGY', state).map((l) => l.id)).toEqual(['EMPEROR_SHADDAM_IV']);
  });

  it('converts Special combat dice prioritizing highest-value leader combat strips', () => {
    const res = calculateSpecialCombatConversion(
      2,
      [
        { hits: 2, shields: 1 }, // Feyd-Rautha (total 3)
        { hits: 0, shields: 2 }, // Baron (total 2)
      ],
      1, // 1 Bashar (1 hit)
    );
    expect(res).toEqual({
      hits: 2,
      shields: 3,
      conversionsUsed: 2,
      unconvertedSpecials: 0,
    });

    const excess = calculateSpecialCombatConversion(3, [{ hits: 2, shields: 0 }], 1);
    expect(excess).toEqual({
      hits: 3,
      shields: 0,
      conversionsUsed: 2,
      unconvertedSpecials: 1,
    });
  });
});
