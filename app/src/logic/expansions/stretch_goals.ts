import type { BoardState } from '../../models/board';
import {
  DEFAULT_APP_CONTROLS,
  DEFAULT_DESERT_WAR_STATE,
  DEFAULT_POSSIBLE_FUTURES_CONFIG,
  DEFAULT_SMUGGLERS_STATE,
  DEFAULT_SPACING_GUILD_STATE,
  DEFAULT_STRETCH_GOALS_STATE,
  type ActionDieFace,
  type AppControlPresetId,
  type AppControlsConfig,
  type BotPlanningCardSpec,
  type CombatStrip,
  type GameConfig,
  type GameModeId,
  type GameSession,
  type OuterSectorId,
  type PossibleFuturesConfig,
  type PossibleFuturesPrimaryScenario,
} from '../../models/game';
import { ARRAKIS_AREA_BY_ID } from '../arrakis_map';
import { appendMatchLog } from '../match_log';

export interface PossibleFuturesScenarioSpec {
  readonly id: PossibleFuturesPrimaryScenario;
  readonly numberLabel: string;
  readonly nameEn: string;
  readonly summaryPt: string;
  readonly setupBulletsPt: readonly string[];
  readonly specialRulesPt: readonly string[];
  readonly replacesHawatCardsWith?: readonly [string, string, string];
  readonly mohiamAtSupremacy8?: boolean;
  readonly removesHarkonnenThufir?: boolean;
  readonly removesBaronHarkonnen?: boolean;
  readonly blocksPaulMuaddib?: boolean;
}

export interface PossibleFuturesLeaderSpec {
  readonly id: string;
  readonly name: string;
  readonly faction: 'HARKONNEN' | 'ATREIDES';
  readonly scenarioLabel: string;
  readonly actionBox: ActionDieFace | null;
  readonly combatStrip: CombatStrip;
  readonly entryRulePt: string;
  readonly specialActionPt: string;
  readonly miniAssetKey:
    | 'piterDeVries'
    | 'countFenring'
    | 'iakinNefud'
    | 'ladyFenring'
    | 'princessIrulan'
    | 'drYueh'
    | 'duncanIdaho'
    | 'lietKynes'
    | 'dukeLeto'
    | 'thufirHawatAtreides'
    | 'jamis';
}

export const OUTER_SECTOR_LABELS_PT: Record<OuterSectorId, string> = {
  OUTER_NW: 'Outer North-West (NO)',
  OUTER_NE: 'Outer North-East (NE)',
  OUTER_SE: 'Outer South-East (SE)',
  OUTER_SW: 'Outer South-West (SO)',
};

