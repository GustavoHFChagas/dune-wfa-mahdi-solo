import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import {
  PRESCIENCE_CARDS,
  addRevealedPrescienceCard,
  adjustAtreidesDiceUsed,
  applyAtreidesSupremacyMilestones,
  canUseDesertPower,
  claimPrescienceCard,
  createInitialAtreidesState,
  evaluatePrescienceRequirement,
  getAtreidesDicePool,
  hasAtreidesSecretObjectiveVictory,
  resolveRoundEndAtreides,
  setSecretObjectiveGoal,
  slotAtreidesBgToken,
} from './atreides_prescience';
import { createInitialBoardState } from './arrakis_map';

describe('atreides_prescience (16 Cartas, Secret Objective, BG Tokens & Desert Power)', () => {
  it('catalogs all 16 official Prescience cards', () => {
    expect(PRESCIENCE_CARDS).toHaveLength(16);
  });

  it('tracks Bene Gesserit tokens at Supremacy milestones 4 & 7, slotting, return if unused, and Desert Power', () => {
    let at = createInitialAtreidesState();
    expect(at.bgTokensHeld).toBe(1);
    expect(at.bgTokensReserve).toBe(4);
    expect(getAtreidesDicePool(at)).toBe(4);
    // 4 Atreides dice vs 6 Harkonnen dice -> Desert Power available!
    expect(canUseDesertPower(at, 6)).toBe(true);
    expect(canUseDesertPower(at, 4)).toBe(false);

    // Supremacy 4 grants +1 BG token once
    at = applyAtreidesSupremacyMilestones(at, 4);
    expect(at.bgTokensHeld).toBe(2);
    expect(at.bgTokensReserve).toBe(3);
    at = applyAtreidesSupremacyMilestones(at, 5);
    expect(at.bgTokensHeld).toBe(2); // no double-award

    // Supremacy 7 grants another +1 BG token
    at = applyAtreidesSupremacyMilestones(at, 7);
    expect(at.bgTokensHeld).toBe(3);
    expect(at.bgTokensReserve).toBe(2);

    // Slot BG token -> pool becomes 5
    at = slotAtreidesBgToken(at);
    expect(getAtreidesDicePool(at)).toBe(5);
    expect(at.bgTokensHeld).toBe(2);

    // Only 3 of 5 dice used -> BG token returns at round end
    at = adjustAtreidesDiceUsed(at, 3);
    const afterRound = resolveRoundEndAtreides(at);
    expect(afterRound.bgTokenSlotted).toBe(false);
    expect(afterRound.bgTokensHeld).toBe(3);
    expect(afterRound.atreidesDiceUsed).toBe(0);
  });

  it('claims up to 2 Prescience cards per round and detects Secret Objective victory', () => {
    let at = createInitialAtreidesState();
    at = setSecretObjectiveGoal(at, 'kwisatzHaderach', 3);
    at = setSecretObjectiveGoal(at, 'sandDwellers', 2);
    at = setSecretObjectiveGoal(at, 'jihad', 1);
    expect(hasAtreidesSecretObjectiveVictory(at)).toBe(false);

    at = addRevealedPrescienceCard(at, 'stunted_worms'); // +1 KH, +2 SD
    at = addRevealedPrescienceCard(at, 'tahaddi_challenge'); // +2 KH, +1 J
    at = addRevealedPrescienceCard(at, 'dew_collectors'); // 3rd card (blocked by 2/round limit)

    at = claimPrescienceCard(at, 'stunted_worms');
    expect(at.prescience).toEqual({ kwisatzHaderach: 1, sandDwellers: 2, jihad: 0 });

    at = claimPrescienceCard(at, 'tahaddi_challenge');
    expect(at.prescience).toEqual({ kwisatzHaderach: 3, sandDwellers: 2, jihad: 1 });
    expect(hasAtreidesSecretObjectiveVictory(at)).toBe(true);

    // 3rd claim in same round is ignored
    const afterThird = claimPrescienceCard(at, 'dew_collectors');
    expect(afterThird.prescience.sandDwellers).toBe(2);
    expect(afterThird.claimedPrescienceThisRound).toHaveLength(2);
  });

  it('evaluates board terrain requirements live against the 101-area Arrakis map', () => {
    const base = createInitialBoardState();
    const atreides = createInitialAtreidesState();
    const before = evaluatePrescienceRequirement('stunted_worms', {
      board: base,
      destroyedSietches: [],
      atreides,
    });
    expect(before.status).toBe('UNMET');

    // Place Atreides legions in 2 Minor Erg areas (harg-pass and s5-7)
    const board = {
      ...base,
      areas: {
        ...base.areas,
        'harg-pass': {
          ...base.areas['harg-pass']!,
          atreidesLegion: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 1 },
        },
        's5-7': {
          ...base.areas['s5-7']!,
          atreidesLegion: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 1 },
        },
      },
    };
    const after = evaluatePrescienceRequirement('stunted_worms', {
      board,
      destroyedSietches: [],
      atreides,
    });
    expect(after.status).toBe('MET');
    expect(after.matchingAreaIds).toHaveLength(2);
  });
});
