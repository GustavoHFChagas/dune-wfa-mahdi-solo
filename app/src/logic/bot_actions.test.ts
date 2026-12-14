import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import { createInitialBoardState } from './arrakis_map';
import {
  decideDeploymentAction,
  decideHouseAction,
  decideLeadershipOrStrategyAction,
} from './bot_actions';

describe('bot_actions (Motor Autônomo Harkonnen A1–A3, B e D)', () => {
  it('A1 prioriza atacar Sietch de maior Rank quando legião adjacente tem Combat Power maior', () => {
    const base = createInitialBoardState();
    const board = {
      ...base,
      areas: {
        ...base.areas,
        'shield-wall-ne': {
          ...base.areas['shield-wall-ne']!,
          harkonnenLegion: {
            ...EMPTY_LEGION_COMPOSITION,
            regularUnits: 3,
            eliteUnits: 1,
            namedLeaders: 1,
          },
        },
        'gara-kulon': {
          ...base.areas['gara-kulon']!,
          sietchRank: 3 as const,
        },
      },
    };

    const decision = decideLeadershipOrStrategyAction(
      board,
      'STRATEGY',
      'WIND_GAP',
      [],
    );
    expect(decision.kind).toBe('ATTACK_SIETCH');
    expect(decision.arrows[0]?.fromAreaId).toBe('shield-wall-ne');
    expect(decision.arrows[0]?.toAreaId).toBe('gara-kulon');
  });

  it('A3 move legiões em direção ao [TS] e coloca 2 Deployment Tokens ao deixar Settlement', () => {
    const base = createInitialBoardState();
    // Deixar apenas Arrakeen com legião forte (CP 5) > Wind Gap (CP 3)
    const clearedAreas = { ...base.areas };
    for (const id of ['north-pole', 'arsunt', 'hagga-basin', 'carthag', 'imperial-basin']) {
      clearedAreas[id] = { ...clearedAreas[id]!, harkonnenLegion: null };
    }
    const board = { ...base, areas: clearedAreas };

    const decision = decideLeadershipOrStrategyAction(
      board,
      'STRATEGY',
      'GARA_KULON',
      [],
    );
    expect(decision.kind).toBe('MOVE_LEGIONS');
    expect(decision.arrows).toHaveLength(1);
    expect(decision.arrows[0]?.fromAreaId).toBe('arrakeen');
    // Deixou o Settlement Arrakeen -> coloca 2 Harkonnen Deployment Tokens lá!
    expect(
      decision.proposedBoardState.areas['arrakeen']?.harkonnenLegion
        ?.deploymentTokens,
    ).toBe(2);
  });

  it('B (Deployment) posiciona 3 Regular + 1 Leader no Settlement de maior CP e transborda acima de SL 6', () => {
    const base = createInitialBoardState();
    const board = {
      ...base,
      areas: {
        ...base.areas,
        arrakeen: {
          ...base.areas['arrakeen']!,
          harkonnenLegion: {
            ...EMPTY_LEGION_COMPOSITION,
            regularUnits: 4,
            eliteUnits: 1,
            genericLeaders: 1,
          }, // 5 unidades (sobra 1 espaço até SL 6!)
        },
      },
    };

    const decision = decideDeploymentAction(board, 'GARA_KULON', []);
    expect(decision.kind).toBe('DEPLOY');
    // Arrakeen recebe apenas 1 unidade (chegando a 6/6) + 1 Leader, e 2 unidades transbordam para outro Settlement!
    expect(
      decision.proposedBoardState.areas['arrakeen']?.harkonnenLegion?.regularUnits,
    ).toBe(5);
    expect(decision.highlightedAreaIds.length).toBeGreaterThanOrEqual(2);
  });

  it('D (House) aplica AMBOS os efeitos: 2 upgrades Regular->Elite + 1 Harvester + 1 Ornithopter', () => {
    const board = createInitialBoardState();
    const decision = decideHouseAction(board, 'OUTER_NE', 'WIND_GAP', []);

    expect(decision.kind).toBe('HOUSE');
    const totalElitesBefore = Object.values(board.areas).reduce(
      (sum, a) => sum + (a.harkonnenLegion?.eliteUnits ?? 0),
      0,
    );
    const totalElitesAfter = Object.values(
      decision.proposedBoardState.areas,
    ).reduce((sum, a) => sum + (a.harkonnenLegion?.eliteUnits ?? 0), 0);
    expect(totalElitesAfter - totalElitesBefore).toBe(2);

    const totalHarvestersAfter = Object.values(
      decision.proposedBoardState.areas,
    ).filter((a) => a.hasHarvester).length;
    expect(totalHarvestersAfter).toBe(1);

    const totalOrnisAfter = Object.values(
      decision.proposedBoardState.airZones,
    ).filter((v) => v === 'ORNITHOPTER').length;
    expect(totalOrnisAfter).toBe(1);
  });

  it('enforces CHOAM Imperium Ban reducing Harkonnen deployment Stacking Limit to 5', () => {
    const board = createInitialBoardState();
    // Arrakeen starts with 4 units (2 regular + 2 elite); with CHOAM ban (SL=5) only 1 unit fits in Arrakeen
    const decision = decideDeploymentAction(board, 'GARA_KULON', [], ['CHOAM']);
    expect(decision.kind).toBe('DEPLOY');
    const arrakeenAfter = decision.proposedBoardState.areas['arrakeen']!.harkonnenLegion!;
    const arrakeenUnits =
      arrakeenAfter.regularUnits +
      arrakeenAfter.eliteUnits +
      arrakeenAfter.specialEliteUnits +
      arrakeenAfter.deploymentTokens;
    expect(arrakeenUnits).toBeLessThanOrEqual(5);
    expect(decision.reasons.some((r) => r.includes('/5 SL'))).toBe(true);
  });
});