export const POSSIBLE_FUTURES_HARKONNEN_CARDS: readonly BotPlanningCardSpec[] = [
  {
    id: 'pf1_twisted_mentat_1',
    deck: 'HARKONNEN',
    nameEn: 'Twisted Mentat (Reveal & Move/Attack)',
    copies: 1,
    printedTextEn:
      'Reveal 2 Deployment tokens of your choice on the board. Then, move or attack with the Legion containing Piter De Vries.',
    summaryPt:
      '[PF #1] Revela 2 Deployment Tokens Atreides no tabuleiro e move ou ataca com a Legião contendo Piter De Vries.',
    soloStepsPt: [
      'Revele 2 Deployment Tokens Atreides mais próximos de legiões Harkonnen (salvo Spacing Guild Ban).',
      'Avalie Critério A (atacar/mover rumo ao Target Sietch) com a Legião que contém Piter De Vries.',
    ],
    tags: ['SPECIAL', 'LEADER', 'MOVE', 'ATTACK'],
  },
  {
    id: 'pf1_twisted_mentat_2',
    deck: 'HARKONNEN',
    nameEn: 'Twisted Mentat (Discard 2 & Place Piter)',
    copies: 1,
    printedTextEn:
      'Force your opponent to discard 2 random Planning cards from their hand. Then, place Piter De Vries in any Legion.',
    summaryPt:
      '[PF #1] Força Atreides a descartar 2 Planning Cards aleatórias da mão e coloca Piter De Vries em qualquer Legião.',
    soloStepsPt: [
      'Descarte 2 cartas aleatórias da sua mão Atreides.',
      'Posicione Piter De Vries na Legião Harkonnen com maior Combat Power mais próxima do Target Sietch.',
    ],
    tags: ['SPECIAL', 'LEADER'],
  },
  {
    id: 'pf1_twisted_mentat_3',
    deck: 'HARKONNEN',
    nameEn: 'Twisted Mentat (Shuffle Prescience & Move)',
    copies: 1,
    printedTextEn:
      'Shuffle back in the deck 1 random revealed Prescience card. Then, move the Legion including Piter De Vries.',
    summaryPt:
      '[PF #1] Embaralha de volta 1 carta de Prescience revelada aleatória e move a Legião de Piter De Vries.',
    soloStepsPt: [
      'Escolha aleatoriamente 1 carta de Prescience revelada e embaralhe-a de volta no deck de Prescience.',
      'Mova a Legião que contém Piter De Vries em direção ao Target Sietch (Critério A3).',
    ],
    tags: ['SPECIAL', 'LEADER', 'MOVE'],
  },
  {
    id: 'pf2_guard_captain_1',
    deck: 'HARKONNEN',
    nameEn: 'Guard Captain (+2 Elites with Baron)',
    copies: 1,
    printedTextEn:
      'Iakin Nefud enters play. Then, play another Planning card. — If already in play: Place Iakin Nefud and 2 Elite Units in the Legion containing Baron Harkonnen.',
    summaryPt:
      '[PF #2] Iakin Nefud entra em jogo (+ joga outra carta); se já estiver em jogo, entra com +2 Elites na Legião do Barão.',
    soloStepsPt: [
      'Se Iakin Nefud AINDA NÃO entrou em jogo: ative Iakin Nefud (slot MENTAT) e saque/resolva imediatamente outra Planning Card.',
      'Se já está em jogo: coloque Iakin Nefud + 2 Elite Units na Legião contendo Baron Harkonnen (respeitando Stacking Limit).',
    ],
    tags: ['LEADER', 'DEPLOY', 'PLAY_EXTRA'],
    chainsExtraCard: true,
  },
  {
    id: 'pf2_guard_captain_2',
    deck: 'HARKONNEN',
    nameEn: 'Guard Captain (+1 Elite in any Legion)',
    copies: 1,
    printedTextEn:
      'Iakin Nefud enters play. Then, play another Planning card. — If already in play: Place Iakin Nefud and 1 Elite Unit in a Legion of your choice.',
    summaryPt:
      '[PF #2] Iakin Nefud entra em jogo (+ joga outra carta); se já estiver em jogo, entra com +1 Elite em uma Legião.',
    soloStepsPt: [
      'Se Iakin Nefud AINDA NÃO entrou em jogo: ative Iakin Nefud (slot MENTAT) e saque/resolva imediatamente outra Planning Card.',
      'Se já está em jogo: coloque Iakin Nefud + 1 Elite Unit na Legião Harkonnen mais próxima do Target Sietch com espaço.',
    ],
    tags: ['LEADER', 'DEPLOY', 'PLAY_EXTRA'],
    chainsExtraCard: true,
  },
  {
    id: 'pf2_guard_captain_3',
    deck: 'HARKONNEN',
    nameEn: 'Guard Captain (Place & Move/Attack)',
    copies: 1,
    printedTextEn:
      'Iakin Nefud enters play. Then, play another Planning card. — If already in play: Place Iakin Nefud in a Legion of your choice. Then, move or attack with this Legion.',
    summaryPt:
      '[PF #2] Iakin Nefud entra em jogo (+ joga outra carta); se já estiver em jogo, entra em uma Legião e move ou ataca.',
    soloStepsPt: [
      'Se Iakin Nefud AINDA NÃO entrou em jogo: ative Iakin Nefud (slot MENTAT) e saque/resolva imediatamente outra Planning Card.',
      'Se já está em jogo: coloque Iakin Nefud na melhor Legião e resolva Critério A (atacar/mover rumo ao Target Sietch).',
    ],
    tags: ['LEADER', 'MOVE', 'ATTACK', 'PLAY_EXTRA'],
    chainsExtraCard: true,
  },
  {
    id: 'pf4_bg_ways_1',
    deck: 'HARKONNEN',
    nameEn: 'Trained in the Bene Gesserit Ways (Shuffle 2 Prescience)',
    copies: 1,
    printedTextEn:
      'Lady Fenring enters play. Then, play another Planning card. — If already in play: Reveal 1 Prescience card. Then, shuffle back in the deck 2 revealed Prescience cards of your choice.',
    summaryPt:
      '[PF #4] Lady Fenring entra (+ joga outra carta); se já está em jogo, revela 1 Prescience e devolve 2 reveladas ao deck.',
    soloStepsPt: [
      'Se Lady Fenring AINDA NÃO entrou em jogo: ative Lady Fenring (slot MENTAT) e saque/resolva imediatamente outra Planning Card.',
      'Se já está em jogo: revele 1 carta de Prescience e devolva 2 cartas de Prescience reveladas de volta ao deck.',
    ],
    tags: ['LEADER', 'SPECIAL', 'PLAY_EXTRA'],
    chainsExtraCard: true,
  },
  {
    id: 'pf4_bg_ways_2',
    deck: 'HARKONNEN',
    nameEn: 'Trained in the Bene Gesserit Ways (Change Action Die)',
    copies: 1,
    printedTextEn:
      'Lady Fenring enters play. Then, play another Planning card. — If already in play: As a free Action, discard this card to change 1 Harkonnen unused Action die result to a result of your choice.',
    summaryPt:
      '[PF #4] Lady Fenring entra (+ joga outra carta); se já está em jogo, altera 1 Action Die Harkonnen (no Solo, vá para Reforços se não aplicável).',
    soloStepsPt: [
      'Se Lady Fenring AINDA NÃO entrou em jogo: ative Lady Fenring (slot MENTAT) e saque/resolva imediatamente outra Planning Card.',
      'Se já está em jogo: no Mahdi Solo, use o próximo dado como Leadership/Strategy (ou envie esta carta ao Reinforcements Deck se não houver dados restantes).',
    ],
    tags: ['LEADER', 'SPECIAL', 'PLAY_EXTRA'],
    chainsExtraCard: true,
  },
  {
    id: 'pf4_bg_ways_3',
    deck: 'HARKONNEN',
    nameEn: 'Trained in the Bene Gesserit Ways (Feyd-Rautha)',
    copies: 1,
    printedTextEn:
      'Lady Fenring enters play. Then, play another Planning card. — If already in play: Feyd-Rautha enters play. If he is already in play, place him in any Legion. Then, move or attack with this Legion.',
    summaryPt:
      '[PF #4] Lady Fenring entra (+ joga outra carta); se já está em jogo, Feyd-Rautha entra (ou vai a uma Legião e move/ataca).',
    soloStepsPt: [
      'Se Lady Fenring AINDA NÃO entrou em jogo: ative Lady Fenring (slot MENTAT) e saque/resolva imediatamente outra Planning Card.',
      'Se já está em jogo: Feyd-Rautha entra em jogo (removendo Beast Rabban); se Feyd já estiver em jogo, coloque-o na melhor Legião e resolva Critério A.',
    ],
    tags: ['LEADER', 'MOVE', 'ATTACK', 'PLAY_EXTRA'],
    chainsExtraCard: true,
    entersLeader: 'FEYD_RAUTHA',
  },
] as const;

