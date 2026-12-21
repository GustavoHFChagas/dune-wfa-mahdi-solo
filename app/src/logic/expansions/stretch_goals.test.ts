import { describe, expect, it } from 'vitest';
import { createInitialGameSession } from '../round_engine';
import {
  applyGameModeToSession,
  buildControlsForPreset,
  canSummonOldManOfTheDesert,
  detectAppControlPreset,
  dismissOldManForDesertHazards,
  executeOldManAttack,
  getActivePossibleFuturesCardReplacements,
  getActivePossibleFuturesLeaders,
  moveOldManSector,
  summonOldManOfTheDesert,
  syncBotDecksForPossibleFutures,
  toggleDrYuehLoyalty,
} from './stretch_goals';

describe('stretch_goals & mode selector pure logic', () => {
  it('substitui automaticamente as 3 cartas Hawat Scheming pelas cartas de Possible Futures #1/#2/#4 e reverte no modo Core Puro', () => {
    const base = createInitialGameSession(() => 0);
    expect(
      base.botDecks.harkonnenDeck.filter((id) => id === 'hawats_scheming'),
    ).toHaveLength(3);

    const pf1Session = syncBotDecksForPossibleFutures({
      ...base,
      config: {
        ...base.config,
        gameMode: 'SOLO_EXPANDED',
        expansions: { ...base.config.expansions, stretchGoals: true },
        possibleFutures: {
          ...base.config.possibleFutures,
          primaryScenario: 'PF1_LONG_LIVE_THE_DUKE',
        },
      },
    });

    expect(
      getActivePossibleFuturesCardReplacements(pf1Session.config),
    ).toEqual([
      'pf1_twisted_mentat_1',
      'pf1_twisted_mentat_2',
      'pf1_twisted_mentat_3',
    ]);
    expect(
      pf1Session.botDecks.harkonnenDeck.filter((id) => id === 'hawats_scheming'),
    ).toHaveLength(0);
    expect(
      pf1Session.botDecks.harkonnenDeck.filter((id) =>
        id.startsWith('pf1_twisted_mentat_'),
      ),
    ).toHaveLength(3);

    // Voltar para Jogo Base Puro limpa expansões e restaura 3x Hawat's Scheming
    const coreAgain = applyGameModeToSession(pf1Session, 'CORE_PURE');
    expect(coreAgain.config.gameMode).toBe('CORE_PURE');
    expect(coreAgain.config.expansions.stretchGoals).toBe(false);
    expect(coreAgain.config.possibleFutures.primaryScenario).toBe('NONE');
    expect(
      coreAgain.botDecks.harkonnenDeck.filter((id) => id === 'hawats_scheming'),
    ).toHaveLength(3);
  });

  it('lista corretamente líderes combináveis de Possible Futures (#4 + #5 Duncan + #6 Yueh + #7 Irulan)', () => {
    const base = createInitialGameSession(() => 0);
    const expanded = {
      ...base.config,
      expansions: { ...base.config.expansions, stretchGoals: true },
      possibleFutures: {
        primaryScenario: 'PF4_BARON_IS_DEAD' as const,
        includeDuncan: true,
        includeYueh: true,
        includeIrulan: true,
        oldManOfTheDesert: true,
      },
    };
    const leaders = getActivePossibleFuturesLeaders(expanded);
    expect(leaders.map((l) => l.id)).toEqual([
      'count_fenring',
      'lady_fenring',
      'princess_irulan',
      'duncan_idaho',
      'dr_yueh',
    ]);
  });

  it('controla o ciclo completo do Old Man of the Desert (invocar, mover, atacar Harvester e dispensar na Fase 3)', () => {
    const base = createInitialGameSession(() => 0);
    const areaWithWorm1 = 's1-1';
    const areaWithWorm2 = 's1-2';
    const areaWithHarvester = 's1-3';

    const ready = {
      ...base,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          [areaWithWorm1]: {
            ...base.board.areas[areaWithWorm1]!,
            hasSandworm: true,
          },
          [areaWithWorm2]: {
            ...base.board.areas[areaWithWorm2]!,
            hasSandworm: true,
            hasWormsign: true,
          },
          [areaWithHarvester]: {
            ...base.board.areas[areaWithHarvester]!,
            hasHarvester: true,
          },
        },
      },
      config: {
        ...base.config,
        gameMode: 'SOLO_EXPANDED' as const,
        expansions: { ...base.config.expansions, stretchGoals: true },
        possibleFutures: {
          ...base.config.possibleFutures,
          oldManOfTheDesert: true,
        },
      },
    };

    expect(canSummonOldManOfTheDesert(ready)).toBe(true);

    const summoned = summonOldManOfTheDesert(ready, 'OUTER_NE');
    expect(summoned.stretchGoals.oldMan.activeSector).toBe('OUTER_NE');
    expect(summoned.stretchGoals.oldMan.storedSandworms).toBe(2);
    expect(summoned.board.areas[areaWithWorm1]?.hasSandworm).toBe(false);
    expect(summoned.board.areas[areaWithWorm2]?.hasWormsign).toBe(false);

    // Ataca Harvester desprotegido gastando 1 Sandworm guardado (Old Man permanece!)
    const afterAttack = executeOldManAttack(
      summoned,
      'DESTROY_HARVESTER',
      areaWithHarvester,
    );
    expect(afterAttack.board.areas[areaWithHarvester]?.hasHarvester).toBe(false);
    expect(afterAttack.stretchGoals.oldMan.activeSector).toBe('OUTER_NE');
    expect(afterAttack.stretchGoals.oldMan.storedSandworms).toBe(1);

    // Move para outro Setor Externo gastando último Sandworm guardado
    const moved = moveOldManSector(afterAttack, 'OUTER_SE');
    expect(moved.stretchGoals.oldMan.activeSector).toBe('OUTER_SE');
    expect(moved.stretchGoals.oldMan.storedSandworms).toBe(0);

    // Início da Fase 3 remove Old Man automaticamente
    const dismissed = dismissOldManForDesertHazards(moved);
    expect(dismissed.stretchGoals.oldMan.activeSector).toBeNull();
    expect(dismissed.stretchGoals.oldMan.storedSandworms).toBe(0);
  });

  it('alterna presets de controle no App e lealdade do Dr. Yueh', () => {
    const full = buildControlsForPreset('FULL_APP');
    expect(detectAppControlPreset(full)).toBe('FULL_APP');

    const trackers = buildControlsForPreset('BOT_AND_TRACKERS');
    expect(detectAppControlPreset(trackers)).toBe('BOT_AND_TRACKERS');
    expect(trackers.expansionMapPieces).toBe(false);

    expect(
      detectAppControlPreset({ ...full, botDecks: false }),
    ).toBe('CUSTOM');

    const base = createInitialGameSession(() => 0);
    const flipped = toggleDrYuehLoyalty(base);
    expect(flipped.stretchGoals.drYuehLoyalty).toBe('HARKONNEN');
  });
});
