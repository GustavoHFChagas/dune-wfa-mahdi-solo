import type {
  BoardState,
  CombatDieFace,
  CoriolisAreaAssessment,
  CoriolisImpactPreview,
  CoriolisRollResult,
  TerrainType,
} from '../models/board';
import type { GameSession, LegionComposition } from '../models/game';
import {
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
  getEffectiveAreaTerrain,
  getExposedCentralPlateauIds,
} from './arrakis_map';
import { allocateHarkonnenCasualties } from './combat_criteria';
import { appendMatchLog } from './match_log';

/**
 * Número padrão de Combat Dice rolados pelo jogador Atreides para cada legião Harkonnen
 * atingida por Coriolis Storm na Fase 3 (Desert Hazards — Regra Oficial Retail).
 */
export const CORIOLIS_DEFAULT_DICE = 2;

/**
 * Distribuição oficial das 6 faces do Combat Die de Dune: War for Arrakis:
 * 3 Hits (Espada), 2 Shields (Escudo), 1 Special (Especial).
 */
export const COMBAT_DIE_FACES: readonly CombatDieFace[] = [
  'HIT',
  'HIT',
  'HIT',
  'SHIELD',
  'SHIELD',
  'SPECIAL',
] as const;

/**
 * Os 5 Platôs Centrais com Settlements Harkonnen protegidos pela Shield Wall
 * contra Coriolis Storms (salvo exposição por Family Atomics ou Carta de Planejamento).
 */
export const PROTECTED_CENTRAL_PLATEAU_IDS: ReadonlySet<string> = new Set([
  'arrakeen',
  'arsunt',
  'carthag',
  'hagga-basin',
  'imperial-basin',
]);

const TERRAIN_DANGER_RANK: Record<TerrainType, number> = {
  DEEP_DESERT: 0,
  DESERT: 1,
  MINOR_ERG: 2,
  PLATEAU: 3,
  MOUNTAIN: 4,
};

const TERRAIN_LABEL_PT: Record<TerrainType, string> = {
  DEEP_DESERT: 'Deep Desert',
  DESERT: 'Desert',
  MINOR_ERG: 'Minor Erg',
  PLATEAU: 'Plateau',
  MOUNTAIN: 'Mountain',
};

const DIE_FACE_LABEL_PT: Record<CombatDieFace, string> = {
  HIT: 'Espada',
  SHIELD: 'Escudo',
  SPECIAL: 'Especial',
};

function hasActiveLegion(legion: LegionComposition | null): legion is LegionComposition {
  if (!legion) return false;
  return (
    legion.regularUnits +
      legion.eliteUnits +
      legion.specialEliteUnits +
      legion.genericLeaders +
      legion.namedLeaders +
      legion.deploymentTokens >
    0
  );
}

function normalizeNextLegion(
  legion: LegionComposition,
  eliminated: boolean,
): LegionComposition | null {
  if (eliminated || !hasActiveLegion(legion)) return null;
  return legion;
}

function formatLegionShort(legion: LegionComposition | null): string {
  if (!legion) return 'Legião eliminada';
  const parts: string[] = [];
  if (legion.regularUnits > 0) parts.push(`${legion.regularUnits} Reg`);
  if (legion.eliteUnits > 0) parts.push(`${legion.eliteUnits} Elite`);
  if (legion.specialEliteUnits > 0) parts.push(`${legion.specialEliteUnits} Sard`);
  if (legion.genericLeaders > 0) parts.push(`${legion.genericLeaders} Bashar`);
  if (legion.namedLeaders > 0) parts.push(`${legion.namedLeaders} Named`);
  if (legion.deploymentTokens > 0) parts.push(`${legion.deploymentTokens} Token`);
  return parts.length > 0 ? parts.join(', ') : 'Legião eliminada';
}

/**
 * Retorna quantos hits cada resultado Especial (Special) inflige em Coriolis Storm
 * conforme a regra oficial de terreno:
 * - Deep Desert: 2 hits
 * - Desert: 1 hit
 * - Minor Erg / Plateau / Mountain: 0 hits
 */
