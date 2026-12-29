import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import {
  ARRAKIS_AREA_BY_ID,
  getEffectiveAreaNeighbors,
  getEffectiveAreaTerrain,
  getEffectiveImpassableBorders,
} from './arrakis_map';
import { assessCoriolisArea } from './coriolis_storm';
import {
  canDetonateFamilyAtomics,
  detonateFamilyAtomics,
  inspectFamilyAtomicsDisplacement,
} from './family_atomics';
import { computeAreaDistance } from './pathfinding';
import { getAtreidesReachOptions } from './player_map_actions';
import { createInitialGameSession } from './round_engine';

const deterministicRng = (max: number) => max - 1;

function createPrescience8Session() {
  const base = createInitialGameSession(deterministicRng);
  return {
    ...base,
    atreides: {
      ...base.atreides,
      prescience: { kwisatzHaderach: 8, sandDwellers: 2, jihad: 1 },
    },
  };
}

describe('family_atomics (The Family Atomics — Rulebook págs. 29–30)', () => {
  it('só libera detonação ao atingir Prescience 8+ e apenas uma única vez por partida', () => {
    const initial = createInitialGameSession(deterministicRng);
    expect(canDetonateFamilyAtomics(initial)).toBe(false);

    const ready = createPrescience8Session();
    expect(canDetonateFamilyAtomics(ready)).toBe(true);

    const detonated = detonateFamilyAtomics(ready, 'splintered-rock');
    expect(detonated.board.familyAtomicsTarget).toBe('splintered-rock');
    expect(canDetonateFamilyAtomics(detonated)).toBe(false);

    // Tentativa de detonar novamente não altera o token
    const retry = detonateFamilyAtomics(detonated, 'rimwall-west');
    expect(retry.board.familyAtomicsTarget).toBe('splintered-rock');
  });

  it('detona Rimwall West: converte Montanha em Deserto, rompe muralha para S1-4/S1-5 e expõe Arrakeen + Imperial Basin na Coriolis Storm', () => {
    const ready = createPrescience8Session();
    const beforeBorders = getEffectiveImpassableBorders(ready.board);
    expect(
      beforeBorders.some(([a, b]) => a === 'rimwall-west' && b === 's1-4'),
    ).toBe(true);
    expect(getEffectiveAreaNeighbors('rimwall-west', ready.board)).not.toContain(
      's1-4',
    );
    expect(
      assessCoriolisArea(ready.board, 'arrakeen')?.vulnerability,
    ).toBe('PROTECTED_CENTRAL_PLATEAU');
    expect(
      assessCoriolisArea(ready.board, 'imperial-basin')?.vulnerability,
    ).toBe('PROTECTED_CENTRAL_PLATEAU');

    const after = detonateFamilyAtomics(ready, 'rimwall-west');

    // 1. Terreno de Rimwall West agora é DESERT
    expect(
      getEffectiveAreaTerrain(ARRAKIS_AREA_BY_ID['rimwall-west']!, after.board),
    ).toBe('DESERT');

    // 2. Muralhas vermelhas rimwall-west <-> s1-4 e s1-5 removidas + adjacência aberta
    const afterBorders = getEffectiveImpassableBorders(after.board);
    expect(
      afterBorders.some(([a, b]) => a === 'rimwall-west' && b === 's1-4'),
    ).toBe(false);
    expect(
      afterBorders.some(([a, b]) => a === 'rimwall-west' && b === 's1-5'),
    ).toBe(false);
    expect(getEffectiveAreaNeighbors('rimwall-west', after.board)).toContain(
      's1-4',
    );
    expect(getEffectiveAreaNeighbors('s1-4', after.board)).toContain(
      'rimwall-west',
    );
    expect(
      computeAreaDistance('s1-4', 'rimwall-west', after.board, [], false),
    ).toBe(1);

    // 3. Legião Atreides em s1-4 agora alcança diretamente Rimwall West
    const withAtreidesAtS14 = {
      ...after.board,
      areas: {
        ...after.board.areas,
        's1-4': {
          ...after.board.areas['s1-4']!,
          atreidesLegion: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 2 },
        },
      },
    };
    expect(
      getAtreidesReachOptions(withAtreidesAtS14, 's1-4').adjacentMoveIds,
    ).toContain('rimwall-west');

    // 4. Arrakeen e Imperial Basin agora estão VULNERABLE na Coriolis Storm!
    expect(
      assessCoriolisArea(after.board, 'arrakeen')?.vulnerability,
    ).toBe('VULNERABLE');
    expect(
      assessCoriolisArea(after.board, 'imperial-basin')?.vulnerability,
    ).toBe('VULNERABLE');
    // Hagga Basin continua protegida
    expect(
      assessCoriolisArea(after.board, 'hagga-basin')?.vulnerability,
    ).toBe('PROTECTED_CENTRAL_PLATEAU');
  });

  it('detona Splintered Rock expondo Hagga Basin e desloca Legião Harkonnen presente para área livre adjacente', () => {
    const ready = createPrescience8Session();
    const withHarkInMountain = {
      ...ready,
      board: {
        ...ready.board,
        areas: {
          ...ready.board.areas,
          'splintered-rock': {
            ...ready.board.areas['splintered-rock']!,
            harkonnenLegion: {
              ...EMPTY_LEGION_COMPOSITION,
              eliteUnits: 2,
              genericLeaders: 1,
            },
          },
        },
      },
    };

    const info = inspectFamilyAtomicsDisplacement(
      withHarkInMountain,
      'splintered-rock',
    );
    expect(info.occupantFaction).toBe('HARKONNEN');
    expect(info.freeNeighborIds).toContain('wind-pass');

    const after = detonateFamilyAtomics(
      withHarkInMountain,
      'splintered-rock',
      'wind-pass',
    );
    expect(after.board.areas['splintered-rock']?.harkonnenLegion).toBeNull();
    expect(after.board.areas['wind-pass']?.harkonnenLegion?.eliteUnits).toBe(2);
    expect(
      assessCoriolisArea(after.board, 'hagga-basin')?.vulnerability,
    ).toBe('VULNERABLE');
    // A própria Splintered Rock (se receber legião Harkonnen depois) é DESERT vulnerável com Especial = 1 hit
    const withHarkBack = {
      ...after.board,
      areas: {
        ...after.board.areas,
        'splintered-rock': {
          ...after.board.areas['splintered-rock']!,
          harkonnenLegion: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 1 },
        },
      },
    };
    const rockAssess = assessCoriolisArea(withHarkBack, 'splintered-rock');
    expect(rockAssess?.terrain).toBe('DESERT');
    expect(rockAssess?.vulnerability).toBe('VULNERABLE');
    expect(rockAssess?.specialHitsEach).toBe(1);
  });
});
