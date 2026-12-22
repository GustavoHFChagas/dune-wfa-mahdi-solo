import type {
  AirZoneId,
  BoardState,
  BotAutonomousDecision,
  CombatDieFace,
  FremenCampSymbol,
  MapSectorId,
} from '../../models/board';
import {
  DEFAULT_DESERT_WAR_STATE,
  type GameSession,
  type PrescienceTriple,
} from '../../models/game';
import {
  ARRAKIS_AIR_ZONES,
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
  getAreaMapSectors,
} from '../arrakis_map';
import { COMBAT_DIE_FACES } from '../coriolis_storm';
import { isScoutingBanned } from '../imperium_bans';
import { appendMatchLog } from '../match_log';
import { getTsmfActiveRow } from '../tsmf_and_dice';

export const ALL_FREMEN_CAMP_SYMBOLS: readonly FremenCampSymbol[] = [
  'KH',
  'SD',
  'JH',
] as const;

export const FREMEN_CAMP_LABEL_PT: Record<FremenCampSymbol, string> = {
  KH: 'Kwisatz Haderach',
  SD: 'Sand Dwellers',
  JH: 'Jihad',
};

const CAMP_TO_PRESCIENCE_KEY: Record<FremenCampSymbol, keyof PrescienceTriple> = {
  KH: 'kwisatzHaderach',
  SD: 'sandDwellers',
  JH: 'jihad',
};

export interface RocketLauncherAttackResult {
  readonly sector: MapSectorId;
  readonly diceRolled: number;
  readonly faces: readonly CombatDieFace[];
  readonly maxVehiclesDestroyed: number;
  readonly breakdownPt: string;
}

export interface BotDesertWarSuggestion {
  readonly actionKind: 'MOVE_INTERCEPT' | 'DEPLOY_SUSPENSORS' | 'SCOUT' | 'NONE';
  readonly titlePt: string;
  readonly detailPt: string;
  readonly targetAreaIds: readonly string[];
}

export function isDesertWarEnabled(session: GameSession): boolean {
  return session.config.expansions.desertWar;
}

/**
 * Calcula quantos Desert War Tokens o Bot coloca nos slots vazios do TSMF na Fase 1:
 * TSMF tem 4 slots de Action Die traváveis; slots vazios = 4 - lockedDice (0..4).
 */
export function computeDesertWarTokensForSession(session: GameSession): number {
  const activeRow = getTsmfActiveRow(session.imperiumLevels);
  return Math.max(0, Math.min(4, 4 - activeRow.lockedDice));
}

export function getRemainingDesertWarTokens(session: GameSession): number {
  return Math.max(
    0,
    session.desertWar.harkonnenTokensTotal - session.desertWar.harkonnenTokensSpent,
  );
}

export function countDesertTroopersOnBoard(board: BoardState): {
  readonly suspensors: number;
  readonly rockets: number;
  readonly sandriders: number;
  readonly fremenCamps: number;
} {
  let suspensors = 0;
  let rockets = 0;
  let sandriders = 0;
  let fremenCamps = 0;
  for (const area of Object.values(board.areas)) {
    suspensors += area.suspensorTroopers ?? 0;
    rockets += area.rocketLaunchers ?? 0;
    sandriders += area.sandriders ?? 0;
    if (area.fremenCampSymbol) fremenCamps += 1;
  }
  return { suspensors, rockets, sandriders, fremenCamps };
}

/**
 * Lista os símbolos de Fremen Camps ainda disponíveis para posicionar na Fase 2
 * (nem removidos permanentemente do jogo, nem já posicionados no tabuleiro).
 */
export function listAvailableFremenCampSymbols(
  session: GameSession,
): readonly FremenCampSymbol[] {
  const onBoard = new Set<FremenCampSymbol>();
  for (const area of Object.values(session.board.areas)) {
    if (area.fremenCampSymbol) onBoard.add(area.fremenCampSymbol);
  }
  return ALL_FREMEN_CAMP_SYMBOLS.filter(
    (sym) =>
      !session.desertWar.removedFremenCamps.includes(sym) && !onBoard.has(sym),
  );
}

