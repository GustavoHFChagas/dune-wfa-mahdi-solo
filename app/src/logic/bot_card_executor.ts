import {
  EMPTY_LEGION_COMPOSITION,
  type BoardState,
  type MapAreaSpec,
} from '../models/board';
import type {
  CardExecutionPreview,
  GameSession,
  LegionComposition,
  MentatCombatTrigger,
  SietchId,
} from '../models/game';
import {
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
  SIETCH_AREA_ID_BY_SIETCH,
  countLegionUnits,
  getEffectiveAreaNeighbors,
  getEffectiveAreaTerrain,
  hasAnyAtreidesForces,
  hasAnyHarkonnenForces,
  isAreaEmpty,
  isAreaFreeForHarkonnen,
  isDesertTerrain,
} from './arrakis_map';
import { getPrescienceCardSpec, removeRevealedPrescienceCard } from './atreides_prescience';
import { getBotCardById } from './bot_cards_catalog';
import {
  planAirVehiclesPlacement,
  planHarvestersPlacement,
} from './bot_vehicles';
import { calculateCombatPower, compareCombatPower } from './combat_power';
import { getHarkonnenStackingLimit } from './imperium_bans';
import { appendMatchLog } from './match_log';
import {
  computeAreaDistance,
  findBestMoveStepTowardsTarget,
} from './pathfinding';
import { applyBeneGesseritGain, setHawatSchemingCount } from './round_engine';

const VILLAGE_IDS = [
  'arsunt',
  'hagga-basin',
  'imperial-basin',
  'north-pole',
] as const;

function addHarkonnenPieces(
  board: BoardState,
  areaId: string,
  add: Partial<LegionComposition>,
  stackingLimit: number,
): { readonly board: BoardState; readonly unitsAdded: number } {
  const prevState = board.areas[areaId];
  if (!prevState) return { board, unitsAdded: 0 };
  const prevLeg = prevState.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION;
  const currentUnits = countLegionUnits(prevLeg);
  let free = Math.max(0, stackingLimit - currentUnits);

  const addS = Math.min(add.specialEliteUnits ?? 0, free);
  free -= addS;
  const addE = Math.min(add.eliteUnits ?? 0, free);
  free -= addE;
  const addR = Math.min(add.regularUnits ?? 0, free);
  free -= addR;
  const addT = Math.min(add.deploymentTokens ?? 0, free);

  const unitsAdded = addS + addE + addR + addT;
  const addGen = add.genericLeaders ?? 0;
  const addNamed = add.namedLeaders ?? 0;

  if (unitsAdded === 0 && addGen === 0 && addNamed === 0) {
    return { board, unitsAdded: 0 };
  }

  return {
    unitsAdded,
    board: {
      ...board,
      areas: {
        ...board.areas,
        [areaId]: {
          ...prevState,
          harkonnenLegion: {
            regularUnits: prevLeg.regularUnits + addR,
            eliteUnits: prevLeg.eliteUnits + addE,
            specialEliteUnits: prevLeg.specialEliteUnits + addS,
            deploymentTokens: prevLeg.deploymentTokens + addT,
            genericLeaders: prevLeg.genericLeaders + addGen,
            namedLeaders: prevLeg.namedLeaders + addNamed,
          },
        },
      },
    },
  };
}

function getTargetAreaId(session: GameSession): string {
  return session.targetSietchCard
    ? SIETCH_AREA_ID_BY_SIETCH[session.targetSietchCard.targetSietch]
    : 'wind-gap';
}

function sortByClosestToTarget(
  areas: readonly MapAreaSpec[],
  session: GameSession,
  targetAreaId: string,
): MapAreaSpec[] {
  return [...areas].sort((a, b) => {
    const dA = computeAreaDistance(
      a.id,
      targetAreaId,
      session.board,
      session.destroyedSietches,
      false,
    );
    const dB = computeAreaDistance(
      b.id,
      targetAreaId,
      session.board,
      session.destroyedSietches,
      false,
    );
    if (dA !== dB) return dA - dB;
    return a.id.localeCompare(b.id);
  });
}

function pickBestHarkonnenLegionArea(
  session: GameSession,
  targetAreaId: string,
  requireSardaukar = false,
): MapAreaSpec | null {
  const candidates = ARRAKIS_AREAS.filter((area) => {
    const st = session.board.areas[area.id];
    if (!hasAnyHarkonnenForces(st)) return false;
    if (requireSardaukar && (st?.harkonnenLegion?.specialEliteUnits ?? 0) <= 0) {
      return false;
    }
    return true;
  });
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const dA = computeAreaDistance(
      a.id,
      targetAreaId,
      session.board,
      session.destroyedSietches,
      true,
    );
    const dB = computeAreaDistance(
      b.id,
      targetAreaId,
      session.board,
      session.destroyedSietches,
      true,
    );
    if (dA !== dB) return dA - dB;
    const pA = calculateCombatPower(
      session.board.areas[a.id]!.harkonnenLegion!,
    ).tieBreakerPower;
    const pB = calculateCombatPower(
      session.board.areas[b.id]!.harkonnenLegion!,
    ).tieBreakerPower;
    if (pB !== pA) return pB - pA;
    return a.id.localeCompare(b.id);
  });

  return candidates[0] ?? null;
}

function mergeHarkonnenMove(
  destination: LegionComposition | null,
  incoming: LegionComposition,
  stackingLimit: number,
): {
  readonly mergedDest: LegionComposition;
  readonly leftoverOrigin: LegionComposition | null;
  readonly unitsMoved: number;
} {
  const dest = destination ?? EMPTY_LEGION_COMPOSITION;
  const freeSlots = Math.max(0, stackingLimit - countLegionUnits(dest));

  const moveS = Math.min(incoming.specialEliteUnits, freeSlots);
  let slotsLeft = freeSlots - moveS;
  const moveE = Math.min(incoming.eliteUnits, slotsLeft);
  slotsLeft -= moveE;
  const moveR = Math.min(incoming.regularUnits, slotsLeft);
  slotsLeft -= moveR;
  const moveT = Math.min(incoming.deploymentTokens, slotsLeft);

  const remS = incoming.specialEliteUnits - moveS;
  const remE = incoming.eliteUnits - moveE;
  const remR = incoming.regularUnits - moveR;
  const remT = incoming.deploymentTokens - moveT;
  const hasLeftover = remS + remE + remR + remT > 0;

  return {
    unitsMoved: moveS + moveE + moveR + moveT,
    mergedDest: {
      regularUnits: dest.regularUnits + moveR,
      eliteUnits: dest.eliteUnits + moveE,
      specialEliteUnits: dest.specialEliteUnits + moveS,
      deploymentTokens: dest.deploymentTokens + moveT,
      genericLeaders: dest.genericLeaders + incoming.genericLeaders,
      namedLeaders: dest.namedLeaders + incoming.namedLeaders,
    },
    leftoverOrigin: hasLeftover
      ? {
          regularUnits: remR,
          eliteUnits: remE,
          specialEliteUnits: remS,
          deploymentTokens: remT,
          genericLeaders: 0,
          namedLeaders: 0,
        }
      : null,
  };
}

