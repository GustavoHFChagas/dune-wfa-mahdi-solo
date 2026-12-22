import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../../models/board';
import type { GameSession } from '../../models/game';
import { createInitialGameSession } from '../round_engine';
import {
  advanceRoundEndSpacingGuild,
  applyAtreidesAerialBombardment,
  applyHarkonnenSpiceImperiumActions,
  applyImperiumAction,
  clearSpaceFrigatesBeforeDesertHazards,
  getAerialBombardmentDiceCount,
  listEligibleLandingAreas,
  placeGuildNavigator,
  resolveAtreidesHeighlinerLanding,
  rollAerialBombardment,
  toggleSpacingGuildStaysInPlay,
} from './spacing_guild';

function createTsgSession(): GameSession {
  const base = createInitialGameSession(() => 0);
  return {
    ...base,
    config: {
      ...base.config,
      gameMode: 'SOLO_EXPANDED',
      expansions: {
        ...base.config.expansions,
        spacingGuild: true,
      },
    },
  };
}

describe('spacing_guild expansion pure logic', () => {
  it('aplica Imperium Actions na Fase 4 (2 ao subir, 1 ao manter) e dispara Landing Phase automática do Bot ao chegar no passo 4', () => {
    let session = createTsgSession();
    expect(session.spacingGuild.harkonnenHeighliner).toEqual({
      step: 0,
      frigates: 0,
      housesMajorTroops: 2,
    });

    // Simula subida de SPACING_GUILD (2 -> 3 = +2 passos no Heighliner) e manutenção de CHOAM (+1 Frigate) e LANDSRAAD (+2 Houses Major)
    session = applyHarkonnenSpiceImperiumActions(
      session,
      { CHOAM: 3, SPACING_GUILD: 2, LANDSRAAD: 3 },
      { CHOAM: 3, SPACING_GUILD: 3, LANDSRAAD: 3 },
      [],
    );
    expect(session.spacingGuild.harkonnenHeighliner.step).toBe(2);
    expect(session.spacingGuild.harkonnenHeighliner.frigates).toBe(1);
    expect(session.spacingGuild.harkonnenHeighliner.housesMajorTroops).toBe(4);

    // Mais 2 avanços levam o Heighliner Harkonnen ao passo 4 -> Landing Phase automática no mapa!
    session = applyImperiumAction(session, 'HARKONNEN', 'SPACING_GUILD');
    session = applyImperiumAction(session, 'HARKONNEN', 'SPACING_GUILD');
    expect(session.spacingGuild.harkonnenHeighliner).toEqual({
      step: 0,
      frigates: 0,
      housesMajorTroops: 0,
    });
    expect(Object.values(session.board.airZones)).toContain('HARKONNEN_FRIGATE');
  });

  it('resolve Landing Phase Atreides, Aerial Bombardment (3 vs 5 dados com Crushers) e limpeza antes da Fase 3', () => {
    let session = createTsgSession();
    // Atreides carrega 1 Frigate e avança até Landing Phase
    session = applyImperiumAction(session, 'ATREIDES', 'CHOAM');
    session = applyImperiumAction(session, 'ATREIDES', 'SPACING_GUILD');
    session = applyImperiumAction(session, 'ATREIDES', 'SPACING_GUILD');
    session = applyImperiumAction(session, 'ATREIDES', 'SPACING_GUILD');
    session = applyImperiumAction(session, 'ATREIDES', 'SPACING_GUILD');
    expect(session.spacingGuild.pendingAtreidesLanding).toBe(true);

    const eligible = listEligibleLandingAreas(session.board, 'ATREIDES', []);
    expect(eligible.length).toBeGreaterThan(0);
    const landId = eligible[0]!.areaId;

    session = resolveAtreidesHeighlinerLanding(session, landId);
    expect(session.spacingGuild.pendingAtreidesLanding).toBe(false);
    expect(session.board.areas[landId]?.atreidesLegion?.regularUnits).toBe(2);
    expect(Object.values(session.board.airZones)).toContain('ATREIDES_FRIGATE');

    // Ativa Atreides Crushers -> Aerial Bombardment passa de 3 para 5 Combat Dice!
    expect(getAerialBombardmentDiceCount(session, 'ATREIDES')).toBe(3);
    session = toggleSpacingGuildStaysInPlay(session, 'ATREIDES_CRUSHERS');
    expect(getAerialBombardmentDiceCount(session, 'ATREIDES')).toBe(5);

    const roll = rollAerialBombardment(5, () => 0); // 5 Espadas = 5 hits
    expect(roll.totalHits).toBe(5);

    // Aplica Aerial Bombardment contra Legião Harkonnen com Harvester
    const targetAreaId = 's1-1';
    session = {
      ...session,
      board: {
        ...session.board,
        areas: {
          ...session.board.areas,
          [targetAreaId]: {
            ...session.board.areas[targetAreaId]!,
            hasHarvester: true,
            harkonnenLegion: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 2 },
          },
        },
      },
    };
    const azWithFrigate = (
      Object.entries(session.board.airZones).find(
        ([, v]) => v === 'ATREIDES_FRIGATE',
      )?.[0] ?? 'AZ_NW_BORDER'
    ) as keyof typeof session.board.airZones;

    session = applyAtreidesAerialBombardment(
      session,
      azWithFrigate,
      targetAreaId,
      3,
    );
    expect(session.board.airZones[azWithFrigate]).toBeNull();
    expect(session.board.areas[targetAreaId]?.harkonnenLegion).toBeNull();
    expect(session.board.areas[targetAreaId]?.hasHarvester).toBe(false);
  });

  it('posiciona Guild Navigator, ativa Ban permanente por Bribes e avança Heighliners no Fim do Round', () => {
    let session = createTsgSession();
    session = placeGuildNavigator(session);
    expect(Object.values(session.board.airZones)).toContain('GUILD_NAVIGATOR');

    // Ativar CHOAM Bribes ativa permanentemente CHOAM Ban!
    session = toggleSpacingGuildStaysInPlay(session, 'CHOAM_BRIBES');
    expect(session.activeBans).toContain('CHOAM');

    // Limpeza antes de Desert Hazards remove Frigates mas preserva Guild Navigator até Fim de Round
    session = {
      ...session,
      board: {
        ...session.board,
        airZones: { ...session.board.airZones, AZ_CENTRAL_N: 'HARKONNEN_FRIGATE' },
      },
    };
    session = clearSpaceFrigatesBeforeDesertHazards(session);
    expect(session.board.airZones.AZ_CENTRAL_N).toBeNull();
    expect(Object.values(session.board.airZones)).toContain('GUILD_NAVIGATOR');

    // Fim de Round remove Guild Navigator e avança ambos Heighliners +1 passo
    session = advanceRoundEndSpacingGuild(session);
    expect(Object.values(session.board.airZones)).not.toContain('GUILD_NAVIGATOR');
    expect(session.spacingGuild.harkonnenHeighliner.step).toBe(1);
    expect(session.spacingGuild.atreidesHeighliner.step).toBe(1);
  });
});