export function getCoriolisSpecialHitsForTerrain(terrain: TerrainType): 0 | 1 | 2 {
  if (terrain === 'DEEP_DESERT') return 2;
  if (terrain === 'DESERT') return 1;
  return 0;
}

/**
 * Avalia se uma área do mapa está vulnerável à Coriolis Storm e qual a regra de dados aplicável.
 */
export function assessCoriolisArea(
  board: BoardState,
  areaId: string,
): CoriolisAreaAssessment | null {
  const spec = ARRAKIS_AREA_BY_ID[areaId];
  const state = board.areas[areaId];
  if (!spec || !state) return null;

  const effectiveTerrain = getEffectiveAreaTerrain(spec, board);
  const exposedByAtomics = getExposedCentralPlateauIds(board).includes(spec.id);
  const convertedByAtomics = board.familyAtomicsTarget === spec.id;
  const specialHitsEach = getCoriolisSpecialHitsForTerrain(effectiveTerrain);
  const legion = hasActiveLegion(state.harkonnenLegion)
    ? state.harkonnenLegion
    : null;
  const hasSettlement = Boolean(spec.settlement && !state.settlementDestroyed);

  if (!legion) {
    return {
      areaId: spec.id,
      areaName: spec.name,
      terrain: effectiveTerrain,
      vulnerability: 'NO_HARKONNEN',
      defaultDiceCount: CORIOLIS_DEFAULT_DICE,
      specialHitsEach,
      hasHarkonnenLegion: false,
      currentLegion: null,
      hasSettlement,
      hasHarvester: state.hasHarvester,
      reasonPt:
        'Nenhuma legião Harkonnen nesta área (legiões Atreides são imunes à Coriolis Storm).',
    };
  }

  if (effectiveTerrain === 'MOUNTAIN') {
    return {
      areaId: spec.id,
      areaName: spec.name,
      terrain: effectiveTerrain,
      vulnerability: 'PROTECTED_MOUNTAIN',
      defaultDiceCount: CORIOLIS_DEFAULT_DICE,
      specialHitsEach,
      hasHarkonnenLegion: true,
      currentLegion: legion,
      hasSettlement,
      hasHarvester: state.hasHarvester,
      reasonPt:
        'Montanha normalmente protegida contra Coriolis Storm — aplique apenas se convertida em Deserto (Family Atomics) ou por Carta de Planejamento.',
    };
  }

  if (PROTECTED_CENTRAL_PLATEAU_IDS.has(spec.id) && !exposedByAtomics) {
    return {
      areaId: spec.id,
      areaName: spec.name,
      terrain: effectiveTerrain,
      vulnerability: 'PROTECTED_CENTRAL_PLATEAU',
      defaultDiceCount: CORIOLIS_DEFAULT_DICE,
      specialHitsEach,
      hasHarkonnenLegion: true,
      currentLegion: legion,
      hasSettlement,
      hasHarvester: state.hasHarvester,
      reasonPt:
        'Um dos 5 Platôs Centrais protegidos pela Shield Wall — aplique apenas se exposto por Family Atomics ou Carta de Planejamento.',
    };
  }

  const specialText =
    specialHitsEach === 2
      ? 'Especial = 2 hits'
      : specialHitsEach === 1
        ? 'Especial = 1 hit'
        : 'Especial = 0 hits';
  const atomicsSuffix = convertedByAtomics
    ? ' [Convertida em Deserto por Family Atomics]'
    : exposedByAtomics
      ? ' [Exposta permanentemente por Family Atomics]'
      : '';

  return {
    areaId: spec.id,
    areaName: spec.name,
    terrain: effectiveTerrain,
    vulnerability: 'VULNERABLE',
    defaultDiceCount: CORIOLIS_DEFAULT_DICE,
    specialHitsEach,
    hasHarkonnenLegion: true,
    currentLegion: legion,
    hasSettlement,
    hasHarvester: state.hasHarvester,
    reasonPt: `Exposta à Coriolis Storm (${TERRAIN_LABEL_PT[effectiveTerrain]})${atomicsSuffix}: role ${CORIOLIS_DEFAULT_DICE} Combat Dice — Espada = 1 hit, ${specialText}, Escudo = 0.`,
  };
}