function findBestAdjacentAttackFrom(
  board: BoardState,
  originId: string,
  destroyedSietches: readonly SietchId[],
): {
  readonly targetAreaId: string;
  readonly targetName: string;
  readonly isSietch: boolean;
  readonly cpDiff: number;
} | null {
  const originState = board.areas[originId];
  const harkLegion = originState?.harkonnenLegion;
  if (!harkLegion || countLegionUnits(harkLegion) === 0) return null;

  const harkPower = calculateCombatPower(harkLegion);
  const candidates: {
    readonly targetAreaId: string;
    readonly targetName: string;
    readonly isSietch: boolean;
    readonly sietchRank: number;
    readonly cpDiff: number;
  }[] = [];

  for (const nId of getEffectiveAreaNeighbors(originId, board)) {
    const nSpec = ARRAKIS_AREA_BY_ID[nId];
    const nState = board.areas[nId];
    if (!nSpec || !nState) continue;

    const isLiveSietch =
      nSpec.sietchId !== undefined &&
      !destroyedSietches.includes(nSpec.sietchId);
    const hasEnemy = hasAnyAtreidesForces(nState);
    if (!isLiveSietch && !hasEnemy) continue;

    const defender = nState.atreidesLegion ?? EMPTY_LEGION_COMPOSITION;
    if (compareCombatPower(harkLegion, defender) <= 0) continue;

    const defPower = calculateCombatPower(defender);
    candidates.push({
      targetAreaId: nId,
      targetName: nSpec.name,
      isSietch: isLiveSietch,
      sietchRank: isLiveSietch ? nState.sietchRank : 0,
      cpDiff: harkPower.basePower - defPower.basePower,
    });
  }

  candidates.sort((a, b) => {
    if (a.isSietch !== b.isSietch) return a.isSietch ? -1 : 1;
    if (b.sietchRank !== a.sietchRank) return b.sietchRank - a.sietchRank;
    if (b.cpDiff !== a.cpDiff) return b.cpDiff - a.cpDiff;
    return a.targetAreaId.localeCompare(b.targetAreaId);
  });

  const best = candidates[0];
  return best
    ? {
        targetAreaId: best.targetAreaId,
        targetName: best.targetName,
        isSietch: best.isSietch,
        cpDiff: best.cpDiff,
      }
    : null;
}

function executeSingleLegionMove(
  board: BoardState,
  fromId: string,
  destId: string,
  stackingLimit: number,
  usedOrniZone: keyof BoardState['airZones'] | null,
): {
  readonly board: BoardState;
  readonly moved: boolean;
  readonly stepText: string;
} {
  const fromSpec = ARRAKIS_AREA_BY_ID[fromId];
  const destSpec = ARRAKIS_AREA_BY_ID[destId];
  const fromState = board.areas[fromId];
  const destState = board.areas[destId];
  if (!fromSpec || !destSpec || !fromState?.harkonnenLegion || !destState) {
    return { board, moved: false, stepText: '' };
  }

  const { mergedDest, leftoverOrigin, unitsMoved } = mergeHarkonnenMove(
    destState.harkonnenLegion,
    fromState.harkonnenLegion,
    stackingLimit,
  );
  if (
    unitsMoved === 0 &&
    fromState.harkonnenLegion.genericLeaders === 0 &&
    fromState.harkonnenLegion.namedLeaders === 0
  ) {
    return { board, moved: false, stepText: '' };
  }

  const leftSettlement =
    fromSpec.settlement !== undefined &&
    !fromState.settlementDestroyed &&
    leftoverOrigin === null;

  const updatedOriginLegion: LegionComposition | null = leftSettlement
    ? { ...EMPTY_LEGION_COMPOSITION, deploymentTokens: 2 }
    : leftoverOrigin;

  const nextAirZones = usedOrniZone
    ? { ...board.airZones, [usedOrniZone]: null }
    : board.airZones;

  const nextBoard: BoardState = {
    ...board,
    airZones: nextAirZones,
    areas: {
      ...board.areas,
      [fromId]: { ...fromState, harkonnenLegion: updatedOriginLegion },
      [destId]: { ...destState, harkonnenLegion: mergedDest },
    },
  };

  const orniSuffix = usedOrniZone ? ` via Ornithopter (${usedOrniZone})` : '';
  const settleSuffix = leftSettlement
    ? ' (+2 Deployment Tokens deixados no Settlement)'
    : '';
  return {
    board: nextBoard,
    moved: true,
    stepText: `Moveu Legião de ${fromSpec.name} → ${destSpec.name}${orniSuffix}${settleSuffix}.`,
  };
}

