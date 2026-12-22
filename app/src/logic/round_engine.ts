import {
  CANONICAL_TACTICAL_DECK,
  DEFAULT_APP_CONTROLS,
  DEFAULT_DESERT_WAR_STATE,
  DEFAULT_POSSIBLE_FUTURES_CONFIG,
  DEFAULT_SMUGGLERS_STATE,
  DEFAULT_SPACING_GUILD_STATE,
  DEFAULT_STRETCH_GOALS_STATE,
  ROUND_PHASE_ORDER,
  type ActionDieFace,
  type GameSession,
  type HarkonnenNamedLeader,
  type ImperiumFaction,
  type ImperiumStep,
  type PlanningDeckSide,
  type RoundPhase,
  type SietchId,
} from '../models/game';
import { createInitialBoardState } from './arrakis_map';
import {
  applyAtreidesSupremacyMilestones,
  createInitialAtreidesState,
  resolveRoundEndAtreides,
} from './atreides_prescience';
import {
  addRoundStartReinforcementsToDecks,
  createInitialBotDecks,
} from './bot_planning_decks';
import {
  cleanupRoundEndDesertWar,
  refreshDesertWarTokensForPhase1,
} from './expansions/desert_war';
import {
  applyRoundStartSmugglers,
  cleanupRoundEndSmugglers,
} from './expansions/smugglers';
import {
  advanceRoundEndSpacingGuild,
  applyHarkonnenSpiceImperiumActions,
  clearSpaceFrigatesBeforeDesertHazards,
} from './expansions/spacing_guild';
import { dismissOldManForDesertHazards } from './expansions/stretch_goals';
import { calculateSpiceHarvestPlan } from './spice_harvest';
import {
  drawRoundTacticalCards,
  drawValidTargetSietch,
  shuffleTacticalDeck,
} from './tactical_deck';
import {
  advanceRegenerationTank,
  canAcceptHarkonnenDieFace,
  getPermanentBottomBans,
  placeLeaderInRegenerationTank,
  resolveHarkonnenBeneGesseritGain,
  rollHarkonnenActionDie,
} from './tsmf_and_dice';

export const DEFAULT_SESSION_ID = 'active-mahdi-session';

export function createInitialGameSession(
  nextInt: (maxExclusive: number) => number,
): GameSession {
  const shuffledDeck = shuffleTacticalDeck(CANONICAL_TACTICAL_DECK, nextInt);
  return {
    id: DEFAULT_SESSION_ID,
    round: 1,
    phase: 'ROUND_START',
    supremacy: 0,
    spiceReserve: 0,
    imperiumLevels: {
      CHOAM: 4,
      SPACING_GUILD: 4,
      LANDSRAAD: 4,
    },
    activeBans: [],
    unlockedBonusDice: 0,
    spentDice: [],
    spentLeaderCards: [],
    activeMentat: null,
    lastRolledDie: null,
    lastRollRerolls: 0,
    regenerationTank: [null, null, null, null],
    recentlyExitedLeaders: [],
    reinforcementsDeckCount: 0,
    lastDiscardDeck: null,
    botDecks: createInitialBotDecks(nextInt),
    tacticalDeck: shuffledDeck,
    tacticalDiscard: [],
    harvestingSectorCard: null,
    targetSietchCard: null,
    destroyedSietches: [],
    hawatSchemingSetAside: false,
    hawatSchemingCount: 0,
    emperorShaddamInPlay: false,
    feydEnteredEarly: false,
    brainPlan: null,
    atreides: createInitialAtreidesState(),
    stretchGoals: DEFAULT_STRETCH_GOALS_STATE,
    smugglers: DEFAULT_SMUGGLERS_STATE,
    desertWar: DEFAULT_DESERT_WAR_STATE,
    spacingGuild: DEFAULT_SPACING_GUILD_STATE,
    matchLog: [],
    board: createInitialBoardState(),
    config: {
      combatEndRule: 'OFFICIAL_HALF',
      soundEnabled: true,
      botBrain: 'MAHDI',
      botDeckMode: 'DIGITAL',
      gameMode: 'CORE_PURE',
      expansionAutomationMode: 'AUTO',
      appControls: DEFAULT_APP_CONTROLS,
      expansions: {
        stretchGoals: false,
        smugglers: false,
        desertWar: false,
        spacingGuild: false,
      },
      possibleFutures: DEFAULT_POSSIBLE_FUTURES_CONFIG,
    },
  };
}

