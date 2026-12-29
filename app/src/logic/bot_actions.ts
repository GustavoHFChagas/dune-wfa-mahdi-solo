import {
  EMPTY_LEGION_COMPOSITION,
  type AirZoneId,
  type BoardState,
  type BotAutonomousDecision,
  type DecisionArrow,
} from '../models/board';
import type {
  ImperiumFaction,
  LegionComposition,
  SectorId,
  SietchId,
} from '../models/game';
import {
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
  SIETCH_AREA_ID_BY_SIETCH,
  countLegionLeaders,
  countLegionUnits,
  getEffectiveAreaNeighbors,
  hasAnyAtreidesForces,
  hasAnyHarkonnenForces,
  toTacticalSector,
} from './arrakis_map';
import { planAirVehiclesPlacement, planHarvestersPlacement } from './bot_vehicles';
import { calculateCombatPower, compareCombatPower } from './combat_power';
import { getHarkonnenStackingLimit } from './imperium_bans';
import {
  computeAreaDistance,
  findAvailableOrnithopterForArea,
  findBestMoveStepTowardsTarget,
  getAreasExactlyTwoStepsAway,
} from './pathfinding';

function mergeLegionsWithStackingLimit(
  destination: LegionComposition | null,
  incoming: LegionComposition,
  stackingLimit: number,
): {
  readonly mergedDest: LegionComposition;
  readonly leftoverOrigin: LegionComposition | null;
} {
  const dest = destination ?? EMPTY_LEGION_COMPOSITION;
  const freeSlots = Math.max(0, stackingLimit - countLegionUnits(dest));

  // Move unidades de maior Combat Power individual primeiro (Sardaukar -> Elite -> Regular -> Tokens) + todos os Leaders
  const moveSardaukar = Math.min(incoming.specialEliteUnits, freeSlots);
  let slotsLeft = freeSlots - moveSardaukar;
  const moveElite = Math.min(incoming.eliteUnits, slotsLeft);
  slotsLeft -= moveElite;
  const moveRegular = Math.min(incoming.regularUnits, slotsLeft);
  slotsLeft -= moveRegular;
  const moveTokens = Math.min(incoming.deploymentTokens, slotsLeft);

  const remSardaukar = incoming.specialEliteUnits - moveSardaukar;
  const remElite = incoming.eliteUnits - moveElite;
  const remRegular = incoming.regularUnits - moveRegular;
  const remTokens = incoming.deploymentTokens - moveTokens;
  const hasLeftoverUnits =
    remSardaukar + remElite + remRegular + remTokens > 0;

  const mergedDest: LegionComposition = {
    regularUnits: dest.regularUnits + moveRegular,
    eliteUnits: dest.eliteUnits + moveElite,
    specialEliteUnits: dest.specialEliteUnits + moveSardaukar,
    deploymentTokens: dest.deploymentTokens + moveTokens,
    genericLeaders: dest.genericLeaders + incoming.genericLeaders,
    namedLeaders: dest.namedLeaders + incoming.namedLeaders,
  };

  const leftoverOrigin: LegionComposition | null = hasLeftoverUnits
    ? {
        regularUnits: remRegular,
        eliteUnits: remElite,
        specialEliteUnits: remSardaukar,
        deploymentTokens: remTokens,
        genericLeaders: 0,
        namedLeaders: 0,
      }
    : null;

  return { mergedDest, leftoverOrigin };
}

function getEligibleHarkonnenAreaIds(
  board: BoardState,
  requireLeader: boolean,
): readonly string[] {
  return ARRAKIS_AREAS.filter((area) => {
    const state = board.areas[area.id];
    if (!hasAnyHarkonnenForces(state)) return false;
    if (requireLeader && countLegionLeaders(state!.harkonnenLegion) === 0) {
      return false;
    }
    return true;
  }).map((a) => a.id);
}

