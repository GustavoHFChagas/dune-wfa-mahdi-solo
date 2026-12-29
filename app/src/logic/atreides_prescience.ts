import type {
  AtreidesState,
  GameSession,
  PrescienceCardSpec,
  PrescienceEvaluation,
  PrescienceId,
  PrescienceTriple,
} from '../models/game';
import {
  ARRAKIS_AREAS,
  getEffectiveAreaTerrain,
  hasAnyAtreidesForces,
  hasAnyHarkonnenForces,
  isDesertTerrain,
} from './arrakis_map';

export const ATREIDES_BASE_ACTION_DICE = 4;
export const MAX_PRESCIENCE_ROW = 3;
export const MAX_PRESCIENCE_CLAIMS_PER_ROUND = 2;
export const MAX_PRESCIENCE_TRACK = 10;

export const PRESCIENCE_CARDS: readonly PrescienceCardSpec[] = [
  {
    id: 'fremen_call_mahdi',
    titleEn: "The Fremen Call Paul the 'Mahdi!'",
    phase: 'ROUND_END',
    kind: 'REVEAL',
    advance: { kwisatzHaderach: 1, sandDwellers: 0, jihad: 1 },
    textEn: 'Reveal a Sietch in the same Area as Paul.',
    summaryPt: 'Revele um Sietch oculto na mesma área onde Paul está.',
  },
  {
    id: 'paul_drinks_water',
    titleEn: 'Paul Drinks the Water of Life',
    phase: 'ACTION_RESOLUTION',
    kind: 'SPEND',
    advance: { kwisatzHaderach: 3, sandDwellers: 0, jihad: 0 },
    textEn:
      'If Paul is in a Sector not containing a Harkonnen Legion, spend 1 Action Die and place Paul in the Regeneration Tank.',
    summaryPt:
      'Com Paul em setor sem Legião Harkonnen, gaste 1 Action Die e envie Paul ao Regeneration Tank.',
  },
  {
    id: 'tahaddi_challenge',
    titleEn: 'The Tahaddi Challenge',
    phase: 'ACTION_RESOLUTION',
    kind: 'SPEND',
    advance: { kwisatzHaderach: 2, sandDwellers: 0, jihad: 1 },
    textEn:
      'Spend 1 Action Die and remove 1 Naib Leader from a Legion with a Named Leader in a Sector not containing a Harkonnen Legion.',
    summaryPt:
      'Gaste 1 Action Die e remova 1 Naib de uma Legião com Named Leader em setor sem Harkonnen.',
  },
  {
    id: 'stunted_worms',
    titleEn: 'Stunted Worms',
    phase: 'ROUND_END',
    kind: 'BOARD',
    advance: { kwisatzHaderach: 1, sandDwellers: 2, jihad: 0 },
    textEn: 'There are Atreides Legions in 2 Minor Erg Areas.',
    summaryPt: 'Tenha Legiões Atreides em pelo menos 2 áreas de Minor Erg.',
  },
  {
    id: 'ya_hya_chouhada',
    titleEn: 'Ya Hya Chouhada!',
    phase: 'ACTION_RESOLUTION',
    kind: 'EVENT',
    advance: { kwisatzHaderach: 0, sandDwellers: 0, jihad: 3 },
    textEn:
      'An Atreides Legion with a Named Leader attacks a Harkonnen Legion in a Settlement.',
    summaryPt:
      'Reivindique quando uma Legião Atreides com Named Leader atacar um Settlement Harkonnen.',
  },
  {
    id: 'mudir_sandride',
    titleEn: 'Mudir of the Sandride',
    phase: 'ACTION_RESOLUTION',
    kind: 'EVENT',
    advance: { kwisatzHaderach: 1, sandDwellers: 1, jihad: 0 },
    textEn:
      'An Atreides Legion with a Named Leader moves to an empty Desert Area by sandriding.',
    summaryPt:
      'Reivindique quando uma Legião Atreides com Named Leader fizer Sandriding para um Deserto vazio.',
  },
  {
    id: 'lisan_al_gaib',
    titleEn: 'The Lisan al-Gaib',
    phase: 'ROUND_END',
    kind: 'REVEAL',
    advance: { kwisatzHaderach: 1, sandDwellers: 1, jihad: 1 },
    textEn: 'Reveal 2 Deployment tokens in the same Area as Paul.',
    summaryPt: 'Revele 2 Deployment Tokens na mesma área onde Paul está.',
  },
  {
    id: 'jessica_trains_paul',
    titleEn: 'Jessica Trains Paul in the Bene Gesserit Ways',
    phase: 'ROUND_END',
    kind: 'BOARD',
    advance: { kwisatzHaderach: 2, sandDwellers: 0, jihad: 0 },
    textEn: 'Jessica and Paul are in the same Sietch.',
    summaryPt: 'Mantenha Jessica e Paul juntos no mesmo Sietch ativo.',
  },
  {
    id: 'young_men_razzia',
    titleEn: 'The Young Men Are Banding for a Razzia',
    phase: 'ACTION_RESOLUTION',
    kind: 'EVENT',
    advance: { kwisatzHaderach: 0, sandDwellers: 0, jihad: 2 },
    textEn: 'Atreides Legions destroy 2 Harvesters in the same turn.',
    summaryPt: 'Reivindique ao destruir 2 Harvesters no mesmo turno de ação.',
  },
  {
    id: 'hidden_wind_traps',
    titleEn: 'New Hidden Wind Traps',
    phase: 'ROUND_END',
    kind: 'BOARD',
    advance: { kwisatzHaderach: 0, sandDwellers: 1, jihad: 1 },
    textEn: 'There are Atreides Legions in 3 Mountain Areas.',
    summaryPt: 'Tenha Legiões Atreides em pelo menos 3 áreas de Montanha.',
  },
  {
    id: 'desert_war',
    titleEn: 'The Desert War',
    phase: 'ROUND_END',
    kind: 'BOARD',
    advance: { kwisatzHaderach: 0, sandDwellers: 1, jihad: 2 },
    textEn: 'There are Atreides Legions in 4 Desert Areas not containing a Sietch.',
    summaryPt: 'Tenha Legiões Atreides em pelo menos 4 áreas de Deserto sem Sietch.',
  },
  {
    id: 'families_flee',
    titleEn: 'Families Flee to the Palmaries of the South',
    phase: 'ACTION_RESOLUTION',
    kind: 'REMOVE',
    advance: { kwisatzHaderach: 0, sandDwellers: 1, jihad: 1 },
    textEn:
      'Remove 1 Deployment token from a Sietch in a Sector containing a Harkonnen Legion.',
    summaryPt:
      'Remova 1 Deployment Token de um Sietch no mesmo Setor que uma Legião Harkonnen.',
  },
  {
    id: 'dew_collectors',
    titleEn: 'Dew Collectors for the Planting',
    phase: 'ROUND_END',
    kind: 'BOARD',
    advance: { kwisatzHaderach: 0, sandDwellers: 2, jihad: 0 },
    textEn: 'There are Atreides Legions in 3 Plateau Areas.',
    summaryPt: 'Tenha Legiões Atreides em pelo menos 3 áreas de Platô.',
  },
  {
    id: 'bloody_swords',
    titleEn: 'Bloody Swords and Fanatic Legions',
    phase: 'ACTION_RESOLUTION',
    kind: 'EVENT',
    advance: { kwisatzHaderach: 1, sandDwellers: 0, jihad: 1 },
    textEn:
      'An Atreides Legion attacks a Harkonnen Legion not in a Settlement, causing at least 1 Hit.',
    summaryPt:
      'Reivindique ao atacar uma Legião Harkonnen fora de Settlement e causar pelo menos 1 Hit.',
  },
  {
    id: 'water_discipline',
    titleEn: 'The Water Discipline',
    phase: 'ROUND_END',
    kind: 'BOARD',
    advance: { kwisatzHaderach: 1, sandDwellers: 1, jihad: 0 },
    textEn: 'Paul and Jessica are in Deep Desert Areas not containing a Sietch.',
    summaryPt: 'Mantenha Paul e Jessica em áreas de Deep Desert sem Sietch.',
  },
  {
    id: 'new_sayyadina',
    titleEn: 'Our New Sayyadina',
    phase: 'ACTION_RESOLUTION',
    kind: 'SPEND',
    advance: { kwisatzHaderach: 0, sandDwellers: 3, jihad: 0 },
    textEn:
      'If Jessica is in a Sector not containing a Harkonnen Legion, spend 1 Action die and place Jessica in the Regeneration Tank.',
    summaryPt:
      'Com Jessica em setor sem Legião Harkonnen, gaste 1 Action Die e envie Jessica ao Regeneration Tank.',
  },
];