/**
 * Lista áreas de Deserto / Deep Desert vazias elegíveis para receber Fremen Camp
 * (cada Camp deve estar em um Setor diferente!).
 */
export function listEligibleFremenCampAreas(
  board: BoardState,
): readonly { readonly areaId: string; readonly areaName: string; readonly sector: MapSectorId }[] {
  const occupiedSectors = new Set<MapSectorId>();
  for (const area of ARRAKIS_AREAS) {
    if (board.areas[area.id]?.fremenCampSymbol) {
      occupiedSectors.add(area.sector);
    }
  }

  return ARRAKIS_AREAS.filter((area) => {
    if (occupiedSectors.has(area.sector)) return false;
    if (area.terrain !== 'DESERT' && area.terrain !== 'DEEP_DESERT') return false;
    if (area.settlement || area.sietchId) return false;
    const st = board.areas[area.id];
    if (!st) return false;
    return (
      !st.harkonnenLegion &&
      !st.atreidesLegion &&
      !st.hasHarvester &&
      !st.hasSmugglerHarvester &&
      !st.hasWormsign &&
      !st.hasSandworm &&
      !st.fremenCampSymbol
    );
  }).map((a) => ({ areaId: a.id, areaName: a.name, sector: a.sector }));
}

export function placeFremenCamp(
  session: GameSession,
  areaId: string,
  symbol: FremenCampSymbol,
): GameSession {
  if (!isDesertWarEnabled(session)) return session;
  const st = session.board.areas[areaId];
  const spec = ARRAKIS_AREA_BY_ID[areaId];
  if (!st || !spec) return session;
  if (!listAvailableFremenCampSymbols(session).includes(symbol)) return session;

  return appendMatchLog(
    {
      ...session,
      board: {
        ...session.board,
        areas: {
          ...session.board.areas,
          [areaId]: {
            ...st,
            fremenCampSymbol: symbol,
          },
        },
      },
    },
    'ATREIDES',
    `Desert War · Fremen Camp (${FREMEN_CAMP_LABEL_PT[symbol]}) posicionado em ${spec.name}.`,
  );
}

/**
 * Ação Desert War Atreides: Deploy 3 Rocket Launchers em 1 área contendo um Fremen Camp
 * (respeitando limite de 6 miniaturas de Rocket Launcher no pool total).
 */
export function deployRocketLaunchersAtCamp(
  session: GameSession,
  areaId: string,
  count = 3,
): GameSession {
  if (!isDesertWarEnabled(session)) return session;
  const st = session.board.areas[areaId];
  const spec = ARRAKIS_AREA_BY_ID[areaId];
  if (!st || !spec || !st.fremenCampSymbol) return session;

  const currentTotal = countDesertTroopersOnBoard(session.board).rockets;
  const toAdd = Math.max(0, Math.min(count, 6 - currentTotal));
  if (toAdd === 0) return session;

  return appendMatchLog(
    {
      ...session,
      board: {
        ...session.board,
        areas: {
          ...session.board.areas,
          [areaId]: {
            ...st,
            rocketLaunchers: (st.rocketLaunchers ?? 0) + toAdd,
          },
        },
      },
    },
    'ATREIDES',
    `Desert War · +${toAdd} Rocket Launcher(s) posicionado(s) no Fremen Camp em ${spec.name}.`,
  );
}

/**
 * Rola dados para Rocket Launcher Special Attack (Regra oficial: 1 dado por Rocket Launcher no Setor;
 * cada Espada e Especial remove 1 Veículo Harkonnen adjacente ou em Air Zone conectada).
 */
