import { describe, expect, it } from 'vitest';
import { EMPTY_LEGION_COMPOSITION } from '../models/board';
import type { GameSession, LegionComposition } from '../models/game';
import { ARRAKIS_AREAS, createInitialBoardState } from './arrakis_map';
import {
  CORIOLIS_DEFAULT_DICE,
  PROTECTED_CENTRAL_PLATEAU_IDS,
  applyCoriolisStormToSession,
  assessCoriolisArea,
  evaluateCoriolisRoll,
  getCoriolisSpecialHitsForTerrain,
  listAllHarkonnenCoriolisTargets,
  listCoriolisVulnerableAreas,
  previewCoriolisStormImpact,
  rollCoriolisCombatDice,
} from './coriolis_storm';
import { createInitialGameSession } from './round_engine';

function makeSessionWithLegions(
  legionsByArea: Record<string, LegionComposition>,
  extras?: Record<string, { hasHarvester?: boolean; settlementDestroyed?: boolean }>,
): GameSession {
  const base = createInitialGameSession(() => 0);
  const board = createInitialBoardState();
  const nextAreas = { ...board.areas };

  // Limpa legiões padrão para cenários determinísticos
  for (const area of ARRAKIS_AREAS) {
    nextAreas[area.id] = {
      ...nextAreas[area.id]!,
      harkonnenLegion: legionsByArea[area.id] ?? null,
      hasHarvester: extras?.[area.id]?.hasHarvester ?? false,
      settlementDestroyed: extras?.[area.id]?.settlementDestroyed ?? false,
    };
  }

  return {
    ...base,
    board: {
      ...board,
      areas: nextAreas,
    },
  };
}

