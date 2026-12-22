import { describe, expect, it } from 'vitest';
import type { GameSession } from '../../models/game';
import { planAirVehiclesPlacement } from '../bot_vehicles';
import { createInitialGameSession } from '../round_engine';
import {
  applyRocketLauncherAttackToSession,
  augmentAirDecisionWithDesertWar,
  cleanupRoundEndDesertWar,
  computeDesertWarTokensForSession,
  countDesertTroopersOnBoard,
  deployRocketLaunchersAtCamp,
  listAvailableFremenCampSymbols,
  listEligibleFremenCampAreas,
  placeFremenCamp,
  rollRocketLauncherAttack,
  spendBotDesertWarToken,
} from './desert_war';

function createDesertWarSession(): GameSession {
  const base = createInitialGameSession(() => 0);
  return {
    ...base,
    config: {
      ...base.config,
      gameMode: 'SOLO_EXPANDED',
      expansions: {
        ...base.config.expansions,
        desertWar: true,
      },
    },
  };
}

describe('desert_war expansion pure logic', () => {
  it('calcula Desert War Tokens pelo TSMF, promove 1 Ornithopter para Escort e desembarca Suspensor Troopers via Token', () => {
    let session = createDesertWarSession();
    // Passo 4 TSMF (0 dados travados) -> 4 Desert War Tokens
    expect(computeDesertWarTokensForSession(session)).toBe(4);

    // Fase 1b: promove 1 Ornithopter para Escort Ornithopter
    const base1b = planAirVehiclesPlacement(
      session.board,
      'ROCK_OUTCROPPINGS',
      [],
      0,
      2,
    );
    const dw1b = augmentAirDecisionWithDesertWar(base1b, session);
    expect(Object.values(dw1b.proposedBoardState.airZones)).toContain(
      'ESCORT_ORNITHOPTER',
    );

    // Gasta 1 Desert War Token -> desembarca 3 Suspensor Troopers em Deserto conectado
    session = { ...session, board: dw1b.proposedBoardState };
    session = spendBotDesertWarToken(session, true);
    expect(session.desertWar.harkonnenTokensSpent).toBe(1);
    expect(countDesertTroopersOnBoard(session.board).suspensors).toBe(3);
  });

  it('posiciona Fremen Camp + Rocket Launchers, resolve ataque especial e sacrifica Camp para +1 Prescience', () => {
    let session = createDesertWarSession();
    expect(listAvailableFremenCampSymbols(session)).toEqual(['KH', 'SD', 'JH']);

    const campArea = listEligibleFremenCampAreas(session.board)[0]!;
    session = placeFremenCamp(session, campArea.areaId, 'KH');
    expect(listAvailableFremenCampSymbols(session)).toEqual(['SD', 'JH']);

    session = deployRocketLaunchersAtCamp(session, campArea.areaId, 3);
    expect(session.board.areas[campArea.areaId]?.rocketLaunchers).toBe(3);

    // Rola 3 dados determinísticos: HIT (0), SPECIAL (5), SHIELD (3) -> 2 veículos destruíveis
    const seq = [0, 5, 3];
    let i = 0;
    const roll = rollRocketLauncherAttack(campArea.sector, 3, () => seq[i++]!);
    expect(roll.maxVehiclesDestroyed).toBe(2);

    // Coloca 1 Harvester na área vizinha/mesmo setor para destruir
    const harvAreaId = 's1-1';
    session = {
      ...session,
      board: {
        ...session.board,
        areas: {
          ...session.board.areas,
          [harvAreaId]: {
            ...session.board.areas[harvAreaId]!,
            hasHarvester: true,
          },
        },
      },
    };

    // Aplica ataque: destrói 1 Harvester, remove 1 Rocket Launcher e sacrifica Camp KH -> +1 KH!
    session = applyRocketLauncherAttackToSession(
      session,
      campArea.sector,
      [harvAreaId],
      [],
      campArea.areaId,
    );
    expect(session.board.areas[harvAreaId]?.hasHarvester).toBe(false);
    expect(session.board.areas[campArea.areaId]?.rocketLaunchers).toBe(2);
    expect(session.board.areas[campArea.areaId]?.fremenCampSymbol).toBeNull();
    expect(session.desertWar.removedFremenCamps).toContain('KH');
    expect(session.atreides.prescience.kwisatzHaderach).toBe(1);
  });

  it('limpa Fremen Camps, Escort Ornithopter e Desert Troopers no Fim do Round preservando Sandriders com Sandworm', () => {
    let session = createDesertWarSession();
    const areaWithWorm = 's1-1';
    const areaAlone = 's1-2';
    session = {
      ...session,
      board: {
        ...session.board,
        airZones: {
          ...session.board.airZones,
          AZ_NE_BORDER: 'ESCORT_ORNITHOPTER',
        },
        areas: {
          ...session.board.areas,
          [areaWithWorm]: {
            ...session.board.areas[areaWithWorm]!,
            hasSandworm: true,
            sandriders: 1,
            suspensorTroopers: 2,
          },
          [areaAlone]: {
            ...session.board.areas[areaAlone]!,
            sandriders: 1,
            fremenCampSymbol: 'SD',
            rocketLaunchers: 2,
          },
        },
      },
    };

    const cleaned = cleanupRoundEndDesertWar(session);
    expect(cleaned.board.airZones.AZ_NE_BORDER).toBeNull();
    expect(cleaned.board.areas[areaWithWorm]?.sandriders).toBe(1); // Preservado!
    expect(cleaned.board.areas[areaWithWorm]?.suspensorTroopers).toBe(0);
    expect(cleaned.board.areas[areaAlone]?.sandriders).toBe(0);
    expect(cleaned.board.areas[areaAlone]?.fremenCampSymbol).toBeNull();
    expect(cleaned.board.areas[areaAlone]?.rocketLaunchers).toBe(0);
  });
});