export function rollRocketLauncherAttack(
  sector: MapSectorId,
  rocketCountInSector: number,
  rollDieIndex0To5: () => number,
): RocketLauncherAttackResult {
  const diceRolled = Math.max(1, Math.min(6, Math.floor(rocketCountInSector)));
  const faces: CombatDieFace[] = [];
  let hits = 0;

  for (let i = 0; i < diceRolled; i += 1) {
    const idx = Math.abs(Math.floor(rollDieIndex0To5())) % COMBAT_DIE_FACES.length;
    const face = COMBAT_DIE_FACES[idx]!;
    faces.push(face);
    if (face === 'HIT' || face === 'SPECIAL') {
      hits += 1;
    }
  }

  const labels = faces
    .map((f) => (f === 'HIT' ? 'Espada' : f === 'SPECIAL' ? 'Especial' : 'Escudo'))
    .join(' + ');

  return {
    sector,
    diceRolled,
    faces,
    maxVehiclesDestroyed: hits,
    breakdownPt: `${diceRolled} dado(s) [${labels}] em ${sector.replace(/_/g, ' ')} → até ${hits} Veículo(s) Harkonnen destruído(s)!`,
  };
}

/**
 * Aplica o resultado de um Rocket Launcher Special Attack no mapa:
 * - Remove até N Veículos Harkonnen (Harvesters selecionados + Air Zones selecionadas).
 * - Remove 1 Rocket Launcher do Setor por cada Veículo efetivamente removido.
 * - Opcionalmente, se >=1 Harvester foi destruído e o jogador escolher sacrificar o Fremen Camp,
 *   remove o Fremen Camp permanentemente do jogo e avança +1 o marcador de Prescience correspondente!
 */
export function applyRocketLauncherAttackToSession(
  session: GameSession,
  sector: MapSectorId,
  destroyedHarvesterAreaIds: readonly string[],
  destroyedAirZoneIds: readonly AirZoneId[],
  sacrificeCampAreaId?: string,
): GameSession {
  if (!isDesertWarEnabled(session)) return session;

  const nextAreas = { ...session.board.areas };
  const nextAirZones = { ...session.board.airZones };
  let removedHarvesters = 0;
  let removedAir = 0;

  for (const areaId of destroyedHarvesterAreaIds) {
    const st = nextAreas[areaId];
    if (st?.hasHarvester) {
      nextAreas[areaId] = { ...st, hasHarvester: false };
      removedHarvesters += 1;
    }
  }

  for (const azId of destroyedAirZoneIds) {
    const v = nextAirZones[azId];
    if (v === 'CARRYALL' || v === 'ORNITHOPTER' || v === 'ESCORT_ORNITHOPTER') {
      nextAirZones[azId] = null;
      removedAir += 1;
    }
  }

  const totalVehiclesRemoved = removedHarvesters + removedAir;

  // Remove 1 Rocket Launcher do Setor por cada veículo removido
  let rocketsToRemove = totalVehiclesRemoved;
  for (const area of ARRAKIS_AREAS) {
    if (rocketsToRemove <= 0) break;
    if (area.sector !== sector) continue;
    const st = nextAreas[area.id];
    const current = st?.rocketLaunchers ?? 0;
    if (current > 0) {
      const taken = Math.min(current, rocketsToRemove);
      nextAreas[area.id] = { ...st!, rocketLaunchers: current - taken };
      rocketsToRemove -= taken;
    }
  }

  let nextAtreides = session.atreides;
  let nextRemovedCamps = session.desertWar.removedFremenCamps;
  let campNote = '';

  if (
    removedHarvesters > 0 &&
    sacrificeCampAreaId &&
    nextAreas[sacrificeCampAreaId]?.fremenCampSymbol
  ) {
    const sym = nextAreas[sacrificeCampAreaId]!.fremenCampSymbol!;
    const pKey = CAMP_TO_PRESCIENCE_KEY[sym];
    nextAreas[sacrificeCampAreaId] = {
      ...nextAreas[sacrificeCampAreaId]!,
      fremenCampSymbol: null,
    };
    nextRemovedCamps = nextRemovedCamps.includes(sym)
      ? nextRemovedCamps
      : [...nextRemovedCamps, sym];
    nextAtreides = {
      ...nextAtreides,
      prescience: {
        ...nextAtreides.prescience,
        [pKey]: Math.min(10, nextAtreides.prescience[pKey] + 1),
      },
    };
    campNote = ` · Fremen Camp (${FREMEN_CAMP_LABEL_PT[sym]}) sacrificado permanentemente → +1 ${FREMEN_CAMP_LABEL_PT[sym]}!`;
  }

  return appendMatchLog(
    {
      ...session,
      atreides: nextAtreides,
      desertWar: {
        ...session.desertWar,
        removedFremenCamps: nextRemovedCamps,
      },
      board: {
        areas: nextAreas,
        airZones: nextAirZones,
      },
    },
    'COMBAT',
    `Desert War · Ataque de Rocket Launchers (${sector.replace(/_/g, ' ')}): ${removedHarvesters} Harvester(s) e ${removedAir} veículo(s) aéreo(s) destruído(s), ${totalVehiclesRemoved} Rocket Launcher(s) removido(s)${campNote}.`,
  );
}