export const POSSIBLE_FUTURES_SCENARIOS: readonly PossibleFuturesScenarioSpec[] = [
  {
    id: 'NONE',
    numberLabel: 'Core',
    nameEn: 'Linha do Tempo Canônica (Sem Possible Futures principal)',
    summaryPt: 'Mantém todos os líderes e decks do Jogo Base.',
    setupBulletsPt: [],
    specialRulesPt: [],
  },
  {
    id: 'PF1_LONG_LIVE_THE_DUKE',
    numberLabel: '#1',
    nameEn: 'Long Live the Duke',
    summaryPt:
      'Duke Leto sobrevive (Atreides) e Piter De Vries lidera como Mentat (Harkonnen), sem Thufir Hawat.',
    setupBulletsPt: [
      'Atreides inicia com Duke Leto em jogo (slot HOUSE).',
      'Harkonnen inicia com Piter De Vries em jogo (slot MENTAT) e REMOVE Thufir Hawat do jogo.',
      'As 3 cartas Hawat\'s Scheming do deck House Harkonnen são substituídas automaticamente pelas 3 cartas Twisted Mentat.',
    ],
    specialRulesPt: [
      'No 1º Round, o Bot Harkonnen adiciona +1 carta House Harkonnen extra (no Solo, +1 ao Reinforcements Deck no Round 1).',
      'Gaius Helen Mohiam (ou Princess Irulan se #7 ativo) entra em jogo no passo 8 de Supremacy.',
    ],
    replacesHawatCardsWith: [
      'pf1_twisted_mentat_1',
      'pf1_twisted_mentat_2',
      'pf1_twisted_mentat_3',
    ],
    mohiamAtSupremacy8: true,
    removesHarkonnenThufir: true,
  },
  {
    id: 'PF2_MASTER_OF_ASSASSINS',
    numberLabel: '#2',
    nameEn: 'The Master of Assassins',
    summaryPt:
      'Thufir Hawat permanece fiel aos Atreides (Lady Jessica começa no Regeneration Tank) e Harkonnen usa Iakin Nefud.',
    setupBulletsPt: [
      'Atreides inicia com Thufir Hawat (versão Atreides, slot MENTAT) em jogo; Lady Jessica começa no Regeneration Tank.',
      'Remova a versão Harkonnen de Thufir Hawat do jogo.',
      'As 3 cartas Hawat\'s Scheming do deck House Harkonnen são substituídas automaticamente pelas 3 cartas Guard Captain (Iakin Nefud).',
    ],
    specialRulesPt: [
      'No 1º Round, o Bot Harkonnen recebe +1 carta House Harkonnen extra.',
      'Gaius Helen Mohiam (ou Princess Irulan se #7 ativo) entra em jogo no passo 8 de Supremacy.',
    ],
    replacesHawatCardsWith: [
      'pf2_guard_captain_1',
      'pf2_guard_captain_2',
      'pf2_guard_captain_3',
    ],
    mohiamAtSupremacy8: true,
    removesHarkonnenThufir: true,
  },
  {
    id: 'PF3_JUDGE_OF_THE_CHANGE',
    numberLabel: '#3',
    nameEn: 'The Judge of the Change',
    summaryPt:
      'Liet-Kynes e Jamis sobrevivem para os Atreides, mas Paul Atreides NÃO evolui para Paul-Muad\'Dib.',
    setupBulletsPt: [
      'Liet-Kynes inicia no Regeneration Tank Atreides (slot MENTAT).',
      'Substitua 1 Naib Leader à sua escolha no tabuleiro por Jamis.',
      'Bot Harkonnen posiciona +1 Elite Unit extra em 1 Settlement (mais próximo do Target Sietch) e +1 carta Corrino Ally.',
    ],
    specialRulesPt: [
      'Paul Atreides NÃO é substituído por Paul-Muad\'Dib quando Kwisatz Haderach atingir o passo 3.',
    ],
    blocksPaulMuaddib: true,
  },
  {
    id: 'PF4_BARON_IS_DEAD',
    numberLabel: '#4',
    nameEn: 'The Baron Is Dead',
    summaryPt:
      'Baron Harkonnen morreu! Count Fenring assume como regente com Lady Fenring entrando pelas cartas Bene Gesserit.',
    setupBulletsPt: [
      'Remova Baron Harkonnen e Thufir Hawat do jogo.',
      'Count Fenring inicia em jogo para os Harkonnen (slot HOUSE, 2 Hits em combate).',
      'As 3 cartas Hawat\'s Scheming são substituídas automaticamente pelas 3 cartas Trained in the Bene Gesserit Ways (Lady Fenring).',
    ],
    specialRulesPt: [
      'Gaius Helen Mohiam (ou Princess Irulan se #7 ativo) entra em jogo no passo 8 de Supremacy.',
      'Quando a carta Baron\'s Personal Guard for jogada, posicione Count Fenring no lugar do Barão.',
    ],
    replacesHawatCardsWith: [
      'pf4_bg_ways_1',
      'pf4_bg_ways_2',
      'pf4_bg_ways_3',
    ],
    mohiamAtSupremacy8: true,
    removesHarkonnenThufir: true,
    removesBaronHarkonnen: true,
  },
] as const;