function moveUpToNHarkonnenLegions(
  board: BoardState,
  targetAreaId: string,
  destroyedSietches: readonly SietchId[],
  stackingLimit: number,
  maxMoves: number,
  options?: {
    readonly requireSardaukar?: boolean;
    readonly fixedOriginId?: string;
    readonly preferAdjacentToAtreides?: boolean;
    readonly preferAdjacentToAtreidesNamedLeader?: boolean;
  },
): {
  readonly board: BoardState;
  readonly steps: readonly string[];
  readonly lastDestinationId: string | null;
} {
  let workingBoard = board;
  const steps: string[] = [];
  const movedDestIds = new Set<string>();
  let usedOrni = false;
  let lastDestinationId: string | null = null;

  const candidateOrigins = options?.fixedOriginId
    ? [options.fixedOriginId]
    : ARRAKIS_AREAS.filter((area) => {
        const st = workingBoard.areas[area.id];
        if (!hasAnyHarkonnenForces(st)) return false;
        if (
          options?.requireSardaukar &&
          (st?.harkonnenLegion?.specialEliteUnits ?? 0) <= 0
        ) {
          return false;
        }
        return true;
      })
        .sort((a, b) => {
          const dA = computeAreaDistance(
            a.id,
            targetAreaId,
            workingBoard,
            destroyedSietches,
            true,
          );
          const dB = computeAreaDistance(
            b.id,
            targetAreaId,
            workingBoard,
            destroyedSietches,
            true,
          );
          if (dA !== dB) return dA - dB;
          return (
            calculateCombatPower(workingBoard.areas[b.id]!.harkonnenLegion!)
              .tieBreakerPower -
            calculateCombatPower(workingBoard.areas[a.id]!.harkonnenLegion!)
              .tieBreakerPower
          );
        })
        .map((a) => a.id);

  for (const originId of candidateOrigins) {
    if (steps.length >= maxMoves) break;
    if (movedDestIds.has(originId)) continue;
    const originState = workingBoard.areas[originId];
    if (!hasAnyHarkonnenForces(originState)) continue;

    // Caso especial: priorizar ficar adjacente a Named Leader / Legião Atreides (Shigawire / Explosive Artillery)
    let chosenDestId: string | null = null;
    let chosenOrni: keyof BoardState['airZones'] | null = null;

    if (
      options?.preferAdjacentToAtreidesNamedLeader ||
      options?.preferAdjacentToAtreides
    ) {
      const freeNeighbors = getEffectiveAreaNeighbors(
        originId,
        workingBoard,
      ).filter((nId) => {
        const nSpec = ARRAKIS_AREA_BY_ID[nId];
        const nState = workingBoard.areas[nId];
        return (
          nSpec !== undefined &&
          nState !== undefined &&
          isAreaFreeForHarkonnen(nSpec, nState, destroyedSietches)
        );
      });
      const hitNeighbor = freeNeighbors.find((candId) =>
        getEffectiveAreaNeighbors(candId, workingBoard).some((adjId) => {
          const adjLeg = workingBoard.areas[adjId]?.atreidesLegion;
          if (!adjLeg || countLegionUnits(adjLeg) === 0) return false;
          if (options.preferAdjacentToAtreidesNamedLeader) {
            return adjLeg.namedLeaders > 0;
          }
          return true;
        }),
      );
      if (hitNeighbor) {
        chosenDestId = hitNeighbor;
      }
    }

    if (!chosenDestId) {
      const step = findBestMoveStepTowardsTarget(
        originId,
        targetAreaId,
        workingBoard,
        destroyedSietches,
        !usedOrni,
        stackingLimit,
      );
      if (step) {
        chosenDestId = step.destinationId;
        chosenOrni = step.usedOrnithopterAirZone;
      }
    }

    if (!chosenDestId) continue;
    const res = executeSingleLegionMove(
      workingBoard,
      originId,
      chosenDestId,
      stackingLimit,
      chosenOrni,
    );
    if (res.moved) {
      workingBoard = res.board;
      if (chosenOrni) usedOrni = true;
      movedDestIds.add(chosenDestId);
      lastDestinationId = chosenDestId;
      steps.push(res.stepText);
    }
  }

  return { board: workingBoard, steps, lastDestinationId };
}

/**
 * Calcula e pré-visualiza a aplicação automática dos efeitos mecânicos de qualquer uma
 * das 36 Planning Cards do Bot diretamente sobre o estado da sessão e do mapa de 101 áreas.
 */