export function createInitialAtreidesState(): AtreidesState {
  return {
    prescience: { kwisatzHaderach: 0, sandDwellers: 0, jihad: 0 },
    secretObjective: { kwisatzHaderach: 0, sandDwellers: 0, jihad: 0 },
    revealedPrescience: [],
    claimedPrescienceThisRound: [],
    bgTokensHeld: 1,
    bgTokensReserve: 4,
    bgTokenSlotted: false,
    atreidesDiceUsed: 0,
    awardedBgMilestones: [],
    eyesOfIbadActive: false,
  };
}

export function getMaxPrescienceRow(atreides: AtreidesState): number {
  return atreides.eyesOfIbadActive ? MAX_PRESCIENCE_ROW + 1 : MAX_PRESCIENCE_ROW;
}

export function toggleEyesOfIbad(atreides: AtreidesState): AtreidesState {
  return {
    ...atreides,
    eyesOfIbadActive: !atreides.eyesOfIbadActive,
  };
}

export function advanceAllPrescienceMarkers(
  atreides: AtreidesState,
  delta: number,
): AtreidesState {
  if (delta === 0) return atreides;
  return {
    ...atreides,
    prescience: {
      kwisatzHaderach: clampPrescienceStep(atreides.prescience.kwisatzHaderach + delta),
      sandDwellers: clampPrescienceStep(atreides.prescience.sandDwellers + delta),
      jihad: clampPrescienceStep(atreides.prescience.jihad + delta),
    },
  };
}

