import {
  EMPTY_LEGION_COMPOSITION,
  type AirZoneId,
  type BoardState,
  type BotAutonomousDecision,
  type MapSectorId,
} from '../../models/board';
import {
  DEFAULT_SMUGGLERS_STATE,
  type ActionDieFace,
  type GameSession,
} from '../../models/game';
import {
  ARRAKIS_AIR_ZONES,
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
  getAreaMapSectors,
} from '../arrakis_map';
import { appendMatchLog } from '../match_log';

/**
 * 6 faces do Smuggler Action Die (sem Desert Power):
 * 2x Strategy, 1x Leadership, 1x Deployment, 1x Mentat, 1x House (coringa Smuggler).
 */
export const SMUGGLER_ACTION_DIE_FACES: readonly ActionDieFace[] = [
  'STRATEGY',
  'STRATEGY',
  'LEADERSHIP',
  'DEPLOYMENT',
  'MENTAT',
  'HOUSE',
] as const;

export interface SmugglerDieActionSpec {
  readonly face: ActionDieFace;
  readonly labelPt: string;
  readonly primaryPt: string;
  readonly secondaryPt?: string;
  readonly notePt?: string;
}

export const SMUGGLER_DIE_ACTION_SPECS: Record<
  ActionDieFace,
  SmugglerDieActionSpec
> = {
  LEADERSHIP: {
    face: 'LEADERSHIP',
    labelPt: 'Leadership',
    primaryPt: 'Mover 1 Legião com um Líder',
    secondaryPt: 'OU Atacar com 1 Legião contendo Smuggler Unit',
  },
  STRATEGY: {
    face: 'STRATEGY',
    labelPt: 'Strategy',
    primaryPt: 'Mover 1 Legião',
    secondaryPt: 'OU Mover 2 Legiões (ambas contendo Smuggler Unit)',
  },
  DEPLOYMENT: {
    face: 'DEPLOYMENT',
    labelPt: 'Deployment',
    primaryPt: 'Posicionar 2 Smuggler Units na área contendo a Smugglers Base',
  },
  MENTAT: {
    face: 'MENTAT',
    labelPt: 'Mentat',
    primaryPt: 'Jogar 1 Planning Card',
    secondaryPt:
      'OU Comprar 2 cartas House Atreides, manter 1 e descartar a outra',
    notePt: 'Única face do dado Smuggler que permite jogar Planning Card.',
  },
  HOUSE: {
    face: 'HOUSE',
    labelPt: 'House (Coringa)',
    primaryPt: 'Usar este resultado como qualquer outra face do Smuggler Action Die',
  },
};

/** Os 4 setores inferiores do mapa (abaixo do Polo Norte) elegíveis para a Smugglers Base */
const LOWER_SECTORS: ReadonlySet<MapSectorId> = new Set([
  'CENTRAL_SW',
  'CENTRAL_SE',
  'OUTER_SW',
  'OUTER_SE',
]);

export function isSmugglersEnabled(session: GameSession): boolean {
  return session.config.expansions.smugglers;
}

export function getMaxPrescienceForSmugglers(session: GameSession): number {
  const p = session.atreides.prescience;
  return Math.max(p.kwisatzHaderach, p.sandDwellers, p.jihad);
}

/**
 * Retorna true quando qualquer marcador de Prescience alcançou ou ultrapassou
 * a figura de Staban Tuek (inicia no passo 7) enquanto Smugglers ainda estão neutros.
 */
export function isSmugglersAllianceReady(session: GameSession): boolean {
  if (!isSmugglersEnabled(session)) return false;
  if (session.smugglers.status !== 'NEUTRAL') return false;
  return getMaxPrescienceForSmugglers(session) >= session.smugglers.stabanTuekStep;
}

/**
 * Lista áreas de Deserto / Deep Desert vazias nos 4 setores inferiores do tabuleiro,
 * elegíveis para posicionar a Smugglers Base (Rank 3) no momento da aliança.
 */