/**
 * Lista todas as áreas do mapa atualmente vulneráveis à Coriolis Storm (com legião Harkonnen),
 * ordenadas do terreno mais letal (Deep Desert) ao menos letal (Plateau).
 */
export function listCoriolisVulnerableAreas(
  board: BoardState,
): readonly CoriolisAreaAssessment[] {
  return ARRAKIS_AREAS.map((area) => assessCoriolisArea(board, area.id))
    .filter(
      (item): item is CoriolisAreaAssessment =>
        item !== null && item.vulnerability === 'VULNERABLE',
    )
    .sort((a, b) => {
      const rankDiff =
        TERRAIN_DANGER_RANK[a.terrain] - TERRAIN_DANGER_RANK[b.terrain];
      if (rankDiff !== 0) return rankDiff;
      return a.areaName.localeCompare(b.areaName);
    });
}

/**
 * Lista todas as áreas que contêm legião Harkonnen (vulneráveis primeiro, depois protegidas
 * para permitir seleção rápida em caso de Family Atomics ou Carta de Planejamento).
 */
export function listAllHarkonnenCoriolisTargets(
  board: BoardState,
): readonly CoriolisAreaAssessment[] {
  const vulnOrder = {
    VULNERABLE: 0,
    PROTECTED_CENTRAL_PLATEAU: 1,
    PROTECTED_MOUNTAIN: 2,
    NO_HARKONNEN: 3,
  } as const;

  return ARRAKIS_AREAS.map((area) => assessCoriolisArea(board, area.id))
    .filter(
      (item): item is CoriolisAreaAssessment =>
        item !== null && item.hasHarkonnenLegion,
    )
    .sort((a, b) => {
      const vDiff = vulnOrder[a.vulnerability] - vulnOrder[b.vulnerability];
      if (vDiff !== 0) return vDiff;
      const tDiff =
        TERRAIN_DANGER_RANK[a.terrain] - TERRAIN_DANGER_RANK[b.terrain];
      if (tDiff !== 0) return tDiff;
      return a.areaName.localeCompare(b.areaName);
    });
}

/**
 * Calcula o total de hits de uma rolagem de Combat Dice em Coriolis Storm para o terreno informado.
 */
export function evaluateCoriolisRoll(
  terrain: TerrainType,
  faces: readonly CombatDieFace[],
): CoriolisRollResult {
  const specialHitsEach = getCoriolisSpecialHitsForTerrain(terrain);
  let hitFaces = 0;
  let shieldFaces = 0;
  let specialFaces = 0;

  for (const face of faces) {
    if (face === 'HIT') hitFaces += 1;
    else if (face === 'SHIELD') shieldFaces += 1;
    else specialFaces += 1;
  }

  const totalHits = hitFaces + specialFaces * specialHitsEach;
  const facesSummary = faces.map((f) => DIE_FACE_LABEL_PT[f]).join(' + ');
  const breakdownPt = `${faces.length} dado(s) [${facesSummary}] em ${TERRAIN_LABEL_PT[terrain]} → ${totalHits} hit(s) (${hitFaces} Espada${specialFaces > 0 ? ` + ${specialFaces}×${specialHitsEach} Especial` : ''}).`;

  return {
    terrain,
    faces,
    hitFaces,
    shieldFaces,
    specialFaces,
    specialHitsEach,
    totalHits,
    breakdownPt,
  };
}

/**
 * Rola Combat Dice para Coriolis Storm usando gerador determinístico injetado (puro).
 */
