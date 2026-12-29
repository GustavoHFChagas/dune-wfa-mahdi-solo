import {
  EMPTY_LEGION_COMPOSITION,
  type BoardState,
  type BotAutonomousDecision,
  type DecisionArrow,
} from '../models/board';
import type {
  ActionDieFace,
  BotBrainId,
  BotBrainProfile,
  BrainPlan,
  GameSession,
  LegionComposition,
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
  isAreaFreeForHarkonnen,
} from './arrakis_map';
import {
  decideDeploymentAction,
  decideHouseAction,
  decideLeadershipOrStrategyAction,
} from './bot_actions';
import { calculateCombatPower } from './combat_power';
import { getHarkonnenStackingLimit } from './imperium_bans';
import {
  computeAreaDistance,
  findAvailableOrnithopterForArea,
  getAreasExactlyTwoStepsAway,
} from './pathfinding';
import { getNextMentatDeck } from './round_engine';

export const BOT_BRAIN_PROFILES: readonly BotBrainProfile[] = [
  {
    id: 'MAHDI',
    namePt: 'Mahdi Oficial',
    taglinePt: 'Regras oficiais do modo solo',
    descriptionPt:
      'Segue estritamente as árvores de decisão determinísticas do manual oficial Mahdi Solo Mode.',
    temperature: 0,
    threatWeight: 0,
    attackCaution: 0,
    useOrnithopter: true,
    planWeight: 0,
    planHorizon: 0,
    lookahead: false,
  },
  {
    id: 'RECRUIT',
    namePt: 'Recruit',
    taglinePt: 'Impulsivo & imprevisível',
    descriptionPt:
      'Oponente mais leve: não defende Settlements, não planeja a longo prazo e varia bastante entre jogadas.',
    temperature: 2.2,
    threatWeight: 0,
    attackCaution: 0,
    useOrnithopter: false,
    planWeight: 0,
    planHorizon: 0,
    lookahead: false,
  },
  {
    id: 'BASHAR',
    namePt: 'Bashar',
    taglinePt: 'Oponente equilibrado',
    descriptionPt:
      'Forma planos de 2 rounds, usa Ornithopters para assaltos e protege Settlements sob ameaça.',
    temperature: 0.8,
    threatWeight: 1.0,
    attackCaution: 1,
    useOrnithopter: true,
    planWeight: 1.0,
    planHorizon: 2,
    lookahead: false,
  },
  {
    id: 'BARON',
    namePt: 'Baron',
    taglinePt: 'Implacável & vigilante',
    descriptionPt:
      'Guarda ferozmente seus Settlements (peso defensivo alto), mantém planos de 3 rounds e raramente desperdiça ataques.',
    temperature: 0.3,
    threatWeight: 2.5,
    attackCaution: 1,
    useOrnithopter: true,
    planWeight: 1.2,
    planHorizon: 3,
    lookahead: false,
  },
  {
    id: 'MENTAT',
    namePt: 'Mentat',
    taglinePt: 'Calculista com lookahead',
    descriptionPt:
      'Avalia a melhor contra-ofensiva Atreides após cada lance (lookahead 1-ply), evita deixar tropas expostas e mantém planos de 4 rounds.',
    temperature: 0.15,
    threatWeight: 2.0,
    attackCaution: 1,
    useOrnithopter: true,
    planWeight: 1.5,
    planHorizon: 4,
    lookahead: true,
  },
];

export function getBotBrainProfile(id: BotBrainId): BotBrainProfile {
  return BOT_BRAIN_PROFILES.find((p) => p.id === id) ?? BOT_BRAIN_PROFILES[0]!;
}

function finePower(legion: LegionComposition | null | undefined): number {
  if (!legion) return 0;
  return calculateCombatPower(legion).tieBreakerPower;
}

function basePower(legion: LegionComposition | null | undefined): number {
  if (!legion) return 0;
  return calculateCombatPower(legion).basePower;
}

/**
 * Pressão Atreides visível sobre um Settlement Harkonnen (descontando sua guarnição).
 * Regra honesta: ignora guarnições paradas dentro de Sietches ativos.
 */
