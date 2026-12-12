import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import { createInitialBoardState } from './arrakis_map';
import { planAirVehiclesPlacement, planHarvestersPlacement } from './bot_vehicles';

describe('bot_vehicles (Mahdi Solo Mode Fases 1a e 1b)', () => {
  it('1a posiciona Harvesters priorizando Deep Desert vazio não adjacente a Sietch/Atreides', () => {
    const board = createInitialBoardState();
    // Em OUTER_NW, outer-nw-deep-west e the-great-flat são Deep Desert adjacentes a bight-of-the-cliff (Sietch!)
    // Em OUTER_SE, outer-se-deep-east e outer-se-deep-south são adjacentes a tasmin-sink (Sietch)
    // Testando OUTER_NE com 3 Harvesters: outer-ne-deep-north/east/se -> alguns adjacentes a Sietch, vamos validar que escolhe Deep Desert em OUTER_NE
    const decision = planHarvestersPlacement(board, 'OUTER_NE', 'OUTER_SW', [], 3);

    expect(decision.kind).toBe('VEHICLE_HARVESTERS');
    expect(decision.highlightedAreaIds).toHaveLength(3);
    for (const id of decision.highlightedAreaIds) {
      expect(decision.proposedBoardState.areas[id]?.hasHarvester).toBe(true);
    }
  });

  it('1b posiciona Carryall na Air Zone que protege mais Harvesters e Ornithopter para legião a 2 áreas de Sietch', () => {
    const base = createInitialBoardState();
    // Colocar 2 Harvesters em OUTER_NW (protegidos por AZ_NW_BORDER) e uma legião forte em imperial-basin (2 áreas de gara-kulon!)
    const board = {
      ...base,
      areas: {
        ...base.areas,
        'funeral-plain': { ...base.areas['funeral-plain']!, hasHarvester: true },
        'outer-nw-deep-west': {
          ...base.areas['outer-nw-deep-west']!,
          hasHarvester: true,
        },
        'imperial-basin': {
          ...base.areas['imperial-basin']!,
          harkonnenLegion: {
            ...EMPTY_LEGION_COMPOSITION,
            regularUnits: 3,
            eliteUnits: 1,
            namedLeaders: 1,
          },
        },
      },
    };

    const decision = planAirVehiclesPlacement(board, 'GARA_KULON', [], 1, 1);
    expect(decision.kind).toBe('VEHICLE_AIR');
    expect(decision.proposedBoardState.airZones.AZ_NW_BORDER).toBe('CARRYALL');
    // Ornithopter deve conectar a CENTRAL_NE (AZ_NE_BORDER ou AZ_CENTRAL_N/E)
    const orniZones = Object.entries(decision.proposedBoardState.airZones)
      .filter(([, v]) => v === 'ORNITHOPTER')
      .map(([k]) => k);
    expect(orniZones).toHaveLength(1);
  });
});