export function setPhase(session: GameSession, phase: RoundPhase): GameSession {
  const next = { ...session, phase };
  if (phase === 'DESERT_HAZARDS' && session.phase !== 'DESERT_HAZARDS') {
    return clearSpaceFrigatesBeforeDesertHazards(
      dismissOldManForDesertHazards(next),
    );
  }
  if (
    phase === 'ACTION_RESOLUTION' &&
    session.phase !== 'ACTION_RESOLUTION'
  ) {
    return refreshDesertWarTokensForPhase1(next);
  }
  return next;
}

export function advancePhase(session: GameSession): GameSession {
  const index = ROUND_PHASE_ORDER.indexOf(session.phase);
  const next = ROUND_PHASE_ORDER[index + 1];
  if (!next) return session;
  return setPhase(session, next);
}

export function drawRoundStartSetup(
  session: GameSession,
  nextInt: (maxExclusive: number) => number = () => 0,
): GameSession {
  const draw = drawRoundTacticalCards(session.tacticalDeck, session.destroyedSietches);
  if (session.config.botDeckMode === 'DIGITAL') {
    const reinf = addRoundStartReinforcementsToDecks(session.botDecks, nextInt);
    return applyRoundStartSmugglers({
      ...session,
      harvestingSectorCard: draw.harvestingSectorCard,
      targetSietchCard: draw.targetSietchCard,
      tacticalDeck: draw.remainingDeck,
      tacticalDiscard: [...session.tacticalDiscard, ...draw.discardedCards],
      botDecks: reinf.nextDecks,
      reinforcementsDeckCount: reinf.nextDecks.reinforcementsDeck.length,
    });
  }
  return applyRoundStartSmugglers({
    ...session,
    harvestingSectorCard: draw.harvestingSectorCard,
    targetSietchCard: draw.targetSietchCard,
    tacticalDeck: draw.remainingDeck,
    tacticalDiscard: [...session.tacticalDiscard, ...draw.discardedCards],
    // Fase 0 adiciona 1 Corrino + 1 Harkonnen ao Reinforcements Deck
    reinforcementsDeckCount: session.reinforcementsDeckCount + 2,
  });
}

export function toggleDestroyedSietch(
  session: GameSession,
  sietch: SietchId,
): GameSession {
  const alreadyDestroyed = session.destroyedSietches.includes(sietch);
  const destroyedSietches = alreadyDestroyed
    ? session.destroyedSietches.filter((s) => s !== sietch)
    : [...session.destroyedSietches, sietch];

  // Se o Target Sietch atual foi destruído durante o round, saca um novo imediatamente!
  if (!alreadyDestroyed && session.targetSietchCard?.targetSietch === sietch) {
    const hs = session.harvestingSectorCard?.harvestingSector;
    if (hs) {
      const replacement = drawValidTargetSietch(
        session.tacticalDeck,
        hs,
        destroyedSietches,
      );
      return {
        ...session,
        destroyedSietches,
        tacticalDiscard: [
          ...session.tacticalDiscard,
          session.targetSietchCard,
          ...replacement.discardedCards,
        ],
        targetSietchCard: replacement.targetSietchCard,
        tacticalDeck: replacement.remainingDeck,
      };
    }
  }

  return { ...session, destroyedSietches };
}

export function rollAndRecordHarkonnenDie(
  session: GameSession,
  nextInt: (maxExclusive: number) => number,
): GameSession {
  const roll = rollHarkonnenActionDie(session.spentDice, nextInt);
  const tankUpdate = advanceRegenerationTank(session.regenerationTank);

  return {
    ...session,
    spentDice: [...session.spentDice, roll.face],
    lastRolledDie: roll.face,
    lastRollRerolls: roll.rerolls,
    regenerationTank: tankUpdate.nextTank,
    recentlyExitedLeaders: tankUpdate.exitedLeaders,
  };
}

