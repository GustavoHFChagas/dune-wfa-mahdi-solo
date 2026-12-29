import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import { previewBotCardExecution } from './bot_card_executor';
import { createInitialGameSession } from './round_engine';

const deterministicRng = (max: number) => max - 1;

describe('bot_card_executor (Auto-execução de Cartas do Bot no Mapa de 101 Áreas)', () => {
  it('aplica Forced Recruitment respeitando CHOAM Stacking Limit = 5 e registra no matchLog', () => {
    const base = createInitialGameSession(deterministicRng);
    const session = { ...base, activeBans: ['CHOAM' as const] };
    // Arrakeen começa com 4 unidades (3 regular + 1 elite); com CHOAM SL=5 cabe apenas +1 Elite!
    const preview = previewBotCardExecution('forced_recruitment', session);
    expect(preview).not.toBeNull();
    expect(preview?.canAutoApply).toBe(true);
    const arrakeen = preview!.proposedSession.board.areas['arrakeen']!.harkonnenLegion!;
    expect(arrakeen.regularUnits + arrakeen.eliteUnits).toBe(5);
    expect(preview!.proposedSession.lastDiscardDeck).toBe('HARKONNEN');
    expect(preview!.proposedSession.matchLog).toHaveLength(1);
  });

  it('aplica Sandmasters posicionando 3 Harvesters e adicionando +1 carta ao Reinforcements Deck', () => {
    const base = createInitialGameSession(deterministicRng);
    const preview = previewBotCardExecution('sandmasters', base)!;
    expect(preview.canAutoApply).toBe(true);
    const harvestersCount = Object.values(preview.proposedSession.board.areas).filter(
      (a) => a.hasHarvester,
    ).length;
    expect(harvestersCount).toBe(3);
    expect(preview.proposedSession.reinforcementsDeckCount).toBe(1);
  });

  it('aplica Sardaukar Disguised promovendo 2 Elites no tabuleiro para Sardaukar', () => {
    const base = createInitialGameSession(deterministicRng);
    const preview = previewBotCardExecution('sardaukar_disguised', base)!;
    expect(preview.canAutoApply).toBe(true);
    const totalSardaukar = Object.values(preview.proposedSession.board.areas).reduce(
      (sum, a) => sum + (a.harkonnenLegion?.specialEliteUnits ?? 0),
      0,
    );
    expect(totalSardaukar).toBe(2);
  });

  it('aplica Polar-Cap Factories reforçando North Pole e limpando Wormsigns adjacentes', () => {
    const base = createInitialGameSession(deterministicRng);
    const session = {
      ...base,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          'wind-pass': { ...base.board.areas['wind-pass']!, hasWormsign: true },
          's5-3': { ...base.board.areas['s5-3']!, hasWormsign: true },
        },
      },
    };
    const preview = previewBotCardExecution('polar_cap_factories', session)!;
    expect(preview.canAutoApply).toBe(true);
    expect(preview.proposedSession.board.areas['wind-pass']?.hasWormsign).toBe(false);
    expect(preview.proposedSession.board.areas['s5-3']?.hasWormsign).toBe(false);
    expect(
      preview.proposedSession.board.areas['north-pole']?.harkonnenLegion?.eliteUnits,
    ).toBeGreaterThanOrEqual(1);
  });

  it('aplica Breeding Program concedendo BG Token e ativa Emperor Shaddam IV na primeira carta Rage', () => {
    const base = createInitialGameSession(deterministicRng);
    const bgPreview = previewBotCardExecution('breeding_program', base)!;
    expect(bgPreview.proposedSession.supremacy).toBe(1); // 0 locked dice -> +1 Supremacy

    const shaddam1 = previewBotCardExecution('rage_overcame_shaddam_iv_b', base)!;
    expect(shaddam1.proposedSession.emperorShaddamInPlay).toBe(true);

    const withShaddam = {
      ...shaddam1.proposedSession,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          arrakeen: {
            ...base.board.areas['arrakeen']!,
            harkonnenLegion: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 1 },
          },
        },
      },
    };
    const shaddam2 = previewBotCardExecution('rage_overcame_shaddam_iv_b', withShaddam)!;
    const totalSard = Object.values(shaddam2.proposedSession.board.areas).reduce(
      (sum, a) => sum + (a.harkonnenLegion?.specialEliteUnits ?? 0),
      0,
    );
    expect(totalSard).toBe(2);
  });

  it('executa automaticamente movimento composto em Arsunt Legion, Troop Carriers, Hope Clouds Observation e Hunter-Seeker', () => {
    const base = createInitialGameSession(deterministicRng);

    // 1. Arsunt Legion: reforça Arsunt E move automaticamente a legião rumo ao Target Sietch
    const arsuntPreview = previewBotCardExecution('arsunt_legion', base)!;
    expect(arsuntPreview.canAutoApply).toBe(true);
    expect(arsuntPreview.appliedStepsPt.length).toBeGreaterThanOrEqual(2);
    expect(
      arsuntPreview.appliedStepsPt.some((s) => s.includes('Moveu Legião de Arsunt')),
    ).toBe(true);

    // 2. Troop Carriers: transporta tropas de Settlement para outra legião com espaço
    const troopPreview = previewBotCardExecution('troop_carriers', base)!;
    expect(troopPreview.canAutoApply).toBe(true);
    expect(
      troopPreview.appliedStepsPt.some((s) => s.includes('Troop Carriers:')),
    ).toBe(true);

    // 3. Hope Clouds Observation: embaralha a carta de Prescience revelada de maior valor
    const withPrescience = {
      ...base,
      atreides: {
        ...base.atreides,
        revealedPrescience: ['stunted_worms' as const, 'dew_collectors' as const],
      },
    };
    const hopePreview = previewBotCardExecution(
      'hope_clouds_observation',
      withPrescience,
    )!;
    expect(hopePreview.canAutoApply).toBe(true);
    expect(hopePreview.proposedSession.atreides.revealedPrescience).toEqual([
      'dew_collectors',
    ]);

    // 4. Hunter-Seeker: remove Named Leader Atreides no mesmo setor de uma Legião Harkonnen
    const withNamedInCentralNe = {
      ...base,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          's5-3': {
            ...base.board.areas['s5-3']!,
            atreidesLegion: {
              ...EMPTY_LEGION_COMPOSITION,
              regularUnits: 1,
              namedLeaders: 1,
            },
          },
        },
      },
    };
    const hsPreview = previewBotCardExecution(
      'hunter_seeker',
      withNamedInCentralNe,
    )!;
    expect(hsPreview.canAutoApply).toBe(true);
    expect(
      hsPreview.proposedSession.board.areas['s5-3']?.atreidesLegion?.namedLeaders,
    ).toBe(0);
  });
});