export function computeSettlementThreat(
  board: BoardState,
  settlementAreaId: string,
  destroyedSietches: readonly SietchId[],
): number {
  const spec = ARRAKIS_AREA_BY_ID[settlementAreaId];
  if (!spec) return 0;
  const state = board.areas[settlementAreaId];
  const garrison = finePower(state?.harkonnenLegion);

  let threat = 0;
  for (const neighborId of getEffectiveAreaNeighbors(settlementAreaId, board)) {
    const nSpec = ARRAKIS_AREA_BY_ID[neighborId];
    const nState = board.areas[neighborId];
    if (!nSpec || !nState || !hasAnyAtreidesForces(nState)) continue;
    const isLiveSietch =
      nSpec.sietchId !== undefined && !destroyedSietches.includes(nSpec.sietchId);
    if (isLiveSietch) continue;
    threat += finePower(nState.atreidesLegion);
  }
  return Math.max(0, threat - garrison);
}

/**
 * Lookahead 1-ply honesto (usado pelo Mentat): estima o pior contra-ataque Atreides
 * visível no tabuleiro resultante contra uma legião Harkonnen ou Settlement mal guarnecido.
 */
export function evaluateAtreidesReplyThreat(
  board: BoardState,
  destroyedSietches: readonly SietchId[],
): number {
  let worst = 0;

  for (const area of ARRAKIS_AREAS) {
    const state = board.areas[area.id];
    if (!hasAnyAtreidesForces(state)) continue;
    const atrPower = finePower(state?.atreidesLegion);

    for (const neighborId of getEffectiveAreaNeighbors(area.id, board)) {
      const nSpec = ARRAKIS_AREA_BY_ID[neighborId];
      const nState = board.areas[neighborId];
      if (!nSpec || !nState) continue;

      if (hasAnyHarkonnenForces(nState)) {
        const harkPower = finePower(nState.harkonnenLegion);
        if (atrPower > harkPower + 1) {
          worst = Math.max(worst, 0.8 * harkPower + 1);
        }
      }

      if (nSpec.settlement && !nState.settlementDestroyed) {
        const garrison = finePower(nState.harkonnenLegion);
        if (atrPower > garrison) {
          worst = Math.max(worst, 4 + 2 * nSpec.settlement.rank);
        }
      }
    }
  }

  // Ignora ameaças de Sietches já destruídos (parâmetro usado para futuras extensões)
  void destroyedSietches;
  return worst;
}

/**
 * Avalia o tabuleiro pela perspectiva Harkonnen (maior = melhor).
 * Honesto: não lê metas secretas nem ranks reais de Sietches não revelados (assume rank 2).
 */
export function evaluateBoardPosition(
  board: BoardState,
  destroyedSietches: readonly SietchId[],
  focusTargetAreaId: string | null,
  threatWeight: number,
): number {
  let score = 10 * destroyedSietches.length;

  let strongestAreaId: string | null = null;
  let strongestPower = -1;

  for (const area of ARRAKIS_AREAS) {
    const st = board.areas[area.id];
    if (!st) continue;
    if (hasAnyHarkonnenForces(st)) {
      const hp = finePower(st.harkonnenLegion);
      score += 1.5 * hp;
      if (hp > strongestPower) {
        strongestPower = hp;
        strongestAreaId = area.id;
      }
    }
    if (hasAnyAtreidesForces(st)) {
      score -= 1.2 * finePower(st.atreidesLegion);
    }
  }

  if (focusTargetAreaId) {
    if (strongestAreaId) {
      const dist = Math.min(
        12,
        computeAreaDistance(
          strongestAreaId,
          focusTargetAreaId,
          board,
          destroyedSietches,
          true,
        ),
      );
      score -= 0.9 * dist;
    }
    const targetSpec = ARRAKIS_AREA_BY_ID[focusTargetAreaId];
    if (targetSpec) {
      for (const nId of getEffectiveAreaNeighbors(focusTargetAreaId, board)) {
        const st = board.areas[nId];
        if (hasAnyHarkonnenForces(st)) {
          score += 0.6 * basePower(st?.harkonnenLegion);
        }
      }
    }
  }

  if (threatWeight > 0) {
    for (const area of ARRAKIS_AREAS) {
      const st = board.areas[area.id];
      if (!area.settlement || !st || st.settlementDestroyed) continue;
      score -=
        threatWeight *
        1.5 *
        computeSettlementThreat(board, area.id, destroyedSietches);
    }
  }

  return score;
}