export function recordManualHarkonnenDie(
  session: GameSession,
  face: ActionDieFace,
): { readonly accepted: boolean; readonly session: GameSession } {
  if (!canAcceptHarkonnenDieFace(session.spentDice, face)) {
    return { accepted: false, session };
  }
  const tankUpdate = advanceRegenerationTank(session.regenerationTank);
  return {
    accepted: true,
    session: {
      ...session,
      spentDice: [...session.spentDice, face],
      lastRolledDie: face,
      lastRollRerolls: 0,
      regenerationTank: tankUpdate.nextTank,
      recentlyExitedLeaders: tankUpdate.exitedLeaders,
    },
  };
}

export function applyBeneGesseritGain(session: GameSession): GameSession {
  const res = resolveHarkonnenBeneGesseritGain(
    session.imperiumLevels,
    session.unlockedBonusDice,
    session.supremacy,
  );
  return {
    ...session,
    unlockedBonusDice: res.unlockedBonusDice,
    supremacy: res.supremacy,
  };
}

export function injureNamedLeader(
  session: GameSession,
  leader: HarkonnenNamedLeader,
): GameSession {
  const res = placeLeaderInRegenerationTank(session.regenerationTank, leader);
  return {
    ...session,
    regenerationTank: res.nextTank,
    recentlyExitedLeaders: res.exitedLeaders,
  };
}

export function setImperiumLevel(
  session: GameSession,
  faction: ImperiumFaction,
  step: ImperiumStep,
): GameSession {
  const nextLevels = { ...session.imperiumLevels, [faction]: step };
  const bottomBans = getPermanentBottomBans(nextLevels);
  const bansSet = new Set<ImperiumFaction>([...session.activeBans, ...bottomBans]);
  return {
    ...session,
    imperiumLevels: nextLevels,
    activeBans: [...bansSet],
  };
}

export function toggleImperiumBan(
  session: GameSession,
  faction: ImperiumFaction,
): GameSession {
  const isActive = session.activeBans.includes(faction);
  return {
    ...session,
    activeBans: isActive
      ? session.activeBans.filter((b) => b !== faction)
      : [...session.activeBans, faction],
  };
}

function purgeRemovedLeadersFromTank(
  tank: GameSession['regenerationTank'],
  feydInPlay: boolean,
  thufirRemoved: boolean,
): GameSession['regenerationTank'] {
  const clear = (slot: HarkonnenNamedLeader | null): HarkonnenNamedLeader | null => {
    if (slot === 'BEAST_RABBAN' && feydInPlay) return null;
    if (slot === 'THUFIR_HAWAT' && thufirRemoved) return null;
    return slot;
  };
  return [clear(tank[0]), clear(tank[1]), clear(tank[2]), clear(tank[3])];
}

export function applySpiceHarvestToSession(
  session: GameSession,
  collectedSpice: number,
): GameSession {
  const plan = calculateSpiceHarvestPlan(
    collectedSpice,
    session.spiceReserve,
    session.imperiumLevels,
  );
  // Fase 4 remove todos os Harvesters que coletaram especiaria do tabuleiro
  const clearedHarvestersAreas = Object.fromEntries(
    Object.entries(session.board.areas).map(([id, area]) => [
      id,
      area.hasHarvester ? { ...area, hasHarvester: false } : area,
    ]),
  );
  const nextSupremacy = Math.min(10, session.supremacy + plan.supremacyGained);
  const feydInPlay = nextSupremacy >= 6 || session.feydEnteredEarly;
  const permanentBribeBans: ImperiumFaction[] = [];
  if (session.spacingGuild.staysInPlay.includes('CHOAM_BRIBES')) {
    permanentBribeBans.push('CHOAM');
  }
  if (session.spacingGuild.staysInPlay.includes('SPACING_GUILD_BRIBES')) {
    permanentBribeBans.push('SPACING_GUILD');
  }
  if (session.spacingGuild.staysInPlay.includes('LANDSRAAD_BRIBES')) {
    permanentBribeBans.push('LANDSRAAD');
  }
  const mergedBans = Array.from(
    new Set<ImperiumFaction>([...plan.activeBans, ...permanentBribeBans]),
  );

  const afterHarvest: GameSession = {
    ...session,
    imperiumLevels: plan.newLevels,
    activeBans: mergedBans,
    spiceReserve: plan.newSpiceReserve,
    supremacy: nextSupremacy,
    regenerationTank: purgeRemovedLeadersFromTank(
      session.regenerationTank,
      feydInPlay,
      session.hawatSchemingCount >= 2,
    ),
    atreides: applyAtreidesSupremacyMilestones(session.atreides, nextSupremacy),
    board: {
      ...session.board,
      areas: clearedHarvestersAreas,
    },
  };

  return applyHarkonnenSpiceImperiumActions(
    afterHarvest,
    session.imperiumLevels,
    plan.newLevels,
    plan.activeBans,
  );
}