/**
 * Recalcula Desert War Tokens do Bot na Fase 1 (baseado nos slots vazios do TSMF).
 */
export function refreshDesertWarTokensForPhase1(
  session: GameSession,
): GameSession {
  if (!isDesertWarEnabled(session)) return session;
  const total = computeDesertWarTokensForSession(session);
  return {
    ...session,
    desertWar: {
      ...session.desertWar,
      harkonnenTokensTotal: total,
      harkonnenTokensSpent: 0,
    },
  };
}

/**
 * Sugere automaticamente a melhor ação grátis de Desert War Token para o Bot Harkonnen
 * (quando ainda há tokens disponíveis no TSMF):
 * 1. Interceptar Atreides Desert Trooper (Rocket Launcher/Sandrider) ou limpar Wormsign;
 * 2. Desembarcar 3 Suspensor Troopers em setor conectado a Air Zone ocupada por Veículo Harkonnen;
 * 3. Scout com Suspensor Trooper adjacente a Sietch/Deployment (se Spacing Guild Ban inativo).
 */
export function suggestBotDesertWarAction(
  session: GameSession,
): BotDesertWarSuggestion {
  if (!isDesertWarEnabled(session)) {
    return {
      actionKind: 'NONE',
      titlePt: 'Expansão The Desert War inativa',
      detailPt: '',
      targetAreaIds: [],
    };
  }
  const rem = getRemainingDesertWarTokens(session);
  if (rem <= 0) {
    return {
      actionKind: 'NONE',
      titlePt: 'Sem Desert War Tokens disponíveis neste round',
      detailPt: 'Todos os Desert War Tokens do TSMF já foram gastos.',
      targetAreaIds: [],
    };
  }

  const counts = countDesertTroopersOnBoard(session.board);

  // 1. Se já existem Suspensor Troopers no mapa e existem Rocket Launchers ou Sandriders inimigos
  if (counts.suspensors > 0 && (counts.rockets > 0 || counts.sandriders > 0)) {
    const enemyTrooperAreas = ARRAKIS_AREAS.filter(
      (a) =>
        (session.board.areas[a.id]?.rocketLaunchers ?? 0) > 0 ||
        (session.board.areas[a.id]?.sandriders ?? 0) > 0,
    );
    if (enemyTrooperAreas.length > 0) {
      const target = enemyTrooperAreas[0]!;
      return {
        actionKind: 'MOVE_INTERCEPT',
        titlePt: `Mover Suspensor Trooper → interceptar ${target.name}`,
        detailPt: `Gaste 1 Desert War Token: mova 1 Suspensor Trooper (até 2 áreas, ignorando muros) para ${target.name} para eliminar 1 Desert Trooper Atreides (ambos removidos) ou limpar Wormsign na rota.`,
        targetAreaIds: [target.id],
      };
    }
  }

  // 2. Desembarcar 3 Suspensor Troopers em Deserto vazio conectado a Air Zone Harkonnen
  if (counts.suspensors < 6) {
    const harkAirSectors = new Set<MapSectorId>();
    for (const az of ARRAKIS_AIR_ZONES) {
      const v = session.board.airZones[az.id];
      if (v === 'CARRYALL' || v === 'ORNITHOPTER' || v === 'ESCORT_ORNITHOPTER') {
        harkAirSectors.add(az.connectedSectors[0]);
        harkAirSectors.add(az.connectedSectors[1]);
      }
    }
    const emptyDeserts = ARRAKIS_AREAS.filter((a) => {
      if (a.terrain !== 'DESERT' && a.terrain !== 'DEEP_DESERT') return false;
      if (!getAreaMapSectors(a).some((s) => harkAirSectors.has(s))) return false;
      const st = session.board.areas[a.id];
      return (
        st &&
        !st.harkonnenLegion &&
        !st.atreidesLegion &&
        !st.hasHarvester &&
        !st.hasSandworm &&
        !st.hasWormsign
      );
    }).slice(0, Math.min(3, 6 - counts.suspensors));

    if (emptyDeserts.length > 0) {
      return {
        actionKind: 'DEPLOY_SUSPENSORS',
        titlePt: `Desembarcar ${emptyDeserts.length} Suspensor Trooper(s)`,
        detailPt: `Gaste 1 Desert War Token: posicione Suspensor Troopers em ${emptyDeserts.map((a) => a.name).join(', ')} (imunes a Wormsign/Coriolis e prontos para interceptar Rocket Launchers).`,
        targetAreaIds: emptyDeserts.map((a) => a.id),
      };
    }
  }

  // 3. Scout adjacente com Suspensor Trooper (se não houver Spacing Guild Ban)
  if (counts.suspensors > 0 && !isScoutingBanned(session.activeBans)) {
    return {
      actionKind: 'SCOUT',
      titlePt: 'Scouting com Suspensor Trooper',
      detailPt:
        'Gaste 1 Desert War Token: remova 1 Suspensor Trooper para revelar Sietch e Deployment Tokens em 1 área adjacente.',
      targetAreaIds: [],
    };
  }

  return {
    actionKind: 'NONE',
    titlePt: 'Guardar Desert War Token para o próximo dado',
    detailPt:
      'Posicione veículos aéreos Harkonnen primeiro para liberar o desembarque de Suspensor Troopers.',
    targetAreaIds: [],
  };
}