export function listEligibleSmugglerBaseAreas(
  board: BoardState,
): readonly { readonly areaId: string; readonly areaName: string; readonly sector: MapSectorId }[] {
  return ARRAKIS_AREAS.filter((area) => {
    if (!LOWER_SECTORS.has(area.sector)) return false;
    if (area.terrain !== 'DESERT' && area.terrain !== 'DEEP_DESERT') return false;
    if (area.settlement || area.sietchId) return false;
    const state = board.areas[area.id];
    if (!state) return false;
    return (
      !state.harkonnenLegion &&
      !state.atreidesLegion &&
      !state.hasHarvester &&
      !state.hasSmugglerHarvester &&
      !state.hasWormsign &&
      !state.hasSandworm
    );
  }).map((a) => ({ areaId: a.id, areaName: a.name, sector: a.sector }));
}

export function countSmugglerHarvestersOnBoard(board: BoardState): number {
  let count = 0;
  for (const state of Object.values(board.areas)) {
    if (state.hasSmugglerHarvester) count += 1;
  }
  return count;
}

/**
 * Fase 0 (Start of Round): enquanto neutros, adiciona +1 Smuggler Regular ao Smugglers Board.
 */
export function applyRoundStartSmugglers(session: GameSession): GameSession {
  if (!isSmugglersEnabled(session) || session.smugglers.status !== 'NEUTRAL') {
    return session;
  }
  const nextCount = Math.min(12, session.smugglers.smugglerRegularsOnBoard + 1);
  return {
    ...session,
    smugglers: {
      ...session.smugglers,
      smugglerRegularsOnBoard: nextCount,
    },
  };
}

/**
 * Registra a carta Atreides Drone Ornithopters:
 * - Se neutros: Staban Tuek desce 1 passo na trilha Prescience + adiciona 1 Smuggler Ornithopter disponível (+ joga 1 Planning Card).
 * - Se aliados: registra uso do efeito alternativo.
 */
export function playDroneOrnithoptersCard(session: GameSession): GameSession {
  if (!isSmugglersEnabled(session)) return session;
  const smg = session.smugglers;
  const nextPlayed = Math.min(3, smg.droneOrnithoptersPlayed + 1);

  if (smg.status === 'NEUTRAL') {
    const nextStep = Math.max(1, smg.stabanTuekStep - 1);
    const nextOrnis = Math.min(3, smg.availableSmugglerOrnithopters + 1);
    const updated: GameSession = {
      ...session,
      smugglers: {
        ...smg,
        stabanTuekStep: nextStep,
        availableSmugglerOrnithopters: nextOrnis,
        droneOrnithoptersPlayed: nextPlayed,
      },
    };
    return appendMatchLog(
      updated,
      'ATREIDES',
      `Smugglers · Drone Ornithopters jogada: Staban Tuek desceu para passo ${nextStep} de Prescience · +1 Smuggler Ornithopter disponível (${nextOrnis}/3) · jogue +1 Planning Card.`,
    );
  }

  return appendMatchLog(
    {
      ...session,
      smugglers: {
        ...smg,
        droneOrnithoptersPlayed: nextPlayed,
      },
    },
    'ATREIDES',
    'Smugglers · Drone Ornithopters jogada (Aliados): resolva o efeito alternativo da carta.',
  );
}

/**
 * Captura de Smuggler Harvester por Legião Atreides (remove permanentemente do jogo e desce Staban Tuek 1 passo).
 */
