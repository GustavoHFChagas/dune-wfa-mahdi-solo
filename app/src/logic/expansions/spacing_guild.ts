import {
  EMPTY_LEGION_COMPOSITION,
  type AirZoneId,
  type BoardState,
  type CombatDieFace,
} from '../../models/board';
import {
  DEFAULT_SPACING_GUILD_STATE,
  IMPERIUM_FACTIONS,
  type BotPlanningCardSpec,
  type GameSession,
  type ImperiumFaction,
  type ImperiumTrackLevels,
  type SpacingGuildStaysInPlayKey,
} from '../../models/game';
import {
  ARRAKIS_AIR_ZONES,
  ARRAKIS_AREAS,
  ARRAKIS_AREA_BY_ID,
} from '../arrakis_map';
import { allocateHarkonnenCasualties } from '../combat_criteria';
import { COMBAT_DIE_FACES } from '../coriolis_storm';
import { appendMatchLog } from '../match_log';

export const MAX_FRIGATES_PER_FACTION = 3;
export const MAX_HOUSES_MAJOR_ON_BOARD_OR_SHIP = 12;

export const SPACING_GUILD_BOT_CARDS: readonly BotPlanningCardSpec[] = [
  {
    id: 'tsg_guild_navigator',
    deck: 'CORRINO',
    nameEn: 'The Guild Navigator',
    copies: 3,
    printedTextEn:
      'The Guild Navigator enters play. Place its figure in a free Air Zone of your choice on the board.',
    summaryPt:
      '[Spacing Guild] Posiciona o Guild Navigator em 1 Air Zone livre (atua como Ornithopter coringa global até o Fim do Round).',
    soloStepsPt: [
      'Coloque o Guild Navigator em 1 Air Zone livre (prioridade: próxima ao Target Sietch).',
      'Enquanto estiver no mapa, pode ser removido como se fosse um Ornithopter naquela Air Zone OU no lugar de qualquer Ornithopter usado no mapa.',
    ],
    tags: ['VEHICLES', 'LEADER'],
  },
  {
    id: 'tsg_harkonnen_swordmasters',
    deck: 'HARKONNEN',
    nameEn: 'Harkonnen Swordmasters',
    copies: 1,
    printedTextEn:
      "Stays in play. In battle, before removing casualties, each of your Houses Major Troops cancels 1 Shield result on the opponent's Combat roll.",
    summaryPt:
      '[Spacing Guild · Permanente] Cada Houses Major Troop Harkonnen cancela 1 Escudo inimigo em batalha.',
    soloStepsPt: [
      'Deixe esta carta virada para cima ao lado do tabuleiro pelo resto da partida e ative "Harkonnen Swordmasters" no painel Spacing Guild.',
    ],
    tags: ['SPECIAL'],
  },
  {
    id: 'tsg_harkonnen_crushers',
    deck: 'HARKONNEN',
    nameEn: 'Harkonnen Crushers',
    copies: 1,
    printedTextEn:
      'Stays in play. The Aerial Bombardment ability allows you to roll 5 Combat dice (instead of 3).',
    summaryPt:
      '[Spacing Guild · Permanente] Bombardeio Aéreo de Space Frigates Harkonnen rola 5 Combat Dice (em vez de 3).',
    soloStepsPt: [
      'Deixe esta carta virada para cima pelo resto da partida e ative "Harkonnen Crushers" no painel Spacing Guild.',
    ],
    tags: ['VEHICLES', 'ATTACK'],
  },
  {
    id: 'tsg_harkonnen_troop_carriers',
    deck: 'HARKONNEN',
    nameEn: 'Harkonnen Troop Carriers',
    copies: 1,
    printedTextEn:
      'Stays in play. The Superior Troop-Transport ability allows you to move or attack with a Legion at a distance of up to 4 Areas (instead of 3).',
    summaryPt:
      '[Spacing Guild · Permanente] Superior Troop-Transport de Space Frigates Harkonnen alcança até 4 áreas (em vez de 3).',
    soloStepsPt: [
      'Deixe esta carta virada para cima pelo resto da partida e ative "Harkonnen Troop Carriers" no painel Spacing Guild.',
    ],
    tags: ['VEHICLES', 'MOVE'],
  },
] as const;