export const POSSIBLE_FUTURES_LEADERS: readonly PossibleFuturesLeaderSpec[] = [
  {
    id: 'piter_de_vries',
    name: 'Piter De Vries',
    faction: 'HARKONNEN',
    scenarioLabel: 'PF #1',
    actionBox: 'MENTAT',
    combatStrip: { hits: 0, shields: 2 },
    entryRulePt: 'Em jogo desde o início da partida (substitui Thufir Hawat).',
    specialActionPt:
      'Compra 2 Planning Cards; força Atreides a descartar 1 Planning Card à escolha.',
    miniAssetKey: 'piterDeVries',
  },
  {
    id: 'iakin_nefud',
    name: 'Iakin Nefud',
    faction: 'HARKONNEN',
    scenarioLabel: 'PF #2',
    actionBox: 'MENTAT',
    combatStrip: { hits: 0, shields: 2 },
    entryRulePt: 'Entra em jogo quando qualquer carta Guard Captain for jogada.',
    specialActionPt:
      'Compra 2 Planning Cards; promove 1 Harkonnen Regular no tabuleiro para 1 Elite Unit.',
    miniAssetKey: 'iakinNefud',
  },
  {
    id: 'count_fenring',
    name: 'Count Fenring',
    faction: 'HARKONNEN',
    scenarioLabel: 'PF #4',
    actionBox: 'HOUSE',
    combatStrip: { hits: 2, shields: 0 },
    entryRulePt: 'Em jogo desde o início da partida (substitui Baron Harkonnen).',
    specialActionPt:
      'Promove 2 Harkonnen Regulars para 2 Elites OU posiciona 2 Veículos à escolha no mapa.',
    miniAssetKey: 'countFenring',
  },
  {
    id: 'lady_fenring',
    name: 'Lady Fenring',
    faction: 'HARKONNEN',
    scenarioLabel: 'PF #4',
    actionBox: 'MENTAT',
    combatStrip: { hits: 0, shields: 1 },
    entryRulePt:
      'Entra em jogo quando qualquer carta Trained in the Bene Gesserit Ways for jogada.',
    specialActionPt:
      'Compra 4 Planning Cards; o jogador Atreides compra 1 Planning Card.',
    miniAssetKey: 'ladyFenring',
  },
  {
    id: 'princess_irulan',
    name: 'Princess Irulan',
    faction: 'HARKONNEN',
    scenarioLabel: 'PF #7',
    actionBox: 'MENTAT',
    combatStrip: { hits: 0, shields: 1 },
    entryRulePt:
      'Entra no lugar de Gaius Helen Mohiam (ao remover Thufir ou Supremacy 8 em PF #1/#2/#4) e concede +1 BG Token.',
    specialActionPt:
      'Eleva 1 marcador Imperium (CHOAM, Spacing Guild ou Landsraad) em +1 passo.',
    miniAssetKey: 'princessIrulan',
  },
  {
    id: 'duke_leto',
    name: 'Duke Leto',
    faction: 'ATREIDES',
    scenarioLabel: 'PF #1',
    actionBox: 'HOUSE',
    combatStrip: { hits: 1, shields: 1 },
    entryRulePt: 'Em jogo desde o início da partida.',
    specialActionPt:
      'Desvira 1 carta de Líder gasta e usa o dado como qualquer outro resultado de Action Die.',
    miniAssetKey: 'dukeLeto',
  },
  {
    id: 'thufir_hawat_atreides',
    name: 'Thufir Hawat (Atreides)',
    faction: 'ATREIDES',
    scenarioLabel: 'PF #2',
    actionBox: 'MENTAT',
    combatStrip: { hits: 1, shields: 2 },
    entryRulePt:
      'Em jogo desde o início da partida (Lady Jessica inicia no Regeneration Tank).',
    specialActionPt: 'Compra 3 cartas do deck House Atreides.',
    miniAssetKey: 'thufirHawatAtreides',
  },
  {
    id: 'jamis',
    name: 'Jamis',
    faction: 'ATREIDES',
    scenarioLabel: 'PF #3',
    actionBox: null,
    combatStrip: { hits: 2, shields: 0 },
    entryRulePt: 'No setup, substitui 1 Naib Leader no tabuleiro.',
    specialActionPt: 'Sem ação de dashboard (focado em combate: 2 Hits por Especial).',
    miniAssetKey: 'jamis',
  },
  {
    id: 'liet_kynes',
    name: 'Liet-Kynes',
    faction: 'ATREIDES',
    scenarioLabel: 'PF #3',
    actionBox: 'MENTAT',
    combatStrip: { hits: 0, shields: 1 },
    entryRulePt: 'Inicia no Regeneration Tank Atreides.',
    specialActionPt:
      'Compra 2 Planning Cards; espiona o símbolo oculto de 2 Ecological Testing Stations.',
    miniAssetKey: 'lietKynes',
  },
  {
    id: 'duncan_idaho',
    name: 'Duncan Idaho',
    faction: 'ATREIDES',
    scenarioLabel: 'PF #5',
    actionBox: null,
    combatStrip: { hits: 2, shields: 1 },
    entryRulePt:
      'No setup, substitui 1 Naib Leader (+1 Sardaukar Harkonnen em 1 Settlement).',
    specialActionPt:
      'Sem ação de dashboard (Espadachim de Ginaz: 2 Hits + 1 Shield por Especial!).',
    miniAssetKey: 'duncanIdaho',
  },
  {
    id: 'dr_yueh',
    name: 'Dr. Yueh',
    faction: 'ATREIDES',
    scenarioLabel: 'PF #6',
    actionBox: null,
    combatStrip: { hits: 0, shields: 2 },
    entryRulePt:
      'Inicia em 1 Sietch à escolha (+1 Elite Harkonnen em 1 Settlement).',
    specialActionPt:
      'Nunca recebe Hits! Se sua Legião perder ou recuar, sua lealdade muda para a facção vencedora.',
    miniAssetKey: 'drYueh',
  },
] as const;