export function captureSmugglerHarvester(
  session: GameSession,
  areaId?: string,
): GameSession {
  if (!isSmugglersEnabled(session) || session.smugglers.status !== 'NEUTRAL') {
    return session;
  }
  const smg = session.smugglers;
  if (smg.availableSmugglerHarvesters <= 0 && !areaId) return session;

  let nextBoard = session.board;
  let areaLabel = 'o mapa';
  if (areaId && session.board.areas[areaId]) {
    areaLabel = ARRAKIS_AREA_BY_ID[areaId]?.name ?? areaId;
    nextBoard = {
      ...session.board,
      areas: {
        ...session.board.areas,
        [areaId]: {
          ...session.board.areas[areaId]!,
          hasSmugglerHarvester: false,
        },
      },
    };
  }

  const nextAvailable = Math.max(0, smg.availableSmugglerHarvesters - 1);
  const nextStep = Math.max(1, smg.stabanTuekStep - 1);

  return appendMatchLog(
    {
      ...session,
      board: nextBoard,
      smugglers: {
        ...smg,
        availableSmugglerHarvesters: nextAvailable,
        stabanTuekStep: nextStep,
      },
    },
    'ATREIDES',
    `Smuggler Harvester capturado em ${areaLabel} (removido permanentemente · restam ${nextAvailable}/3) · Staban Tuek desceu para passo ${nextStep}.`,
  );
}

/**
 * Aliança definitiva dos Smugglers com os Atreides (Rulebook p.5):
 * - Remove todos os Smuggler Harvesters e o Smuggler Carryall permanentemente.
 * - Posiciona a Smugglers Base (Rank 3) na área escolhida dos 4 setores inferiores.
 * - Transfere Staban Tuek + Gurney Halleck + todos os Smuggler Regulars acumulados para a área da Base.
 * - Libera o Smuggler Action Die a partir do próximo turno/round.
 */
export function allySmugglersWithAtreides(
  session: GameSession,
  baseAreaId: string,
): GameSession {
  if (!isSmugglersEnabled(session) || session.smugglers.status !== 'NEUTRAL') {
    return session;
  }
  const areaSpec = ARRAKIS_AREA_BY_ID[baseAreaId];
  const areaState = session.board.areas[baseAreaId];
  if (!areaSpec || !areaState) return session;

  const nextAreas = { ...session.board.areas };
  for (const [id, st] of Object.entries(session.board.areas)) {
    if (st.hasSmugglerHarvester) {
      nextAreas[id] = { ...st, hasSmugglerHarvester: false };
    }
  }

  const nextAirZones = { ...session.board.airZones };
  for (const az of ARRAKIS_AIR_ZONES) {
    if (nextAirZones[az.id] === 'SMUGGLER_CARRYALL') {
      nextAirZones[az.id] = null;
    }
  }

  const existing = nextAreas[baseAreaId]!.atreidesLegion ?? EMPTY_LEGION_COMPOSITION;
  const deployedRegulars = session.smugglers.smugglerRegularsOnBoard;
  nextAreas[baseAreaId] = {
    ...nextAreas[baseAreaId]!,
    atreidesLegion: {
      ...existing,
      regularUnits: existing.regularUnits + deployedRegulars,
      namedLeaders: existing.namedLeaders + 2, // Staban Tuek + Gurney Halleck
    },
  };

  const updated: GameSession = {
    ...session,
    board: {
      areas: nextAreas,
      airZones: nextAirZones,
    },
    smugglers: {
      ...session.smugglers,
      status: 'ALLIED',
      availableSmugglerHarvesters: 0,
      smugglerRegularsOnBoard: 0,
      smugglerBaseAreaId: baseAreaId,
      smugglerDieFace: null,
      smugglerDieUsed: false,
    },
  };

  return appendMatchLog(
    updated,
    'ATREIDES',
    `ALIANÇA SMUGGLERS! Smugglers Base (Rank 3) instalada em ${areaSpec.name} com Staban Tuek, Gurney Halleck e ${deployedRegulars} Smuggler Unit(s). Harvesters/Carryall Smuggler removidos; Smuggler Action Die liberado!`,
  );
}

/**
 * Rola o Smuggler Action Die (quando aliado aos Atreides).
 */