export function rollCoriolisCombatDice(
  terrain: TerrainType,
  rollDieIndex0To5: () => number,
  diceCount: number = CORIOLIS_DEFAULT_DICE,
): CoriolisRollResult {
  const clampedCount = Math.max(1, Math.min(6, Math.floor(diceCount)));
  const faces: CombatDieFace[] = [];
  for (let i = 0; i < clampedCount; i += 1) {
    const idx = Math.abs(Math.floor(rollDieIndex0To5())) % COMBAT_DIE_FACES.length;
    faces.push(COMBAT_DIE_FACES[idx]!);
  }
  return evaluateCoriolisRoll(terrain, faces);
}

/**
 * Calcula a prévia exata das baixas de Coriolis Storm segundo o Critério E (Mahdi Solo Mode),
 * sem mutar o estado da sessão.
 */
export function previewCoriolisStormImpact(
  board: BoardState,
  areaId: string,
  incomingHits: number,
): CoriolisImpactPreview | null {
  const assessment = assessCoriolisArea(board, areaId);
  if (!assessment || !assessment.currentLegion) return null;

  const hits = Math.max(0, Math.floor(incomingHits));
  const previousLegion = assessment.currentLegion;
  const casualtyResult = allocateHarkonnenCasualties(previousLegion, hits);
  const nextLegion = normalizeNextLegion(
    casualtyResult.remainingLegion,
    casualtyResult.eliminated,
  );
  const namedLeadersLost = Math.max(
    0,
    previousLegion.namedLeaders - (nextLegion?.namedLeaders ?? 0),
  );
  const basharLeadersLost = Math.max(
    0,
    previousLegion.genericLeaders - (nextLegion?.genericLeaders ?? 0),
  );

  return {
    areaId: assessment.areaId,
    areaName: assessment.areaName,
    terrain: assessment.terrain,
    vulnerability: assessment.vulnerability,
    incomingHits: hits,
    previousLegion,
    casualtyResult,
    nextLegion,
    namedLeadersLost,
    basharLeadersLost,
    eliminated: nextLegion === null,
    settlementPreserved: assessment.hasSettlement,
    harvesterPreserved: assessment.hasHarvester,
  };
}

/**
 * Aplica automaticamente o dano de Coriolis Storm (Critério E) na legião Harkonnen
 * da área selecionada no mapa, preservando Settlements e Harvesters (Rulebook p.20/27),
 * e registra a resolução completa no Histórico da Partida.
 */
export function applyCoriolisStormToSession(
  session: GameSession,
  areaId: string,
  incomingHits: number,
  rollFaces?: readonly CombatDieFace[],
): { readonly session: GameSession; readonly impact: CoriolisImpactPreview | null } {
  const impact = previewCoriolisStormImpact(session.board, areaId, incomingHits);
  if (!impact) {
    return { session, impact: null };
  }

  const currentArea = session.board.areas[areaId];
  if (!currentArea) {
    return { session, impact: null };
  }

  const nextBoard: BoardState = {
    ...session.board,
    areas: {
      ...session.board.areas,
      [areaId]: {
        ...currentArea,
        harkonnenLegion: impact.nextLegion,
      },
    },
  };

  const diceSuffix =
    rollFaces && rollFaces.length > 0
      ? ` [${rollFaces.map((f) => DIE_FACE_LABEL_PT[f]).join(', ')}]`
      : '';
  const regenSuffix =
    impact.namedLeadersLost > 0
      ? ` · ${impact.namedLeadersLost} Named Leader → Regeneration Tank`
      : '';
  const resultSummary =
    impact.incomingHits === 0
      ? `0 hits — sem baixas (${formatLegionShort(impact.nextLegion)})`
      : `${impact.incomingHits} hit(s) (Critério E) → ${formatLegionShort(impact.nextLegion)}${regenSuffix}`;

  const updatedSession = appendMatchLog(
    {
      ...session,
      board: nextBoard,
    },
    'COMBAT',
    `Coriolis Storm em ${impact.areaName} (${TERRAIN_LABEL_PT[impact.terrain]})${diceSuffix}: ${resultSummary}.`,
  );

  return { session: updatedSession, impact };
}
