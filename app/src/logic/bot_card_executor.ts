import {
  EMPTY_LEGION_COMPOSITION,
  type BoardState,
  type MapAreaSpec,
} from '../models/board';
import type {
  CardExecutionPreview,
  GameSession,
  LegionComposition,
} from '../models/game';
import {
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
  SIETCH_AREA_ID_BY_SIETCH,
  countLegionUnits,
  getEffectiveAreaTerrain,
  hasAnyHarkonnenForces,
  isAreaEmpty,
  isAreaFreeForHarkonnen,
  isDesertTerrain,
} from './arrakis_map';
import { getBotCardById } from './bot_cards_catalog';
import {
  planAirVehiclesPlacement,
  planHarvestersPlacement,
} from './bot_vehicles';
import { calculateCombatPower } from './combat_power';
import { getHarkonnenStackingLimit } from './imperium_bans';
import { appendMatchLog } from './match_log';
import { computeAreaDistance } from './pathfinding';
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
          `+${r.unitsAdded} unidade(s) (Elite/Regular) + 1 Leader em Arsunt.`,
        );
      }
      manual.push(
        'Em seguida, use Strategy no Mapa & Bot para mover ou atacar com a Legião de Arsunt.',
      );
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
      manual.push('Em seguida, mova 1 Legião Harkonnen (Critério A3 no Mapa & Bot).');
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
      }
      if (!rabbanRemoved) {
        manual.push(
          'Resolva imediatamente um Surprise Attack (+1 dado R1) com essa Legião se houver alvo adjacente.',
        );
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
        }
        manual.push(
          'Mova e faça um Surprise Attack (+1 dado R1) com a Legião contendo Emperor Shaddam IV.',
        );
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
      manual.push('Em seguida, mova 1 Legião Harkonnen (Critério A3 no Mapa & Bot).');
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
      manual.push('Em seguida, mova até 2 Legiões contendo Sardaukar (Critério A3).');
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
        ? `${applied.length} efeito(s) mecânico(s) pronto(s) para aplicar automaticamente.`
        : 'Carta de resolução tática na mesa — registra descarte e histórico.',
    appliedStepsPt: applied,
    manualFollowUpPt: manual,
    proposedSession: nextSession,
  };
}