export interface StaysInPlayCardMeta {
  readonly key: SpacingGuildStaysInPlayKey;
  readonly faction: 'HARKONNEN' | 'ATREIDES';
  readonly nameEn: string;
  readonly effectPt: string;
  readonly permanentBan?: ImperiumFaction;
}

export const SPACING_GUILD_STAYS_IN_PLAY_CATALOG: readonly StaysInPlayCardMeta[] = [
  {
    key: 'ATREIDES_SWORDMASTERS',
    faction: 'ATREIDES',
    nameEn: 'Atreides Swordmasters',
    effectPt: 'Cada Houses Major Troop sua cancela 1 Escudo inimigo em batalha.',
  },
  {
    key: 'ATREIDES_CRUSHERS',
    faction: 'ATREIDES',
    nameEn: 'Atreides Crushers',
    effectPt: 'Aerial Bombardment rola 5 Combat Dice (em vez de 3).',
  },
  {
    key: 'ATREIDES_TROOP_CARRIERS',
    faction: 'ATREIDES',
    nameEn: 'Atreides Troop Carriers',
    effectPt: 'Superior Troop-Transport alcança até 4 áreas (em vez de 3).',
  },
  {
    key: 'SPACING_GUILD_BRIBES',
    faction: 'ATREIDES',
    nameEn: 'Spacing Guild Bribes',
    effectPt: 'Spacing Guild Ban permanece ativo pelo resto da partida.',
    permanentBan: 'SPACING_GUILD',
  },
  {
    key: 'CHOAM_BRIBES',
    faction: 'ATREIDES',
    nameEn: 'CHOAM Bribes',
    effectPt: 'CHOAM Ban (SL=5) permanece ativo pelo resto da partida.',
    permanentBan: 'CHOAM',
  },
  {
    key: 'LANDSRAAD_BRIBES',
    faction: 'ATREIDES',
    nameEn: 'Landsraad Bribes',
    effectPt: 'Landsraad Ban permanece ativo pelo resto da partida.',
    permanentBan: 'LANDSRAAD',
  },
  {
    key: 'HARKONNEN_SWORDMASTERS',
    faction: 'HARKONNEN',
    nameEn: 'Harkonnen Swordmasters',
    effectPt: 'Cada Houses Major Troop do Bot cancela 1 Escudo seu em batalha.',
  },
  {
    key: 'HARKONNEN_CRUSHERS',
    faction: 'HARKONNEN',
    nameEn: 'Harkonnen Crushers',
    effectPt: 'Aerial Bombardment do Bot rola 5 Combat Dice (em vez de 3).',
  },
  {
    key: 'HARKONNEN_TROOP_CARRIERS',
    faction: 'HARKONNEN',
    nameEn: 'Harkonnen Troop Carriers',
    effectPt: 'Superior Troop-Transport do Bot alcança até 4 áreas (em vez de 3).',
  },
] as const;

export interface AerialBombardmentRollResult {
  readonly diceCount: number;
  readonly faces: readonly CombatDieFace[];
  readonly totalHits: number;
  readonly breakdownPt: string;
}

export function isSpacingGuildEnabled(session: GameSession): boolean {
  return session.config.expansions.spacingGuild;
}

export function getAerialBombardmentDiceCount(
  session: GameSession,
  faction: 'HARKONNEN' | 'ATREIDES',
): 3 | 5 {
  const key: SpacingGuildStaysInPlayKey =
    faction === 'ATREIDES' ? 'ATREIDES_CRUSHERS' : 'HARKONNEN_CRUSHERS';
  return session.spacingGuild.staysInPlay.includes(key) ? 5 : 3;
}

export function getSuperiorTransportRange(
  session: GameSession,
  faction: 'HARKONNEN' | 'ATREIDES',
): 3 | 4 {
  const key: SpacingGuildStaysInPlayKey =
    faction === 'ATREIDES'
      ? 'ATREIDES_TROOP_CARRIERS'
      : 'HARKONNEN_TROOP_CARRIERS';
  return session.spacingGuild.staysInPlay.includes(key) ? 4 : 3;
}