export function getPrescienceCardSpec(id: PrescienceId): PrescienceCardSpec {
  return PRESCIENCE_CARDS.find((c) => c.id === id) ?? PRESCIENCE_CARDS[0]!;
}

export function clampPrescienceStep(val: number): number {
  return Math.max(0, Math.min(MAX_PRESCIENCE_TRACK, Math.floor(val)));
}

export function getAtreidesDicePool(atreides: AtreidesState): number {
  return ATREIDES_BASE_ACTION_DICE + (atreides.bgTokenSlotted ? 1 : 0);
}

export function getAtreidesRemainingDice(atreides: AtreidesState): number {
  return Math.max(0, getAtreidesDicePool(atreides) - atreides.atreidesDiceUsed);
}

/**
 * Regra oficial Desert Power: disponível quando Atreides tem MENOS Action Dice
 * não usados do que Harkonnen.
 */
export function canUseDesertPower(
  atreides: AtreidesState,
  harkonnenRemainingDice: number,
): boolean {
  return getAtreidesRemainingDice(atreides) < harkonnenRemainingDice;
}

/**
 * Concede automaticamente 1 Bene Gesserit Token da reserva ao atingir os marcos
 * de Supremacy 4 e 7 (Manual p. 10 / p. 33).
 */
export function applyAtreidesSupremacyMilestones(
  atreides: AtreidesState,
  supremacy: number,
): AtreidesState {
  let next = atreides;
  for (const milestone of [4, 7] as const) {
    if (
      supremacy >= milestone &&
      !next.awardedBgMilestones.includes(milestone) &&
      next.bgTokensReserve > 0
    ) {
      next = {
        ...next,
        bgTokensHeld: next.bgTokensHeld + 1,
        bgTokensReserve: next.bgTokensReserve - 1,
        awardedBgMilestones: [...next.awardedBgMilestones, milestone],
      };
    }
  }
  return next;
}

export function slotAtreidesBgToken(atreides: AtreidesState): AtreidesState {
  if (atreides.bgTokenSlotted || atreides.bgTokensHeld <= 0) {
    return atreides;
  }
  return {
    ...atreides,
    bgTokensHeld: atreides.bgTokensHeld - 1,
    bgTokenSlotted: true,
  };
}

export function adjustAtreidesDiceUsed(
  atreides: AtreidesState,
  delta: number,
): AtreidesState {
  const pool = getAtreidesDicePool(atreides);
  const nextUsed = Math.max(0, Math.min(pool, atreides.atreidesDiceUsed + delta));
  return { ...atreides, atreidesDiceUsed: nextUsed };
}