export function rollSmugglerActionDie(
  session: GameSession,
  rollIndex0To5: () => number,
): GameSession {
  if (!isSmugglersEnabled(session) || session.smugglers.status !== 'ALLIED') {
    return session;
  }
  const idx = Math.abs(Math.floor(rollIndex0To5())) % SMUGGLER_ACTION_DIE_FACES.length;
  const face = SMUGGLER_ACTION_DIE_FACES[idx]!;
  const spec = SMUGGLER_DIE_ACTION_SPECS[face];

  return appendMatchLog(
    {
      ...session,
      smugglers: {
        ...session.smugglers,
        smugglerDieFace: face,
        smugglerDieUsed: false,
      },
    },
    'ATREIDES',
    `Smuggler Action Die rolado: ${spec.labelPt} (${spec.primaryPt}).`,
  );
}

export function toggleSmugglerDieUsed(session: GameSession): GameSession {
  if (
    !isSmugglersEnabled(session) ||
    session.smugglers.status !== 'ALLIED' ||
    !session.smugglers.smugglerDieFace
  ) {
    return session;
  }
  return {
    ...session,
    smugglers: {
      ...session.smugglers,
      smugglerDieUsed: !session.smugglers.smugglerDieUsed,
    },
  };
}

/**
 * Aplica a ação Deployment do Smuggler Die: +2 Smuggler Units na área da Smugglers Base.
 */
export function deploySmugglersAtBase(session: GameSession): GameSession {
  const baseId = session.smugglers.smugglerBaseAreaId;
  if (
    !isSmugglersEnabled(session) ||
    session.smugglers.status !== 'ALLIED' ||
    !baseId ||
    !session.board.areas[baseId]
  ) {
    return session;
  }
  const area = session.board.areas[baseId]!;
  const legion = area.atreidesLegion ?? EMPTY_LEGION_COMPOSITION;
  const currentUnits =
    legion.regularUnits +
    legion.eliteUnits +
    legion.specialEliteUnits +
    legion.deploymentTokens;
  const added = Math.max(0, Math.min(2, 6 - currentUnits));
  if (added === 0) return session;

  return appendMatchLog(
    {
      ...session,
      board: {
        ...session.board,
        areas: {
          ...session.board.areas,
          [baseId]: {
            ...area,
            atreidesLegion: {
              ...legion,
              regularUnits: legion.regularUnits + added,
            },
          },
        },
      },
    },
    'ATREIDES',
    `Smugglers Base (${ARRAKIS_AREA_BY_ID[baseId]?.name ?? baseId}): +${added} Smuggler Unit(s) posicionadas.`,
  );
}

/**
 * Regra oficial (Rulebook p.8 — Smugglers are Defeated):
 * Destruir a Smugglers Base NÃO concede Supremacy, mas elimina permanentemente a facção Smuggler.
 */
export function defeatSmugglersFaction(session: GameSession): GameSession {
  if (!isSmugglersEnabled(session) || session.smugglers.status === 'DEFEATED') {
    return session;
  }
  const nextAirZones = { ...session.board.airZones };
  for (const az of ARRAKIS_AIR_ZONES) {
    if (
      nextAirZones[az.id] === 'SMUGGLER_ORNITHOPTER' ||
      nextAirZones[az.id] === 'SMUGGLER_CARRYALL'
    ) {
      nextAirZones[az.id] = null;
    }
  }
  const baseName = session.smugglers.smugglerBaseAreaId
    ? (ARRAKIS_AREA_BY_ID[session.smugglers.smugglerBaseAreaId]?.name ??
      session.smugglers.smugglerBaseAreaId)
    : 'o mapa';

  return appendMatchLog(
    {
      ...session,
      board: {
        ...session.board,
        airZones: nextAirZones,
      },
      smugglers: {
        ...session.smugglers,
        status: 'DEFEATED',
        availableSmugglerHarvesters: 0,
        availableSmugglerOrnithopters: 0,
        smugglerBaseAreaId: null,
        smugglerDieFace: null,
        smugglerDieUsed: false,
      },
    },
    'COMBAT',
    `Smugglers Derrotados! Smugglers Base destruída em ${baseName} (0 Supremacy para Harkonnen; Smuggler Die, Staban Tuek, veículos e unidades Smuggler removidos permanentemente).`,
  );
}