export function getPossibleFuturesScenarioSpec(
  id: PossibleFuturesPrimaryScenario,
): PossibleFuturesScenarioSpec {
  return (
    POSSIBLE_FUTURES_SCENARIOS.find((s) => s.id === id) ??
    POSSIBLE_FUTURES_SCENARIOS[0]!
  );
}

/**
 * Retorna as 3 cartas substitutas de Hawat's Scheming quando Stretch Goals + PF #1/#2/#4 estão ativos.
 */
export function getActivePossibleFuturesCardReplacements(
  config: Pick<GameConfig, 'expansions' | 'possibleFutures'>,
): readonly [string, string, string] | null {
  if (!config.expansions.stretchGoals) return null;
  const spec = getPossibleFuturesScenarioSpec(
    config.possibleFutures.primaryScenario,
  );
  return spec.replacesHawatCardsWith ?? null;
}

export function isMohiamAtSupremacy8(
  config: Pick<GameConfig, 'expansions' | 'possibleFutures'>,
): boolean {
  if (!config.expansions.stretchGoals) return false;
  return Boolean(
    getPossibleFuturesScenarioSpec(config.possibleFutures.primaryScenario)
      .mohiamAtSupremacy8,
  );
}

export function isHarkonnenThufirRemovedByPf(
  config: Pick<GameConfig, 'expansions' | 'possibleFutures'>,
): boolean {
  if (!config.expansions.stretchGoals) return false;
  return Boolean(
    getPossibleFuturesScenarioSpec(config.possibleFutures.primaryScenario)
      .removesHarkonnenThufir,
  );
}

export function isPaulMuaddibBlockedByPf(
  config: Pick<GameConfig, 'expansions' | 'possibleFutures'>,
): boolean {
  if (!config.expansions.stretchGoals) return false;
  return Boolean(
    getPossibleFuturesScenarioSpec(config.possibleFutures.primaryScenario)
      .blocksPaulMuaddib,
  );
}

export function isPrincessIrulanActive(
  config: Pick<GameConfig, 'expansions' | 'possibleFutures'>,
): boolean {
  return config.expansions.stretchGoals && config.possibleFutures.includeIrulan;
}

export function isOldManOfTheDesertEnabled(
  config: Pick<GameConfig, 'expansions' | 'possibleFutures'>,
): boolean {
  return (
    config.expansions.stretchGoals && config.possibleFutures.oldManOfTheDesert
  );
}

/**
 * Lista os líderes alternativos de Possible Futures atualmente ativos na configuração.
 */
