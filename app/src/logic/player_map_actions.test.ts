import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import {
  getAtreidesReachOptions,
  moveAtreidesLegion,
} from './player_map_actions';
import { createInitialGameSession } from './round_engine';

const deterministicRng = (max: number) => max - 1;

describe('player_map_actions (Turno Atreides — Movimento, Sandriding e Alcance de Ataque)', () => {
  it('move legião Atreides para área vizinha e remove Harvester desprotegido no destino', () => {
    const base = createInitialGameSession(deterministicRng);
    const session = {
      ...base,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          'outer-ne-mid-desert': {
            ...base.board.areas['outer-ne-mid-desert']!,
            hasHarvester: true,
          },
        },
      },
    };

    const moved = moveAtreidesLegion(session, 'gara-kulon', 'outer-ne-mid-desert');
    expect(moved.board.areas['gara-kulon']?.atreidesLegion).toBeNull();
    expect(
      moved.board.areas['outer-ne-mid-desert']?.atreidesLegion?.deploymentTokens,
    ).toBe(1);
    expect(moved.board.areas['outer-ne-mid-desert']?.hasHarvester).toBe(false);
  });

  it('detecta destinos alcançáveis via Sandriding através de Wormsigns/Sandworms consecutivos', () => {
    const base = createInitialGameSession(deterministicRng);
    const session = {
      ...base,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          'outer-ne-mid-desert': {
            ...base.board.areas['outer-ne-mid-desert']!,
            hasWormsign: true,
          },
          'outer-ne-north-desert': {
            ...base.board.areas['outer-ne-north-desert']!,
            hasSandworm: true,
          },
        },
      },
    };

    // De gara-kulon -> outer-ne-mid-desert (Wormsign) -> outer-ne-north-desert (Sandworm) -> broken-land / rimwall-west / outer-nw-north-desert!
    const reach = getAtreidesReachOptions(session.board, 'gara-kulon');
    expect(reach.adjacentMoveIds).toContain('outer-ne-mid-desert');
    expect(reach.sandridingMoveIds).toContain('rimwall-west');
    expect(reach.sandridingMoveIds).toContain('broken-land');
    // Não pode terminar movimento em cima de área com Sandworm
    expect(reach.sandridingMoveIds).not.toContain('outer-ne-north-desert');
  });

  it('identifica Settlement Harkonnen adjacente como alvo atacável', () => {
    const base = createInitialGameSession(deterministicRng);
    const session = {
      ...base,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          'rimwall-west': {
            ...base.board.areas['rimwall-west']!,
            atreidesLegion: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 3 },
          },
        },
      },
    };

    const reach = getAtreidesReachOptions(session.board, 'rimwall-west');
    expect(reach.attackableTargetIds).toContain('arrakeen');
    expect(reach.attackableTargetIds).toContain('imperial-basin');
  });
});