/**
 * Critério A (LEADERSHIP ou STRATEGY):
 * 1. A1 — Attack a Sietch
 * 2. A2 — Attack a Legion
 * 3. A3 — Move the Legions (até 2 legiões, máx. 1 Ornithopter, [TS] temporário, fusão, Deployment Tokens ao sair de Settlement)
 */
export function decideLeadershipOrStrategyAction(
  board: BoardState,
  dieFace: 'LEADERSHIP' | 'STRATEGY',
  targetSietchId: SietchId | null,
  destroyedSietches: readonly SietchId[],
  activeBans: readonly ImperiumFaction[] = [],
): BotAutonomousDecision {
  const effectiveStackingLimit = getHarkonnenStackingLimit(activeBans);
  const requireLeader = dieFace === 'LEADERSHIP';
  const eligibleOrigins = getEligibleHarkonnenAreaIds(board, requireLeader);

  if (eligibleOrigins.length === 0) {
    return {
      kind: 'NO_ACTION',
      title: `${dieFace} · Nenhuma legião elegível`,
      summary: requireLeader
        ? 'Nenhuma legião Harkonnen com Leader está no tabuleiro.'
        : 'Nenhuma legião Harkonnen está no tabuleiro.',
      reasons: ['Nenhuma ação militar possível com o estado atual do mapa.'],
      highlightedAreaIds: [],
      highlightedAirZoneIds: [],
      arrows: [],
      proposedBoardState: board,
    };
  }

  // === A1: ATTACK A SIETCH ===
  interface SietchAttackCandidate {
    readonly fromId: string;
    readonly sietchAreaId: string;
    readonly sietchId: SietchId;
    readonly sietchRank: number;
    readonly cpDiff: number;
    readonly orniZone: AirZoneId | null;
    readonly isTargetSietch: boolean;
  }

  const sietchCandidates: SietchAttackCandidate[] = [];

  for (const fromId of eligibleOrigins) {
    const harkLegion = board.areas[fromId]!.harkonnenLegion!;
    const harkPower = calculateCombatPower(harkLegion);

    const checkSietch = (sietchAreaId: string, orniZone: AirZoneId | null) => {
      const sSpec = ARRAKIS_AREA_BY_ID[sietchAreaId];
      const sState = board.areas[sietchAreaId];
      if (!sSpec?.sietchId || !sState) return;
      if (destroyedSietches.includes(sSpec.sietchId)) return;

      const defender = sState.atreidesLegion ?? EMPTY_LEGION_COMPOSITION;
      if (compareCombatPower(harkLegion, defender) <= 0) return;

      const defPower = calculateCombatPower(defender);
      sietchCandidates.push({
        fromId,
        sietchAreaId,
        sietchId: sSpec.sietchId,
        sietchRank: sState.sietchRank,
        cpDiff: harkPower.basePower - defPower.basePower,
        orniZone,
        isTargetSietch: sSpec.sietchId === targetSietchId,
      });
    };

    for (const neighborId of getEffectiveAreaNeighbors(fromId, board)) {
      checkSietch(neighborId, null);
    }

    const orniZone = findAvailableOrnithopterForArea(fromId, board);
    if (orniZone) {
      for (const twoAwayId of getAreasExactlyTwoStepsAway(fromId, board)) {
        checkSietch(twoAwayId, orniZone);
      }
    }
  }

  if (sietchCandidates.length > 0) {
    sietchCandidates.sort((a, b) => {
      // 1. Maior Rank do Sietch
      if (b.sietchRank !== a.sietchRank) return b.sietchRank - a.sietchRank;
      // 2. Maior diferença de Combat Power
      if (b.cpDiff !== a.cpDiff) return b.cpDiff - a.cpDiff;
      // 3. Não precisar de Ornithopter
      if ((a.orniZone !== null) !== (b.orniZone !== null)) {
        return a.orniZone === null ? -1 : 1;
      }
      // 4. Ser o Target Sietch [TS]
      if (a.isTargetSietch !== b.isTargetSietch) {
        return a.isTargetSietch ? -1 : 1;
      }
      return a.fromId.localeCompare(b.fromId);
    });

    const best = sietchCandidates[0]!;
    const fromName = ARRAKIS_AREA_BY_ID[best.fromId]?.name ?? best.fromId;
    const toName = ARRAKIS_AREA_BY_ID[best.sietchAreaId]?.name ?? best.sietchAreaId;
    const nextAirZones = best.orniZone
      ? { ...board.airZones, [best.orniZone]: null }
      : board.airZones;

    const reasons = [
      `Prioridade A1: ${fromName} ataca Sietch ${toName} (Rank ${best.sietchRank}, vantagem de +${best.cpDiff} Combat Power).`,
      best.orniZone
        ? `Gasta Ornithopter da ${best.orniZone} para atacar a 2 áreas.`
        : 'Ataque terrestre adjacente (sem gastar Ornithopter).',
      dieFace === 'LEADERSHIP'
        ? 'Dado LEADERSHIP: Surprise Attack (+1 hit no 1º round de combate)!'
        : 'Resolva o combate na aba Combate & Especiaria (Critério E — sem custo de 1 hit em Sietch).',
    ];

    return {
      kind: 'ATTACK_SIETCH',
      title: `A1 · Atacar Sietch ${toName}`,
      summary: `Legião de ${fromName} ataca ${toName}${best.orniZone ? ' (via Ornithopter)' : ''}.`,
      reasons,
      highlightedAreaIds: [best.fromId, best.sietchAreaId],
      highlightedAirZoneIds: best.orniZone ? [best.orniZone] : [],
      arrows: [
        {
          fromAreaId: best.fromId,
          toAreaId: best.sietchAreaId,
          usedOrnithopter: best.orniZone !== null,
          label: 'A1 Ataque',
        },
      ],
      proposedBoardState: { ...board, airZones: nextAirZones },
    };
  }

  // === A2: ATTACK A LEGION ===
  interface LegionAttackCandidate {
    readonly fromId: string;
    readonly targetId: string;
    readonly atreidesBasePower: number;
    readonly atreidesTiePower: number;
    readonly hasNamedLeader: boolean;
  }

  const legionCandidates: LegionAttackCandidate[] = [];

  for (const fromId of eligibleOrigins) {
    const harkLegion = board.areas[fromId]!.harkonnenLegion!;

    for (const neighborId of getEffectiveAreaNeighbors(fromId, board)) {
      const nState = board.areas[neighborId];
      if (!nState || !hasAnyAtreidesForces(nState)) continue;
      const atrLegion = nState.atreidesLegion!;
      if (compareCombatPower(harkLegion, atrLegion) <= 0) continue;

      const atrPower = calculateCombatPower(atrLegion);
      legionCandidates.push({
        fromId,
        targetId: neighborId,
        atreidesBasePower: atrPower.basePower,
        atreidesTiePower: atrPower.tieBreakerPower,
        hasNamedLeader: atrLegion.namedLeaders > 0,
      });
    }
  }

  if (legionCandidates.length > 0) {
    legionCandidates.sort((a, b) => {
      // 1. Legião Atreides com maior Combat Power
      if (b.atreidesBasePower !== a.atreidesBasePower) {
        return b.atreidesBasePower - a.atreidesBasePower;
      }
      if (b.atreidesTiePower !== a.atreidesTiePower) {
        return b.atreidesTiePower - a.atreidesTiePower;
      }
      // 2. Legião Atreides com Named Leader
      if (a.hasNamedLeader !== b.hasNamedLeader) {
        return a.hasNamedLeader ? -1 : 1;
      }
      return a.fromId.localeCompare(b.fromId);
    });

    const best = legionCandidates[0]!;
    const fromName = ARRAKIS_AREA_BY_ID[best.fromId]?.name ?? best.fromId;
    const toName = ARRAKIS_AREA_BY_ID[best.targetId]?.name ?? best.targetId;

    return {
      kind: 'ATTACK_LEGION',
      title: `A2 · Atacar Legião em ${toName}`,
      summary: `Legião de ${fromName} ataca a legião Atreides adjacente em ${toName}.`,
      reasons: [
        `Prioridade A2 (nenhum Sietch atacável em A1): alvo Atreides com maior Combat Power (${best.atreidesBasePower}).`,
        best.hasNamedLeader
          ? 'Desempate: legião Atreides contém Named Leader.'
          : 'Ornithopters nunca são usados em A2 (regra solo).',
      ],
      highlightedAreaIds: [best.fromId, best.targetId],
      highlightedAirZoneIds: [],
      arrows: [
        {
          fromAreaId: best.fromId,
          toAreaId: best.targetId,
          label: 'A2 Ataque',
        },
      ],
      proposedBoardState: board,
    };
  }

  // === A3: MOVE THE LEGIONS (até 2 legiões) ===
  const activeSietches = ARRAKIS_AREAS.filter(
    (a) => a.sietchId !== undefined && !destroyedSietches.includes(a.sietchId),
  );
  if (activeSietches.length === 0) {
    return {
      kind: 'NO_ACTION',
      title: 'A3 · Nenhum Sietch ativo no mapa',
      summary: 'Todos os Sietches foram marcados como destruídos.',
      reasons: ['Nenhuma movimentação necessária.'],
      highlightedAreaIds: [],
      highlightedAirZoneIds: [],
      arrows: [],
      proposedBoardState: board,
    };
  }

  const primaryTargetAreaId =
    targetSietchId && !destroyedSietches.includes(targetSietchId)
      ? SIETCH_AREA_ID_BY_SIETCH[targetSietchId]
      : activeSietches[0]!.id;

  const findStrongerOriginsFor = (sietchAreaId: string): string[] => {
    const defender =
      board.areas[sietchAreaId]?.atreidesLegion ?? EMPTY_LEGION_COMPOSITION;
    return eligibleOrigins.filter((originId) => {
      const hark = board.areas[originId]!.harkonnenLegion!;
      return compareCombatPower(hark, defender) > 0;
    });
  };

  let effectiveTargetId = primaryTargetAreaId;
  let qualifyingOrigins = findStrongerOriginsFor(effectiveTargetId);
  const reasons: string[] = [];

  // Se nenhuma legião tem CP > defensor do [TS], escolher [TS] temporário!
  if (qualifyingOrigins.length === 0) {
    const tempCandidates = activeSietches
      .filter((s) => s.id !== primaryTargetAreaId)
      .map((s) => ({
        area: s,
        distToOriginal: computeAreaDistance(
          s.id,
          primaryTargetAreaId,
          board,
          destroyedSietches,
          false,
        ),
        rank: board.areas[s.id]?.sietchRank ?? 1,
        origins: findStrongerOriginsFor(s.id),
      }))
      .filter((c) => c.origins.length > 0)
      .sort((a, b) => {
        if (a.distToOriginal !== b.distToOriginal) {
          return a.distToOriginal - b.distToOriginal;
        }
        if (b.rank !== a.rank) return b.rank - a.rank;
        return a.area.id.localeCompare(b.area.id);
      });

    const chosenTemp = tempCandidates[0];
    if (!chosenTemp) {
      return {
        kind: 'NO_ACTION',
        title: 'A3 · Nenhuma legião mais forte que os defensores',
        summary: 'Nenhuma legião Harkonnen elegível supera o Combat Power de qualquer Sietch ativo.',
        reasons: [
          'Critério A3: legiões só se movem rumo a um Sietch cujo defensor tenha Combat Power menor.',
        ],
        highlightedAreaIds: [primaryTargetAreaId],
        highlightedAirZoneIds: [],
        arrows: [],
        proposedBoardState: board,
      };
    }

    effectiveTargetId = chosenTemp.area.id;
    qualifyingOrigins = chosenTemp.origins;
    reasons.push(
      `Nenhuma legião supera [TS]: definido [TS] temporário em ${chosenTemp.area.name} (mais próximo do [TS] original, Rank ${chosenTemp.rank}).`,
    );
  }

  const targetName = ARRAKIS_AREA_BY_ID[effectiveTargetId]?.name ?? effectiveTargetId;

  // Ordenar legiões elegíveis: mais próxima do alvo -> maior Combat Power
  const sortedOrigins = [...qualifyingOrigins].sort((a, b) => {
    const dA = computeAreaDistance(a, effectiveTargetId, board, destroyedSietches, true);
    const dB = computeAreaDistance(b, effectiveTargetId, board, destroyedSietches, true);
    if (dA !== dB) return dA - dB;
    const pA = board.areas[a]!.harkonnenLegion!;
    const pB = board.areas[b]!.harkonnenLegion!;
    return compareCombatPower(pB, pA);
  });

  const nextAreas = { ...board.areas };
  let nextAirZones = { ...board.airZones };
  let workingBoard: BoardState = {
    ...board,
    areas: nextAreas,
    airZones: nextAirZones,
  };

  const arrows: DecisionArrow[] = [];
  const highlightedAreas = new Set<string>([effectiveTargetId]);
  const usedAirZones: AirZoneId[] = [];
  const movedDestinationIds = new Set<string>();
  let usedOrnithopterThisTurn = false;

  for (const originId of sortedOrigins) {
    if (arrows.length >= 2) break;
    if (movedDestinationIds.has(originId)) continue; // Não mover mesma legião 2x

    const originSpec = ARRAKIS_AREA_BY_ID[originId]!;
    const originState = workingBoard.areas[originId]!;
    const movingLegion = originState.harkonnenLegion;
    if (!movingLegion || countLegionUnits(movingLegion) === 0) continue;

    // Regra especial A3: legião já adjacente ao [TS] só move se adjacente a outra legião Harkonnen para fundir
    const distNow = computeAreaDistance(
      originId,
      effectiveTargetId,
      workingBoard,
      destroyedSietches,
      true,
    );
    let destId: string | null = null;
    let usedOrni: AirZoneId | null = null;
    let moveReason = '';

    if (distNow === 1) {
      const mergeNeighbor = getEffectiveAreaNeighbors(originId, workingBoard).find(
        (nId) => {
          const nState = workingBoard.areas[nId];
          if (!nState || !hasAnyHarkonnenForces(nState)) return false;
          const nUnits = countLegionUnits(nState.harkonnenLegion);
          return (
            nUnits < effectiveStackingLimit &&
            getEffectiveAreaNeighbors(nId, workingBoard).includes(
              effectiveTargetId,
            )
          );
        },
      );
      if (!mergeNeighbor) continue;
      destId = mergeNeighbor;
      moveReason = `Combinar legiões adjacentes ao [TS] ${targetName} em ${ARRAKIS_AREA_BY_ID[mergeNeighbor]?.name ?? mergeNeighbor}.`;
    } else {
      const step = findBestMoveStepTowardsTarget(
        originId,
        effectiveTargetId,
        workingBoard,
        destroyedSietches,
        !usedOrnithopterThisTurn,
        effectiveStackingLimit,
      );
      if (!step) continue;
      destId = step.destinationId;
      usedOrni = step.usedOrnithopterAirZone;
      moveReason = step.reason;
    }

    const destState = workingBoard.areas[destId]!;
    const { mergedDest, leftoverOrigin } = mergeLegionsWithStackingLimit(
      destState.harkonnenLegion,
      movingLegion,
      effectiveStackingLimit,
    );

    // Se deixou um Settlement Harkonnen ativo sem tropas restantes, coloca 2 Harkonnen Deployment Tokens lá!
    const leftSettlement =
      originSpec.settlement !== undefined &&
      !originState.settlementDestroyed &&
      leftoverOrigin === null;

    const updatedOriginLegion: LegionComposition | null = leftSettlement
      ? { ...EMPTY_LEGION_COMPOSITION, deploymentTokens: 2 }
      : leftoverOrigin;

    nextAreas[originId] = {
      ...originState,
      harkonnenLegion: updatedOriginLegion,
    };
    nextAreas[destId] = {
      ...destState,
      harkonnenLegion: mergedDest,
    };

    if (usedOrni) {
      usedOrnithopterThisTurn = true;
      nextAirZones = { ...nextAirZones, [usedOrni]: null };
      usedAirZones.push(usedOrni);
    }

    workingBoard = {
      ...workingBoard,
      areas: { ...nextAreas },
      airZones: { ...nextAirZones },
    };
    movedDestinationIds.add(destId);
    highlightedAreas.add(originId);
    highlightedAreas.add(destId);

    arrows.push({
      fromAreaId: originId,
      toAreaId: destId,
      usedOrnithopter: usedOrni !== null,
      label: `Move #${arrows.length + 1}`,
    });

    reasons.push(
      `Legião #${arrows.length} (${originSpec.name} → ${ARRAKIS_AREA_BY_ID[destId]?.name ?? destId}): ${moveReason}${leftSettlement ? ' [Deixou Settlement: +2 Deployment Tokens lá!]' : ''}`,
    );
  }

  if (arrows.length === 0) {
    return {
      kind: 'NO_ACTION',
      title: 'A3 · Legiões já em posição',
      summary: `Nenhuma legião precisou se mover rumo a ${targetName}.`,
      reasons: ['Legiões elegíveis já estão adjacentes ao alvo ou sem caminho livre.'],
      highlightedAreaIds: [effectiveTargetId],
      highlightedAirZoneIds: [],
      arrows: [],
      proposedBoardState: board,
    };
  }

  return {
    kind: 'MOVE_LEGIONS',
    title: `A3 · Mover ${arrows.length} Legião(ões) rumo a ${targetName}`,
    summary: arrows
      .map(
        (a) =>
          `${ARRAKIS_AREA_BY_ID[a.fromAreaId]?.name ?? a.fromAreaId} → ${ARRAKIS_AREA_BY_ID[a.toAreaId]?.name ?? a.toAreaId}${a.usedOrnithopter ? ' (Ornith.)' : ''}`,
      )
      .join(' | '),
    reasons,
    highlightedAreaIds: [...highlightedAreas],
    highlightedAirZoneIds: usedAirZones,
    arrows,
    proposedBoardState: workingBoard,
  };
}

