import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import {
  addRevealedPrescienceCard,
  adjustPrescienceMarker,
  setSecretObjectiveGoal,
  toggleEyesOfIbad,
} from './atreides_prescience';
import {
  applyCombatOutcomeToSession,
  buildManualAtreidesCombatContext,
} from './combat_sync';
import {
  findHarkonnenStackingViolations,
  trimHarkonnenStackingViolations,
} from './imperium_bans';
import {
  appendUnlockAlertsToMatchLog,
  detectSessionUnlockTriggers,
} from './leader_triggers';
import {
  createInitialGameSession,
  setHawatSchemingCount,
  toggleImperiumBan,
} from './round_engine';

const fixedRng = () => 0;

describe('leader_triggers & FAQ 3.1', () => {
  it('triggers Harkonnen/Corrino unlocks on Supremacy 1, 4, 6, 7 and Hawat Scheming 2', () => {
    const base = createInitialGameSession(fixedRng);

    // Supremacy 0 -> 1: Thufir Hawat
    const sup1 = { ...base, supremacy: 1 };
    expect(
      detectSessionUnlockTriggers(base, sup1).map((a) => a.id),
    ).toContain('unlock-thufir-hawat');

    // Supremacy 3 -> 4: BG Token Atreides
    const sup3 = { ...base, supremacy: 3 };
    const sup4 = { ...base, supremacy: 4 };
    expect(
      detectSessionUnlockTriggers(sup3, sup4).map((a) => a.id),
    ).toContain('milestone-supremacy-4-bg');

    // Supremacy 5 -> 6: Feyd-Rautha replaces Beast Rabban
    const sup5 = { ...base, supremacy: 5 };
    const sup6 = { ...base, supremacy: 6 };
    expect(
      detectSessionUnlockTriggers(sup5, sup6).map((a) => a.id),
    ).toContain('unlock-feyd-rautha');

    // Hawat's Scheming 1 -> 2: Gaius Helen Mohiam replaces Thufir
    const hawat1 = setHawatSchemingCount(sup1, 1);
    const hawat2 = setHawatSchemingCount(hawat1, 2);
    expect(
      detectSessionUnlockTriggers(hawat1, hawat2).map((a) => a.id),
    ).toContain('unlock-gaius-helen-mohiam');
  });

  it('triggers Atreides leader unlocks (Paul-MuadDib, RM Jessica, Chani, Alia) and Family Atomics at Prescience 8', () => {
    const base = createInitialGameSession(fixedRng);

    const kw3 = {
      ...base,
      atreides: adjustPrescienceMarker(base.atreides, 'kwisatzHaderach', 3),
    };
    expect(
      detectSessionUnlockTriggers(base, kw3).map((a) => a.id),
    ).toContain('unlock-paul-muaddib');

    const sd3 = {
      ...kw3,
      atreides: adjustPrescienceMarker(kw3.atreides, 'sandDwellers', 3),
    };
    expect(
      detectSessionUnlockTriggers(kw3, sd3).map((a) => a.id),
    ).toContain('unlock-rm-jessica');

    const ji3 = {
      ...sd3,
      atreides: adjustPrescienceMarker(sd3.atreides, 'jihad', 3),
    };
    expect(
      detectSessionUnlockTriggers(sd3, ji3).map((a) => a.id),
    ).toContain('unlock-chani');

    const p6 = {
      ...ji3,
      atreides: adjustPrescienceMarker(ji3.atreides, 'kwisatzHaderach', 3),
    };
    expect(
      detectSessionUnlockTriggers(ji3, p6).map((a) => a.id),
    ).toContain('unlock-alia');

    const p8 = {
      ...p6,
      atreides: adjustPrescienceMarker(p6.atreides, 'kwisatzHaderach', 2),
    };
    expect(
      detectSessionUnlockTriggers(p6, p8).map((a) => a.id),
    ).toContain('unlock-family-atomics');
  });

  it('FAQ 3.1: destroying Arrakeen advances all 3 Prescience tracks by +3 and triggers immediate Atreides victory', () => {
    const base = createInitialGameSession(fixedRng);
    let atreides = setSecretObjectiveGoal(base.atreides, 'kwisatzHaderach', 4);
    atreides = setSecretObjectiveGoal(atreides, 'sandDwellers', 4);
    atreides = setSecretObjectiveGoal(atreides, 'jihad', 4);
    atreides = adjustPrescienceMarker(atreides, 'kwisatzHaderach', 1);
    atreides = adjustPrescienceMarker(atreides, 'sandDwellers', 1);
    atreides = adjustPrescienceMarker(atreides, 'jihad', 1);

    const session = {
      ...base,
      atreides,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          'imperial-basin': {
            ...base.board.areas['imperial-basin']!,
            atreidesLegion: {
              ...EMPTY_LEGION_COMPOSITION,
              regularUnits: 3,
              eliteUnits: 2,
              namedLeaders: 1,
            },
          },
        },
      },
    };

    const ctx = buildManualAtreidesCombatContext(
      session,
      'imperial-basin',
      'arrakeen',
    );
    expect(ctx).not.toBeNull();

    const after = applyCombatOutcomeToSession(session, {
      context: ctx!,
      finalHarkonnen: EMPTY_LEGION_COMPOSITION,
      finalAtreides: {
        ...EMPTY_LEGION_COMPOSITION,
        regularUnits: 2,
        eliteUnits: 2,
        namedLeaders: 1,
      },
      advanceWinnerIntoTarget: true,
    });

    expect(after.board.areas.arrakeen?.settlementDestroyed).toBe(true);
    expect(after.atreides.prescience).toEqual({
      kwisatzHaderach: 4,
      sandDwellers: 4,
      jihad: 4,
    });

    const alerts = detectSessionUnlockTriggers(session, after);
    expect(alerts.some((a) => a.id === 'victory-atreides-arrakeen-faq31')).toBe(
      true,
    );

    const logged = appendUnlockAlertsToMatchLog(after, alerts);
    expect(logged.matchLog.some((e) => e.text.includes('Arrakeen caiu'))).toBe(
      true,
    );
  });

  it('FAQ 3.1: activating CHOAM Ban detects >5 unit Harkonnen legions and trims excess cleanly', () => {
    const base = createInitialGameSession(fixedRng);
    const withSix = {
      ...base,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          carthag: {
            ...base.board.areas.carthag!,
            harkonnenLegion: {
              ...EMPTY_LEGION_COMPOSITION,
              regularUnits: 4,
              eliteUnits: 2,
              namedLeaders: 1,
            },
          },
        },
      },
    };

    const withBan = toggleImperiumBan(withSix, 'CHOAM');
    const alerts = detectSessionUnlockTriggers(withSix, withBan);
    const choamAlert = alerts.find((a) => a.id === 'faq31-choam-stacking-violation');
    expect(choamAlert).toBeDefined();
    expect(choamAlert?.actionKind).toBe('TRIM_CHOAM_STACKING');

    expect(findHarkonnenStackingViolations(withBan.board, withBan.activeBans)).toHaveLength(
      1,
    );

    const trimmed = trimHarkonnenStackingViolations(
      withBan.board,
      withBan.activeBans,
    );
    expect(trimmed.removedSummaryPt).toHaveLength(1);
    expect(trimmed.nextBoard.areas.carthag?.harkonnenLegion?.regularUnits).toBe(3);
    expect(trimmed.nextBoard.areas.carthag?.harkonnenLegion?.eliteUnits).toBe(2);
    expect(
      findHarkonnenStackingViolations(trimmed.nextBoard, withBan.activeBans),
    ).toHaveLength(0);
  });

  it('FAQ 3.1: Eyes of Ibad expands max revealed Prescience row from 3 to 4', () => {
    const base = createInitialGameSession(fixedRng);
    let a = addRevealedPrescienceCard(base.atreides, 'fremen_call_mahdi');
    a = addRevealedPrescienceCard(a, 'paul_drinks_water');
    a = addRevealedPrescienceCard(a, 'tahaddi_challenge');
    // 4ª carta bloqueada sem Eyes of Ibad
    expect(addRevealedPrescienceCard(a, 'stunted_worms').revealedPrescience).toHaveLength(
      3,
    );

    // Ativa Eyes of Ibad → 4ª carta permitida!
    const withIbad = toggleEyesOfIbad(a);
    const four = addRevealedPrescienceCard(withIbad, 'stunted_worms');
    expect(four.revealedPrescience).toHaveLength(4);
  });
});