export function getActivePossibleFuturesLeaders(
  config: Pick<GameConfig, 'expansions' | 'possibleFutures'>,
): readonly PossibleFuturesLeaderSpec[] {
  if (!config.expansions.stretchGoals) return [];
  const pf = config.possibleFutures;
  const activeIds = new Set<string>();

  if (pf.primaryScenario === 'PF1_LONG_LIVE_THE_DUKE') {
    activeIds.add('duke_leto');
    activeIds.add('piter_de_vries');
  } else if (pf.primaryScenario === 'PF2_MASTER_OF_ASSASSINS') {
    activeIds.add('thufir_hawat_atreides');
    activeIds.add('iakin_nefud');
  } else if (pf.primaryScenario === 'PF3_JUDGE_OF_THE_CHANGE') {
    activeIds.add('jamis');
    activeIds.add('liet_kynes');
  } else if (pf.primaryScenario === 'PF4_BARON_IS_DEAD') {
    activeIds.add('count_fenring');
    activeIds.add('lady_fenring');
  }

  if (pf.includeDuncan) activeIds.add('duncan_idaho');
  if (pf.includeYueh) activeIds.add('dr_yueh');
  if (pf.includeIrulan) activeIds.add('princess_irulan');

  return POSSIBLE_FUTURES_LEADERS.filter((leader) => activeIds.has(leader.id));
}

export function buildStretchGoalsSetupSteps(
  pf: PossibleFuturesConfig,
): readonly string[] {
  const steps: string[] = [];
  const primary = getPossibleFuturesScenarioSpec(pf.primaryScenario);

  if (primary.id !== 'NONE') {
    steps.push(
      `Possible Futures ${primary.numberLabel} (${primary.nameEn}): ${primary.setupBulletsPt.join(' ')}`,
    );
    if (primary.specialRulesPt.length > 0) {
      steps.push(
        `Regras especiais ${primary.numberLabel}: ${primary.specialRulesPt.join(' ')}`,
      );
    }
  } else {
    steps.push(
      'Nenhum cenário principal de Possible Futures (#1–#4) selecionado — líderes principais do Core mantidos.',
    );
  }

  if (pf.includeDuncan) {
    steps.push(
      'PF #5 (The Swordmaster of Ginaz): substitua 1 Naib Leader no tabuleiro por Duncan Idaho; Bot Harkonnen adiciona +1 Sardaukar em 1 Settlement.',
    );
  }
  if (pf.includeYueh) {
    steps.push(
      'PF #6 (The Redemption of Dr. Yueh): posicione Dr. Yueh em 1 Sietch à escolha; Bot Harkonnen adiciona +1 Elite em 1 Settlement. Dr. Yueh nunca recebe Hits e troca de lado se sua Legião perder/recuar.',
    );
  }
  if (pf.includeIrulan) {
    steps.push(
      'PF #7 (The Princess Steps In): remova Gaius Helen Mohiam do jogo — Princess Irulan entra no lugar dela (concedendo +1 BG Token Harkonnen).',
    );
  }
  if (pf.oldManOfTheDesert) {
    steps.push(
      'Old Man of the Desert (Opcional): mantenha a miniatura colossal na reserva. Com ≥1 Sandworm no mapa, você pode invocar o Old Man em 1 Setor Externo via Desert Power (removendo todos os Sandworms/Wormsigns do mapa e guardando os Sandworms como munição).',
    );
  }

  return steps;
}

/**
 * Sincroniza as 3 cartas de substituição de Possible Futures (Hawat's Scheming ↔ PF #1/#2/#4)
 * dentro do baralho digital do Bot (deck/descarte/reforços) sem perder o embaralhamento.
 */
const ALL_SWAPPABLE_HAWAT_IDS: ReadonlySet<string> = new Set([
  'hawats_scheming',
  'pf1_twisted_mentat_1',
  'pf1_twisted_mentat_2',
  'pf1_twisted_mentat_3',
  'pf2_guard_captain_1',
  'pf2_guard_captain_2',
  'pf2_guard_captain_3',
  'pf4_bg_ways_1',
  'pf4_bg_ways_2',
  'pf4_bg_ways_3',
]);

export function syncBotDecksForPossibleFutures(
  session: GameSession,
): GameSession {
  const replacement = getActivePossibleFuturesCardReplacements(session.config);
  const targets: readonly [string, string, string] = replacement ?? [
    'hawats_scheming',
    'hawats_scheming',
    'hawats_scheming',
  ];

  let cursor = 0;
  const mapList = (list: readonly string[]) =>
    list.map((id) => {
      if (!ALL_SWAPPABLE_HAWAT_IDS.has(id)) return id;
      const mapped = targets[cursor % targets.length]!;
      cursor += 1;
      return mapped;
    });

  return {
    ...session,
    botDecks: {
      ...session.botDecks,
      harkonnenDeck: mapList(session.botDecks.harkonnenDeck),
      harkonnenDiscard: mapList(session.botDecks.harkonnenDiscard),
      reinforcementsDeck: mapList(session.botDecks.reinforcementsDeck),
    },
  };
}

// === MODO DE JOGO & CONTROLES DO APP ===