/**
 * Executa/gasta 1 Desert War Token do Bot (se sugestão for DEPLOY_SUSPENSORS, coloca as miniaturas no mapa!).
 */
export function spendBotDesertWarToken(
  session: GameSession,
  autoApplyDeploy = true,
): GameSession {
  if (!isDesertWarEnabled(session)) return session;
  if (getRemainingDesertWarTokens(session) <= 0) return session;

  const suggestion = suggestBotDesertWarAction(session);
  let nextBoard = session.board;

  if (
    autoApplyDeploy &&
    suggestion.actionKind === 'DEPLOY_SUSPENSORS' &&
    suggestion.targetAreaIds.length > 0
  ) {
    const nextAreas = { ...session.board.areas };
    for (const id of suggestion.targetAreaIds) {
      const st = nextAreas[id];
      if (st) {
        nextAreas[id] = {
          ...st,
          suspensorTroopers: (st.suspensorTroopers ?? 0) + 1,
        };
      }
    }
    nextBoard = { ...session.board, areas: nextAreas };
  }

  const nextSpent = session.desertWar.harkonnenTokensSpent + 1;
  return appendMatchLog(
    {
      ...session,
      board: nextBoard,
      desertWar: {
        ...session.desertWar,
        harkonnenTokensSpent: nextSpent,
      },
    },
    'BOT_DIE',
    `Desert War Token gasto (${nextSpent}/${session.desertWar.harkonnenTokensTotal}): ${suggestion.titlePt}.`,
  );
}

