import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import { createInitialBoardState } from './arrakis_map';
import {
  computeAreaDistance,
  findBestMoveStepTowardsTarget,
  getAreasExactlyTwoStepsAway,
} from './pathfinding';

describe('pathfinding (Shortest Path & 5 Critérios de Desempate A3)', () => {
  it('calcula menor distância BFS no grafo real de 101 áreas de Arrakis', () => {
    const board = createInitialBoardState();
    // arrakeen -> imperial-basin -> s5-5 -> s5-8 -> s5-9/shield-wall-ne -> gara-kulon (dist 5)
    const dist = computeAreaDistance('arrakeen', 'gara-kulon', board, [], true);
    expect(dist).toBe(5);
  });

  it('usa Ornithopter conectado ao setor para saltar 2 áreas e reduzir distância', () => {
    const base = createInitialBoardState();
    const board = {
      ...base,
      airZones: {
        ...base.airZones,
        AZ_NE_BORDER: 'ORNITHOPTER' as const,
      },
    };

    const twoAway = getAreasExactlyTwoStepsAway('arrakeen');
    expect(twoAway).toContain('s5-5');

    const step = findBestMoveStepTowardsTarget(
      'arrakeen',
      'gara-kulon',
      board,
      [],
      true,
    );
    expect(step).not.toBeNull();
    expect(step?.usedOrnithopterAirZone).toBe('AZ_NE_BORDER');
    expect(step?.newDistanceToTarget).toBe(3);
  });

  it('desempata Shortest Path priorizando legião Harkonnen abaixo do Stacking Limit (Critério 1)', () => {
    const base = createInitialBoardState();
    // De arrakeen para gara-kulon sem Orni: rimwall-west (dist 2) vs imperial-basin (dist 2, já tem legião Harkonnen < 6!)
    // Vamos garantir que rimwall-west está vazio e imperial-basin tem legião abaixo do SL
    const board = {
      ...base,
      areas: {
        ...base.areas,
        'imperial-basin': {
          ...base.areas['imperial-basin']!,
          harkonnenLegion: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 2 },
        },
        'rimwall-west': {
          ...base.areas['rimwall-west']!,
          harkonnenLegion: null,
        },
      },
    };

    const step = findBestMoveStepTowardsTarget(
      'arrakeen',
      'gara-kulon',
      board,
      [],
      false,
    );
    expect(step?.destinationId).toBe('imperial-basin');
  });
});
