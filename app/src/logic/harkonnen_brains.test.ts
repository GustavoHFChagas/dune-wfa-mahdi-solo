import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import {
  BOT_BRAIN_PROFILES,
  computeSettlementThreat,
  decideActionWithBrain,
  ensureBrainPlan,
  evaluateAtreidesReplyThreat,
} from './harkonnen_brains';
import { createInitialGameSession } from './round_engine';

const deterministicRng = (max: number) => max - 1;

describe('harkonnen_brains (5 Perfis de IA: Mahdi + Recruit, Bashar, Baron, Mentat)', () => {
  it('exposes all 5 distinct brain profiles', () => {
    expect(BOT_BRAIN_PROFILES.map((p) => p.id)).toEqual([
      'MAHDI',
      'RECRUIT',
      'BASHAR',
      'BARON',
      'MENTAT',
    ]);
  });

  it('creates a defensive plan when a live Harkonnen Settlement is threatened by an Atreides army', () => {
    const base = createInitialGameSession(deterministicRng);
    const session = {
      ...base,
      config: { ...base.config, botBrain: 'BARON' as const },
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          'broken-land': {
            ...base.board.areas['broken-land']!,
            atreidesLegion: {
              ...EMPTY_LEGION_COMPOSITION,
              regularUnits: 3,
              eliteUnits: 2,
              namedLeaders: 1,
            },
          },
          arrakeen: {
            ...base.board.areas['arrakeen']!,
            harkonnenLegion: {
              ...EMPTY_LEGION_COMPOSITION,
              regularUnits: 1,
            },
          },
        },
      },
    };

    const threat = computeSettlementThreat(session.board, 'arrakeen', []);
    expect(threat).toBeGreaterThan(0);

    const plan = ensureBrainPlan(session);
    expect(plan).not.toBeNull();
    expect(plan?.kind).toBe('DEFEND_SETTLEMENT');
    expect(plan?.targetAreaId).toBe('arrakeen');
  });

  it('computes 1-ply Atreides counter-attack threat for Mentat lookahead', () => {
    const base = createInitialGameSession(deterministicRng);
    const quietThreat = evaluateAtreidesReplyThreat(base.board, []);
    expect(quietThreat).toBe(0);

    const exposedBoard = {
      ...base.board,
      areas: {
        ...base.board.areas,
        'broken-land': {
          ...base.board.areas['broken-land']!,
          atreidesLegion: {
            ...EMPTY_LEGION_COMPOSITION,
            regularUnits: 4,
            eliteUnits: 1,
          },
        },
        arrakeen: {
          ...base.board.areas['arrakeen']!,
          harkonnenLegion: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 1 },
        },
      },
    };
    expect(evaluateAtreidesReplyThreat(exposedBoard, [])).toBeGreaterThan(0);
  });

  it('produces valid autonomous decisions for Mentat and Recruit without crashing', () => {
    const base = createInitialGameSession(deterministicRng);
    const mentatSession = {
      ...base,
      config: { ...base.config, botBrain: 'MENTAT' as const },
    };

    const strat = decideActionWithBrain(mentatSession, 'STRATEGY', () => 0.1);
    expect(strat.nextBrainPlan).not.toBeNull();
    expect(strat.decision.title).toContain('[Mentat]');
    expect(['ATTACK_SIETCH', 'ATTACK_LEGION', 'MOVE_LEGIONS']).toContain(
      strat.decision.kind,
    );

    const deploy = decideActionWithBrain(mentatSession, 'DEPLOYMENT', () => 0.1);
    expect(deploy.decision.kind).toBe('DEPLOY');
    expect(deploy.decision.title).toContain('[Mentat]');
  });
});