function isPlanStillValid(
  plan: BrainPlan,
  profile: BotBrainProfile,
  session: Pick<GameSession, 'round' | 'board' | 'destroyedSietches'>,
): boolean {
  if (plan.brain !== profile.id) return false;
  if (session.round - plan.createdAtRound >= profile.planHorizon) return false;

  const spec = ARRAKIS_AREA_BY_ID[plan.targetAreaId];
  const st = session.board.areas[plan.targetAreaId];
  if (!spec || !st) return false;

  if (plan.kind === 'PUSH_SIETCH') {
    return (
      spec.sietchId !== undefined &&
      !session.destroyedSietches.includes(spec.sietchId)
    );
  }
  return (
    spec.settlement !== undefined &&
    !st.settlementDestroyed &&
    computeSettlementThreat(
      session.board,
      plan.targetAreaId,
      session.destroyedSietches,
    ) > 0
  );
}

/**
 * Mantém ou gera um plano persistente multi-round para cérebros planejadores (Bashar, Baron, Mentat).
 */
export function ensureBrainPlan(
  session: Pick<
    GameSession,
    | 'round'
    | 'board'
    | 'destroyedSietches'
    | 'targetSietchCard'
    | 'config'
    | 'brainPlan'
  >,
): BrainPlan | null {
  const brain = session.config.botBrain;
  if (brain === 'MAHDI') return null;
  const profile = getBotBrainProfile(brain);
  if (profile.planHorizon <= 0) return null;

  if (session.brainPlan && isPlanStillValid(session.brainPlan, profile, session)) {
    return session.brainPlan;
  }

  // Encontra a legião Harkonnen mais forte para medir proximidade
  let strongestId: string | null = null;
  let strongestP = -1;
  for (const area of ARRAKIS_AREAS) {
    const st = session.board.areas[area.id];
    if (!hasAnyHarkonnenForces(st)) continue;
    const p = finePower(st?.harkonnenLegion);
    if (p > strongestP) {
      strongestP = p;
      strongestId = area.id;
    }
  }

  const tsAreaId = session.targetSietchCard
    ? SIETCH_AREA_ID_BY_SIETCH[session.targetSietchCard.targetSietch]
    : null;

  let best: {
    readonly kind: 'PUSH_SIETCH' | 'DEFEND_SETTLEMENT';
    readonly targetAreaId: string;
    readonly value: number;
  } | null = null;

  const consider = (
    kind: 'PUSH_SIETCH' | 'DEFEND_SETTLEMENT',
    targetAreaId: string,
    value: number,
  ) => {
    if (!best || value > best.value) {
      best = { kind, targetAreaId, value };
    }
  };

  for (const area of ARRAKIS_AREAS) {
    if (
      area.sietchId &&
      !session.destroyedSietches.includes(area.sietchId)
    ) {
      const dist = strongestId
        ? Math.min(
            12,
            computeAreaDistance(
              strongestId,
              area.id,
              session.board,
              session.destroyedSietches,
              true,
            ),
          )
        : 12;
      // Honesto: assume rank estimado 2 + bônus se for o [TS] do round
      const value = 6 + (area.id === tsAreaId ? 4 : 0) - 0.55 * dist;
      consider('PUSH_SIETCH', area.id, value);
    }

    if (profile.threatWeight > 0 && area.settlement) {
      const st = session.board.areas[area.id];
      if (st && !st.settlementDestroyed) {
        const threat = computeSettlementThreat(
          session.board,
          area.id,
          session.destroyedSietches,
        );
        if (threat > 0) {
          consider(
            'DEFEND_SETTLEMENT',
            area.id,
            1.4 * profile.threatWeight * threat,
          );
        }
      }
    }
  }

  if (!best) return null;
  const chosen: {
    readonly kind: 'PUSH_SIETCH' | 'DEFEND_SETTLEMENT';
    readonly targetAreaId: string;
  } = best;
  return {
    brain,
    kind: chosen.kind,
    targetAreaId: chosen.targetAreaId,
    createdAtRound: session.round,
  };
}