/**
 * Critério B (DEPLOYMENT):
 * Recruta 3 Regular Units + 1 Leader (Beast/Feyd → Named → Bashar) no Settlement com maior
 * Combat Power (desempate: mais próximo de [TS]), respeitando Stacking Limit = 6 com transbordo.
 */
export function decideDeploymentAction(
  board: BoardState,
  targetSietchId: SietchId | null,
  destroyedSietches: readonly SietchId[],
  activeBans: readonly ImperiumFaction[] = [],
): BotAutonomousDecision {
  const effectiveStackingLimit = getHarkonnenStackingLimit(activeBans);
  const tsAreaId = targetSietchId
    ? SIETCH_AREA_ID_BY_SIETCH[targetSietchId]
    : 'wind-gap';

  const settlements = ARRAKIS_AREAS.filter((area) => {
    if (!area.settlement) return false;
    const state = board.areas[area.id];
    return state !== undefined && !state.settlementDestroyed;
  }).sort((a, b) => {
    const legA = board.areas[a.id]!.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION;
    const legB = board.areas[b.id]!.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION;
    const cpDiff = compareCombatPower(legB, legA);
    if (cpDiff !== 0) return cpDiff;
    const dA = computeAreaDistance(a.id, tsAreaId, board, destroyedSietches, false);
    const dB = computeAreaDistance(b.id, tsAreaId, board, destroyedSietches, false);
    if (dA !== dB) return dA - dB;
    return a.id.localeCompare(b.id);
  });

  if (settlements.length === 0) {
    return {
      kind: 'NO_ACTION',
      title: 'B · Nenhum Settlement Harkonnen disponível',
      summary: 'Todos os Settlements Harkonnen foram destruídos.',
      reasons: ['Não é possível executar Deployment.'],
      highlightedAreaIds: [],
      highlightedAirZoneIds: [],
      arrows: [],
      proposedBoardState: board,
    };
  }

  const nextAreas = { ...board.areas };
  let unitsToPlace = 3;
  let leaderPlaced = false;
  const highlighted: string[] = [];
  const reasons: string[] = [
    'Ordem do Leader: 1º Beast Rabban ou Feyd-Rautha → 2º outro Named Leader → 3º Bashar.',
  ];

  for (const settlement of settlements) {
    if (unitsToPlace <= 0 && leaderPlaced) break;
    const prevState = nextAreas[settlement.id]!;
    const prevLegion = prevState.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION;
    const currentUnits = countLegionUnits(prevLegion);
    const freeSlots = Math.max(0, effectiveStackingLimit - currentUnits);

    if (freeSlots === 0 && leaderPlaced) continue;
    const addUnits = Math.min(unitsToPlace, freeSlots);
    const addLeader = !leaderPlaced && (addUnits > 0 || currentUnits > 0);
    if (addUnits === 0 && !addLeader) continue;

    nextAreas[settlement.id] = {
      ...prevState,
      harkonnenLegion: {
        ...prevLegion,
        regularUnits: prevLegion.regularUnits + addUnits,
        namedLeaders: prevLegion.namedLeaders + (addLeader ? 1 : 0),
      },
    };
    unitsToPlace -= addUnits;
    if (addLeader) leaderPlaced = true;
    highlighted.push(settlement.id);

    reasons.push(
      `Colocar ${addUnits} Regular Unit(s)${addLeader ? ' + 1 Leader' : ''} em ${settlement.name} (${currentUnits + addUnits}/${effectiveStackingLimit} SL).`,
    );
  }

  return {
    kind: highlighted.length > 0 ? 'DEPLOY' : 'NO_ACTION',
    title: 'B · Deployment Harkonnen',
    summary:
      highlighted.length > 0
        ? `Reforços posicionados em: ${highlighted.map((id) => ARRAKIS_AREA_BY_ID[id]?.name ?? id).join(', ')}.`
        : `Todos os Settlements estão no Stacking Limit (${effectiveStackingLimit}).`,
    reasons,
    highlightedAreaIds: highlighted,
    highlightedAirZoneIds: [],
    arrows: [],
    proposedBoardState: { ...board, areas: nextAreas },
  };
}