/**
 * Lista áreas vazias não-adjacentes a nenhuma Legião ou Settlement inimigo,
 * elegíveis para desembarque de Houses Major Troops durante a Landing Phase.
 */
export function listEligibleLandingAreas(
  board: BoardState,
  faction: 'HARKONNEN' | 'ATREIDES',
  destroyedSietches: readonly string[] = [],
): readonly { readonly areaId: string; readonly areaName: string; readonly sector: string }[] {
  return ARRAKIS_AREAS.filter((area) => {
    const st = board.areas[area.id];
    if (!st) return false;
    // Deve estar vazia (sem figuras nem tokens)
    const isEmpty =
      !st.harkonnenLegion &&
      !st.atreidesLegion &&
      !st.hasHarvester &&
      !st.hasSmugglerHarvester &&
      !st.hasWormsign &&
      !st.hasSandworm &&
      !area.settlement &&
      !area.sietchId;
    if (!isEmpty) return false;

    // Não pode ser adjacente a Legiões ou Settlements inimigos
    for (const neighborId of area.neighbors) {
      const nSpec = ARRAKIS_AREA_BY_ID[neighborId];
      const nSt = board.areas[neighborId];
      if (!nSpec || !nSt) continue;
      if (faction === 'HARKONNEN') {
        const hasAtreidesSietch =
          Boolean(nSpec.sietchId) && !destroyedSietches.includes(nSpec.sietchId!);
        if (nSt.atreidesLegion || hasAtreidesSietch) return false;
      } else {
        const hasHarkSettlement =
          Boolean(nSpec.settlement) && !nSt.settlementDestroyed;
        if (nSt.harkonnenLegion || hasHarkSettlement) return false;
      }
    }
    return true;
  }).map((a) => ({ areaId: a.id, areaName: a.name, sector: a.sector }));
}

function countFrigatesOnBoard(
  board: BoardState,
  faction: 'HARKONNEN' | 'ATREIDES',
): number {
  const target =
    faction === 'HARKONNEN' ? 'HARKONNEN_FRIGATE' : 'ATREIDES_FRIGATE';
  return Object.values(board.airZones).filter((v) => v === target).length;
}

/**
 * Resolve automaticamente a Landing Phase do Bot Harkonnen no mapa:
 * - Posiciona Space Frigates em Air Zones livres;
 * - Desembarca Houses Major Troops em área vazia segura (divide em 2 se > 6);
 * - Retorna Heighliner Harkonnen ao passo 0!
 */