/**
 * Limpeza de Fim de Round para Smugglers: remove Smuggler Harvesters, Carryall e Ornithopters
 * do tabuleiro e reseta o Smuggler Action Die.
 */
export function cleanupRoundEndSmugglers(session: GameSession): GameSession {
  if (!isSmugglersEnabled(session)) return session;
  const nextAreas = { ...session.board.areas };
  for (const [id, st] of Object.entries(session.board.areas)) {
    if (st.hasSmugglerHarvester) {
      nextAreas[id] = { ...st, hasSmugglerHarvester: false };
    }
  }
  const nextAirZones = { ...session.board.airZones };
  for (const az of ARRAKIS_AIR_ZONES) {
    if (
      nextAirZones[az.id] === 'SMUGGLER_CARRYALL' ||
      nextAirZones[az.id] === 'SMUGGLER_ORNITHOPTER'
    ) {
      nextAirZones[az.id] = null;
    }
  }
  return {
    ...session,
    board: {
      areas: nextAreas,
      airZones: nextAirZones,
    },
    smugglers: {
      ...session.smugglers,
      smugglerDieFace: null,
      smugglerDieUsed: false,
    },
  };
}

/**
 * Aprimora a decisão autônoma da Fase 1a (Harvesters) quando Smugglers estão ativos e neutros:
 * posiciona os Smuggler Harvesters disponíveis (preferindo Desert comum livre, pois sempre geram +1 Spice).
 */
export function augmentHarvestersDecisionWithSmugglers(
  baseDecision: BotAutonomousDecision,
  session: GameSession,
): BotAutonomousDecision {
  if (
    !isSmugglersEnabled(session) ||
    session.smugglers.status !== 'NEUTRAL' ||
    !session.config.appControls.expansionBotAutomation
  ) {
    return baseDecision;
  }

  const toPlace = session.smugglers.availableSmugglerHarvesters;
  if (toPlace <= 0) return baseDecision;

  const nextAreas = { ...baseDecision.proposedBoardState.areas };
  const placedIds: string[] = [];

  // Prioridade: Desert livre (para não desperdiçar Deep Desert de 2 Spice) → Deep Desert livre
  const candidates = ARRAKIS_AREAS.filter((area) => {
    if (area.terrain !== 'DESERT' && area.terrain !== 'DEEP_DESERT') return false;
    const st = nextAreas[area.id];
    if (!st) return false;
    return (
      !st.hasHarvester &&
      !st.hasSmugglerHarvester &&
      !st.atreidesLegion &&
      !st.hasSandworm &&
      !area.sietchId
    );
  }).sort((a, b) => {
    const tA = a.terrain === 'DESERT' ? 0 : 1;
    const tB = b.terrain === 'DESERT' ? 0 : 1;
    if (tA !== tB) return tA - tB;
    return a.name.localeCompare(b.name);
  });

  for (const area of candidates) {
    if (placedIds.length >= toPlace) break;
    nextAreas[area.id] = {
      ...nextAreas[area.id]!,
      hasSmugglerHarvester: true,
    };
    placedIds.push(area.id);
  }

  if (placedIds.length === 0) return baseDecision;

  const names = placedIds
    .map((id) => ARRAKIS_AREA_BY_ID[id]?.name ?? id)
    .join(', ');

  return {
    ...baseDecision,
    summary: `${baseDecision.summary} + ${placedIds.length} Smuggler Harvester(s) (+1 Spice cada).`,
    reasons: [
      ...baseDecision.reasons,
      `Smugglers (Neutros): posicionou ${placedIds.length} Smuggler Harvester(s) em ${names} (+1 Spice cada na Fase 4).`,
    ],
    highlightedAreaIds: [...baseDecision.highlightedAreaIds, ...placedIds],
    proposedBoardState: {
      ...baseDecision.proposedBoardState,
      areas: nextAreas,
    },
  };
}

