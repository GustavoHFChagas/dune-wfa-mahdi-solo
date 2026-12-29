import type {
  BotPlanningDecksState,
  GameSession,
  HarkonnenNamedLeader,
  MentatDrawnCardItem,
  MentatResolutionMode,
  MentatResolutionState,
  PlanningDeckSide,
} from '../models/game';
import { previewBotCardExecution } from './bot_card_executor';
import {
  CORRINO_ALLY_CARDS,
  HOUSE_HARKONNEN_CARDS,
  getBotCardById,
} from './bot_cards_catalog';
import { getBotLeaderAvailability } from './bot_leaders';
import { isScoutingBanned } from './imperium_bans';
import { appendMatchLog } from './match_log';

export type MentatCardResolutionAction =
  | 'APPLY_ON_MAP'
  | 'MARK_MANUAL_DONE'
  | 'SEND_TO_REINFORCEMENTS';

function shuffleIds(
  ids: readonly string[],
  nextInt: (maxExclusive: number) => number,
): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = nextInt(i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function buildCanonicalPlanningDeckIds(
  side: PlanningDeckSide,
): readonly string[] {
  const specs =
    side === 'HARKONNEN' ? HOUSE_HARKONNEN_CARDS : CORRINO_ALLY_CARDS;
  const ids: string[] = [];
  for (const spec of specs) {
    for (let copy = 0; copy < spec.copies; copy += 1) {
      ids.push(spec.id);
    }
  }
  return ids;
}

export function createInitialBotDecks(
  nextInt: (maxExclusive: number) => number,
): BotPlanningDecksState {
  return {
    harkonnenDeck: shuffleIds(
      buildCanonicalPlanningDeckIds('HARKONNEN'),
      nextInt,
    ),
    corrinoDeck: shuffleIds(buildCanonicalPlanningDeckIds('CORRINO'), nextInt),
    reinforcementsDeck: [],
    harkonnenDiscard: [],
    corrinoDiscard: [],
  };
}

export function getOppositeDeck(side: PlanningDeckSide): PlanningDeckSide {
  return side === 'HARKONNEN' ? 'CORRINO' : 'HARKONNEN';
}

export function getNextAlternatingDeck(
  lastDiscardDeck: PlanningDeckSide | null,
): PlanningDeckSide {
  return lastDiscardDeck === 'HARKONNEN' ? 'CORRINO' : 'HARKONNEN';
}

/**
 * Compra 1 carta do topo de House Harkonnen ou Corrino Ally.
 * Se o baralho estiver vazio, reembaralha automaticamente a respectiva pilha de descarte.
 */
export function drawFromPlanningDeck(
  decks: BotPlanningDecksState,
  side: PlanningDeckSide,
  nextInt: (maxExclusive: number) => number,
): {
  readonly cardId: string | null;
  readonly nextDecks: BotPlanningDecksState;
  readonly reshuffled: boolean;
} {
  let activePile =
    side === 'HARKONNEN' ? [...decks.harkonnenDeck] : [...decks.corrinoDeck];
  let discardPile =
    side === 'HARKONNEN'
      ? [...decks.harkonnenDiscard]
      : [...decks.corrinoDiscard];
  let reshuffled = false;

  if (activePile.length === 0 && discardPile.length > 0) {
    activePile = shuffleIds(discardPile, nextInt);
    discardPile = [];
    reshuffled = true;
  }

  if (activePile.length === 0) {
    return { cardId: null, nextDecks: decks, reshuffled: false };
  }

  const [cardId, ...rest] = activePile;
  const nextDecks: BotPlanningDecksState =
    side === 'HARKONNEN'
      ? {
          ...decks,
          harkonnenDeck: rest,
          harkonnenDiscard: discardPile,
        }
      : {
          ...decks,
          corrinoDeck: rest,
          corrinoDiscard: discardPile,
        };

  return {
    cardId: cardId ?? null,
    nextDecks,
    reshuffled,
  };
}

export function pushCardToFactionDiscard(
  decks: BotPlanningDecksState,
  cardId: string,
  fallbackSide?: PlanningDeckSide,
): {
  readonly nextDecks: BotPlanningDecksState;
  readonly deck: PlanningDeckSide;
} {
  const deck: PlanningDeckSide =
    getBotCardById(cardId)?.deck ?? fallbackSide ?? 'HARKONNEN';
  const nextDecks: BotPlanningDecksState =
    deck === 'HARKONNEN'
      ? { ...decks, harkonnenDiscard: [...decks.harkonnenDiscard, cardId] }
      : { ...decks, corrinoDiscard: [...decks.corrinoDiscard, cardId] };
  return { nextDecks, deck };
}

/**
 * Fase 0 (Início do Round — Mahdi Solo): adiciona 1 carta House Harkonnen + 1 Corrino Ally
 * ao Reinforcements Deck (face-down).
 */
export function addRoundStartReinforcementsToDecks(
  decks: BotPlanningDecksState,
  nextInt: (maxExclusive: number) => number,
): {
  readonly nextDecks: BotPlanningDecksState;
  readonly addedCount: number;
} {
  let working = decks;
  const added: string[] = [];

  const drawH = drawFromPlanningDeck(working, 'HARKONNEN', nextInt);
  working = drawH.nextDecks;
  if (drawH.cardId) added.push(drawH.cardId);

  const drawC = drawFromPlanningDeck(working, 'CORRINO', nextInt);
  working = drawC.nextDecks;
  if (drawC.cardId) added.push(drawC.cardId);

  return {
    nextDecks: {
      ...working,
      reinforcementsDeck: [...working.reinforcementsDeck, ...added],
    },
    addedCount: added.length,
  };
}

/**
 * Adiciona 1 carta ao Reinforcements Deck quando o jogador Atreides revela voluntariamente
 * um Sietch ou Deployment Token (bloqueado se Spacing Guild Ban estiver ativo!).
 */
export function addVoluntaryRevealReinforcement(
  session: GameSession,
  nextInt: (maxExclusive: number) => number,
): {
  readonly accepted: boolean;
  readonly reasonPt: string;
  readonly session: GameSession;
} {
  if (isScoutingBanned(session.activeBans)) {
    return {
      accepted: false,
      reasonPt:
        'Spacing Guild Ban ativo: revelações voluntárias Atreides NÃO adicionam cartas ao Reinforcements Deck.',
      session,
    };
  }

  if (session.config.botDeckMode === 'PHYSICAL') {
    const next: GameSession = {
      ...session,
      reinforcementsDeckCount: session.reinforcementsDeckCount + 1,
    };
    return {
      accepted: true,
      reasonPt: '+1 carta adicionada ao Reinforcements Deck (modo físico).',
      session: appendMatchLog(
        next,
        'BOT_CARD',
        `Revelação voluntária Atreides: +1 carta ao Reinforcements Deck (total ${next.reinforcementsDeckCount}).`,
      ),
    };
  }

  const targetDeck = getNextAlternatingDeck(session.lastDiscardDeck);
  const draw = drawFromPlanningDeck(session.botDecks, targetDeck, nextInt);
  if (!draw.cardId) {
    return {
      accepted: false,
      reasonPt: 'Não há mais cartas disponíveis nos decks de Planejamento do Bot.',
      session,
    };
  }

  const nextReinforcements = [...draw.nextDecks.reinforcementsDeck, draw.cardId];
  const nextDecks: BotPlanningDecksState = {
    ...draw.nextDecks,
    reinforcementsDeck: nextReinforcements,
  };
  const next: GameSession = {
    ...session,
    botDecks: nextDecks,
    reinforcementsDeckCount: nextReinforcements.length,
  };
  return {
    accepted: true,
    reasonPt: `+1 carta (${targetDeck === 'HARKONNEN' ? 'House Harkonnen' : 'Corrino Ally'}) adicionada ao Reinforcements Deck (${nextReinforcements.length} cartas).`,
    session: appendMatchLog(
      next,
      'BOT_CARD',
      `Revelação voluntária Atreides: +1 carta do deck ${targetDeck === 'HARKONNEN' ? 'House Harkonnen' : 'Corrino Ally'} ao Reinforcements Deck (${nextReinforcements.length} cartas).`,
    ),
  };
}

/**
 * Ajusta o Reinforcements Deck (+N compra cartas reais alternadas; -N descarta cartas reais do topo
 * para os respectivos descartes Harkonnen/Corrino e atualiza lastDiscardDeck).
 */
export function adjustReinforcementsDeckSession(
  session: GameSession,
  delta: number,
  nextInt: (maxExclusive: number) => number,
): {
  readonly session: GameSession;
  readonly discardedCardNames: readonly string[];
} {
  if (delta === 0) return { session, discardedCardNames: [] };

  if (session.config.botDeckMode === 'PHYSICAL') {
    const nextCount = Math.max(0, session.reinforcementsDeckCount + delta);
    return {
      session: { ...session, reinforcementsDeckCount: nextCount },
      discardedCardNames: [],
    };
  }

  let workingDecks = session.botDecks;
  let lastDiscardDeck = session.lastDiscardDeck;
  const discardedCardNames: string[] = [];

  if (delta > 0) {
    let nextSide = getNextAlternatingDeck(lastDiscardDeck);
    for (let i = 0; i < delta; i += 1) {
      const draw = drawFromPlanningDeck(workingDecks, nextSide, nextInt);
      workingDecks = draw.nextDecks;
      if (draw.cardId) {
        workingDecks = {
          ...workingDecks,
          reinforcementsDeck: [...workingDecks.reinforcementsDeck, draw.cardId],
        };
      }
      nextSide = getOppositeDeck(nextSide);
    }
  } else {
    const toDiscard = Math.min(
      Math.abs(delta),
      workingDecks.reinforcementsDeck.length,
    );
    const remaining = [...workingDecks.reinforcementsDeck];
    for (let i = 0; i < toDiscard; i += 1) {
      const popped = remaining.pop();
      if (!popped) break;
      const pushed = pushCardToFactionDiscard(
        { ...workingDecks, reinforcementsDeck: remaining },
        popped,
      );
      workingDecks = pushed.nextDecks;
      lastDiscardDeck = pushed.deck;
      discardedCardNames.push(getBotCardById(popped)?.nameEn ?? popped);
    }
    workingDecks = { ...workingDecks, reinforcementsDeck: remaining };
  }

  let nextSession: GameSession = {
    ...session,
    botDecks: workingDecks,
    reinforcementsDeckCount: workingDecks.reinforcementsDeck.length,
    lastDiscardDeck,
  };

  if (discardedCardNames.length > 0) {
    nextSession = appendMatchLog(
      nextSession,
      'BOT_CARD',
      `Reinforcements Deck descartou ${discardedCardNames.length} carta(s): ${discardedCardNames.join(', ')} (restam ${nextSession.reinforcementsDeckCount}).`,
    );
  }

  return { session: nextSession, discardedCardNames };
}

function purgeThufirFromTankIfNeeded(
  tank: GameSession['regenerationTank'],
  thufirRemoved: boolean,
): GameSession['regenerationTank'] {
  if (!thufirRemoved) return tank;
  return [
    tank[0] === 'THUFIR_HAWAT' ? null : tank[0],
    tank[1] === 'THUFIR_HAWAT' ? null : tank[1],
    tank[2] === 'THUFIR_HAWAT' ? null : tank[2],
    tank[3] === 'THUFIR_HAWAT' ? null : tank[3],
  ];
}

export function previewNextMentatMode(session: GameSession): {
  readonly mode: MentatResolutionMode;
  readonly labelPt: string;
  readonly drawPlan: readonly PlanningDeckSide[];
  readonly spentLeader?: HarkonnenNamedLeader;
} {
  if (getBotLeaderAvailability('THUFIR_HAWAT', session) === 'READY') {
    return {
      mode: 'THUFIR_HAWAT',
      labelPt: 'Especial Thufir Hawat · 3 cartas House Harkonnen',
      drawPlan: ['HARKONNEN', 'HARKONNEN', 'HARKONNEN'],
      spentLeader: 'THUFIR_HAWAT',
    };
  }
  if (getBotLeaderAvailability('GAIUS_HELEN_MOHIAM', session) === 'READY') {
    return {
      mode: 'GAIUS_HELEN_MOHIAM',
      labelPt: 'Especial Gaius Helen Mohiam · 3 cartas Corrino Ally',
      drawPlan: ['CORRINO', 'CORRINO', 'CORRINO'],
      spentLeader: 'GAIUS_HELEN_MOHIAM',
    };
  }
  const first = getNextAlternatingDeck(session.lastDiscardDeck);
  const second = getOppositeDeck(first);
  return {
    mode: 'REGULAR',
    labelPt: `Mentat Regular · 2 cartas alternadas (${first === 'HARKONNEN' ? 'Harkonnen → Corrino' : 'Corrino → Harkonnen'})`,
    drawPlan: [first, second],
  };
}

/**
 * Executa a compra aleatória da Ação MENTAT do Bot (respeitando overrides Solo de Thufir/Mohiam),
 * separa automaticamente Hawat's Scheming e monta a fila de resolução interativa.
 */
export function startAutomatedMentat(
  session: GameSession,
  nextInt: (maxExclusive: number) => number,
): GameSession {
  const plan = previewNextMentatMode(session);
  let workingDecks = session.botDecks;
  let hawatCount = session.hawatSchemingCount;
  const queue: MentatDrawnCardItem[] = [];
  const drawnTitles: string[] = [];

  for (let i = 0; i < plan.drawPlan.length; i += 1) {
    const side = plan.drawPlan[i]!;
    const draw = drawFromPlanningDeck(workingDecks, side, nextInt);
    workingDecks = draw.nextDecks;
    if (!draw.cardId) continue;

    const spec = getBotCardById(draw.cardId);
    const instanceId = `mentat-r${session.round}-${session.matchLog.length}-${i}-${draw.cardId}`;
    drawnTitles.push(spec?.nameEn ?? draw.cardId);

    if (draw.cardId === 'hawats_scheming') {
      hawatCount = Math.min(3, hawatCount + 1);
      queue.push({
        instanceId,
        cardId: draw.cardId,
        deck: side,
        status: 'SET_ASIDE_HAWAT',
        appliedStepsPt: [
          `Separada automaticamente no contador Hawat's Scheming (${hawatCount}/3).`,
          ...(hawatCount >= 2
            ? [
                'Thufir Hawat removido permanentemente → Gaius Helen Mohiam entrou em jogo!',
              ]
            : []),
        ],
      });
    } else {
      queue.push({
        instanceId,
        cardId: draw.cardId,
        deck: side,
        status: 'PENDING',
      });
    }
  }

  const spentLeaderCards =
    plan.spentLeader && !session.spentLeaderCards.includes(plan.spentLeader)
      ? [...session.spentLeaderCards, plan.spentLeader]
      : session.spentLeaderCards;

  const activeMentat: MentatResolutionState = {
    mode: plan.mode,
    modeLabelPt: plan.labelPt,
    queue,
  };

  const nextSession: GameSession = {
    ...session,
    botDecks: workingDecks,
    reinforcementsDeckCount:
      session.config.botDeckMode === 'DIGITAL'
        ? workingDecks.reinforcementsDeck.length
        : session.reinforcementsDeckCount,
    hawatSchemingCount: hawatCount,
    hawatSchemingSetAside: hawatCount > 0,
    regenerationTank: purgeThufirFromTankIfNeeded(
      session.regenerationTank,
      hawatCount >= 2,
    ),
    spentLeaderCards,
    activeMentat,
  };

  return appendMatchLog(
    nextSession,
    'BOT_CARD',
    `Ação Mentat (${plan.labelPt}): sorteou ${drawnTitles.length > 0 ? drawnTitles.join(' · ') : 'nenhuma carta'}.`,
  );
}

/**
 * Resolve 1 carta da fila do Mentat:
 * - APPLY_ON_MAP: aplica efeito automático no mapa (via bot_card_executor) + descarta no deck correto
 * - MARK_MANUAL_DONE: marca resolvida na mesa + descarta no deck correto
 * - SEND_TO_REINFORCEMENTS: envia a carta sem efeito ao Reinforcements Deck (Regra Solo C)
 *
 * Também dispara automaticamente a regra de cadeia "+1 Planning card" do deck oposto (Solo p. 40)!
 */
export function resolveMentatQueueCard(
  session: GameSession,
  instanceId: string,
  action: MentatCardResolutionAction,
  nextInt: (maxExclusive: number) => number,
): GameSession {
  const activeMentat = session.activeMentat;
  if (!activeMentat) return session;

  const item = activeMentat.queue.find((q) => q.instanceId === instanceId);
  if (!item || item.status !== 'PENDING') return session;

  const cardSpec = getBotCardById(item.cardId);
  const cardName = cardSpec?.nameEn ?? item.cardId;

  // Avalia antes da resolução se a carta encadeia +1 carta do deck oposto
  const shouldChainExtraCard = (() => {
    if (action === 'SEND_TO_REINFORCEMENTS' || !cardSpec?.chainsExtraCard) {
      return false;
    }
    if (cardSpec.id === 'beloved_feyd_rautha') {
      return !(session.supremacy >= 6 || session.feydEnteredEarly);
    }
    if (cardSpec.id.startsWith('rage_overcame_shaddam_iv')) {
      return !session.emperorShaddamInPlay;
    }
    return true;
  })();

  let workingSession = session;
  let recordedAppliedSteps: readonly string[] | undefined;
  let recordedManualFollowUp: readonly string[] | undefined;
  let recordedCombatTrigger: MentatDrawnCardItem['combatTrigger'];

  if (action === 'APPLY_ON_MAP') {
    const preview = previewBotCardExecution(item.cardId, workingSession);
    if (preview && preview.canAutoApply) {
      workingSession = preview.proposedSession;
      recordedAppliedSteps = preview.appliedStepsPt;
      recordedManualFollowUp = preview.manualFollowUpPt;
      recordedCombatTrigger = preview.combatTrigger;
    } else {
      workingSession = appendMatchLog(
        workingSession,
        'BOT_CARD',
        `Mentat · "${cardName}" marcada como aplicada.`,
      );
      recordedAppliedSteps = preview?.appliedStepsPt ?? [];
      recordedManualFollowUp = preview?.manualFollowUpPt ?? [];
      recordedCombatTrigger = preview?.combatTrigger;
    }
    const pushed = pushCardToFactionDiscard(
      workingSession.botDecks,
      item.cardId,
      item.deck,
    );
    workingSession = {
      ...workingSession,
      botDecks: pushed.nextDecks,
      lastDiscardDeck: pushed.deck,
    };
  } else if (action === 'MARK_MANUAL_DONE') {
    const pushed = pushCardToFactionDiscard(
      workingSession.botDecks,
      item.cardId,
      item.deck,
    );
    workingSession = appendMatchLog(
      {
        ...workingSession,
        botDecks: pushed.nextDecks,
        lastDiscardDeck: pushed.deck,
      },
      'BOT_CARD',
      `Mentat · "${cardName}" resolvida na mesa e descartada.`,
    );
    recordedAppliedSteps = ['Marcada como resolvida manualmente na mesa física.'];
  } else {
    // Regra Solo C: se nenhuma parte da carta puder ser resolvida, vai para o Reinforcements Deck!
    const nextReinforcements = [
      ...workingSession.botDecks.reinforcementsDeck,
      item.cardId,
    ];
    workingSession = appendMatchLog(
      {
        ...workingSession,
        botDecks: {
          ...workingSession.botDecks,
          reinforcementsDeck: nextReinforcements,
        },
        reinforcementsDeckCount:
          workingSession.config.botDeckMode === 'DIGITAL'
            ? nextReinforcements.length
            : workingSession.reinforcementsDeckCount + 1,
      },
      'BOT_CARD',
      `Mentat · "${cardName}" sem efeito → enviada ao Reinforcements Deck (${nextReinforcements.length} cartas).`,
    );
    recordedAppliedSteps = [
      `Sem efeito aplicável no mapa → enviada ao Reinforcements Deck (total ${workingSession.reinforcementsDeckCount} carta(s)).`,
    ];
  }

  const nextStatus =
    action === 'SEND_TO_REINFORCEMENTS' ? 'SENT_TO_REINFORCEMENTS' : 'APPLIED';
  let nextQueue: MentatDrawnCardItem[] = activeMentat.queue.map((q) =>
    q.instanceId === instanceId
      ? {
          ...q,
          status: nextStatus,
          ...(recordedAppliedSteps && recordedAppliedSteps.length > 0
            ? { appliedStepsPt: recordedAppliedSteps }
            : {}),
          ...(recordedManualFollowUp && recordedManualFollowUp.length > 0
            ? { manualFollowUpPt: recordedManualFollowUp }
            : {}),
          ...(recordedCombatTrigger
            ? { combatTrigger: recordedCombatTrigger }
            : {}),
        }
      : q,
  );

  // Regra de Cadeia (Solo p. 40): compra automaticamente +1 carta do deck oposto!
  if (shouldChainExtraCard) {
    const opposite = getOppositeDeck(item.deck);
    const chainedDraw = drawFromPlanningDeck(
      workingSession.botDecks,
      opposite,
      nextInt,
    );
    workingSession = {
      ...workingSession,
      botDecks: chainedDraw.nextDecks,
    };
    if (chainedDraw.cardId) {
      const chainedSpec = getBotCardById(chainedDraw.cardId);
      const chainedInstanceId = `${instanceId}-chain-${chainedDraw.cardId}`;
      if (chainedDraw.cardId === 'hawats_scheming') {
        const nextHawat = Math.min(3, workingSession.hawatSchemingCount + 1);
        workingSession = {
          ...workingSession,
          hawatSchemingCount: nextHawat,
          hawatSchemingSetAside: nextHawat > 0,
          regenerationTank: purgeThufirFromTankIfNeeded(
            workingSession.regenerationTank,
            nextHawat >= 2,
          ),
        };
        nextQueue = [
          ...nextQueue,
          {
            instanceId: chainedInstanceId,
            cardId: chainedDraw.cardId,
            deck: opposite,
            status: 'SET_ASIDE_HAWAT',
            chainedFrom: cardName,
          },
        ];
      } else {
        nextQueue = [
          ...nextQueue,
          {
            instanceId: chainedInstanceId,
            cardId: chainedDraw.cardId,
            deck: opposite,
            status: 'PENDING',
            chainedFrom: cardName,
          },
        ];
      }
      workingSession = appendMatchLog(
        workingSession,
        'BOT_CARD',
        `Cadeia de "${cardName}": sacou automaticamente "${chainedSpec?.nameEn ?? chainedDraw.cardId}" do deck ${opposite === 'HARKONNEN' ? 'House Harkonnen' : 'Corrino Ally'}!`,
      );
    }
  }

  return {
    ...workingSession,
    activeMentat: {
      ...activeMentat,
      queue: nextQueue,
    },
  };
}

/**
 * Resolve automaticamente todas as cartas PENDENTES da fila Mentat (incluindo eventuais
 * cartas encadeadas "+1 Planning card"):
 * - Cartas com efeito aplicável no mapa → APPLY_ON_MAP
 * - Cartas sem alvo/efeito válido no mapa (ex.: Hunter-Seeker sem líder no setor) → SEND_TO_REINFORCEMENTS (Regra Solo C)
 * - Cartas que dependem exclusivamente de estado físico da mesa (ex.: Reports of Traitors — dado House físico) permanecem PENDING com instrução clara.
 */
export function resolveAllPendingMentatCards(
  session: GameSession,
  nextInt: (maxExclusive: number) => number,
): GameSession {
  let working = session;
  const skippedIds = new Set<string>();

  for (let guard = 0; guard < 12; guard += 1) {
    const queue = working.activeMentat?.queue ?? [];
    const nextPending = queue.find(
      (q) => q.status === 'PENDING' && !skippedIds.has(q.instanceId),
    );
    if (!nextPending) break;

    const preview = previewBotCardExecution(nextPending.cardId, working);
    if (preview?.canAutoApply) {
      working = resolveMentatQueueCard(
        working,
        nextPending.instanceId,
        'APPLY_ON_MAP',
        nextInt,
      );
    } else if (nextPending.cardId === 'reports_of_traitors') {
      // Depende do jogador verificar fisicamente se tem dado House não gasto
      skippedIds.add(nextPending.instanceId);
    } else {
      working = resolveMentatQueueCard(
        working,
        nextPending.instanceId,
        'SEND_TO_REINFORCEMENTS',
        nextInt,
      );
    }
  }

  return working;
}

/**
 * Execução completa em 1 toque da Ação MENTAT: sorteia as cartas corretas
 * (Regular 2 / Thufir 3 / Mohiam 3), aplica tudo que é automático no Mapa (inclusive cadeias),
 * roteia cartas sem efeito para Reinforcements Deck e mantém o relatório completo visível.
 */
export function startAndAutoResolveMentat(
  session: GameSession,
  nextInt: (maxExclusive: number) => number,
): GameSession {
  const started = startAutomatedMentat(session, nextInt);
  return resolveAllPendingMentatCards(started, nextInt);
}