export function resolveHarkonnenHeighlinerLanding(
  session: GameSession,
): GameSession {
  const hl = session.spacingGuild.harkonnenHeighliner;
  const nextAreas = { ...session.board.areas };
  const nextAirZones = { ...session.board.airZones };

  // 1. Posicionar Space Frigates em Air Zones livres
  let frigatesPlaced = 0;
  for (const az of ARRAKIS_AIR_ZONES) {
    if (frigatesPlaced >= hl.frigates) break;
    if (nextAirZones[az.id] === null) {
      nextAirZones[az.id] = 'HARKONNEN_FRIGATE';
      frigatesPlaced += 1;
    }
  }

  // 2. Desembarcar Houses Major Troops (contam como Regular Units + Generic Leaders)
  let troopsPlaced = 0;
  let landingAreaLabel = 'nenhuma área livre';
  if (hl.housesMajorTroops > 0) {
    const eligible = listEligibleLandingAreas(
      session.board,
      'HARKONNEN',
      session.destroyedSietches,
    );
    const chosen = eligible[0];
    if (chosen) {
      const firstBatch = Math.min(6, hl.housesMajorTroops);
      const st = nextAreas[chosen.areaId]!;
      const existing = st.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION;
      nextAreas[chosen.areaId] = {
        ...st,
        harkonnenLegion: {
          ...existing,
          regularUnits: existing.regularUnits + firstBatch,
        },
      };
      troopsPlaced = firstBatch;
      landingAreaLabel = chosen.areaName;

      // Se houver >6 tropas, tenta desembarcar o restante em área segura adjacente
      const overflow = hl.housesMajorTroops - firstBatch;
      if (overflow > 0) {
        const chosenSpec = ARRAKIS_AREA_BY_ID[chosen.areaId];
        const adjSafe = eligible.find((cand) =>
          chosenSpec?.neighbors.includes(cand.areaId),
        );
        if (adjSafe) {
          const st2 = nextAreas[adjSafe.areaId]!;
          const ex2 = st2.harkonnenLegion ?? EMPTY_LEGION_COMPOSITION;
          nextAreas[adjSafe.areaId] = {
            ...st2,
            harkonnenLegion: {
              ...ex2,
              regularUnits: ex2.regularUnits + overflow,
            },
          };
          troopsPlaced += overflow;
          landingAreaLabel = `${chosen.areaName} + ${adjSafe.areaName}`;
        }
      }
    }
  }

  return appendMatchLog(
    {
      ...session,
      board: {
        areas: nextAreas,
        airZones: nextAirZones,
      },
      spacingGuild: {
        ...session.spacingGuild,
        harkonnenHeighliner: {
          step: 0,
          frigates: 0,
          housesMajorTroops: 0,
        },
      },
    },
    'MAP',
    `Spacing Guild · Landing Phase Harkonnen! Desembarcou ${troopsPlaced} Houses Major Troop(s) em ${landingAreaLabel} e ${frigatesPlaced} Space Frigate(s) nas Air Zones. Heighliner retornou ao início.`,
  );
}

/**
 * Executa 1 Imperium Action (Spacing Guild / CHOAM / Landsraad) para a facção indicada.
 */
export function applyImperiumAction(
  session: GameSession,
  faction: 'HARKONNEN' | 'ATREIDES',
  imperium: ImperiumFaction,
): GameSession {
  if (!isSpacingGuildEnabled(session)) return session;

  const isHark = faction === 'HARKONNEN';
  const hl = isHark
    ? session.spacingGuild.harkonnenHeighliner
    : session.spacingGuild.atreidesHeighliner;
  const factionLabel = isHark ? 'Harkonnen' : 'Atreides';

  if (imperium === 'SPACING_GUILD') {
    const nextStep = Math.min(4, hl.step + 1);
    const updated: GameSession = {
      ...session,
      spacingGuild: {
        ...session.spacingGuild,
        ...(isHark
          ? { harkonnenHeighliner: { ...hl, step: nextStep } }
          : {
              atreidesHeighliner: { ...hl, step: nextStep },
              pendingAtreidesLanding:
                nextStep >= 4 ? true : session.spacingGuild.pendingAtreidesLanding,
            }),
      },
    };
    if (nextStep >= 4 && isHark) {
      return resolveHarkonnenHeighlinerLanding(updated);
    }
    return appendMatchLog(
      updated,
      isHark ? 'SPICE' : 'ATREIDES',
      `Spacing Guild Action (${factionLabel}): Heighliner avançou para o passo ${nextStep}/4${nextStep >= 4 ? ' — Landing Phase pronta!' : ''}.`,
    );
  }

  if (imperium === 'CHOAM') {
    const onBoard = countFrigatesOnBoard(session.board, faction);
    const totalOwned = onBoard + hl.frigates;
    if (totalOwned >= MAX_FRIGATES_PER_FACTION) {
      return appendMatchLog(
        session,
        isHark ? 'SPICE' : 'ATREIDES',
        `CHOAM Action (${factionLabel}): limite máximo de 3 Space Frigates já atingido.`,
      );
    }
    const nextFrigates = hl.frigates + 1;
    return appendMatchLog(
      {
        ...session,
        spacingGuild: {
          ...session.spacingGuild,
          ...(isHark
            ? { harkonnenHeighliner: { ...hl, frigates: nextFrigates } }
            : { atreidesHeighliner: { ...hl, frigates: nextFrigates } }),
        },
      },
      isHark ? 'SPICE' : 'ATREIDES',
      `CHOAM Action (${factionLabel}): +1 Space Frigate carregada no Heighliner (${nextFrigates} a bordo).`,
    );
  }

  // LANDSRAAD: +2 Houses Major Troops
  const nextTroops = Math.min(
    MAX_HOUSES_MAJOR_ON_BOARD_OR_SHIP,
    hl.housesMajorTroops + 2,
  );
  return appendMatchLog(
    {
      ...session,
      spacingGuild: {
        ...session.spacingGuild,
        ...(isHark
          ? { harkonnenHeighliner: { ...hl, housesMajorTroops: nextTroops } }
          : { atreidesHeighliner: { ...hl, housesMajorTroops: nextTroops } }),
      },
    },
    isHark ? 'SPICE' : 'ATREIDES',
    `Landsraad Action (${factionLabel}): +2 Houses Major Troops carregadas no Heighliner (${nextTroops} a bordo).`,
  );
}