export function adjustPrescienceMarker(
  atreides: AtreidesState,
  key: keyof PrescienceTriple,
  delta: number,
): AtreidesState {
  return {
    ...atreides,
    prescience: {
      ...atreides.prescience,
      [key]: clampPrescienceStep(atreides.prescience[key] + delta),
    },
  };
}

export function setSecretObjectiveGoal(
  atreides: AtreidesState,
  key: keyof PrescienceTriple,
  goal: number,
): AtreidesState {
  return {
    ...atreides,
    secretObjective: {
      ...atreides.secretObjective,
      [key]: clampPrescienceStep(goal),
    },
  };
}

/**
 * Anuncia vitória Atreides quando pelo menos 1 meta do Objetivo Secreto foi preenchida
 * e todas as 3 metas são atingidas pelos marcadores de Prescience.
 */
export function hasAtreidesSecretObjectiveVictory(
  atreides: AtreidesState,
): boolean {
  const g = atreides.secretObjective;
  const anyGoalSet = g.kwisatzHaderach > 0 || g.sandDwellers > 0 || g.jihad > 0;
  if (!anyGoalSet) return false;
  return (
    atreides.prescience.kwisatzHaderach >= g.kwisatzHaderach &&
    atreides.prescience.sandDwellers >= g.sandDwellers &&
    atreides.prescience.jihad >= g.jihad
  );
}

export function addRevealedPrescienceCard(
  atreides: AtreidesState,
  cardId: PrescienceId,
): AtreidesState {
  const maxRow = getMaxPrescienceRow(atreides);
  if (
    atreides.revealedPrescience.includes(cardId) ||
    atreides.revealedPrescience.length >= maxRow
  ) {
    return atreides;
  }
  return {
    ...atreides,
    revealedPrescience: [...atreides.revealedPrescience, cardId],
  };
}

export function removeRevealedPrescienceCard(
  atreides: AtreidesState,
  cardId: PrescienceId,
): AtreidesState {
  return {
    ...atreides,
    revealedPrescience: atreides.revealedPrescience.filter((id) => id !== cardId),
  };
}

export function claimPrescienceCard(
  atreides: AtreidesState,
  cardId: PrescienceId,
): AtreidesState {
  if (atreides.claimedPrescienceThisRound.length >= MAX_PRESCIENCE_CLAIMS_PER_ROUND) {
    return atreides;
  }
  if (atreides.claimedPrescienceThisRound.includes(cardId)) {
    return atreides;
  }
  const spec = getPrescienceCardSpec(cardId);
  return {
    ...atreides,
    prescience: {
      kwisatzHaderach: clampPrescienceStep(
        atreides.prescience.kwisatzHaderach + spec.advance.kwisatzHaderach,
      ),
      sandDwellers: clampPrescienceStep(
        atreides.prescience.sandDwellers + spec.advance.sandDwellers,
      ),
      jihad: clampPrescienceStep(
        atreides.prescience.jihad + spec.advance.jihad,
      ),
    },
    revealedPrescience: atreides.revealedPrescience.filter((id) => id !== cardId),
    claimedPrescienceThisRound: [...atreides.claimedPrescienceThisRound, cardId],
  };
}

/**
 * Fim do Round (Lado Atreides):
 * - Devolve o token BG alocado se nem todos os dados Atreides foram gastos
 * - Zera dados usados e reivindicações do round
 */
export function resolveRoundEndAtreides(atreides: AtreidesState): AtreidesState {
  const pool = getAtreidesDicePool(atreides);
  const bgUnused = atreides.bgTokenSlotted && atreides.atreidesDiceUsed < pool;
  return {
    ...atreides,
    bgTokensHeld: bgUnused ? atreides.bgTokensHeld + 1 : atreides.bgTokensHeld,
    bgTokenSlotted: false,
    atreidesDiceUsed: 0,
    claimedPrescienceThisRound: [],
  };
}

/**
 * Avalia AO VIVO no mapa de 101 áreas se os requisitos da carta de Prescience
 * estão sendo atendidos pelo posicionamento atual das Legiões Atreides.
 */
