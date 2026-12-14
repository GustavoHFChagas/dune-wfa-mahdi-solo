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
          's1-11': {
            ...base.board.areas['s1-11']!,
            hasHarvester: true,
          },
        },
      },
    };

    const moved = moveAtreidesLegion(session, 'gara-kulon', 's1-11');
    expect(moved.board.areas['gara-kulon']?.atreidesLegion).toBeNull();
    expect(
      moved.board.areas['s1-11']?.atreidesLegion?.deploymentTokens,
    ).toBe(1);
    expect(moved.board.areas['s1-11']?.hasHarvester).toBe(false);
  });

  it('detecta destinos alcançáveis via Sandriding através de Wormsigns/Sandworms consecutivos', () => {
    const base = createInitialGameSession(deterministicRng);
    const session = {
      ...base,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          's1-11': {
            ...base.board.areas['s1-11']!,
            hasWormsign: true,
          },
          's1-7': {
            ...base.board.areas['s1-7']!,
            hasSandworm: true,
          },
        },
      },
    };

    // De gara-kulon -> s1-11 (Wormsign) -> s1-7 (Sandworm) -> s1-5 / s1-8 / s5-6!
    const reach = getAtreidesReachOptions(session.board, 'gara-kulon');
    expect(reach.adjacentMoveIds).toContain('s1-11');
    expect(reach.sandridingMoveIds).toContain('s1-5');
    expect(reach.sandridingMoveIds).toContain('s5-6');
    // Não pode terminar movimento em cima de área com Sandworm
    expect(reach.sandridingMoveIds).not.toContain('s1-7');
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