describe('coriolis_storm pure rules', () => {
  it('calcula hits de Especial por terreno segundo a regra oficial retail', () => {
    expect(getCoriolisSpecialHitsForTerrain('DEEP_DESERT')).toBe(2);
    expect(getCoriolisSpecialHitsForTerrain('DESERT')).toBe(1);
    expect(getCoriolisSpecialHitsForTerrain('MINOR_ERG')).toBe(0);
    expect(getCoriolisSpecialHitsForTerrain('PLATEAU')).toBe(0);
    expect(getCoriolisSpecialHitsForTerrain('MOUNTAIN')).toBe(0);
  });

  it('classifica corretamente vulnerabilidade: Deep Desert/Desert/Minor Erg/Plateau externo vs 5 Platôs Centrais e Montanhas', () => {
    const deepDesertArea = ARRAKIS_AREAS.find((a) => a.terrain === 'DEEP_DESERT')!;
    const desertArea = ARRAKIS_AREAS.find((a) => a.terrain === 'DESERT')!;
    const minorErgArea = ARRAKIS_AREAS.find((a) => a.terrain === 'MINOR_ERG')!;
    const outerPlateauArea = ARRAKIS_AREAS.find(
      (a) => a.terrain === 'PLATEAU' && !PROTECTED_CENTRAL_PLATEAU_IDS.has(a.id),
    )!;
    const mountainArea = ARRAKIS_AREAS.find((a) => a.terrain === 'MOUNTAIN')!;

    const sampleLegion: LegionComposition = {
      ...EMPTY_LEGION_COMPOSITION,
      regularUnits: 2,
    };

    const session = makeSessionWithLegions({
      [deepDesertArea.id]: sampleLegion,
      [desertArea.id]: sampleLegion,
      [minorErgArea.id]: sampleLegion,
      [outerPlateauArea.id]: sampleLegion,
      arrakeen: sampleLegion,
      [mountainArea.id]: sampleLegion,
    });

    expect(assessCoriolisArea(session.board, deepDesertArea.id)?.vulnerability).toBe(
      'VULNERABLE',
    );
    expect(assessCoriolisArea(session.board, desertArea.id)?.vulnerability).toBe(
      'VULNERABLE',
    );
    expect(assessCoriolisArea(session.board, minorErgArea.id)?.vulnerability).toBe(
      'VULNERABLE',
    );
    expect(assessCoriolisArea(session.board, outerPlateauArea.id)?.vulnerability).toBe(
      'VULNERABLE',
    );
    expect(assessCoriolisArea(session.board, 'arrakeen')?.vulnerability).toBe(
      'PROTECTED_CENTRAL_PLATEAU',
    );
    expect(assessCoriolisArea(session.board, mountainArea.id)?.vulnerability).toBe(
      'PROTECTED_MOUNTAIN',
    );

    const vulnerable = listCoriolisVulnerableAreas(session.board);
    expect(vulnerable.map((v) => v.areaId)).toEqual([
      deepDesertArea.id,
      desertArea.id,
      minorErgArea.id,
      outerPlateauArea.id,
    ]);

    const allTargets = listAllHarkonnenCoriolisTargets(session.board);
    expect(allTargets).toHaveLength(6);
    expect(allTargets[4]?.areaId).toBe('arrakeen');
    expect(allTargets[5]?.areaId).toBe(mountainArea.id);
  });

  it('rola 2 Combat Dice determinísticos (3 Hit, 2 Shield, 1 Special) e calcula hits por terreno', () => {
    const seq = [0, 5]; // HIT, SPECIAL
    let idx = 0;
    const nextIdx = () => seq[idx++]!;

    const deepRoll = rollCoriolisCombatDice('DEEP_DESERT', nextIdx);
    expect(deepRoll.faces).toEqual(['HIT', 'SPECIAL']);
    expect(deepRoll.totalHits).toBe(3); // 1 (HIT) + 2 (SPECIAL em Deep Desert)
    expect(deepRoll.faces).toHaveLength(CORIOLIS_DEFAULT_DICE);

    const desertEval = evaluateCoriolisRoll('DESERT', ['HIT', 'SPECIAL']);
    expect(desertEval.totalHits).toBe(2); // 1 + 1

    const plateauEval = evaluateCoriolisRoll('PLATEAU', ['SHIELD', 'SPECIAL']);
    expect(plateauEval.totalHits).toBe(0); // 0 + 0
  });

  it('aplica baixas pelo Critério E automaticamente no mapa sem destruir Harvester nem Settlement e registra no histórico', () => {
    const desertArea = ARRAKIS_AREAS.find((a) => a.terrain === 'DESERT')!;
    const legion: LegionComposition = {
      regularUnits: 1,
      eliteUnits: 1,
      specialEliteUnits: 0,
      genericLeaders: 1,
      namedLeaders: 1,
      deploymentTokens: 0,
    };

    const session = makeSessionWithLegions(
      { [desertArea.id]: legion },
      { [desertArea.id]: { hasHarvester: true } },
    );

    // 3 hits pelo Critério E:
    // 1) Elimina 1 Bashar (sobra 1 Named)
    // 2) Substitui 1 Elite -> Regular (agora 2 Reg, 1 Named)
    // 3) Elimina 1 Regular (sobra 1 Reg, 1 Named)
    const preview = previewCoriolisStormImpact(session.board, desertArea.id, 3);
    expect(preview).not.toBeNull();
    expect(preview!.nextLegion).toEqual({
      regularUnits: 1,
      eliteUnits: 0,
      specialEliteUnits: 0,
      genericLeaders: 0,
      namedLeaders: 1,
      deploymentTokens: 0,
    });
    expect(preview!.basharLeadersLost).toBe(1);
    expect(preview!.namedLeadersLost).toBe(0);
    expect(preview!.harvesterPreserved).toBe(true);

    const { session: updated, impact } = applyCoriolisStormToSession(
      session,
      desertArea.id,
      3,
      ['HIT', 'SPECIAL'],
    );
    expect(impact?.nextLegion).toEqual(preview!.nextLegion);
    expect(updated.board.areas[desertArea.id]?.harkonnenLegion).toEqual(
      preview!.nextLegion,
    );
    // Harvester NÃO é destruído por Coriolis Storm (Rulebook p.20)
    expect(updated.board.areas[desertArea.id]?.hasHarvester).toBe(true);
    expect(updated.matchLog[updated.matchLog.length - 1]?.text).toContain(
      'Coriolis Storm',
    );
    expect(updated.matchLog[updated.matchLog.length - 1]?.text).toContain(
      desertArea.name,
    );
  });

  it('permite aplicar Coriolis Storm manualmente em Platô Central exposto (ex: Family Atomics), elimina legião e preserva Settlement', () => {
    const session = makeSessionWithLegions({
      'hagga-basin': {
        ...EMPTY_LEGION_COMPOSITION,
        regularUnits: 1,
        namedLeaders: 1,
      },
    });

    const { session: updated, impact } = applyCoriolisStormToSession(
      session,
      'hagga-basin',
      2,
    );

    expect(impact?.eliminated).toBe(true);
    expect(impact?.namedLeadersLost).toBe(1);
    expect(impact?.settlementPreserved).toBe(true);
    expect(updated.board.areas['hagga-basin']?.harkonnenLegion).toBeNull();
    // Settlement NUNCA é destruído por Coriolis Storm (Rulebook p.27)
    expect(updated.board.areas['hagga-basin']?.settlementDestroyed).toBe(false);
    expect(updated.matchLog[updated.matchLog.length - 1]?.text).toContain(
      'Regeneration Tank',
    );
  });
});