/**
 * Fase 4 (Spice Harvesting — Regra Oficial TSG p.4):
 * - Subir marcador Imperium (+1 passo) → 2 Imperium Actions daquela facção.
 * - Manter marcador Imperium (mesmo passo, sem Ban) → 1 Imperium Action daquela facção.
 */
export function applyHarkonnenSpiceImperiumActions(
  session: GameSession,
  prevLevels: ImperiumTrackLevels,
  nextLevels: ImperiumTrackLevels,
  activeBansAfterHarvest: readonly ImperiumFaction[],
): GameSession {
  if (
    !isSpacingGuildEnabled(session) ||
    !session.config.appControls.expansionBotAutomation
  ) {
    return session;
  }

  let working = session;
  for (const faction of IMPERIUM_FACTIONS) {
    const prev = prevLevels[faction];
    const next = nextLevels[faction];
    if (next > prev) {
      working = applyImperiumAction(working, 'HARKONNEN', faction);
      working = applyImperiumAction(working, 'HARKONNEN', faction);
    } else if (next === prev && !activeBansAfterHarvest.includes(faction)) {
      working = applyImperiumAction(working, 'HARKONNEN', faction);
    }
  }
  return working;
}

/**
 * Resolve a Landing Phase do jogador Atreides na área escolhida do mapa.
 */
export function resolveAtreidesHeighlinerLanding(
  session: GameSession,
  landingAreaId: string,
): GameSession {
  if (!isSpacingGuildEnabled(session)) return session;
  const hl = session.spacingGuild.atreidesHeighliner;
  const st = session.board.areas[landingAreaId];
  const spec = ARRAKIS_AREA_BY_ID[landingAreaId];
  if (!st || !spec) return session;

  const nextAirZones = { ...session.board.airZones };
  let frigatesPlaced = 0;
  for (const az of ARRAKIS_AIR_ZONES) {
    if (frigatesPlaced >= hl.frigates) break;
    if (nextAirZones[az.id] === null) {
      nextAirZones[az.id] = 'ATREIDES_FRIGATE';
      frigatesPlaced += 1;
    }
  }

  const existing = st.atreidesLegion ?? EMPTY_LEGION_COMPOSITION;
  const troops = hl.housesMajorTroops;

  return appendMatchLog(
    {
      ...session,
      board: {
        areas: {
          ...session.board.areas,
          [landingAreaId]: {
            ...st,
            atreidesLegion: {
              ...existing,
              regularUnits: existing.regularUnits + troops,
            },
          },
        },
        airZones: nextAirZones,
      },
      spacingGuild: {
        ...session.spacingGuild,
        atreidesHeighliner: {
          step: 0,
          frigates: 0,
          housesMajorTroops: 0,
        },
        pendingAtreidesLanding: false,
      },
    },
    'ATREIDES',
    `Spacing Guild · Landing Phase Atreides em ${spec.name}! Desembarcou ${troops} Houses Major Troop(s) e ${frigatesPlaced} Space Frigate(s) nas Air Zones. Heighliner retornou ao início.`,
  );
}