/**
 * Aprimora a decisão da Fase 1b (Veículos Aéreos): quando Desert War está ativa,
 * o Bot substitui 1 (e apenas 1) Ornithopter padrão por 1 Escort Ornithopter!
 */
export function augmentAirDecisionWithDesertWar(
  baseDecision: BotAutonomousDecision,
  session: GameSession,
): BotAutonomousDecision {
  if (
    !isDesertWarEnabled(session) ||
    !session.config.appControls.expansionBotAutomation
  ) {
    return baseDecision;
  }

  const nextAirZones = { ...baseDecision.proposedBoardState.airZones };
  const alreadyHasEscort = Object.values(nextAirZones).includes(
    'ESCORT_ORNITHOPTER',
  );
  if (alreadyHasEscort) return baseDecision;

  const firstOrniAz = ARRAKIS_AIR_ZONES.find(
    (az) => nextAirZones[az.id] === 'ORNITHOPTER',
  );
  if (!firstOrniAz) return baseDecision;

  nextAirZones[firstOrniAz.id] = 'ESCORT_ORNITHOPTER';
  return {
    ...baseDecision,
    reasons: [
      ...baseDecision.reasons,
      `The Desert War: 1 Ornithopter em ${firstOrniAz.name} promovido para Escort Ornithopter (entra na Legião como Generic Leader de 2 hits ao usar Escort Troops!).`,
    ],
    proposedBoardState: {
      ...baseDecision.proposedBoardState,
      airZones: nextAirZones,
    },
  };
}

/**
 * Limpeza de Fim de Round para The Desert War (Rulebook p.3 & p.5):
 * - Remove todos os Escort Ornithopters, Fremen Camps e Desert Troopers (Suspensors, Rockets, Sandriders)
 *   EXCETO Sandriders que estejam na mesma área que um Sandworm!
 * - Recalcula Desert War Tokens conforme TSMF e desvira a carta Sandriders Leader.
 */
export function cleanupRoundEndDesertWar(session: GameSession): GameSession {
  if (!isDesertWarEnabled(session)) return session;

  const nextAreas = { ...session.board.areas };
  for (const [id, st] of Object.entries(session.board.areas)) {
    const keepSandriders = st.hasSandworm ? (st.sandriders ?? 0) : 0;
    if (
      st.fremenCampSymbol ||
      (st.suspensorTroopers ?? 0) > 0 ||
      (st.rocketLaunchers ?? 0) > 0 ||
      (st.sandriders ?? 0) !== keepSandriders
    ) {
      nextAreas[id] = {
        ...st,
        fremenCampSymbol: null,
        suspensorTroopers: 0,
        rocketLaunchers: 0,
        sandriders: keepSandriders,
      };
    }
  }

  const nextAirZones = { ...session.board.airZones };
  for (const az of ARRAKIS_AIR_ZONES) {
    if (nextAirZones[az.id] === 'ESCORT_ORNITHOPTER') {
      nextAirZones[az.id] = null;
    }
  }

  return {
    ...session,
    board: {
      areas: nextAreas,
      airZones: nextAirZones,
    },
    desertWar: {
      ...session.desertWar,
      harkonnenTokensTotal: computeDesertWarTokensForSession(session),
      harkonnenTokensSpent: 0,
      sandridersCardSpent: false,
      escortInLegionAreaId: null,
    },
  };
}

export function toggleSandridersCardSpent(session: GameSession): GameSession {
  return {
    ...session,
    desertWar: {
      ...session.desertWar,
      sandridersCardSpent: !session.desertWar.sandridersCardSpent,
    },
  };
}

export function resetDesertWarState(): typeof DEFAULT_DESERT_WAR_STATE {
  return { ...DEFAULT_DESERT_WAR_STATE };
}