function mergeWithLimit(
  dest: LegionComposition | null,
  incoming: LegionComposition,
  limit: number,
): {
  readonly mergedDest: LegionComposition;
  readonly leftoverOrigin: LegionComposition | null;
} {
  const base = dest ?? EMPTY_LEGION_COMPOSITION;
  const free = Math.max(0, limit - countLegionUnits(base));
  const moveS = Math.min(incoming.specialEliteUnits, free);
  let left = free - moveS;
  const moveE = Math.min(incoming.eliteUnits, left);
  left -= moveE;
  const moveR = Math.min(incoming.regularUnits, left);
  left -= moveR;
  const moveT = Math.min(incoming.deploymentTokens, left);

  const remS = incoming.specialEliteUnits - moveS;
  const remE = incoming.eliteUnits - moveE;
  const remR = incoming.regularUnits - moveR;
  const remT = incoming.deploymentTokens - moveT;

  return {
    mergedDest: {
      regularUnits: base.regularUnits + moveR,
      eliteUnits: base.eliteUnits + moveE,
      specialEliteUnits: base.specialEliteUnits + moveS,
      deploymentTokens: base.deploymentTokens + moveT,
      genericLeaders: base.genericLeaders + incoming.genericLeaders,
      namedLeaders: base.namedLeaders + incoming.namedLeaders,
    },
    leftoverOrigin:
      remS + remE + remR + remT > 0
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

function softmaxPick<T extends { readonly score: number }>(
  candidates: readonly T[],
  temperature: number,
  nextFloat: () => number,
): T {
  const sorted = [...candidates].sort((a, b) => b.score - a.score);
  if (temperature <= 0.01 || sorted.length === 1) {
    return sorted[0]!;
  }
  const maxScore = sorted[0]!.score;
  const weights = sorted.map((c) =>
    Math.exp((c.score - maxScore) / temperature),
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let target = Math.max(0, Math.min(0.999999, nextFloat())) * total;
  for (let i = 0; i < sorted.length; i += 1) {
    target -= weights[i]!;
    if (target <= 0) return sorted[i]!;
  }
  return sorted[0]!;
}

/**
 * Decide a ação autônoma do Bot para uma face de Action Die usando o Cérebro ativo
 * (`MAHDI` oficial ou um dos 4 cérebros humanos: `RECRUIT`, `BASHAR`, `BARON`, `MENTAT`).
 */
export function decideActionWithBrain(
  session: GameSession,
  face: ActionDieFace,
  nextFloat: () => number,
): {
  readonly decision: BotAutonomousDecision;
  readonly nextBrainPlan: BrainPlan | null;
} {
  const brain = session.config.botBrain;
  const tsId = session.targetSietchCard?.targetSietch ?? null;
  const hs = session.harvestingSectorCard?.harvestingSector ?? 'OUTER_NE';

  if (brain === 'MAHDI') {
    let decision: BotAutonomousDecision;
    switch (face) {
      case 'LEADERSHIP':
      case 'STRATEGY':
        decision = decideLeadershipOrStrategyAction(
          session.board,
          face,
          tsId,
          session.destroyedSietches,
          session.activeBans,
        );
        break;
      case 'DEPLOYMENT':
        decision = decideDeploymentAction(
          session.board,
          tsId,
          session.destroyedSietches,
          session.activeBans,
        );
        break;
      case 'HOUSE':
        decision = decideHouseAction(
          session.board,
          hs,
          tsId,
          session.destroyedSietches,
        );
        break;
      case 'MENTAT':
        decision = {
          kind: 'NO_ACTION',
          title: 'C · Mentat Action (Sacar 2 Planning Cards)',
          summary: `Saque e jogue 2 cartas começando pelo deck ${getNextMentatDeck(session.lastDiscardDeck) === 'HARKONNEN' ? 'House Harkonnen' : 'Corrino Ally'}.`,
          reasons: [
            'Use o Resolvedor de 36 Cartas na aba Turno Bot para ver o passo a passo de cada carta física.',
          ],
          highlightedAreaIds: [],
          highlightedAirZoneIds: [],
          arrows: [],
          proposedBoardState: session.board,
        };
        break;
    }
    return { decision, nextBrainPlan: null };
  }

  const profile = getBotBrainProfile(brain);
  const plan = ensureBrainPlan(session);
  const effectiveSL = getHarkonnenStackingLimit(session.activeBans);
  const planLabel = plan
    ? plan.kind === 'DEFEND_SETTLEMENT'
      ? `Defender ${ARRAKIS_AREA_BY_ID[plan.targetAreaId]?.name ?? plan.targetAreaId}`
      : `Pressionar ${ARRAKIS_AREA_BY_ID[plan.targetAreaId]?.name ?? plan.targetAreaId}`
    : 'Sem plano fixo';

  if (face === 'HOUSE') {
    const base = decideHouseAction(
      session.board,
      hs,
      tsId,
      session.destroyedSietches,
    );
    return {
      decision: {
        ...base,
        title: `[${profile.namePt}] ${base.title}`,
        reasons: [`Cérebro ativo: ${profile.namePt} (${planLabel}).`, ...base.reasons],
      },
      nextBrainPlan: plan,
    };
  }

  if (face === 'MENTAT') {
    return {
      decision: {
        kind: 'NO_ACTION',
        title: `[${profile.namePt}] C · Mentat Action`,
        summary: `Saque e jogue 2 cartas começando pelo deck ${getNextMentatDeck(session.lastDiscardDeck) === 'HARKONNEN' ? 'House Harkonnen' : 'Corrino Ally'}.`,
        reasons: [
          `Cérebro ativo: ${profile.namePt} · Plano atual: ${planLabel}.`,
          'Abra o Resolvedor de 36 Cartas na aba Turno Bot para aplicar a carta física.',
        ],
        highlightedAreaIds: [],
        highlightedAirZoneIds: [],
        arrows: [],
        proposedBoardState: session.board,
      },
      nextBrainPlan: plan,
    };
  }

  if (face === 'DEPLOYMENT') {
    // Escolhe Settlement equilibrando ameaça defensiva + proximidade ao plano ativo!
    const focusAreaId =
      plan?.targetAreaId ??
      (tsId ? SIETCH_AREA_ID_BY_SIETCH[tsId] : 'wind-gap');

    const settlements = ARRAKIS_AREAS.filter((area) => {
      if (!area.settlement) return false;
      const st = session.board.areas[area.id];
      return (
        st !== undefined &&
        !st.settlementDestroyed &&
        countLegionUnits(st.harkonnenLegion) < effectiveSL
      );
    });

    if (settlements.length === 0) {
      return {
        decision: decideDeploymentAction(
          session.board,
          tsId,
          session.destroyedSietches,
          session.activeBans,
        ),
        nextBrainPlan: plan,
      };
    }

    const scored = settlements.map((s) => {
      const threat = computeSettlementThreat(
        session.board,
        s.id,
        session.destroyedSietches,
      );
      const dist = computeAreaDistance(
        s.id,
        focusAreaId,
        session.board,
        session.destroyedSietches,
        false,
      );
      const planBonus =
        plan?.kind === 'DEFEND_SETTLEMENT' && plan.targetAreaId === s.id
          ? 6 * profile.planWeight
          : 0;
      const score =
        profile.threatWeight * 2.5 * threat + planBonus - 0.7 * dist + s.settlement!.rank * 0.5;
      return { settlement: s, score, threat };
    });

    const chosen = softmaxPick(scored, profile.temperature, nextFloat);
    const s = chosen.settlement;
    const prevState = session.board.areas[s.id]!;
    const prevLeg = prevState.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION;
    const free = Math.max(0, effectiveSL - countLegionUnits(prevLeg));
    const addUnits = Math.min(3, free);

    const proposedBoard: BoardState = {
      ...session.board,
      areas: {
        ...session.board.areas,
        [s.id]: {
          ...prevState,
          harkonnenLegion: {
            ...prevLeg,
            regularUnits: prevLeg.regularUnits + addUnits,
            namedLeaders: prevLeg.namedLeaders + 1,
          },
        },
      },
    };

    return {
      decision: {
        kind: 'DEPLOY',
        title: `[${profile.namePt}] B · Deployment em ${s.name}`,
        summary: `Posicionar ${addUnits} Regular Unit(s) + 1 Leader em ${s.name} (${countLegionUnits(prevLeg) + addUnits}/${effectiveSL} SL).`,
        reasons: [
          `Cérebro ${profile.namePt} · Plano: ${planLabel}.`,
          chosen.threat > 0
            ? `${s.name} está sob ameaça Atreides (nível ${chosen.threat.toFixed(1)}) — reforço defensivo priorizado.`
            : `${s.name} é a melhor base de projeção para o plano atual.`,
        ],
        highlightedAreaIds: [s.id],
        highlightedAirZoneIds: [],
        arrows: [],
        proposedBoardState: proposedBoard,
      },
      nextBrainPlan: plan,
    };
  }

  // === LEADERSHIP / STRATEGY: gera candidatos de ataque + movimento e pontua ===
  const requireLeader = face === 'LEADERSHIP';
  const focusAreaId =
    plan?.targetAreaId ??
    (tsId ? SIETCH_AREA_ID_BY_SIETCH[tsId] : 'wind-gap');

  const origins = ARRAKIS_AREAS.filter((area) => {
    const st = session.board.areas[area.id];
    if (!hasAnyHarkonnenForces(st)) return false;
    if (requireLeader && countLegionLeaders(st!.harkonnenLegion) === 0) {
      return false;
    }
    return true;
  });

  interface ScoredCandidate {
    readonly decision: BotAutonomousDecision;
    readonly score: number;
  }

  const candidates: ScoredCandidate[] = [];

  for (const origin of origins) {
    const originState = session.board.areas[origin.id]!;
    const movingLegion = originState.harkonnenLegion!;
    const myFine = finePower(movingLegion);

    // 1. Candidatos de ataque adjacente (Sietch ou Legião Atreides)
    for (const neighborId of getEffectiveAreaNeighbors(origin.id, session.board)) {
      const targetSpec = ARRAKIS_AREA_BY_ID[neighborId];
      const targetState = session.board.areas[neighborId];
      if (!targetSpec || !targetState) continue;
      const isLiveSietch =
        targetSpec.sietchId !== undefined &&
        !session.destroyedSietches.includes(targetSpec.sietchId);
      const hasEnemy = hasAnyAtreidesForces(targetState);
      if (!isLiveSietch && !hasEnemy) continue;

      const enemyFine = finePower(targetState.atreidesLegion);
      if (myFine <= enemyFine + profile.attackCaution) continue;

      const isPlanTarget = plan?.targetAreaId === neighborId;
      const score =
        (isLiveSietch ? 18 : 10) +
        (myFine - enemyFine) * 1.4 +
        (isPlanTarget ? 5 * profile.planWeight : 0);

      const arrow: DecisionArrow = {
        fromAreaId: origin.id,
        toAreaId: neighborId,
        label: isLiveSietch ? 'Atacar Sietch' : 'Atacar',
      };

      candidates.push({
        score,
        decision: {
          kind: isLiveSietch ? 'ATTACK_SIETCH' : 'ATTACK_LEGION',
          title: `[${profile.namePt}] ${isLiveSietch ? 'Atacar Sietch' : 'Atacar Legião'}: ${origin.name} → ${targetSpec.name}`,
          summary: `Legião em ${origin.name} (CP ${basePower(movingLegion)}) ataca ${targetSpec.name} (CP ${basePower(targetState.atreidesLegion)}).`,
          reasons: [
            `Cérebro ${profile.namePt} · Plano: ${planLabel}.`,
            `Margem de força favorável (${myFine} vs ${enemyFine}) com cautela ${profile.attackCaution}.`,
          ],
          highlightedAreaIds: [origin.id, neighborId],
          highlightedAirZoneIds: [],
          arrows: [arrow],
          proposedBoardState: session.board,
        },
      });
    }

    // 2. Candidatos de ataque a Sietch via Ornithopter (2 áreas) se habilitado no perfil
    if (profile.useOrnithopter) {
      const orniZone = findAvailableOrnithopterForArea(origin.id, session.board);
      if (orniZone) {
        for (const twoAwayId of getAreasExactlyTwoStepsAway(
          origin.id,
          session.board,
        )) {
          const targetSpec = ARRAKIS_AREA_BY_ID[twoAwayId];
          const targetState = session.board.areas[twoAwayId];
          if (!targetSpec || !targetState || !targetSpec.sietchId) continue;
          if (session.destroyedSietches.includes(targetSpec.sietchId)) continue;
          const enemyFine = finePower(targetState.atreidesLegion);
          if (myFine <= enemyFine + profile.attackCaution) continue;

          const score =
            16.5 +
            (myFine - enemyFine) * 1.3 +
            (plan?.targetAreaId === twoAwayId ? 5 * profile.planWeight : 0);

          candidates.push({
            score,
            decision: {
              kind: 'ATTACK_SIETCH',
              title: `[${profile.namePt}] Assalto Aéreo (Ornithopter): ${origin.name} → ${targetSpec.name}`,
              summary: `Usa Ornithopter (${orniZone}) para atacar o Sietch ${targetSpec.name}.`,
              reasons: [
                `Cérebro ${profile.namePt} · Plano: ${planLabel}.`,
                `Salto de 2 áreas via ${orniZone} sobre alvo com margem favorável.`,
              ],
              highlightedAreaIds: [origin.id, twoAwayId],
              highlightedAirZoneIds: [orniZone],
              arrows: [
                {
                  fromAreaId: origin.id,
                  toAreaId: twoAwayId,
                  usedOrnithopter: true,
                  label: 'Orni!',
                },
              ],
              proposedBoardState: session.board,
            },
          });
        }
      }
    }

    // 3. Candidatos de movimento (1 passo) avaliados por posição + plano + lookahead
    for (const destId of getEffectiveAreaNeighbors(origin.id, session.board)) {
      const destSpec = ARRAKIS_AREA_BY_ID[destId];
      const destState = session.board.areas[destId];
      if (!destSpec || !destState) continue;
      if (
        !isAreaFreeForHarkonnen(destSpec, destState, session.destroyedSietches)
      ) {
        continue;
      }

      const { mergedDest, leftoverOrigin } = mergeWithLimit(
        destState.harkonnenLegion,
        movingLegion,
        effectiveSL,
      );
      if (
        countLegionUnits(mergedDest) ===
        countLegionUnits(destState.harkonnenLegion)
      ) {
        continue;
      }

      const leftSettlement =
        origin.settlement !== undefined &&
        !originState.settlementDestroyed &&
        leftoverOrigin === null;

      const proposedBoard: BoardState = {
        ...session.board,
        areas: {
          ...session.board.areas,
          [origin.id]: {
            ...originState,
            harkonnenLegion: leftSettlement
              ? { ...EMPTY_LEGION_COMPOSITION, deploymentTokens: 2 }
              : leftoverOrigin,
          },
          [destId]: {
            ...destState,
            harkonnenLegion: mergedDest,
          },
        },
      };

      const posScore = evaluateBoardPosition(
        proposedBoard,
        session.destroyedSietches,
        focusAreaId,
        profile.threatWeight,
      );

      const distBefore = computeAreaDistance(
        origin.id,
        focusAreaId,
        session.board,
        session.destroyedSietches,
        true,
      );
      const distAfter = computeAreaDistance(
        destId,
        focusAreaId,
        proposedBoard,
        session.destroyedSietches,
        true,
      );
      const progressBonus = (distBefore - distAfter) * (1.8 + profile.planWeight);
      const replyPenalty = profile.lookahead
        ? evaluateAtreidesReplyThreat(proposedBoard, session.destroyedSietches)
        : 0;

      candidates.push({
        score: posScore + progressBonus - replyPenalty,
        decision: {
          kind: 'MOVE_LEGIONS',
          title: `[${profile.namePt}] Manobra: ${origin.name} → ${destSpec.name}`,
          summary: `Move legião de ${origin.name} para ${destSpec.name} (${planLabel}).`,
          reasons: [
            `Cérebro ${profile.namePt} · Plano: ${planLabel}.`,
            profile.lookahead
              ? `Lookahead 1-ply aplicado (ameaça de contra-ataque Atreides: ${replyPenalty.toFixed(1)}).`
              : `Avaliação posicional: ${posScore.toFixed(1)} (progresso rumo ao plano).`,
          ],
          highlightedAreaIds: [origin.id, destId],
          highlightedAirZoneIds: [],
          arrows: [{ fromAreaId: origin.id, toAreaId: destId, label: profile.namePt }],
          proposedBoardState: proposedBoard,
        },
      });
    }
  }

  if (candidates.length === 0) {
    return {
      decision: decideLeadershipOrStrategyAction(
        session.board,
        face,
        tsId,
        session.destroyedSietches,
        session.activeBans,
      ),
      nextBrainPlan: plan,
    };
  }

  const picked = softmaxPick(candidates, profile.temperature, nextFloat);
  return {
    decision: picked.decision,
    nextBrainPlan: plan,
  };
}