export function evaluatePrescienceRequirement(
  cardId: PrescienceId,
  session: Pick<GameSession, 'board' | 'destroyedSietches' | 'atreides'>,
): PrescienceEvaluation {
  if (
    session.atreides.claimedPrescienceThisRound.length >=
    MAX_PRESCIENCE_CLAIMS_PER_ROUND
  ) {
    return {
      status: 'LIMIT_REACHED',
      reasonPt: 'Limite atingido: máximo de 2 cartas de Prescience reivindicadas por round.',
      matchingAreaIds: [],
    };
  }

  const atreidesAreas = ARRAKIS_AREAS.filter((area) =>
    hasAnyAtreidesForces(session.board.areas[area.id]),
  );
  const harkonnenSectors = new Set(
    ARRAKIS_AREAS.filter((area) =>
      hasAnyHarkonnenForces(session.board.areas[area.id]),
    ).map((a) => a.sector),
  );
  const isLiveSietch = (areaId: string) => {
    const spec = ARRAKIS_AREAS.find((a) => a.id === areaId);
    return (
      spec?.sietchId !== undefined &&
      !session.destroyedSietches.includes(spec.sietchId)
    );
  };

  const formatCount = (
    needed: number,
    matches: typeof atreidesAreas,
    terrainLabel: string,
  ): PrescienceEvaluation => {
    const ids = matches.map((m) => m.id);
    if (matches.length >= needed) {
      return {
        status: 'MET',
        reasonPt: `Requisito atendido no mapa: ${matches.length}/${needed} ${terrainLabel} (${matches.map((m) => m.name).join(', ')}).`,
        matchingAreaIds: ids,
      };
    }
    return {
      status: 'UNMET',
      reasonPt: `No mapa: ${matches.length}/${needed} ${terrainLabel}.`,
      matchingAreaIds: ids,
    };
  };

  switch (cardId) {
    case 'stunted_worms':
      return formatCount(
        2,
        atreidesAreas.filter((a) => a.terrain === 'MINOR_ERG'),
        'áreas de Minor Erg',
      );
    case 'hidden_wind_traps':
      return formatCount(
        3,
        atreidesAreas.filter(
          (a) => getEffectiveAreaTerrain(a, session.board) === 'MOUNTAIN',
        ),
        'áreas de Montanha',
      );
    case 'dew_collectors':
      return formatCount(
        3,
        atreidesAreas.filter((a) => a.terrain === 'PLATEAU'),
        'áreas de Platô',
      );
    case 'desert_war':
      return formatCount(
        4,
        atreidesAreas.filter(
          (a) =>
            isDesertTerrain(getEffectiveAreaTerrain(a, session.board)) &&
            !isLiveSietch(a.id),
        ),
        'áreas de Deserto sem Sietch',
      );
    case 'families_flee': {
      const eligible = atreidesAreas.filter((a) => {
        const st = session.board.areas[a.id];
        return (
          isLiveSietch(a.id) &&
          (st?.atreidesLegion?.deploymentTokens ?? 0) > 0 &&
          harkonnenSectors.has(a.sector)
        );
      });
      return eligible.length > 0
        ? {
            status: 'MET',
            reasonPt: `Sietch com Deployment Token em setor com Harkonnen: ${eligible.map((e) => e.name).join(', ')}.`,
            matchingAreaIds: eligible.map((e) => e.id),
          }
        : {
            status: 'UNMET',
            reasonPt:
              'Nenhum Sietch com Deployment Token Atreides está em setor contendo Legião Harkonnen.',
            matchingAreaIds: [],
          };
    }
    case 'tahaddi_challenge': {
      const eligible = atreidesAreas.filter((a) => {
        const leg = session.board.areas[a.id]?.atreidesLegion;
        return (
          leg !== null &&
          leg !== undefined &&
          leg.namedLeaders > 0 &&
          leg.genericLeaders > 0 &&
          !harkonnenSectors.has(a.sector)
        );
      });
      return eligible.length > 0
        ? {
            status: 'MET',
            reasonPt: `Legião com Named Leader + Naib em setor seguro: ${eligible.map((e) => e.name).join(', ')}.`,
            matchingAreaIds: eligible.map((e) => e.id),
          }
        : {
            status: 'UNMET',
            reasonPt:
              'Precisa de Named Leader + Naib juntos em setor sem Legião Harkonnen.',
            matchingAreaIds: [],
          };
    }
    case 'jessica_trains_paul': {
      const eligible = atreidesAreas.filter((a) => {
        const leg = session.board.areas[a.id]?.atreidesLegion;
        return isLiveSietch(a.id) && (leg?.namedLeaders ?? 0) >= 2;
      });
      return eligible.length > 0
        ? {
            status: 'MET',
            reasonPt: `2+ Named Leaders no mesmo Sietch (${eligible.map((e) => e.name).join(', ')}) — confirme Paul e Jessica.`,
            matchingAreaIds: eligible.map((e) => e.id),
          }
        : {
            status: 'UNMET',
            reasonPt:
              'Coloque Paul e Jessica (2 Named Leaders) juntos no mesmo Sietch.',
            matchingAreaIds: [],
          };
    }
    case 'water_discipline': {
      const deepWithNamed = atreidesAreas.filter((a) => {
        const leg = session.board.areas[a.id]?.atreidesLegion;
        return (
          a.terrain === 'DEEP_DESERT' &&
          !isLiveSietch(a.id) &&
          (leg?.namedLeaders ?? 0) > 0
        );
      });
      const totalNamedInDeep = deepWithNamed.reduce(
        (sum, a) => sum + (session.board.areas[a.id]?.atreidesLegion?.namedLeaders ?? 0),
        0,
      );
      return totalNamedInDeep >= 2
        ? {
            status: 'MET',
            reasonPt: `2+ Named Leaders em Deep Desert sem Sietch (${deepWithNamed.map((e) => e.name).join(', ')}) — confirme Paul e Jessica.`,
            matchingAreaIds: deepWithNamed.map((e) => e.id),
          }
        : {
            status: 'UNMET',
            reasonPt:
              'Paul e Jessica precisam estar em áreas de Deep Desert sem Sietch.',
            matchingAreaIds: deepWithNamed.map((e) => e.id),
          };
    }
    case 'fremen_call_mahdi': {
      const eligible = atreidesAreas.filter(
        (a) =>
          isLiveSietch(a.id) &&
          (session.board.areas[a.id]?.atreidesLegion?.namedLeaders ?? 0) > 0,
      );
      return eligible.length > 0
        ? {
            status: 'MET',
            reasonPt: `Named Leader em Sietch (${eligible.map((e) => e.name).join(', ')}) — revele o Sietch se for Paul.`,
            matchingAreaIds: eligible.map((e) => e.id),
          }
        : {
            status: 'UNMET',
            reasonPt: 'Posicione Paul em um Sietch ainda não revelado.',
            matchingAreaIds: [],
          };
    }
    case 'lisan_al_gaib': {
      const eligible = atreidesAreas.filter((a) => {
        const leg = session.board.areas[a.id]?.atreidesLegion;
        return (leg?.namedLeaders ?? 0) > 0 && (leg?.deploymentTokens ?? 0) >= 2;
      });
      return eligible.length > 0
        ? {
            status: 'MET',
            reasonPt: `Named Leader com 2+ Deployment Tokens (${eligible.map((e) => e.name).join(', ')}) — revele se for Paul.`,
            matchingAreaIds: eligible.map((e) => e.id),
          }
        : {
            status: 'UNMET',
            reasonPt: 'Precisa de Paul + 2 Deployment Tokens na mesma área.',
            matchingAreaIds: [],
          };
    }
    case 'paul_drinks_water':
    case 'new_sayyadina': {
      const safeNamed = atreidesAreas.filter(
        (a) =>
          (session.board.areas[a.id]?.atreidesLegion?.namedLeaders ?? 0) > 0 &&
          !harkonnenSectors.has(a.sector),
      );
      const who = cardId === 'paul_drinks_water' ? 'Paul' : 'Jessica';
      return safeNamed.length > 0
        ? {
            status: 'MET',
            reasonPt: `Named Leader em setor livre de Harkonnen (${safeNamed.map((e) => e.name).join(', ')}) — se for ${who}, gaste 1 Action Die e envie ao Regen Tank.`,
            matchingAreaIds: safeNamed.map((e) => e.id),
          }
        : {
            status: 'UNMET',
            reasonPt: `${who} precisa estar em um setor sem nenhuma Legião Harkonnen.`,
            matchingAreaIds: [],
          };
    }
    case 'ya_hya_chouhada':
    case 'mudir_sandride':
    case 'young_men_razzia':
    case 'bloody_swords':
      return {
        status: 'WATCH',
        reasonPt:
          'Carta de evento em tempo real — clique em Reivindicar assim que acontecer na mesa.',
        matchingAreaIds: [],
      };
  }
}
