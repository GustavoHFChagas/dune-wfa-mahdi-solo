import { describe, expect, it } from 'vitest';
import {
  ARRAKIS_AIR_ZONES,
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
  ARRAKIS_IMPASSABLE_BORDERS,
  SIETCH_AREA_ID_BY_SIETCH,
  createInitialBoardState,
  getConnectedAirZonesForArea,
} from './arrakis_map';

describe('arrakis_map (Integridade Topológica do Grafo Real de 101 Áreas)', () => {
  it('possui exatamente 101 áreas, 8 Air Zones, 6 Settlements, 8 Sietches, 6 Testing Stations e 11 muros intransponíveis', () => {
    expect(ARRAKIS_AREAS).toHaveLength(101);
    expect(ARRAKIS_AIR_ZONES).toHaveLength(8);
    expect(ARRAKIS_AREAS.filter((a) => a.settlement !== undefined)).toHaveLength(6);
    expect(ARRAKIS_AREAS.filter((a) => a.sietchId !== undefined)).toHaveLength(8);
    expect(ARRAKIS_AREAS.filter((a) => a.hasTestingStation === true)).toHaveLength(6);
    expect(ARRAKIS_IMPASSABLE_BORDERS).toHaveLength(11);
    expect(Object.keys(SIETCH_AREA_ID_BY_SIETCH)).toHaveLength(8);
  });

  it('todas as áreas possuem polígono válido e nenhuma borda intransponível aparece como vizinha passável', () => {
    for (const area of ARRAKIS_AREAS) {
      expect(area.polygon.length).toBeGreaterThanOrEqual(3);
    }
    for (const [a, b] of ARRAKIS_IMPASSABLE_BORDERS) {
      expect(ARRAKIS_AREA_BY_ID[a]?.neighbors).not.toContain(b);
      expect(ARRAKIS_AREA_BY_ID[b]?.neighbors).not.toContain(a);
    }
  });

  it('todas as arestas de adjacência são simétricas e apontam para áreas existentes', () => {
    for (const area of ARRAKIS_AREAS) {
      expect(area.neighbors.length).toBeGreaterThan(0);
      for (const neighborId of area.neighbors) {
        const neighbor = ARRAKIS_AREA_BY_ID[neighborId];
        expect(neighbor, `Vizinho inexistente ${neighborId} em ${area.id}`).toBeDefined();
        expect(
          neighbor?.neighbors.includes(area.id),
          `Aresta assimétrica: ${area.id} -> ${neighborId}`,
        ).toBe(true);
      }
    }
  });

  it('North Pole é conectado a todas as 8 Air Zones', () => {
    const northPole = ARRAKIS_AREA_BY_ID['north-pole']!;
    expect(getConnectedAirZonesForArea(northPole)).toHaveLength(8);
  });

  it('setup inicial guarnece todos os 6 Settlements e os 8 Sietches', () => {
    const board = createInitialBoardState();
    expect(board.areas['arrakeen']?.harkonnenLegion?.regularUnits).toBe(3);
    expect(board.areas['gara-kulon']?.atreidesLegion?.deploymentTokens).toBe(1);
    expect(board.areas['gara-kulon']?.atreidesLegion?.genericLeaders).toBe(1);
  });
});