export function detectAppControlPreset(
  controls: AppControlsConfig,
): AppControlPresetId {
  if (
    controls.botDecks &&
    controls.expansionMapPieces &&
    controls.auxiliaryBoards &&
    controls.expansionBotAutomation
  ) {
    return 'FULL_APP';
  }
  if (
    controls.botDecks &&
    !controls.expansionMapPieces &&
    controls.auxiliaryBoards &&
    !controls.expansionBotAutomation
  ) {
    return 'BOT_AND_TRACKERS';
  }
  return 'CUSTOM';
}

export function buildControlsForPreset(
  preset: Exclude<AppControlPresetId, 'CUSTOM'>,
): AppControlsConfig {
  if (preset === 'FULL_APP') {
    return { ...DEFAULT_APP_CONTROLS };
  }
  return {
    botDecks: true,
    expansionMapPieces: false,
    auxiliaryBoards: true,
    expansionBotAutomation: false,
  };
}

export function applyGameModeToSession(
  session: GameSession,
  mode: GameModeId,
): GameSession {
  if (mode === 'CORE_PURE') {
    const next: GameSession = {
      ...session,
      stretchGoals: DEFAULT_STRETCH_GOALS_STATE,
      smugglers: DEFAULT_SMUGGLERS_STATE,
      desertWar: DEFAULT_DESERT_WAR_STATE,
      spacingGuild: DEFAULT_SPACING_GUILD_STATE,
      config: {
        ...session.config,
        gameMode: 'CORE_PURE',
        expansions: {
          stretchGoals: false,
          smugglers: false,
          desertWar: false,
          spacingGuild: false,
        },
        possibleFutures: DEFAULT_POSSIBLE_FUTURES_CONFIG,
      },
    };
    return appendMatchLog(
      syncBotDecksForPossibleFutures(next),
      'ROUND',
      'Modo alterado para Jogo Base Puro (Mahdi Solo Oficial v1.0.1 + FAQ 3.1).',
    );
  }

  return appendMatchLog(
    {
      ...session,
      config: {
        ...session.config,
        gameMode: 'SOLO_EXPANDED',
      },
    },
    'ROUND',
    'Modo alterado para Solo Expandido (Mahdi Adaptado — Expansões modulares liberadas).',
  );
}

// === OLD MAN OF THE DESERT (REGRA OPCIONAL — BOOKLET P.4) ===

export function countSandwormsOnBoard(board: BoardState): number {
  let count = 0;
  for (const area of Object.values(board.areas)) {
    if (area.hasSandworm) count += 1;
  }
  return count;
}

export function canSummonOldManOfTheDesert(session: GameSession): boolean {
  if (!isOldManOfTheDesertEnabled(session.config)) return false;
  if (session.stretchGoals.oldMan.activeSector !== null) return false;
  return countSandwormsOnBoard(session.board) >= 1;
}

/**
 * Invoca o Old Man of the Desert em 1 Setor Externo via ação Desert Power:
 * - Remove TODOS os Sandworms e Wormsign tokens do tabuleiro.
 * - Guarda os Sandworms removidos como munição (storedSandworms).
 * - Todas as áreas do Setor passam a contar como tendo Wormsign para Sandriding.
 * - Bloqueia novos Sandworms/Wormsigns enquanto estiver em campo.
 */
export function summonOldManOfTheDesert(
  session: GameSession,
  sector: OuterSectorId,
): GameSession {
  if (!canSummonOldManOfTheDesert(session)) return session;

  let removedSandworms = 0;
  let removedWormsigns = 0;
  const nextAreas = { ...session.board.areas };

  for (const [areaId, state] of Object.entries(session.board.areas)) {
    if (state.hasSandworm || state.hasWormsign) {
      if (state.hasSandworm) removedSandworms += 1;
      if (state.hasWormsign) removedWormsigns += 1;
      nextAreas[areaId] = {
        ...state,
        hasSandworm: false,
        hasWormsign: false,
      };
    }
  }

  const updated: GameSession = {
    ...session,
    board: {
      ...session.board,
      areas: nextAreas,
    },
    stretchGoals: {
      ...session.stretchGoals,
      oldMan: {
        activeSector: sector,
        storedSandworms: removedSandworms,
      },
    },
  };

  return appendMatchLog(
    updated,
    'ATREIDES',
    `Old Man of the Desert invocado em ${OUTER_SECTOR_LABELS_PT[sector]}! Removidos ${removedSandworms} Sandworm(s) (guardados como munição) e ${removedWormsigns} Wormsign(s).`,
  );
}

/**
 * Gasta 1 Sandworm guardado + ação Desert Power para mover o Old Man para outro Setor Externo.
 */
export function moveOldManSector(
  session: GameSession,
  nextSector: OuterSectorId,
): GameSession {
  const { activeSector, storedSandworms } = session.stretchGoals.oldMan;
  if (!activeSector || storedSandworms <= 0 || activeSector === nextSector) {
    return session;
  }

  const updated: GameSession = {
    ...session,
    stretchGoals: {
      ...session.stretchGoals,
      oldMan: {
        activeSector: nextSector,
        storedSandworms: storedSandworms - 1,
      },
    },
  };

  return appendMatchLog(
    updated,
    'ATREIDES',
    `Old Man of the Desert moveu-se para ${OUTER_SECTOR_LABELS_PT[nextSector]} (-1 Sandworm guardado; restam ${storedSandworms - 1}).`,
  );
}

