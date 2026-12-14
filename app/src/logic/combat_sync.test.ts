import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import { decideLeadershipOrStrategyAction } from './bot_actions';
import {
  applyCombatOutcomeToSession,
  buildCombatContextFromDecision,
  buildManualAtreidesCombatContext,
} from './combat_sync';
import { createInitialGameSession, drawRoundStartSetup } from './round_engine';

const deterministicRng = (max: number) => max - 1;

describe('combat_sync (Integração Bidirecional Mapa ↔ Combate)', () => {
  it('constrói ActiveCombatContext a partir de um ataque A1 com Ornithopter', () => {
    const base = drawRoundStartSetup(createInitialGameSession(deterministicRng));
    const session = {
      ...base,
      board: {
        ...base.board,
        airZones: {
          ...base.board.airZones,
          AZ_NE_BORDER: 'ORNITHOPTER' as const,
        },
        areas: {
          ...base.board.areas,
          's5-8': {
            ...base.board.areas['s5-8']!,
            harkonnenLegion: {
              ...EMPTY_LEGION_COMPOSITION,
              regularUnits: 3,
              eliteUnits: 1,
              namedLeaders: 1,
            },
          },
          'gara-kulon': {
            ...base.board.areas['gara-kulon']!,
            sietchRank: 2 as const,
          },
        },
      },
    };

    const decision = decideLeadershipOrStrategyAction(
      session.board,
      'STRATEGY',
      'GARA_KULON',
      [],
    );
    expect(decision.kind).toBe('ATTACK_SIETCH');

    const ctx = buildCombatContextFromDecision(session, decision);
    expect(ctx).not.toBeNull();
    expect(ctx?.attackerFaction).toBe('HARKONNEN');
    expect(ctx?.attackerAreaId).toBe('s5-8');
    expect(ctx?.defenderAreaId).toBe('gara-kulon');
    expect(ctx?.isSietchAttack).toBe(true);
    expect(ctx?.sietchId).toBe('GARA_KULON');
    expect(ctx?.sietchRank).toBe(2);
    expect(ctx?.usedOrnithopterAirZone).toBe('AZ_NE_BORDER');
  });

  it('ao avançar Harkonnen após vitória sobre Sietch [TS]: destrói Sietch, soma Rank em Supremacy, sorteia novo [TS] e consome Ornithopter', () => {
    const base = drawRoundStartSetup(createInitialGameSession(deterministicRng));
    const session = {
      ...base,
      supremacy: 3,
      harvestingSectorCard: {
        id: 'tc-nw-1',
        harvestingSector: 'OUTER_NW' as const,
        targetSietch: 'ROCK_OUTCROPPINGS' as const,
        targetSietchSector: 'OUTER_NW' as const,
      },
      targetSietchCard: {
        id: 'tc-ne-2',
        harvestingSector: 'OUTER_NE' as const,
        targetSietch: 'GARA_KULON' as const,
        targetSietchSector: 'OUTER_NE' as const,
      },
      board: {
        ...base.board,
        airZones: {
          ...base.board.airZones,
          AZ_NE_BORDER: 'ORNITHOPTER' as const,
        },
        areas: {
          ...base.board.areas,
          's5-8': {
            ...base.board.areas['s5-8']!,
            harkonnenLegion: {
              ...EMPTY_LEGION_COMPOSITION,
              regularUnits: 3,
              eliteUnits: 1,
              namedLeaders: 1,
            },
          },
          'gara-kulon': {
            ...base.board.areas['gara-kulon']!,
            sietchRank: 2 as const,
          },
        },
      },
    };

    const decision = decideLeadershipOrStrategyAction(
      session.board,
      'STRATEGY',
      'GARA_KULON',
      [],
    );
    const context = buildCombatContextFromDecision(session, decision)!;

    const updated = applyCombatOutcomeToSession(session, {
      context,
      finalHarkonnen: {
        ...EMPTY_LEGION_COMPOSITION,
        regularUnits: 2,
        namedLeaders: 1,
      },
      finalAtreides: EMPTY_LEGION_COMPOSITION,
      advanceWinnerIntoTarget: true,
    });

    expect(updated.destroyedSietches).toContain('GARA_KULON');
    expect(updated.supremacy).toBe(5);
    expect(updated.targetSietchCard?.targetSietch).not.toBe('GARA_KULON');
    expect(updated.board.airZones.AZ_NE_BORDER).toBeNull();
    expect(updated.board.areas['s5-8']?.harkonnenLegion).toBeNull();
    expect(updated.board.areas['gara-kulon']?.harkonnenLegion?.regularUnits).toBe(2);
    expect(updated.board.areas['gara-kulon']?.atreidesLegion).toBeNull();

    // Também garante que ao avançar saindo de um Settlement (arrakeen -> broken-land), deixa 2 Deployment Tokens
    const fromSettlement = applyCombatOutcomeToSession(session, {
      context: {
        attackerFaction: 'HARKONNEN',
        attackerAreaId: 'arrakeen',
        attackerAreaName: 'Arrakeen',
        defenderAreaId: 'broken-land',
        defenderAreaName: 'Broken Land',
        isSietchAttack: false,
        sietchId: null,
        sietchRank: 1,
        defendingHarkonnenSettlementRank: 0,
        usedOrnithopterAirZone: null,
        initialHarkonnen: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 3 },
        initialAtreides: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 1 },
      },
      finalHarkonnen: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 3 },
      finalAtreides: EMPTY_LEGION_COMPOSITION,
      advanceWinnerIntoTarget: true,
    });
    expect(
      fromSettlement.board.areas['arrakeen']?.harkonnenLegion?.deploymentTokens,
    ).toBe(2);
  });

  it('atualiza apenas baixas nas posições atuais quando Harkonnen cessa o ataque sem avançar', () => {
    const base = createInitialGameSession(deterministicRng);
    const context = {
      attackerFaction: 'HARKONNEN' as const,
      attackerAreaId: 'shield-wall-ne',
      attackerAreaName: 'Shield Wall (NE)',
      defenderAreaId: 'gara-kulon',
      defenderAreaName: 'Gara Kulon',
      isSietchAttack: true,
      sietchId: 'GARA_KULON' as const,
      sietchRank: 2 as const,
      defendingHarkonnenSettlementRank: 0 as const,
      usedOrnithopterAirZone: null,
      initialHarkonnen: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 3 },
      initialAtreides: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 2 },
    };

    const updated = applyCombatOutcomeToSession(base, {
      context,
      finalHarkonnen: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 1 },
      finalAtreides: { ...EMPTY_LEGION_COMPOSITION, regularUnits: 2 },
      advanceWinnerIntoTarget: false,
    });

    expect(updated.destroyedSietches).not.toContain('GARA_KULON');
    expect(updated.supremacy).toBe(0);
    expect(
      updated.board.areas['shield-wall-ne']?.harkonnenLegion?.regularUnits,
    ).toBe(1);
    expect(updated.board.areas['gara-kulon']?.atreidesLegion?.regularUnits).toBe(2);
  });

  it('suporta ataque manual Atreides sobre Arrakeen (Rank 3) e marca Settlement destruído ao avançar', () => {
    const base = createInitialGameSession(deterministicRng);
    const session = {
      ...base,
      board: {
        ...base.board,
        areas: {
          ...base.board.areas,
          'rimwall-west': {
            ...base.board.areas['rimwall-west']!,
            atreidesLegion: {
              ...EMPTY_LEGION_COMPOSITION,
              regularUnits: 3,
              specialEliteUnits: 2,
              namedLeaders: 1,
            },
          },
          arrakeen: {
            ...base.board.areas['arrakeen']!,
            hasHarvester: false,
          },
        },
      },
    };

    const ctx = buildManualAtreidesCombatContext(session, 'rimwall-west', 'arrakeen');
    expect(ctx?.attackerFaction).toBe('ATREIDES');
    expect(ctx?.defendingHarkonnenSettlementRank).toBe(3);

    const updated = applyCombatOutcomeToSession(session, {
      context: ctx!,
      finalHarkonnen: EMPTY_LEGION_COMPOSITION,
      finalAtreides: {
        ...EMPTY_LEGION_COMPOSITION,
        regularUnits: 1,
        specialEliteUnits: 2,
        namedLeaders: 1,
      },
      advanceWinnerIntoTarget: true,
    });

    expect(updated.board.areas['rimwall-west']?.atreidesLegion).toBeNull();
    expect(updated.board.areas['arrakeen']?.harkonnenLegion).toBeNull();
    expect(updated.board.areas['arrakeen']?.atreidesLegion?.specialEliteUnits).toBe(2);
    expect(updated.board.areas['arrakeen']?.settlementDestroyed).toBe(true);
  });
});
