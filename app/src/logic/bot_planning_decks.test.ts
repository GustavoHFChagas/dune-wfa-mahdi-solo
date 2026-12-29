import { describe, expect, it } from 'vitest';
import {
  addVoluntaryRevealReinforcement,
  adjustReinforcementsDeckSession,
  buildCanonicalPlanningDeckIds,
  createInitialBotDecks,
  drawFromPlanningDeck,
  resolveMentatQueueCard,
  startAndAutoResolveMentat,
  startAutomatedMentat,
} from './bot_planning_decks';
import {
  createInitialGameSession,
  drawRoundStartSetup,
  setHawatSchemingCount,
  toggleImperiumBan,
} from './round_engine';

const zeroRng = () => 0;

describe('bot_planning_decks (PR 3B — Reinforcements Deck & Automated Mentat)', () => {
  it('builds exact 18 House Harkonnen + 18 Corrino Ally physical cards (36 total, 3 Hawats Scheming)', () => {
    const hark = buildCanonicalPlanningDeckIds('HARKONNEN');
    const corr = buildCanonicalPlanningDeckIds('CORRINO');
    expect(hark).toHaveLength(18);
    expect(corr).toHaveLength(18);
    expect(hark.filter((id) => id === 'hawats_scheming')).toHaveLength(3);
  });

  it('Phase 0 draws 1 Harkonnen + 1 Corrino real cards into Reinforcements Deck and discards route back to real piles', () => {
    const base = createInitialGameSession(zeroRng);
    expect(base.botDecks.harkonnenDeck).toHaveLength(18);
    expect(base.botDecks.corrinoDeck).toHaveLength(18);
    expect(base.botDecks.reinforcementsDeck).toHaveLength(0);

    const afterPhase0 = drawRoundStartSetup(base, zeroRng);
    expect(afterPhase0.botDecks.harkonnenDeck).toHaveLength(17);
    expect(afterPhase0.botDecks.corrinoDeck).toHaveLength(17);
    expect(afterPhase0.botDecks.reinforcementsDeck).toHaveLength(2);
    expect(afterPhase0.reinforcementsDeckCount).toBe(2);

    // Descarta 2 cartas em combate → voltam para os descartes corretos e atualizam lastDiscardDeck
    const { session: afterDiscard, discardedCardNames } =
      adjustReinforcementsDeckSession(afterPhase0, -2, zeroRng);
    expect(discardedCardNames).toHaveLength(2);
    expect(afterDiscard.botDecks.reinforcementsDeck).toHaveLength(0);
    expect(afterDiscard.reinforcementsDeckCount).toBe(0);
    expect(
      afterDiscard.botDecks.harkonnenDiscard.length +
        afterDiscard.botDecks.corrinoDiscard.length,
    ).toBe(2);
    expect(afterDiscard.lastDiscardDeck).not.toBeNull();
  });

  it('blocks voluntary reveal reinforcement when Spacing Guild Ban is active', () => {
    const base = createInitialGameSession(zeroRng);
    const allowed = addVoluntaryRevealReinforcement(base, zeroRng);
    expect(allowed.accepted).toBe(true);
    expect(allowed.session.botDecks.reinforcementsDeck).toHaveLength(1);

    const banned = toggleImperiumBan(allowed.session, 'SPACING_GUILD');
    const blocked = addVoluntaryRevealReinforcement(banned, zeroRng);
    expect(blocked.accepted).toBe(false);
    expect(blocked.session.botDecks.reinforcementsDeck).toHaveLength(1);
  });

  it('automatically reshuffles discard pile when a planning deck runs dry', () => {
    const emptyWithDiscard = {
      ...createInitialBotDecks(zeroRng),
      harkonnenDeck: [],
      harkonnenDiscard: ['sandmasters', 'forced_recruitment'],
    };
    const draw = drawFromPlanningDeck(emptyWithDiscard, 'HARKONNEN', zeroRng);
    expect(draw.reshuffled).toBe(true);
    expect(draw.cardId).not.toBeNull();
    expect(draw.nextDecks.harkonnenDeck).toHaveLength(1);
    expect(draw.nextDecks.harkonnenDiscard).toHaveLength(0);
  });

  it('runs Mentat Regular (2 alternating), Thufir override (3 Harkonnen), and Mohiam override (3 Corrino)', () => {
    // Regular (Supremacy 0, sem Thufir)
    const base = createInitialGameSession(zeroRng);
    const regular = startAutomatedMentat(base, zeroRng);
    expect(regular.activeMentat?.mode).toBe('REGULAR');
    expect(regular.activeMentat?.queue).toHaveLength(2);
    expect(regular.activeMentat?.queue[0]?.deck).toBe('HARKONNEN');
    expect(regular.activeMentat?.queue[1]?.deck).toBe('CORRINO');

    // Thufir Hawat READY (Supremacy 1)
    const withThufir = { ...base, supremacy: 1 };
    const thufirMentat = startAutomatedMentat(withThufir, zeroRng);
    expect(thufirMentat.activeMentat?.mode).toBe('THUFIR_HAWAT');
    expect(thufirMentat.activeMentat?.queue).toHaveLength(3);
    expect(
      thufirMentat.activeMentat?.queue.every((q) => q.deck === 'HARKONNEN'),
    ).toBe(true);
    expect(thufirMentat.spentLeaderCards).toContain('THUFIR_HAWAT');

    // Gaius Helen Mohiam READY (2 Hawat's Scheming separadas)
    const withMohiam = setHawatSchemingCount(withThufir, 2);
    const mohiamMentat = startAutomatedMentat(withMohiam, zeroRng);
    expect(mohiamMentat.activeMentat?.mode).toBe('GAIUS_HELEN_MOHIAM');
    expect(mohiamMentat.activeMentat?.queue).toHaveLength(3);
    expect(
      mohiamMentat.activeMentat?.queue.every((q) => q.deck === 'CORRINO'),
    ).toBe(true);
    expect(mohiamMentat.spentLeaderCards).toContain('GAIUS_HELEN_MOHIAM');
  });

  it('auto-separates Hawat Scheming, supports SEND_TO_REINFORCEMENTS, and chains +1 card from opposite deck', () => {
    const base = createInitialGameSession(zeroRng);
    // Força topo de Harkonnen = hawats_scheming e topo de Corrino = rage_overcame_shaddam_iv_a
    const rigged = {
      ...base,
      botDecks: {
        ...base.botDecks,
        harkonnenDeck: ['hawats_scheming', 'sandmasters', 'forced_recruitment'],
        corrinoDeck: ['rage_overcame_shaddam_iv_a', 'imperial_sardaukar'],
      },
    };

    const started = startAutomatedMentat(rigged, zeroRng);
    expect(started.hawatSchemingCount).toBe(1);
    expect(started.activeMentat?.queue[0]?.status).toBe('SET_ASIDE_HAWAT');
    expect(started.activeMentat?.queue[1]?.cardId).toBe(
      'rage_overcame_shaddam_iv_a',
    );
    expect(started.activeMentat?.queue[1]?.status).toBe('PENDING');

    // Aplica Rage Overcame Shaddam IV → ativa Emperor Shaddam IV E encadeia automaticamente +1 carta de HARKONNEN!
    const shaddamItemId = started.activeMentat!.queue[1]!.instanceId;
    const afterResolve = resolveMentatQueueCard(
      started,
      shaddamItemId,
      'APPLY_ON_MAP',
      zeroRng,
    );
    expect(afterResolve.emperorShaddamInPlay).toBe(true);
    expect(afterResolve.activeMentat?.queue).toHaveLength(3);
    expect(afterResolve.activeMentat?.queue[2]?.deck).toBe('HARKONNEN');
    expect(afterResolve.activeMentat?.queue[2]?.cardId).toBe('sandmasters');
    expect(afterResolve.activeMentat?.queue[2]?.chainedFrom).toContain(
      'Shaddam',
    );

    // Envia a carta encadeada sem efeito para o Reinforcements Deck
    const chainedId = afterResolve.activeMentat!.queue[2]!.instanceId;
    const sentToReinf = resolveMentatQueueCard(
      afterResolve,
      chainedId,
      'SEND_TO_REINFORCEMENTS',
      zeroRng,
    );
    expect(sentToReinf.botDecks.reinforcementsDeck).toContain('sandmasters');
    expect(sentToReinf.reinforcementsDeckCount).toBe(1);
  });

  it('startAndAutoResolveMentat resolve tudo em 1 toque (incluindo cadeia), roteia cartas sem efeito para Reinforcements e persiste relatório detalhado', () => {
    const base = createInitialGameSession(zeroRng);
    // Topo Harkonnen = sandmasters (3 Harvesters + 1 Reinf), Topo Corrino = hunter_seeker (sem alvo -> vai para Reinforcements!)
    const rigged = {
      ...base,
      botDecks: {
        ...base.botDecks,
        harkonnenDeck: ['sandmasters', 'forced_recruitment'],
        corrinoDeck: ['hunter_seeker', 'hope_clouds_observation'],
      },
    };

    const resolved = startAndAutoResolveMentat(rigged, zeroRng);
    expect(resolved.activeMentat?.queue).toHaveLength(2);
    expect(resolved.activeMentat?.queue[0]?.status).toBe('APPLIED');
    expect(
      (resolved.activeMentat?.queue[0]?.appliedStepsPt?.length ?? 0),
    ).toBeGreaterThan(0);
    // Hunter-Seeker sem líder no setor foi enviada automaticamente ao Reinforcements Deck!
    expect(resolved.activeMentat?.queue[1]?.status).toBe(
      'SENT_TO_REINFORCEMENTS',
    );
    expect(resolved.botDecks.reinforcementsDeck).toContain('hunter_seeker');
  });
});
