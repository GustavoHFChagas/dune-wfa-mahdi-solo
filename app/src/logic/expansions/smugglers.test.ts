import { describe, expect, it } from 'vitest';
import type { GameSession } from '../../models/game';
import { createInitialGameSession } from '../round_engine';
import {
  allySmugglersWithAtreides,
  applyRoundStartSmugglers,
  augmentAirDecisionWithSmugglers,
  augmentHarvestersDecisionWithSmugglers,
  captureSmugglerHarvester,
  cleanupRoundEndSmugglers,
  countSmugglerHarvestersOnBoard,
  defeatSmugglersFaction,
  deploySmugglersAtBase,
  isSmugglersAllianceReady,
  listEligibleSmugglerBaseAreas,
  playDroneOrnithoptersCard,
  rollSmugglerActionDie,
} from './smugglers';
import { planHarvestersPlacement, planAirVehiclesPlacement } from '../bot_vehicles';

function createSmugglersSession(): GameSession {
  const base = createInitialGameSession(() => 0);
  return {
    ...base,
    config: {
      ...base.config,
      gameMode: 'SOLO_EXPANDED' as const,
      expansions: {
        ...base.config.expansions,
        smugglers: true,
      },
    },
  };
}

describe('smugglers expansion pure logic', () => {
  it('gerencia Fase Neutra: +1 Smuggler Regular na Fase 0, Drone Ornithopters e captura de Smuggler Harvester descem Staban Tuek', () => {
    let session = createSmugglersSession();
    expect(session.smugglers.status).toBe('NEUTRAL');
    expect(session.smugglers.stabanTuekStep).toBe(7);
    expect(session.smugglers.smugglerRegularsOnBoard).toBe(1);
    expect(session.smugglers.availableSmugglerHarvesters).toBe(3);

    // Fase 0 adiciona +1 Smuggler Regular no Smugglers Board
    session = applyRoundStartSmugglers(session);
    expect(session.smugglers.smugglerRegularsOnBoard).toBe(2);

    // Drone Ornithopters desce Staban Tuek (7 -> 6) e libera +1 Smuggler Ornithopter
    session = playDroneOrnithoptersCard(session);
    expect(session.smugglers.stabanTuekStep).toBe(6);
    expect(session.smugglers.availableSmugglerOrnithopters).toBe(1);

    // Capturar Smuggler Harvester remove 1 permanentemente (3 -> 2) e desce Staban Tuek (6 -> 5)
    session = captureSmugglerHarvester(session);
    expect(session.smugglers.availableSmugglerHarvesters).toBe(2);
    expect(session.smugglers.stabanTuekStep).toBe(5);
    expect(isSmugglersAllianceReady(session)).toBe(false);

    // Quando Prescience atinge passo 5, aliança fica pronta
    session = {
      ...session,
      atreides: {
        ...session.atreides,
        prescience: { ...session.atreides.prescience, jihad: 5 },
      },
    };
    expect(isSmugglersAllianceReady(session)).toBe(true);
  });

  it('executa transição para Aliados: limpa Harvesters/Carryall, instala Base nos 4 setores inferiores, rola Smuggler Die e trata derrota', () => {
    let session = createSmugglersSession();
    session = applyRoundStartSmugglers(session); // 2 Smuggler Regulars acumulados
    session = playDroneOrnithoptersCard(session); // 1 Orni disponível

    const eligibleBases = listEligibleSmugglerBaseAreas(session.board);
    expect(eligibleBases.length).toBeGreaterThan(0);
    const baseId = eligibleBases[0]!.areaId;

    session = allySmugglersWithAtreides(session, baseId);
    expect(session.smugglers.status).toBe('ALLIED');
    expect(session.smugglers.smugglerBaseAreaId).toBe(baseId);
    expect(session.smugglers.availableSmugglerHarvesters).toBe(0);
    // 2 Regulars acumulados + Staban Tuek + Gurney Halleck (2 Named Leaders)
    expect(session.board.areas[baseId]?.atreidesLegion?.regularUnits).toBe(2);
    expect(session.board.areas[baseId]?.atreidesLegion?.namedLeaders).toBe(2);

    // Rola Smuggler Action Die (índice 3 = DEPLOYMENT) e posiciona +2 Smugglers na Base
    session = rollSmugglerActionDie(session, () => 3);
    expect(session.smugglers.smugglerDieFace).toBe('DEPLOYMENT');
    session = deploySmugglersAtBase(session);
    expect(session.board.areas[baseId]?.atreidesLegion?.regularUnits).toBe(4);

    // Derrota dos Smugglers remove Base/Die sem conceder Supremacy
    const supBefore = session.supremacy;
    session = defeatSmugglersFaction(session);
    expect(session.smugglers.status).toBe('DEFEATED');
    expect(session.smugglers.smugglerBaseAreaId).toBeNull();
    expect(session.smugglers.smugglerDieFace).toBeNull();
    expect(session.supremacy).toBe(supBefore);
  });

  it('integra Bot Autônomo Fase 1a (Smuggler Harvesters), Fase 1b (Smuggler Carryall e Thopter Battle) e limpeza de fim de round', () => {
    const session = createSmugglersSession();

    const base1a = planHarvestersPlacement(
      session.board,
      'OUTER_NE',
      null,
      [],
      3,
    );
    const withSmg1a = augmentHarvestersDecisionWithSmugglers(base1a, session);
    expect(countSmugglerHarvestersOnBoard(withSmg1a.proposedBoardState)).toBe(3);

    const sessionWithHarv = {
      ...session,
      board: withSmg1a.proposedBoardState,
    };
    const base1b = planAirVehiclesPlacement(
      sessionWithHarv.board,
      'ROCK_OUTCROPPINGS',
      [],
      1,
      2,
    );
    const withSmg1b = augmentAirDecisionWithSmugglers(base1b, sessionWithHarv);
    expect(Object.values(withSmg1b.proposedBoardState.airZones)).toContain(
      'SMUGGLER_CARRYALL',
    );

    // Limpeza de fim de round remove Smuggler Harvesters e Smuggler Carryall
    const cleaned = cleanupRoundEndSmugglers({
      ...sessionWithHarv,
      board: withSmg1b.proposedBoardState,
    });
    expect(countSmugglerHarvestersOnBoard(cleaned.board)).toBe(0);
    expect(Object.values(cleaned.board.airZones)).not.toContain(
      'SMUGGLER_CARRYALL',
    );
  });
});