/**
 * Rola dados de Aerial Bombardment (3 dados padrão ou 5 com Crushers; Hit e Special causam 1 hit cada).
 */
export function rollAerialBombardment(
  diceCount: 3 | 5,
  rollDieIndex0To5: () => number,
): AerialBombardmentRollResult {
  const faces: CombatDieFace[] = [];
  let totalHits = 0;
  for (let i = 0; i < diceCount; i += 1) {
    const idx = Math.abs(Math.floor(rollDieIndex0To5())) % COMBAT_DIE_FACES.length;
    const face = COMBAT_DIE_FACES[idx]!;
    faces.push(face);
    if (face === 'HIT' || face === 'SPECIAL') {
      totalHits += 1;
    }
  }
  const labels = faces
    .map((f) => (f === 'HIT' ? 'Espada' : f === 'SPECIAL' ? 'Especial' : 'Escudo'))
    .join(' + ');
  return {
    diceCount,
    faces,
    totalHits,
    breakdownPt: `Aerial Bombardment (${diceCount} dados): [${labels}] → ${totalHits} hit(s)!`,
  };
}

/**
 * Aplica Aerial Bombardment Atreides removendo 1 Atreides Space Frigate da Air Zone:
 * - Se área só tem Harvester: remove o Harvester (sem conceder Imperium Action).
 * - Se área tem Legião Harkonnen: aplica baixas pelo Critério E automaticamente (remove Harvester se Legião for eliminada; nunca destrói Settlement!).
 */
export function applyAtreidesAerialBombardment(
  session: GameSession,
  frigateAirZoneId: AirZoneId,
  targetAreaId: string,
  incomingHits: number,
): GameSession {
  if (!isSpacingGuildEnabled(session)) return session;
  const targetState = session.board.areas[targetAreaId];
  const targetSpec = ARRAKIS_AREA_BY_ID[targetAreaId];
  if (!targetState || !targetSpec) return session;
  if (session.board.airZones[frigateAirZoneId] !== 'ATREIDES_FRIGATE') {
    return session;
  }

  const nextAirZones = {
    ...session.board.airZones,
    [frigateAirZoneId]: null,
  };

  // Caso 1: apenas Harvester sem legião Harkonnen
  if (!targetState.harkonnenLegion && targetState.hasHarvester) {
    return appendMatchLog(
      {
        ...session,
        board: {
          areas: {
            ...session.board.areas,
            [targetAreaId]: { ...targetState, hasHarvester: false },
          },
          airZones: nextAirZones,
        },
      },
      'COMBAT',
      `Aerial Bombardment em ${targetSpec.name}: Space Frigate removida e Harvester Harkonnen destruído (não gera Imperium Action).`,
    );
  }

  // Caso 2: Legião Harkonnen na área -> Critério E automático
  if (targetState.harkonnenLegion) {
    const res = allocateHarkonnenCasualties(
      targetState.harkonnenLegion,
      Math.max(0, Math.floor(incomingHits)),
    );
    const nextLegion = res.eliminated ? null : res.remainingLegion;
    const harvesterRemoved = res.eliminated && targetState.hasHarvester;
    return appendMatchLog(
      {
        ...session,
        board: {
          areas: {
            ...session.board.areas,
            [targetAreaId]: {
              ...targetState,
              harkonnenLegion: nextLegion,
              hasHarvester: harvesterRemoved ? false : targetState.hasHarvester,
            },
          },
          airZones: nextAirZones,
        },
      },
      'COMBAT',
      `Aerial Bombardment em ${targetSpec.name}: ${incomingHits} hit(s) aplicados pelo Critério E → ${nextLegion ? 'Legião reduzida' : 'Legião eliminada'}${harvesterRemoved ? ' + Harvester destruído' : ''}.`,
    );
  }

  return session;
}

/**
 * Posiciona o Guild Navigator em 1 Air Zone livre (Carta Corrino Ally).
 */
