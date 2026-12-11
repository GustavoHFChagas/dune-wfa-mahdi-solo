import { describe, expect, it } from 'vitest';
import type { ImperiumTrackLevels } from '../models/game';
import { calculateSpiceHarvestPlan } from './spice_harvest';

describe('spice_harvest (Mahdi Solo Mode Fase 4)', () => {
  it('mantém primeiro os marcadores mais baixos quando falta especiaria e ativa Bans nos que caíram', () => {
    const levels: ImperiumTrackLevels = {
      CHOAM: 4,
      SPACING_GUILD: 2,
      LANDSRAAD: 3,
    };

    // 4 de especiaria -> mantém SPACING_GUILD (2) e LANDSRAAD (3); CHOAM (4) cai p/ 3 e ativa Ban
    const plan = calculateSpiceHarvestPlan(4, 0, levels);
    expect(plan.newLevels).toEqual({
      CHOAM: 3,
      SPACING_GUILD: 2,
      LANDSRAAD: 3,
    });
    expect(plan.droppedFactions).toEqual(['CHOAM']);
    expect(plan.activeBans).toEqual(['CHOAM']);
    expect(plan.newSpiceReserve).toBe(0);
  });

  it('usa Spice Reserve somado à especiaria coletada para subir os marcadores mais baixos', () => {
    const levels: ImperiumTrackLevels = {
      CHOAM: 4,
      SPACING_GUILD: 2,
      LANDSRAAD: 3,
    };

    // 7 coletados + 1 reserva = 8 -> 6 mantém todos + 2 sobem SPACING_GUILD (2->3) e LANDSRAAD (3->4)
    const plan = calculateSpiceHarvestPlan(7, 1, levels);
    expect(plan.newLevels).toEqual({
      CHOAM: 4,
      SPACING_GUILD: 3,
      LANDSRAAD: 4,
    });
    expect(plan.droppedFactions).toEqual([]);
    expect(plan.activeBans).toEqual([]);
    expect(plan.newSpiceReserve).toBe(0);
  });

  it('avança Supremacy +1 quando todos os marcadores já estão no topo e há 7+ Spice', () => {
    const top: ImperiumTrackLevels = {
      CHOAM: 4,
      SPACING_GUILD: 4,
      LANDSRAAD: 4,
    };

    const plan7 = calculateSpiceHarvestPlan(7, 0, top);
    expect(plan7.supremacyGained).toBe(1);
    expect(plan7.newLevels).toEqual(top);
    expect(plan7.newSpiceReserve).toBe(0);

    const plan8 = calculateSpiceHarvestPlan(8, 0, top);
    expect(plan8.supremacyGained).toBe(1);
    expect(plan8.newSpiceReserve).toBe(1);
  });

  it('guarda 1 ponto no Spice Reserve quando sobra 1 ponto que não fecha 2 para manter outro marcador', () => {
    const levels: ImperiumTrackLevels = {
      CHOAM: 4,
      SPACING_GUILD: 4,
      LANDSRAAD: 4,
    };

    // 5 pontos: mantém 2 marcadores (4 pts), sobra 1 -> reserva 1, 1 marcador cai!
    const plan = calculateSpiceHarvestPlan(5, 0, levels);
    expect(plan.droppedFactions).toHaveLength(1);
    expect(plan.newSpiceReserve).toBe(1);
  });
});