/**
 * Fase 5 (Round End) → Próximo Round:
 * - Avança Supremacy +1 (máx. 10)
 * - Reembaralha todas as 8 Cartas Táticas
 * - Remove todos os Ornithopters e Carryalls das Air Zones
 * - Limpa dados gastos e bônus de BG do round
 * - Mantém Reinforcements Deck (nunca descartado no solo!) e Regeneration Tank
 */
export function finishRoundAndStartNext(
  session: GameSession,
  nextInt: (maxExclusive: number) => number,
): GameSession {
  const nextSupremacy = Math.min(10, session.supremacy + 1);
  const feydInPlay = nextSupremacy >= 6 || session.feydEnteredEarly;
  return advanceRoundEndSpacingGuild(cleanupRoundEndDesertWar(cleanupRoundEndSmugglers({
    ...session,
    round: session.round + 1,
    phase: 'ROUND_START',
    supremacy: nextSupremacy,
    regenerationTank: purgeRemovedLeadersFromTank(
      session.regenerationTank,
      feydInPlay,
      session.hawatSchemingCount >= 2,
    ),
    atreides: applyAtreidesSupremacyMilestones(
      resolveRoundEndAtreides(session.atreides),
      nextSupremacy,
    ),
    unlockedBonusDice: 0,
    spentDice: [],
    spentLeaderCards: [],
    activeMentat: null,
    lastRolledDie: null,
    lastRollRerolls: 0,
    recentlyExitedLeaders: [],
    tacticalDeck: shuffleTacticalDeck(CANONICAL_TACTICAL_DECK, nextInt),
    tacticalDiscard: [],
    harvestingSectorCard: null,
    targetSietchCard: null,
    board: {
      ...session.board,
      airZones: {
        AZ_NW_BORDER: null,
        AZ_NE_BORDER: null,
        AZ_SE_BORDER: null,
        AZ_SW_BORDER: null,
        AZ_CENTRAL_N: null,
        AZ_CENTRAL_E: null,
        AZ_CENTRAL_S: null,
        AZ_CENTRAL_W: null,
      },
    },
  })));
}

/**
 * Regra C (Mentat): determina qual deck sacar a seguir com base no topo do descarte.
 */
export function getNextMentatDeck(
  lastDiscardDeck: PlanningDeckSide | null,
): PlanningDeckSide {
  if (lastDiscardDeck === 'HARKONNEN') return 'CORRINO';
  return 'HARKONNEN';
}

export function toggleSpentLeaderCard(
  session: GameSession,
  leader: HarkonnenNamedLeader,
): GameSession {
  const alreadySpent = session.spentLeaderCards.includes(leader);
  return {
    ...session,
    spentLeaderCards: alreadySpent
      ? session.spentLeaderCards.filter((id) => id !== leader)
      : [...session.spentLeaderCards, leader],
  };
}

export function setHawatSchemingCount(
  session: GameSession,
  count: number,
): GameSession {
  const clamped = Math.max(0, Math.min(3, Math.floor(count)));
  return {
    ...session,
    hawatSchemingCount: clamped,
    hawatSchemingSetAside: clamped > 0,
    regenerationTank: purgeRemovedLeadersFromTank(
      session.regenerationTank,
      session.supremacy >= 6 || session.feydEnteredEarly,
      clamped >= 2,
    ),
  };
}

export function toggleEmperorShaddamInPlay(session: GameSession): GameSession {
  return {
    ...session,
    emperorShaddamInPlay: !session.emperorShaddamInPlay,
  };
}

export function toggleFeydEnteredEarly(session: GameSession): GameSession {
  const nextFeyd = !session.feydEnteredEarly;
  return {
    ...session,
    feydEnteredEarly: nextFeyd,
    regenerationTank: purgeRemovedLeadersFromTank(
      session.regenerationTank,
      session.supremacy >= 6 || nextFeyd,
      session.hawatSchemingCount >= 2,
    ),
  };
}