export function placeGuildNavigator(
  session: GameSession,
  airZoneId?: AirZoneId,
): GameSession {
  if (!isSpacingGuildEnabled(session)) return session;
  const targetAz =
    airZoneId && session.board.airZones[airZoneId] === null
      ? airZoneId
      : ARRAKIS_AIR_ZONES.find((az) => session.board.airZones[az.id] === null)?.id;
  if (!targetAz) return session;

  return appendMatchLog(
    {
      ...session,
      board: {
        ...session.board,
        airZones: {
          ...session.board.airZones,
          [targetAz]: 'GUILD_NAVIGATOR',
        },
      },
    },
    'MAP',
    `The Guild Navigator posicionado em ${targetAz} (Watcher in the Skies ativo até o Fim do Round).`,
  );
}

/**
 * Alterna carta permanente "Stays in Play" de Spacing Guild (se Bribe, ativa Ban permanente!).
 */
export function toggleSpacingGuildStaysInPlay(
  session: GameSession,
  key: SpacingGuildStaysInPlayKey,
): GameSession {
  const exists = session.spacingGuild.staysInPlay.includes(key);
  const nextStays = exists
    ? session.spacingGuild.staysInPlay.filter((k) => k !== key)
    : [...session.spacingGuild.staysInPlay, key];

  const meta = SPACING_GUILD_STAYS_IN_PLAY_CATALOG.find((c) => c.key === key);
  let nextBans = session.activeBans;
  if (!exists && meta?.permanentBan && !nextBans.includes(meta.permanentBan)) {
    nextBans = [...nextBans, meta.permanentBan];
  }

  return appendMatchLog(
    {
      ...session,
      activeBans: nextBans,
      spacingGuild: {
        ...session.spacingGuild,
        staysInPlay: nextStays,
      },
    },
    'BOT_CARD',
    `Spacing Guild · Carta permanente "${meta?.nameEn ?? key}": ${exists ? 'removida' : 'ATIVADA em jogo'}.`,
  );
}

/**
 * Antes da Fase 3 (Desert Hazards — TSG p.7): remove Space Frigates ainda no mapa.
 */
export function clearSpaceFrigatesBeforeDesertHazards(
  session: GameSession,
): GameSession {
  if (!isSpacingGuildEnabled(session)) return session;
  const nextAirZones = { ...session.board.airZones };
  let removed = 0;
  for (const az of ARRAKIS_AIR_ZONES) {
    if (
      nextAirZones[az.id] === 'HARKONNEN_FRIGATE' ||
      nextAirZones[az.id] === 'ATREIDES_FRIGATE'
    ) {
      nextAirZones[az.id] = null;
      removed += 1;
    }
  }
  if (removed === 0) return session;
  return appendMatchLog(
    {
      ...session,
      board: {
        ...session.board,
        airZones: nextAirZones,
      },
    },
    'ROUND',
    `Fim da Fase de Ação (Spacing Guild): ${removed} Space Frigate(s) removida(s) antes de Desert Hazards.`,
  );
}

/**
 * Fim de Round (Spacing Guild):
 * - Remove Guild Navigator das Air Zones;
 * - Move ambos os Heighliners +1 passo em direção a Arrakis (Harkonnen resolve primeiro!).
 */
export function advanceRoundEndSpacingGuild(
  session: GameSession,
): GameSession {
  if (!isSpacingGuildEnabled(session)) return session;

  const nextAirZones = { ...session.board.airZones };
  for (const az of ARRAKIS_AIR_ZONES) {
    if (
      nextAirZones[az.id] === 'GUILD_NAVIGATOR' ||
      nextAirZones[az.id] === 'HARKONNEN_FRIGATE' ||
      nextAirZones[az.id] === 'ATREIDES_FRIGATE'
    ) {
      nextAirZones[az.id] = null;
    }
  }

  let working: GameSession = {
    ...session,
    board: { ...session.board, airZones: nextAirZones },
  };
  working = applyImperiumAction(working, 'HARKONNEN', 'SPACING_GUILD');
  working = applyImperiumAction(working, 'ATREIDES', 'SPACING_GUILD');
  return working;
}

export function resetSpacingGuildState(): typeof DEFAULT_SPACING_GUILD_STATE {
  return { ...DEFAULT_SPACING_GUILD_STATE };
}