export function previewBotCardExecution(
  cardId: string,
  session: GameSession,
): CardExecutionPreview | null {
  const card = getBotCardById(cardId);
  if (!card) return null;

  const sl = getHarkonnenStackingLimit(session.activeBans);
  const targetAreaId = getTargetAreaId(session);
  const hs = session.harvestingSectorCard?.harvestingSector ?? 'OUTER_NE';
  const tsSector = session.targetSietchCard?.targetSietchSector ?? null;
  const tsId = session.targetSietchCard?.targetSietch ?? null;

  let nextSession: GameSession = {
    ...session,
    lastDiscardDeck: card.deck,
  };
  const applied: string[] = [];
  const manual: string[] = [];
  let combatTrigger: MentatCombatTrigger | undefined;

  const liveSettlements = sortByClosestToTarget(
    ARRAKIS_AREAS.filter(
      (a) =>
        a.settlement !== undefined &&
        !session.board.areas[a.id]?.settlementDestroyed,
    ),
    session,
    targetAreaId,
  );

  switch (card.id) {
    case 'hard_times_and_oppression': {
      let b = nextSession.board;
      for (const vid of VILLAGE_IDS) {
        if (b.areas[vid]?.settlementDestroyed) continue;
        const r = addHarkonnenPieces(b, vid, { regularUnits: 1 }, sl);
        b = r.board;
        if (r.unitsAdded > 0) {
          applied.push(`+1 Regular em ${ARRAKIS_AREA_BY_ID[vid]?.name ?? vid}`);
        }
      }
      for (const sid of ['carthag', 'arrakeen'] as const) {
        if (b.areas[sid]?.settlementDestroyed) continue;
        const r = addHarkonnenPieces(b, sid, { eliteUnits: 1 }, sl);
        b = r.board;
        if (r.unitsAdded > 0) {
          applied.push(`+1 Elite em ${ARRAKIS_AREA_BY_ID[sid]?.name ?? sid}`);
        }
      }
      nextSession = { ...nextSession, board: b };
      break;
    }

    case 'forced_recruitment': {
      if (!nextSession.board.areas['arrakeen']?.settlementDestroyed) {
        const r = addHarkonnenPieces(
          nextSession.board,
          'arrakeen',
          { eliteUnits: 3, namedLeaders: 1 },
          sl,
        );
        nextSession = { ...nextSession, board: r.board };
        applied.push(
          `+${r.unitsAdded} Elite Unit(s) e +1 Leader em Arrakeen (SL ${sl}).`,
        );
      } else {
        manual.push('Arrakeen foi destruído — nenhum reforço colocado.');
      }
      break;
    }

    case 'beloved_feyd_rautha': {
      const feydIn = nextSession.supremacy >= 6 || nextSession.feydEnteredEarly;
      if (!feydIn) {
        nextSession = { ...nextSession, feydEnteredEarly: true };
        applied.push(
          'Feyd-Rautha entrou em jogo e Beast Rabban foi removido permanentemente.',
        );
        manual.push('Saque e jogue imediatamente +1 Planning Card do deck Corrino Ally.');
      } else {
        const legArea = pickBestHarkonnenLegionArea(nextSession, targetAreaId);
        if (legArea) {
          const r = addHarkonnenPieces(
            nextSession.board,
            legArea.id,
            { eliteUnits: 2 },
            sl,
          );
          nextSession = { ...nextSession, board: r.board };
          applied.push(
            `Feyd já estava em jogo: +${r.unitsAdded} Elite Unit(s) em ${legArea.name}.`,
          );
        }
      }
      break;
    }

    case 'harkonnen_patrols': {
      const emptyDeserts = sortByClosestToTarget(
        ARRAKIS_AREAS.filter((a) => {
          const st = nextSession.board.areas[a.id];
          return (
            st !== undefined &&
            isDesertTerrain(getEffectiveAreaTerrain(a, nextSession.board)) &&
            isAreaEmpty(a, st, nextSession.destroyedSietches)
          );
        }),
        nextSession,
        targetAreaId,
      ).slice(0, 3);
      let b = nextSession.board;
      for (const area of emptyDeserts) {
        const r = addHarkonnenPieces(b, area.id, { regularUnits: 1 }, sl);
        b = r.board;
        applied.push(`+1 Regular em ${area.name}`);
      }
      nextSession = { ...nextSession, board: b };
      break;
    }

    case 'arsunt_legion': {
      if (!nextSession.board.areas['arsunt']?.settlementDestroyed) {
        const r = addHarkonnenPieces(
          nextSession.board,
          'arsunt',
          { eliteUnits: 1, regularUnits: 1, namedLeaders: 1 },
          sl,
        );
        nextSession = { ...nextSession, board: r.board };
        applied.push(
          `+${r.unitsAdded} unidade(s) (1 Elite + 1 Regular) + 1 Leader em Arsunt.`,
        );
      }
      const arsuntAttack = findBestAdjacentAttackFrom(
        nextSession.board,
        'arsunt',
        nextSession.destroyedSietches,
      );
      if (arsuntAttack) {
        combatTrigger = {
          attackerAreaId: 'arsunt',
          attackerAreaName: 'Arsunt',
          defenderAreaId: arsuntAttack.targetAreaId,
          defenderAreaName: arsuntAttack.targetName,
          isSurpriseAttack: false,
          labelPt: `Ataque de Arsunt → ${arsuntAttack.targetName}`,
        };
        manual.push(
          `Legião de Arsunt ataca ${arsuntAttack.targetName} (CP favorável +${arsuntAttack.cpDiff}) — abra o Combate abaixo!`,
        );
      } else {
        const mv = moveUpToNHarkonnenLegions(
          nextSession.board,
          targetAreaId,
          nextSession.destroyedSietches,
          sl,
          1,
          { fixedOriginId: 'arsunt' },
        );
        if (mv.steps.length > 0) {
          nextSession = { ...nextSession, board: mv.board };
          applied.push(...mv.steps);
        }
      }
      break;
    }

    case 'barons_personal_guard': {
      const targetSettlement = sortByClosestToTarget(
        liveSettlements.filter(
          (s) => s.id === 'carthag' || s.id === 'arrakeen',
        ),
        nextSession,
        targetAreaId,
      )[0];
      if (targetSettlement) {
        const r = addHarkonnenPieces(
          nextSession.board,
          targetSettlement.id,
          { eliteUnits: 2, namedLeaders: 1 },
          sl,
        );
        nextSession = { ...nextSession, board: r.board };
        applied.push(
          `Baron Harkonnen + ${r.unitsAdded} Elite Unit(s) em ${targetSettlement.name}.`,
        );
      }
      const mv = moveUpToNHarkonnenLegions(
        nextSession.board,
        targetAreaId,
        nextSession.destroyedSietches,
        sl,
        1,
      );
      if (mv.steps.length > 0) {
        nextSession = { ...nextSession, board: mv.board };
        applied.push(...mv.steps);
      }
      break;
    }

    case 'hawats_scheming': {
      nextSession = setHawatSchemingCount(
        nextSession,
        nextSession.hawatSchemingCount + 1,
      );
      applied.push(
        `Hawat's Scheming separada (${nextSession.hawatSchemingCount}/3).`,
      );
      if (nextSession.hawatSchemingCount >= 2) {
        applied.push(
          'Thufir Hawat removido permanentemente → Gaius Helen Mohiam entrou em jogo!',
        );
      }
      break;
    }

    case 'evidence_of_rebellion': {
      const bestSettlement = liveSettlements[0];
      if (bestSettlement) {
        const r = addHarkonnenPieces(
          nextSession.board,
          bestSettlement.id,
          { eliteUnits: 2 },
          sl,
        );
        nextSession = { ...nextSession, board: r.board };
        applied.push(`+${r.unitsAdded} Elite Unit(s) em ${bestSettlement.name}.`);
      }
      nextSession = {
        ...nextSession,
        reinforcementsDeckCount: nextSession.reinforcementsDeckCount + 2,
      };
      applied.push('+2 cartas adicionadas ao Reinforcements Deck.');
      break;
    }

    case 'polar_cap_factories': {
      let b = nextSession.board;
      if (!b.areas['north-pole']?.settlementDestroyed) {
        const r = addHarkonnenPieces(
          b,
          'north-pole',
          { eliteUnits: 1, regularUnits: 2, genericLeaders: 1 },
          sl,
        );
        b = r.board;
        applied.push(
          `+${r.unitsAdded} unidade(s) (1 Elite + 2 Regular) + 1 Bashar em North Pole.`,
        );
      }
      const npSpec = ARRAKIS_AREA_BY_ID['north-pole'];
      let clearedWorms = 0;
      if (npSpec) {
        const nextAreas = { ...b.areas };
        for (const nId of npSpec.neighbors) {
          const st = nextAreas[nId];
          if (st?.hasWormsign) {
            nextAreas[nId] = { ...st, hasWormsign: false };
            clearedWorms += 1;
          }
        }
        b = { ...b, areas: nextAreas };
      }
      if (clearedWorms > 0) {
        applied.push(
          `${clearedWorms} Wormsign(s) adjacente(s) a North Pole descartado(s).`,
        );
      }
      nextSession = { ...nextSession, board: b };
      break;
    }

    case 'carthag_the_former_capital': {
      if (!nextSession.board.areas['carthag']?.settlementDestroyed) {
        const r = addHarkonnenPieces(
          nextSession.board,
          'carthag',
          { eliteUnits: 1, regularUnits: 3, namedLeaders: 1 },
          sl,
        );
        nextSession = { ...nextSession, board: r.board };
        applied.push(
          `+${r.unitsAdded} unidade(s) (1 Elite + 3 Regular) + 1 Leader em Carthag.`,
        );
      }
      break;
    }

    case 'workhorse_of_arrakis': {
      const hDecision = planHarvestersPlacement(
        nextSession.board,
        hs,
        tsSector,
        nextSession.destroyedSietches,
        1,
      );
      const aDecision = planAirVehiclesPlacement(
        hDecision.proposedBoardState,
        tsId,
        nextSession.destroyedSietches,
        1,
        0,
      );
      nextSession = {
        ...nextSession,
        board: aDecision.proposedBoardState,
        reinforcementsDeckCount: nextSession.reinforcementsDeckCount + 2,
      };
      applied.push(hDecision.summary);
      applied.push(aDecision.summary);
      applied.push('+2 cartas adicionadas ao Reinforcements Deck.');
      break;
    }

    case 'spotter_control': {
      const wormAreas = ARRAKIS_AREAS.filter(
        (a) => nextSession.board.areas[a.id]?.hasWormsign,
      ).sort((a, b) => {
        const stA = nextSession.board.areas[a.id]!;
        const stB = nextSession.board.areas[b.id]!;
        const prioA =
          (stA.hasHarvester ? (a.terrain === 'DEEP_DESERT' ? 3 : 2) : 0) +
          (hasAnyHarkonnenForces(stA) ? 1 : 0);
        const prioB =
          (stB.hasHarvester ? (b.terrain === 'DEEP_DESERT' ? 3 : 2) : 0) +
          (hasAnyHarkonnenForces(stB) ? 1 : 0);
        return prioB - prioA || a.id.localeCompare(b.id);
      });
      const toClear = wormAreas.slice(0, 3);
      const nextAreas = { ...nextSession.board.areas };
      for (const area of toClear) {
        nextAreas[area.id] = { ...nextAreas[area.id]!, hasWormsign: false };
      }
      nextSession = {
        ...nextSession,
        board: { ...nextSession.board, areas: nextAreas },
        reinforcementsDeckCount: nextSession.reinforcementsDeckCount + 2,
      };
      applied.push(
        toClear.length > 0
          ? `${toClear.length} Wormsign(s) descartado(s): ${toClear.map((a) => a.name).join(', ')}.`
          : 'Nenhum Wormsign no mapa para descartar.',
      );
      applied.push('+2 cartas adicionadas ao Reinforcements Deck.');
      break;
    }

    case 'sandmasters': {
      const hDecision = planHarvestersPlacement(
        nextSession.board,
        hs,
        tsSector,
        nextSession.destroyedSietches,
        3,
      );
      nextSession = {
        ...nextSession,
        board: hDecision.proposedBoardState,
        reinforcementsDeckCount: nextSession.reinforcementsDeckCount + 1,
      };
      applied.push(hDecision.summary);
      applied.push('+1 carta adicionada ao Reinforcements Deck.');
      break;
    }

    case 'mudir_nahya_the_demon_ruler': {
      const rabbanRemoved =
        nextSession.supremacy >= 6 || nextSession.feydEnteredEarly;
      const legArea = pickBestHarkonnenLegionArea(nextSession, targetAreaId);
      if (legArea) {
        const r = addHarkonnenPieces(
          nextSession.board,
          legArea.id,
          rabbanRemoved
            ? { eliteUnits: 2, namedLeaders: 1 }
            : { eliteUnits: 1, namedLeaders: 1 },
          sl,
        );
        nextSession = { ...nextSession, board: r.board };
        applied.push(
          rabbanRemoved
            ? `Rabban removido: +${r.unitsAdded} Elite + 1 Leader em ${legArea.name}.`
            : `Beast Rabban + ${r.unitsAdded} Elite em ${legArea.name}.`,
        );
        if (!rabbanRemoved) {
          const attack = findBestAdjacentAttackFrom(
            nextSession.board,
            legArea.id,
            nextSession.destroyedSietches,
          );
          if (attack) {
            combatTrigger = {
              attackerAreaId: legArea.id,
              attackerAreaName: legArea.name,
              defenderAreaId: attack.targetAreaId,
              defenderAreaName: attack.targetName,
              isSurpriseAttack: true,
              labelPt: `Surprise Attack (+1 R1): ${legArea.name} → ${attack.targetName}`,
            };
            manual.push(
              `Surprise Attack (+1 dado R1) de ${legArea.name} contra ${attack.targetName} — clique em Abrir Combate!`,
            );
          }
        }
      }
      break;
    }

    case 'rage_overcame_shaddam_iv_a':
    case 'rage_overcame_shaddam_iv_b':
    case 'rage_overcame_shaddam_iv_c': {
      if (!nextSession.emperorShaddamInPlay) {
        nextSession = { ...nextSession, emperorShaddamInPlay: true };
        applied.push('Emperor Shaddam IV entrou em jogo!');
        manual.push('Saque e jogue imediatamente +1 Planning Card do deck House Harkonnen.');
      } else if (card.id === 'rage_overcame_shaddam_iv_a') {
        const s = liveSettlements[0];
        if (s) {
          const r = addHarkonnenPieces(
            nextSession.board,
            s.id,
            { regularUnits: 4, namedLeaders: 1 },
            sl,
          );
          nextSession = { ...nextSession, board: r.board };
          applied.push(
            `Emperor Shaddam IV + ${r.unitsAdded} Regular Unit(s) em ${s.name}.`,
          );
        }
      } else if (card.id === 'rage_overcame_shaddam_iv_b') {
        const leg = pickBestHarkonnenLegionArea(nextSession, targetAreaId);
        if (leg) {
          const r = addHarkonnenPieces(
            nextSession.board,
            leg.id,
            { specialEliteUnits: 2, namedLeaders: 1 },
            sl,
          );
          nextSession = { ...nextSession, board: r.board };
          applied.push(
            `Emperor Shaddam IV + ${r.unitsAdded} Sardaukar em ${leg.name}.`,
          );
        }
      } else {
        const sardLeg =
          pickBestHarkonnenLegionArea(nextSession, targetAreaId, true) ??
          pickBestHarkonnenLegionArea(nextSession, targetAreaId, false);
        if (sardLeg) {
          const r = addHarkonnenPieces(
            nextSession.board,
            sardLeg.id,
            { namedLeaders: 1 },
            sl,
          );
          nextSession = { ...nextSession, board: r.board };
          applied.push(`Emperor Shaddam IV adicionado à Legião em ${sardLeg.name}.`);
          const mv = moveUpToNHarkonnenLegions(
            nextSession.board,
            targetAreaId,
            nextSession.destroyedSietches,
            sl,
            1,
            { fixedOriginId: sardLeg.id },
          );
          const legionAreaId = mv.lastDestinationId ?? sardLeg.id;
          if (mv.steps.length > 0) {
            nextSession = { ...nextSession, board: mv.board };
            applied.push(...mv.steps);
          }
          const attack = findBestAdjacentAttackFrom(
            nextSession.board,
            legionAreaId,
            nextSession.destroyedSietches,
          );
          if (attack) {
            const areaName = ARRAKIS_AREA_BY_ID[legionAreaId]?.name ?? legionAreaId;
            combatTrigger = {
              attackerAreaId: legionAreaId,
              attackerAreaName: areaName,
              defenderAreaId: attack.targetAreaId,
              defenderAreaName: attack.targetName,
              isSurpriseAttack: true,
              labelPt: `Surprise Attack (+1 R1): ${areaName} → ${attack.targetName}`,
            };
            manual.push(
              `Surprise Attack (+1 dado R1) de ${areaName} contra ${attack.targetName} — clique em Abrir Combate!`,
            );
          }
        }
      }
      break;
    }

    case 'manipulation_of_others': {
      nextSession = {
        ...nextSession,
        reinforcementsDeckCount: nextSession.reinforcementsDeckCount + 2,
      };
      applied.push('+2 cartas adicionadas ao Reinforcements Deck.');
      manual.push('Jogador Atreides: descarte 2 Planning Cards da sua mão.');
      break;
    }

    case 'breeding_program': {
      nextSession = applyBeneGesseritGain(nextSession);
      applied.push(
        'Bene Gesserit Token aplicado ao Bot (destravou 1 Action Die ou +1 Supremacy).',
      );
      manual.push('Saque e jogue imediatamente +1 Planning Card do deck House Harkonnen.');
      break;
    }

    case 'spies_all_over_arrakis': {
      nextSession = {
        ...nextSession,
        reinforcementsDeckCount: nextSession.reinforcementsDeckCount + 2,
      };
      applied.push('+2 cartas adicionadas ao Reinforcements Deck.');
      manual.push(
        'Revele o Sietch (priorizando [TS]) e todos os Deployment Tokens na área escolhida.',
      );
      break;
    }

    case 'full_control_of_the_air': {
      const aDecision = planAirVehiclesPlacement(
        nextSession.board,
        tsId,
        nextSession.destroyedSietches,
        0,
        2,
      );
      nextSession = { ...nextSession, board: aDecision.proposedBoardState };
      applied.push(aDecision.summary);
      const mv = moveUpToNHarkonnenLegions(
        nextSession.board,
        targetAreaId,
        nextSession.destroyedSietches,
        sl,
        1,
      );
      if (mv.steps.length > 0) {
        nextSession = { ...nextSession, board: mv.board };
        applied.push(...mv.steps);
      }
      break;
    }

    case 'moving_the_battle_group': {
      const freeMountain = sortByClosestToTarget(
        ARRAKIS_AREAS.filter((a) => {
          const st = nextSession.board.areas[a.id];
          return (
            getEffectiveAreaTerrain(a, nextSession.board) === 'MOUNTAIN' &&
            st !== undefined &&
            isAreaFreeForHarkonnen(a, st, nextSession.destroyedSietches)
          );
        }),
        nextSession,
        targetAreaId,
      )[0];
      if (freeMountain) {
        const r = addHarkonnenPieces(
          nextSession.board,
          freeMountain.id,
          { eliteUnits: 2, genericLeaders: 1 },
          sl,
        );
        nextSession = { ...nextSession, board: r.board };
        applied.push(
          `+${r.unitsAdded} Elite Unit(s) + 1 Bashar em ${freeMountain.name} (Montanha livre).`,
        );
      }
      break;
    }

    case 'sardaukar_disguised': {
      const eliteAreas = sortByClosestToTarget(
        ARRAKIS_AREAS.filter(
          (a) => (nextSession.board.areas[a.id]?.harkonnenLegion?.eliteUnits ?? 0) > 0,
        ),
        nextSession,
        targetAreaId,
      );
      let remaining = 2;
      const nextAreas = { ...nextSession.board.areas };
      for (const area of eliteAreas) {
        if (remaining <= 0) break;
        const st = nextAreas[area.id]!;
        const leg = st.harkonnenLegion!;
        const swap = Math.min(remaining, leg.eliteUnits);
        nextAreas[area.id] = {
          ...st,
          harkonnenLegion: {
            ...leg,
            eliteUnits: leg.eliteUnits - swap,
            specialEliteUnits: leg.specialEliteUnits + swap,
          },
        };
        remaining -= swap;
        applied.push(
          `${swap} Elite(s) promovida(s) a Sardaukar em ${area.name}.`,
        );
      }
      nextSession = {
        ...nextSession,
        board: { ...nextSession.board, areas: nextAreas },
      };
      const mv = moveUpToNHarkonnenLegions(
        nextSession.board,
        targetAreaId,
        nextSession.destroyedSietches,
        sl,
        2,
        { requireSardaukar: true },
      );
      if (mv.steps.length > 0) {
        nextSession = { ...nextSession, board: mv.board };
        applied.push(...mv.steps);
      }
      break;
    }

    case 'troop_carriers': {
      const settlementsWithTroops = liveSettlements
        .filter((s) => hasAnyHarkonnenForces(nextSession.board.areas[s.id]))
        .sort((a, b) => {
          const pA = calculateCombatPower(
            nextSession.board.areas[a.id]!.harkonnenLegion!,
          ).tieBreakerPower;
          const pB = calculateCombatPower(
            nextSession.board.areas[b.id]!.harkonnenLegion!,
          ).tieBreakerPower;
          return pB - pA;
        });
      const forwardLegions = sortByClosestToTarget(
        ARRAKIS_AREAS.filter((a) => {
          const st = nextSession.board.areas[a.id];
          return (
            hasAnyHarkonnenForces(st) &&
            countLegionUnits(st!.harkonnenLegion) < sl
          );
        }),
        nextSession,
        targetAreaId,
      );
      let transferred = false;
      for (const dest of forwardLegions) {
        const origin = settlementsWithTroops.find((s) => s.id !== dest.id);
        if (!origin) continue;
        const mv = executeSingleLegionMove(
          nextSession.board,
          origin.id,
          dest.id,
          sl,
          null,
        );
        if (mv.moved) {
          nextSession = { ...nextSession, board: mv.board };
          applied.push(`Troop Carriers: ${mv.stepText}`);
          transferred = true;
          break;
        }
      }
      if (!transferred) {
        manual.push(
          'Nenhuma legião Harkonnen com espaço disponível para receber transporte de Settlement.',
        );
      }
      break;
    }

    case 'sardaukar_pogrom': {
      const mv = moveUpToNHarkonnenLegions(
        nextSession.board,
        targetAreaId,
        nextSession.destroyedSietches,
        sl,
        3,
        { requireSardaukar: true },
      );
      if (mv.steps.length > 0) {
        nextSession = { ...nextSession, board: mv.board };
        applied.push(...mv.steps);
      }
      break;
    }

    case 'sardaukars_manner': {
      const sardAreas = ARRAKIS_AREAS.filter(
        (a) =>
          (nextSession.board.areas[a.id]?.harkonnenLegion?.specialEliteUnits ??
            0) > 0,
      );
      let bestAttack: {
        origin: MapAreaSpec;
        targetAreaId: string;
        targetName: string;
        isSietch: boolean;
        cpDiff: number;
      } | null = null;
      for (const area of sardAreas) {
        const atk = findBestAdjacentAttackFrom(
          nextSession.board,
          area.id,
          nextSession.destroyedSietches,
        );
        if (
          atk &&
          (!bestAttack ||
            (atk.isSietch && !bestAttack.isSietch) ||
            atk.cpDiff > bestAttack.cpDiff)
        ) {
          bestAttack = { origin: area, ...atk };
        }
      }
      if (bestAttack) {
        combatTrigger = {
          attackerAreaId: bestAttack.origin.id,
          attackerAreaName: bestAttack.origin.name,
          defenderAreaId: bestAttack.targetAreaId,
          defenderAreaName: bestAttack.targetName,
          isSurpriseAttack: true,
          labelPt: `Surprise Attack (+1 R1): ${bestAttack.origin.name} → ${bestAttack.targetName}`,
        };
        applied.push(
          `Legião com Sardaukar em ${bestAttack.origin.name} declara Surprise Attack (+1 R1) contra ${bestAttack.targetName}.`,
        );
        manual.push(
          `Resolva o Surprise Attack (+1 dado R1) contra ${bestAttack.targetName} clicando em Abrir Combate!`,
        );
      } else {
        const mv = moveUpToNHarkonnenLegions(
          nextSession.board,
          targetAreaId,
          nextSession.destroyedSietches,
          sl,
          1,
          { requireSardaukar: true },
        );
        if (mv.steps.length > 0) {
          nextSession = { ...nextSession, board: mv.board };
          applied.push(...mv.steps);
        }
      }
      break;
    }

    case 'killers_without_mercy': {
      const sardAreas = ARRAKIS_AREAS.filter(
        (a) =>
          (nextSession.board.areas[a.id]?.harkonnenLegion?.specialEliteUnits ??
            0) > 0,
      );
      let bestAttack: {
        origin: MapAreaSpec;
        targetAreaId: string;
        targetName: string;
        isSietch: boolean;
        cpDiff: number;
      } | null = null;
      for (const area of sardAreas) {
        const atk = findBestAdjacentAttackFrom(
          nextSession.board,
          area.id,
          nextSession.destroyedSietches,
        );
        if (
          atk &&
          (!bestAttack ||
            (atk.isSietch && !bestAttack.isSietch) ||
            atk.cpDiff > bestAttack.cpDiff)
        ) {
          bestAttack = { origin: area, ...atk };
        }
      }
      if (bestAttack) {
        combatTrigger = {
          attackerAreaId: bestAttack.origin.id,
          attackerAreaName: bestAttack.origin.name,
          defenderAreaId: bestAttack.targetAreaId,
          defenderAreaName: bestAttack.targetName,
          isSurpriseAttack: false,
          noSietchContinueHit: true,
          labelPt: `Ataque Implacável: ${bestAttack.origin.name} → ${bestAttack.targetName}`,
        };
        applied.push(
          `Legião com Sardaukar em ${bestAttack.origin.name} ataca ${bestAttack.targetName} (sem tomar 1 Hit para continuar contra Sietch).`,
        );
        manual.push(
          `Resolva o combate ${bestAttack.origin.name} → ${bestAttack.targetName} clicando em Abrir Combate!`,
        );
      }
      break;
    }

    case 'i_decide_what_best_serves_his_majesty': {
      const sardLeg = pickBestHarkonnenLegionArea(nextSession, targetAreaId, true);
      if (sardLeg) {
        const r = addHarkonnenPieces(
          nextSession.board,
          sardLeg.id,
          { namedLeaders: 1 },
          sl,
        );
        nextSession = { ...nextSession, board: r.board };
        applied.push(
          `Captain Aramsham posicionado na Legião com Sardaukar em ${sardLeg.name}.`,
        );
        const atk = findBestAdjacentAttackFrom(
          nextSession.board,
          sardLeg.id,
          nextSession.destroyedSietches,
        );
        if (atk) {
          combatTrigger = {
            attackerAreaId: sardLeg.id,
            attackerAreaName: sardLeg.name,
            defenderAreaId: atk.targetAreaId,
            defenderAreaName: atk.targetName,
            isSurpriseAttack: true,
            labelPt: `Surprise Attack (+1 R1): ${sardLeg.name} → ${atk.targetName}`,
          };
          manual.push(
            `Surprise Attack (+1 dado R1) de ${sardLeg.name} contra ${atk.targetName} — clique em Abrir Combate!`,
          );
        } else {
          const mv = moveUpToNHarkonnenLegions(
            nextSession.board,
            targetAreaId,
            nextSession.destroyedSietches,
            sl,
            1,
            { fixedOriginId: sardLeg.id },
          );
          if (mv.steps.length > 0) {
            nextSession = { ...nextSession, board: mv.board };
            applied.push(...mv.steps);
          }
        }
      }
      break;
    }

    case 'seek_out_the_mahdi': {
      const mv = moveUpToNHarkonnenLegions(
        nextSession.board,
        targetAreaId,
        nextSession.destroyedSietches,
        sl,
        1,
      );
      if (mv.steps.length > 0) {
        nextSession = { ...nextSession, board: mv.board };
        applied.push(...mv.steps);
      }
      manual.push(
        "Restrição Atreides (próximo turno): você NÃO pode posicionar/deploy Paul nem mover/atacar com uma Legião contendo Paul (ou Paul-Muad'Dib)!",
      );
      break;
    }

    case 'explosive_artillery': {
      const mv = moveUpToNHarkonnenLegions(
        nextSession.board,
        targetAreaId,
        nextSession.destroyedSietches,
        sl,
        1,
        { preferAdjacentToAtreides: true },
      );
      if (mv.steps.length > 0) {
        nextSession = { ...nextSession, board: mv.board };
        applied.push(...mv.steps);
      }
      const adjAtreides = ARRAKIS_AREAS.filter((area) => {
        const st = nextSession.board.areas[area.id];
        if (!hasAnyAtreidesForces(st)) return false;
        return getEffectiveAreaNeighbors(area.id, nextSession.board).some((nId) =>
          hasAnyHarkonnenForces(nextSession.board.areas[nId]),
        );
      }).sort(
        (a, b) =>
          calculateCombatPower(nextSession.board.areas[b.id]!.atreidesLegion!)
            .tieBreakerPower -
          calculateCombatPower(nextSession.board.areas[a.id]!.atreidesLegion!)
            .tieBreakerPower,
      );
      const artTarget = adjAtreides[0];
      if (artTarget) {
        manual.push(
          `Ataque Especial de Artilharia contra sua Legião em ${artTarget.name}: role 4 Combat Dice (Espada e Especial = 1 Hit cada, sem contra-ataque)!`,
        );
      } else {
        manual.push(
          'Nenhuma Legião Atreides adjacente a Harkonnen para o disparo de Artilharia.',
        );
      }
      break;
    }

    case 'shigawire': {
      const mv = moveUpToNHarkonnenLegions(
        nextSession.board,
        targetAreaId,
        nextSession.destroyedSietches,
        sl,
        1,
        { requireSardaukar: true, preferAdjacentToAtreidesNamedLeader: true },
      );
      if (mv.steps.length > 0) {
        nextSession = { ...nextSession, board: mv.board };
        applied.push(...mv.steps);
      }
      const originAfterMove = mv.lastDestinationId;
      if (originAfterMove) {
        const victimAreaId = getEffectiveAreaNeighbors(
          originAfterMove,
          nextSession.board,
        ).find(
          (nId) =>
            (nextSession.board.areas[nId]?.atreidesLegion?.namedLeaders ?? 0) > 0,
        );
        if (victimAreaId) {
          const vState = nextSession.board.areas[victimAreaId]!;
          const vLeg = vState.atreidesLegion!;
          nextSession = {
            ...nextSession,
            board: {
              ...nextSession.board,
              areas: {
                ...nextSession.board.areas,
                [victimAreaId]: {
                  ...vState,
                  atreidesLegion: {
                    ...vLeg,
                    namedLeaders: Math.max(0, vLeg.namedLeaders - 1),
                  },
                },
              },
            },
          };
          const vName = ARRAKIS_AREA_BY_ID[victimAreaId]?.name ?? victimAreaId;
          applied.push(
            `Shigawire: 1 Named Leader Atreides em ${vName} removido do mapa → Regeneration Tank!`,
          );
          manual.push(
            `Coloque seu Named Leader que estava em ${vName} no Regeneration Tank Atreides (prioridade: Paul → Jessica → maior Combat Strip).`,
          );
        }
      }
      break;
    }

    case 'hunter_seeker': {
      const harkSectors = new Set(
        ARRAKIS_AREAS.filter((a) =>
          hasAnyHarkonnenForces(nextSession.board.areas[a.id]),
        ).flatMap((a) =>
          a.isAllCentral
            ? ['CENTRAL_NW', 'CENTRAL_NE', 'CENTRAL_SE', 'CENTRAL_SW']
            : [a.sector],
        ),
      );
      const victimArea = ARRAKIS_AREAS.find((a) => {
        const st = nextSession.board.areas[a.id];
        if ((st?.atreidesLegion?.namedLeaders ?? 0) <= 0) return false;
        const areaSectors = a.isAllCentral
          ? ['CENTRAL_NW', 'CENTRAL_NE', 'CENTRAL_SE', 'CENTRAL_SW']
          : [a.sector];
        return areaSectors.some((sec) => harkSectors.has(sec));
      });
      if (victimArea) {
        const vState = nextSession.board.areas[victimArea.id]!;
        const vLeg = vState.atreidesLegion!;
        nextSession = {
          ...nextSession,
          board: {
            ...nextSession.board,
            areas: {
              ...nextSession.board.areas,
              [victimArea.id]: {
                ...vState,
                atreidesLegion: {
                  ...vLeg,
                  namedLeaders: Math.max(0, vLeg.namedLeaders - 1),
                },
              },
            },
          },
        };
        applied.push(
          `Hunter-Seeker: 1 Named Leader Atreides em ${victimArea.name} removido do mapa → Regeneration Tank!`,
        );
        manual.push(
          `Envie o Named Leader Atreides de ${victimArea.name} para o Regeneration Tank na mesa.`,
        );
      }
      break;
    }

    case 'hope_clouds_observation': {
      const revealed = nextSession.atreides.revealedPrescience;
      if (revealed.length > 0) {
        const ranked = [...revealed].sort((a, b) => {
          const sa = getPrescienceCardSpec(a).advance;
          const sb = getPrescienceCardSpec(b).advance;
          const sumA = sa.kwisatzHaderach + sa.sandDwellers + sa.jihad;
          const sumB = sb.kwisatzHaderach + sb.sandDwellers + sb.jihad;
          return sumB - sumA;
        });
        const pickedId = ranked[0]!;
        const pickedSpec = getPrescienceCardSpec(pickedId);
        nextSession = {
          ...nextSession,
          atreides: removeRevealedPrescienceCard(nextSession.atreides, pickedId),
        };
        applied.push(
          `Carta de Prescience "${pickedSpec.titleEn}" removida da linha revelada e embaralhada de volta no deck!`,
        );
      }
      break;
    }

    case 'reports_of_traitors': {
      manual.push(
        'Jogador Atreides: se você tiver 1 Action Die ainda não usado com face House, descarte-o neste round! Caso NÃO tenha nenhum dado House sobrando, clique em "Sem Efeito → Reinforcements".',
      );
      break;
    }

    default: {
      manual.push(...card.soloStepsPt);
      break;
    }
  }

  const logSummary =
    applied.length > 0
      ? `Carta Bot "${card.nameEn}" aplicada: ${applied.join(' ')}`
      : `Carta Bot "${card.nameEn}" registrada (resolução manual na mesa).`;

  nextSession = appendMatchLog(nextSession, 'BOT_CARD', logSummary);

  return {
    cardId: card.id,
    canAutoApply: applied.length > 0,
    summaryPt:
      applied.length > 0
        ? applied.join(' ')
        : manual[0] ?? 'Carta sem efeito aplicável no mapa atual — pode enviar ao Reinforcements Deck.',
    appliedStepsPt: applied,
    manualFollowUpPt: manual,
    ...(combatTrigger ? { combatTrigger } : {}),
    proposedSession: nextSession,
  };
}