/**
 * Critério D (HOUSE):
 * Aplica AMBOS os efeitos:
 * 1. Substituir até 2 Regular Units por Elite Units (prioridade: mais perto de Sietch → maior CP vs defensor → mais perto de [TS])
 * 2. Colocar 1 Harvester (1a) e 1 Ornithopter (1b)
 */
export function decideHouseAction(
  board: BoardState,
  harvestingSector: SectorId,
  targetSietchId: SietchId | null,
  destroyedSietches: readonly SietchId[],
): BotAutonomousDecision {
  const tsAreaId = targetSietchId
    ? SIETCH_AREA_ID_BY_SIETCH[targetSietchId]
    : 'wind-gap';
  const tsAreaSpec = ARRAKIS_AREA_BY_ID[tsAreaId];
  const tsSector: SectorId | null = tsAreaSpec
    ? toTacticalSector(tsAreaSpec.sector)
    : null;

  const activeSietches = ARRAKIS_AREAS.filter(
    (a) => a.sietchId !== undefined && !destroyedSietches.includes(a.sietchId),
  );

  // 1. Selecionar legiões com Regular Units para upgrade -> Elite
  const upgradeCandidates = ARRAKIS_AREAS.filter((area) => {
    const leg = board.areas[area.id]?.harkonnenLegion;
    return leg !== null && leg !== undefined && leg.regularUnits > 0;
  })
    .map((area) => {
      let nearestSietchDist = Number.POSITIVE_INFINITY;
      let bestRelativeCp = Number.NEGATIVE_INFINITY;
      const harkPower = calculateCombatPower(board.areas[area.id]!.harkonnenLegion!);

      for (const s of activeSietches) {
        const d = computeAreaDistance(area.id, s.id, board, destroyedSietches, false);
        if (d < nearestSietchDist) {
          nearestSietchDist = d;
          const def = board.areas[s.id]?.atreidesLegion ?? EMPTY_LEGION_COMPOSITION;
          bestRelativeCp = harkPower.basePower - calculateCombatPower(def).basePower;
        }
      }

      const distToTs = computeAreaDistance(
        area.id,
        tsAreaId,
        board,
        destroyedSietches,
        false,
      );
      return { area, nearestSietchDist, bestRelativeCp, distToTs };
    })
    .sort((a, b) => {
      if (a.nearestSietchDist !== b.nearestSietchDist) {
        return a.nearestSietchDist - b.nearestSietchDist;
      }
      if (b.bestRelativeCp !== a.bestRelativeCp) {
        return b.bestRelativeCp - a.bestRelativeCp;
      }
      if (a.distToTs !== b.distToTs) return a.distToTs - b.distToTs;
      return a.area.id.localeCompare(b.area.id);
    });

  const nextAreas = { ...board.areas };
  let upgradesLeft = 2;
  const upgradedAreaIds: string[] = [];
  const reasons: string[] = [];

  for (const cand of upgradeCandidates) {
    if (upgradesLeft <= 0) break;
    const prevState = nextAreas[cand.area.id]!;
    const prevLeg = prevState.harkonnenLegion!;
    const count = Math.min(upgradesLeft, prevLeg.regularUnits);
    if (count <= 0) continue;

    nextAreas[cand.area.id] = {
      ...prevState,
      harkonnenLegion: {
        ...prevLeg,
        regularUnits: prevLeg.regularUnits - count,
        eliteUnits: prevLeg.eliteUnits + count,
      },
    };
    upgradesLeft -= count;
    upgradedAreaIds.push(cand.area.id);
    reasons.push(
      `Upgrade D1: ${count} Regular → Elite em ${cand.area.name} (distância ao Sietch mais próximo: ${cand.nearestSietchDist}).`,
    );
  }

  let workingBoard: BoardState = { ...board, areas: nextAreas };

  // 2. Colocar 1 Harvester (1a) e 1 Ornithopter (1b)
  const harvDecision = planHarvestersPlacement(
    workingBoard,
    harvestingSector,
    tsSector,
    destroyedSietches,
    1,
  );
  workingBoard = harvDecision.proposedBoardState;
  reasons.push(...harvDecision.reasons);

  const airDecision = planAirVehiclesPlacement(
    workingBoard,
    targetSietchId,
    destroyedSietches,
    0,
    1,
  );
  workingBoard = airDecision.proposedBoardState;
  reasons.push(...airDecision.reasons);

  return {
    kind: 'HOUSE',
    title: 'D · House Action (Ambos os efeitos)',
    summary: `Upgrades em ${upgradedAreaIds.map((id) => ARRAKIS_AREA_BY_ID[id]?.name ?? id).join(', ') || 'nenhuma área'} + 1 Harvester + 1 Ornithopter.`,
    reasons,
    highlightedAreaIds: [...upgradedAreaIds, ...harvDecision.highlightedAreaIds],
    highlightedAirZoneIds: airDecision.highlightedAirZoneIds,
    arrows: [],
    proposedBoardState: workingBoard,
  };
}
