import { describe, expect, it } from 'vitest';
import {
  applySpiceHarvestToSession,
  createInitialGameSession,
  drawRoundStartSetup,
  finishRoundAndStartNext,
  getNextMentatDeck,
  injureNamedLeader,
  recordManualHarkonnenDie,
  toggleDestroyedSietch,
} from './round_engine';

const deterministicRng = (max: number) => max - 1;

describe('round_engine (Ciclo Completo de Round Mahdi)', () => {
  it('Fase 0 sorteia [HS], [TS] válido e adiciona +2 cartas ao Reinforcements Deck', () => {
    const initial = createInitialGameSession(deterministicRng);
    const afterStart = drawRoundStartSetup(initial);

    expect(afterStart.harvestingSectorCard).not.toBeNull();
    expect(afterStart.targetSietchCard).not.toBeNull();
    expect(afterStart.targetSietchCard?.targetSietchSector).not.toBe(
      afterStart.harvestingSectorCard?.harvestingSector,
    );
    expect(afterStart.reinforcementsDeckCount).toBe(2);
  });

  it('re-sorteia novo [TS] automaticamente se o Target Sietch atual for marcado como destruído', () => {
    const started = drawRoundStartSetup(createInitialGameSession(deterministicRng));
    const currentTs = started.targetSietchCard!.targetSietch;

    const updated = toggleDestroyedSietch(started, currentTs);
    expect(updated.destroyedSietches).toContain(currentTs);
    expect(updated.targetSietchCard?.targetSietch).not.toBe(currentTs);
  });

  it('recusa 4ª face repetida manualmente e avança Regeneration Tank ao aceitar dado', () => {
    let s = injureNamedLeader(
      createInitialGameSession(deterministicRng),
      'BEAST_RABBAN',
    );
    expect(s.regenerationTank[0]).toBe('BEAST_RABBAN');

    for (let i = 0; i < 3; i += 1) {
      const res = recordManualHarkonnenDie(s, 'STRATEGY');
      expect(res.accepted).toBe(true);
      s = res.session;
    }

    // 4ª STRATEGY deve ser rejeitada
    const fourth = recordManualHarkonnenDie(s, 'STRATEGY');
    expect(fourth.accepted).toBe(false);

    // Após 3 dados gastos, Beast Rabban avançou do índice 0 para o índice 3 ("1>")
    expect(s.regenerationTank[3]).toBe('BEAST_RABBAN');

    // Mais 1 dado gasto diferente -> Beast Rabban sai do Regeneration Tank!
    const exitStep = recordManualHarkonnenDie(s, 'MENTAT');
    expect(exitStep.accepted).toBe(true);
    expect(exitStep.session.recentlyExitedLeaders).toEqual(['BEAST_RABBAN']);
    expect(exitStep.session.regenerationTank).toEqual([null, null, null, null]);
  });

  it('Fase 5 avança Supremacy +1, preserva Reinforcements Deck e reembaralha 8 Cartas Táticas', () => {
    let s = drawRoundStartSetup(createInitialGameSession(deterministicRng));
    s = applySpiceHarvestToSession(s, 7); // +1 supremacy (todos no topo)
    expect(s.supremacy).toBe(1);

    const nextRound = finishRoundAndStartNext(s, deterministicRng);
    expect(nextRound.round).toBe(2);
    expect(nextRound.phase).toBe('ROUND_START');
    expect(nextRound.supremacy).toBe(2); // +1 do fim do round
    expect(nextRound.reinforcementsDeckCount).toBe(2); // preservado!
    expect(nextRound.tacticalDeck).toHaveLength(8);
    expect(nextRound.spentDice).toEqual([]);
  });

  it('alterna corretamente os decks na ação C (Mentat)', () => {
    expect(getNextMentatDeck(null)).toBe('HARKONNEN');
    expect(getNextMentatDeck('HARKONNEN')).toBe('CORRINO');
    expect(getNextMentatDeck('CORRINO')).toBe('HARKONNEN');
  });
});