/**
 * Gasta 1 Sandworm guardado + ação Desert Power para atacar um Harvester desprotegido
 * ou uma Legião Harkonnen (6 Combat Dice, como Wild Maker) no Setor do Old Man.
 * Nota oficial: o Old Man NUNCA é removido do tabuleiro após atacar.
 */
export function executeOldManAttack(
  session: GameSession,
  kind: 'DESTROY_HARVESTER' | 'WILD_MAKER_ATTACK',
  targetAreaId?: string,
): GameSession {
  const { activeSector, storedSandworms } = session.stretchGoals.oldMan;
  if (!activeSector || storedSandworms <= 0) return session;

  let nextBoard = session.board;
  let targetLabel = OUTER_SECTOR_LABELS_PT[activeSector];

  if (targetAreaId && session.board.areas[targetAreaId]) {
    targetLabel = ARRAKIS_AREA_BY_ID[targetAreaId]?.name ?? targetAreaId;
    if (kind === 'DESTROY_HARVESTER') {
      nextBoard = {
        ...session.board,
        areas: {
          ...session.board.areas,
          [targetAreaId]: {
            ...session.board.areas[targetAreaId]!,
            hasHarvester: false,
          },
        },
      };
    }
  }

  const remaining = storedSandworms - 1;
  const updated: GameSession = {
    ...session,
    board: nextBoard,
    stretchGoals: {
      ...session.stretchGoals,
      oldMan: {
        activeSector,
        storedSandworms: remaining,
      },
    },
  };

  const detail =
    kind === 'DESTROY_HARVESTER'
      ? `destruiu Harvester desprotegido em ${targetLabel}`
      : `atacou Legião Harkonnen em ${targetLabel} (6 Combat Dice como Wild Maker — Old Man permanece no Setor!)`;

  return appendMatchLog(
    updated,
    'COMBAT',
    `Old Man of the Desert ${detail} (-1 Sandworm guardado; restam ${remaining}).`,
  );
}

/**
 * Regra oficial (booklet p.4): o Old Man of the Desert é removido no início da Fase 3 (Desert Hazards),
 * devolvendo todos os Sandworms guardados à reserva imediatamente.
 */
export function dismissOldManForDesertHazards(
  session: GameSession,
): GameSession {
  const { activeSector, storedSandworms } = session.stretchGoals.oldMan;
  if (activeSector === null && storedSandworms === 0) return session;

  const updated: GameSession = {
    ...session,
    stretchGoals: {
      ...session.stretchGoals,
      oldMan: {
        activeSector: null,
        storedSandworms: 0,
      },
    },
  };

  return appendMatchLog(
    updated,
    'ROUND',
    `Início da Fase 3 (Desert Hazards): Old Man of the Desert removido de ${activeSector ? OUTER_SECTOR_LABELS_PT[activeSector] : 'Arrakis'}; ${storedSandworms} Sandworm(s) devolvido(s) à reserva.`,
  );
}

export function toggleDrYuehLoyalty(session: GameSession): GameSession {
  const nextLoyalty =
    session.stretchGoals.drYuehLoyalty === 'ATREIDES' ? 'HARKONNEN' : 'ATREIDES';
  return appendMatchLog(
    {
      ...session,
      stretchGoals: {
        ...session.stretchGoals,
        drYuehLoyalty: nextLoyalty,
      },
    },
    'COMBAT',
    `Possible Futures #6 (Dr. Yueh): lealdade passou para ${nextLoyalty === 'ATREIDES' ? 'House Atreides' : 'House Harkonnen'} após derrota/recuo da Legião.`,
  );
}

export function toggleStretchGoalLeaderInPlay(
  session: GameSession,
  leader: 'IAKIN_NEFUD' | 'LADY_FENRING',
): GameSession {
  if (leader === 'IAKIN_NEFUD') {
    const nextVal = !session.stretchGoals.iakinNefudInPlay;
    return appendMatchLog(
      {
        ...session,
        stretchGoals: {
          ...session.stretchGoals,
          iakinNefudInPlay: nextVal,
        },
      },
      'BOT_CARD',
      nextVal
        ? 'Possible Futures #2: Iakin Nefud entrou em jogo (slot MENTAT).'
        : 'Possible Futures #2: Iakin Nefud marcado como fora de jogo.',
    );
  }

  const nextVal = !session.stretchGoals.ladyFenringInPlay;
  return appendMatchLog(
    {
      ...session,
      stretchGoals: {
        ...session.stretchGoals,
        ladyFenringInPlay: nextVal,
      },
    },
    'BOT_CARD',
    nextVal
      ? 'Possible Futures #4: Lady Fenring entrou em jogo (slot MENTAT).'
      : 'Possible Futures #4: Lady Fenring marcada como fora de jogo.',
  );
}