/**
 * Aprimora a decisão autônoma da Fase 1b (Veículos Aéreos) com regras de Smugglers:
 * - Se Neutros: posiciona o Smuggler Carryall na Air Zone livre conectada a mais Smuggler Harvesters.
 * - Se Aliados: executa Thopter Battle (sacrifica 1 Ornithopter para derrubar Smuggler Ornithopter em Air Zone livre do setor do [TS]).
 */
export function augmentAirDecisionWithSmugglers(
  baseDecision: BotAutonomousDecision,
  session: GameSession,
): BotAutonomousDecision {
  if (
    !isSmugglersEnabled(session) ||
    !session.config.appControls.expansionBotAutomation
  ) {
    return baseDecision;
  }

  const nextAirZones = { ...baseDecision.proposedBoardState.airZones };
  const extraReasons: string[] = [];
  const extraZones: AirZoneId[] = [];

  if (session.smugglers.status === 'NEUTRAL') {
    const smgHarvAreas = ARRAKIS_AREAS.filter(
      (a) => baseDecision.proposedBoardState.areas[a.id]?.hasSmugglerHarvester,
    );
    if (smgHarvAreas.length > 0) {
      let bestAz: AirZoneId | null = null;
      let bestScore = -1;
      for (const az of ARRAKIS_AIR_ZONES) {
        if (nextAirZones[az.id] !== null) continue;
        const score = smgHarvAreas.filter((area) =>
          getAreaMapSectors(area).some((sec) => az.connectedSectors.includes(sec)),
        ).length;
        if (score > bestScore) {
          bestScore = score;
          bestAz = az.id;
        }
      }
      if (bestAz && bestScore > 0) {
        nextAirZones[bestAz] = 'SMUGGLER_CARRYALL';
        extraZones.push(bestAz);
        extraReasons.push(
          `Smugglers (Neutros): Smuggler Carryall posicionado em ${bestAz} (protege ${bestScore} Smuggler Harvester(s)).`,
        );
      }
    }
  } else if (session.smugglers.status === 'ALLIED') {
    // Thopter Battle: se há Smuggler Ornithopter no mapa e o Bot posicionou >=1 Ornithopter,
    // sacrifica 1 Ornithopter Harkonnen para remover o Smuggler Ornithopter!
    const smgOrniAz = ARRAKIS_AIR_ZONES.find(
      (az) => nextAirZones[az.id] === 'SMUGGLER_ORNITHOPTER',
    );
    const harkOrniAz = ARRAKIS_AIR_ZONES.find(
      (az) => nextAirZones[az.id] === 'ORNITHOPTER',
    );
    if (smgOrniAz && harkOrniAz) {
      nextAirZones[smgOrniAz.id] = null;
      nextAirZones[harkOrniAz.id] = null;
      extraZones.push(smgOrniAz.id);
      extraReasons.push(
        `Smugglers · Thopter Battle: Bot sacrificou 1 Ornithopter (${harkOrniAz.name}) para derrubar Smuggler Ornithopter em ${smgOrniAz.name}!`,
      );
    }
  }

  if (extraReasons.length === 0) return baseDecision;

  return {
    ...baseDecision,
    reasons: [...baseDecision.reasons, ...extraReasons],
    highlightedAirZoneIds: [...baseDecision.highlightedAirZoneIds, ...extraZones],
    proposedBoardState: {
      ...baseDecision.proposedBoardState,
      airZones: nextAirZones,
    },
  };
}

export function resetSmugglersForCorePure(): typeof DEFAULT_SMUGGLERS_STATE {
  return { ...DEFAULT_SMUGGLERS_STATE };
}
