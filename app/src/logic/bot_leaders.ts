import type {
  ActionDieFace,
  AtreidesLeaderSpec,
  AtreidesNamedLeader,
  BotLeaderAvailability,
  BotLeaderSpec,
  CombatStrip,
  GameSession,
  HarkonnenNamedLeader,
} from '../models/game';

export const GENERIC_LEADER_COMBAT_STRIP: CombatStrip = {
  hits: 1,
  shields: 0,
};

/**
 * Catálogo completo dos 7 Named Leaders Harkonnen / Corrino Ally,
 * com slot de Action Die, condição de entrada/remoção, Special Action,
 * override do Mahdi Solo Mode (p. 39 e p. 42) e Combat Strip oficial.
 */
export const BOT_LEADER_SPECS: readonly BotLeaderSpec[] = [
  {
    id: 'BARON_HARKONNEN',
    name: 'Baron Harkonnen',
    faction: 'HARKONNEN',
    slot: 'HOUSE',
    entrySummaryPt: 'Em jogo desde o início da partida.',
    specialActionEn: 'Replace 3 Regular Units on the board with 3 Elite Units.',
    specialActionPt:
      'Substitua 3 Regular Units no tabuleiro por 3 Elite Units (priorizando a legião mais forte/próxima ao Target Sietch).',
    soloNotePt:
      'Se o dado rolar HOUSE e o Barão estiver pronto no dashboard, ative esta ação especial (gastando a carta) em vez da ação regular.',
    combatStrip: { hits: 0, shields: 2 },
  },
  {
    id: 'BEAST_RABBAN',
    name: 'Beast Rabban',
    faction: 'HARKONNEN',
    slot: 'LEADERSHIP',
    entrySummaryPt:
      'Em jogo desde o início. Removido permanentemente quando Feyd-Rautha entra (Supremacy 6 ou carta Beloved Feyd-Rautha).',
    specialActionEn:
      'Move the Legion containing Beast Rabban, then move this Legion to an adjacent Area.',
    specialActionPt:
      'Mova a Legião contendo Beast Rabban (usando Critério A3) e, em seguida, mova essa mesma Legião mais 1 área adjacente rumo ao alvo.',
    soloNotePt:
      'Prioridade máxima em Deployment junto com Feyd-Rautha. Se LEADERSHIP sair e Rabban estiver no tabuleiro e pronto, ative esta especial.',
    combatStrip: { hits: 2, shields: 0 },
  },
  {
    id: 'FEYD_RAUTHA',
    name: 'Feyd-Rautha',
    faction: 'HARKONNEN',
    slot: 'LEADERSHIP',
    entrySummaryPt:
      'Entra no Supremacy passo 6 (ou via carta Beloved Feyd-Rautha), removendo Beast Rabban permanentemente.',
    entrySupremacyStep: 6,
    replacesLeader: 'BEAST_RABBAN',
    specialActionEn: 'Move and attack with the Legion containing Feyd-Rautha.',
    specialActionPt:
      'Mova e ataque com a Legião contendo Feyd-Rautha (seguindo Critérios A1→A2→A3 rumo ao Target Sietch).',
    soloNotePt:
      'Prioridade máxima em Deployment. Se LEADERSHIP sair e Feyd estiver no tabuleiro e pronto, ative esta especial antes da ação regular.',
    combatStrip: { hits: 2, shields: 1 },
  },
  {
    id: 'CAPTAIN_ARAMSHAM',
    name: 'Captain Aramsham',
    faction: 'CORRINO',
    slot: 'DEPLOYMENT',
    entrySummaryPt: 'Em jogo desde o início da partida.',
    specialActionEn:
      'Deploy 2 Regular Units, 1 Sardaukar Unit, and 1 Leader (Bashar or Named) in one or more Settlements.',
    specialActionPt:
      'Posicione 2 Regular Units, 1 Sardaukar Unit e 1 Leader (Beast/Feyd → Named → Bashar) nos Settlements livres mais próximos do Target Sietch (Critério B).',
    soloNotePt:
      'Respeite o Stacking Limit atual (6, ou 5 se CHOAM Ban estiver ativo). Se DEPLOYMENT sair e Aramsham estiver pronto, use esta especial.',
    combatStrip: { hits: 1, shields: 1 },
  },
  {
    id: 'THUFIR_HAWAT',
    name: 'Thufir Hawat',
    faction: 'HARKONNEN',
    slot: 'MENTAT',
    entrySummaryPt:
      'Entra no Supremacy passo 1. Removido permanentemente quando 2+ cartas Hawat\'s Scheming são descartadas (Gaius Helen Mohiam entra).',
    entrySupremacyStep: 1,
    specialActionEn: 'Draw 3 House Harkonnen Planning cards.',
    specialActionPt:
      'Override Mahdi Solo (p. 42): saque 3 cartas do deck House Harkonnen e jogue todas imediatamente, uma após a outra!',
    soloNotePt:
      'Se MENTAT sair e Thufir estiver pronto, ative esta especial em vez do Mentat regular (que saca apenas 2 cartas alternadas).',
    combatStrip: { hits: 1, shields: 2 },
  },
  {
    id: 'GAIUS_HELEN_MOHIAM',
    name: 'Gaius Helen Mohiam',
    faction: 'CORRINO',
    slot: 'MENTAT',
    entrySummaryPt:
      'Entra quando Thufir Hawat é removido do jogo (2 ou 3 cartas Hawat\'s Scheming separadas/descartadas).',
    replacesLeader: 'THUFIR_HAWAT',
    specialActionEn: 'Draw 2 Corrino Ally Planning cards. Then, play 1 Planning card.',
    specialActionPt:
      'Override Mahdi Solo (p. 42): saque 3 cartas do deck Corrino Ally e jogue todas imediatamente, uma após a outra!',
    soloNotePt:
      'Se MENTAT sair e Mohiam estiver pronta, ative esta especial em vez do Mentat regular.',
    combatStrip: { hits: 0, shields: 3 },
  },
  {
    id: 'EMPEROR_SHADDAM_IV',
    name: 'Emperor Shaddam IV',
    faction: 'CORRINO',
    slot: 'STRATEGY',
    entrySummaryPt:
      'Entra em jogo quando o Bot joga qualquer carta "Rage Overcame Shaddam IV" (Corrino Ally).',
    specialActionEn: 'Replace 3 Elite Units on the board with 3 Sardaukar Units.',
    specialActionPt:
      'Substitua 3 Elite Units no tabuleiro por 3 Sardaukar Units (priorizando legiões mais fortes / próximas ao Target Sietch).',
    soloNotePt:
      'Se STRATEGY sair e Shaddam IV estiver pronto (e houver Elites no tabuleiro + Sardaukar na reserva), ative esta especial antes de A1/A2/A3.',
    combatStrip: { hits: 2, shields: 0 },
  },
];

/**
 * Catálogo dos 8 Named Leaders Atreides / Fremen (para referência de Combat Strips em batalhas).
 */
export const ATREIDES_LEADER_SPECS: readonly AtreidesLeaderSpec[] = [
  {
    id: 'PAUL_ATREIDES',
    name: 'Paul Atreides',
    faction: 'ATREIDES',
    entrySummaryPt: 'Em jogo desde o início.',
    combatStrip: { hits: 1, shields: 0 },
  },
  {
    id: 'LADY_JESSICA',
    name: 'Lady Jessica',
    faction: 'ATREIDES',
    entrySummaryPt: 'Em jogo desde o início.',
    combatStrip: { hits: 0, shields: 1 },
  },
  {
    id: 'STILGAR',
    name: 'Stilgar',
    faction: 'FREMEN',
    entrySummaryPt: 'Em jogo desde o início.',
    combatStrip: { hits: 2, shields: 0 },
  },
  {
    id: 'GURNEY_HALLECK',
    name: 'Gurney Halleck',
    faction: 'ATREIDES',
    entrySummaryPt: 'Entra quando qualquer carta Smugglers é jogada.',
    combatStrip: { hits: 2, shields: 1 },
  },
  {
    id: 'PAUL_MUADDIB',
    name: "Paul-Muad'Dib",
    faction: 'FREMEN',
    entrySummaryPt: 'Entra no passo 3 de Kwisatz Haderach (substitui Paul Atreides).',
    combatStrip: { hits: 2, shields: 1 },
  },
  {
    id: 'REVEREND_MOTHER_JESSICA',
    name: 'Reverend Mother Jessica',
    faction: 'ATREIDES',
    entrySummaryPt: 'Entra no passo 3 de Sand Dwellers (substitui Lady Jessica).',
    combatStrip: { hits: 0, shields: 2 },
  },
  {
    id: 'CHANI',
    name: 'Chani',
    faction: 'FREMEN',
    entrySummaryPt: 'Entra no passo 3 de Jihad.',
    combatStrip: { hits: 1, shields: 1 },
  },
  {
    id: 'ALIA',
    name: 'Alia',
    faction: 'ATREIDES',
    entrySummaryPt: 'Entra quando qualquer marcador de Prescience atinge o passo 6.',
    combatStrip: { hits: 1, shields: 0 },
  },
];

export function getBotLeaderSpec(id: HarkonnenNamedLeader): BotLeaderSpec {
  const found = BOT_LEADER_SPECS.find((l) => l.id === id);
  return found ?? BOT_LEADER_SPECS[0]!;
}

export function getAtreidesLeaderSpec(id: AtreidesNamedLeader): AtreidesLeaderSpec {
  const found = ATREIDES_LEADER_SPECS.find((l) => l.id === id);
  return found ?? ATREIDES_LEADER_SPECS[0]!;
}

/**
 * Determina o estado atual de disponibilidade de um Named Leader Harkonnen/Corrino
 * com base na Supremacy, cartas especiais (Hawat's Scheming / Shaddam / Feyd),
 * Regeneration Tank e cartas já gastas no round.
 */
export function getBotLeaderAvailability(
  leaderId: HarkonnenNamedLeader,
  session: Pick<
    GameSession,
    | 'supremacy'
    | 'regenerationTank'
    | 'spentLeaderCards'
    | 'hawatSchemingCount'
    | 'emperorShaddamInPlay'
    | 'feydEnteredEarly'
  >,
): BotLeaderAvailability {
  const feydInPlay = session.supremacy >= 6 || session.feydEnteredEarly;
  const thufirRemoved = session.hawatSchemingCount >= 2;

  if (leaderId === 'BEAST_RABBAN' && feydInPlay) {
    return 'REMOVED';
  }
  if (leaderId === 'FEYD_RAUTHA' && !feydInPlay) {
    return 'NOT_YET_IN_PLAY';
  }
  if (leaderId === 'THUFIR_HAWAT') {
    if (thufirRemoved) return 'REMOVED';
    if (session.supremacy < 1) return 'NOT_YET_IN_PLAY';
  }
  if (leaderId === 'GAIUS_HELEN_MOHIAM' && !thufirRemoved) {
    return 'NOT_YET_IN_PLAY';
  }
  if (leaderId === 'EMPEROR_SHADDAM_IV' && !session.emperorShaddamInPlay) {
    return 'NOT_YET_IN_PLAY';
  }

  if (session.regenerationTank.includes(leaderId)) {
    return 'IN_TANK';
  }
  if (session.spentLeaderCards.includes(leaderId)) {
    return 'SPENT';
  }
  return 'READY';
}

/**
 * Retorna os Named Leaders prontos (READY) cujo slot corresponde à face do dado rolado.
 * Regra Mahdi p. 39: sempre ativar a Special Action do Named Leader se possível.
 */
export function getReadyBotLeadersForDie(
  face: ActionDieFace,
  session: Pick<
    GameSession,
    | 'supremacy'
    | 'regenerationTank'
    | 'spentLeaderCards'
    | 'hawatSchemingCount'
    | 'emperorShaddamInPlay'
    | 'feydEnteredEarly'
  >,
): readonly BotLeaderSpec[] {
  return BOT_LEADER_SPECS.filter(
    (leader) =>
      leader.slot === face &&
      getBotLeaderAvailability(leader.id, session) === 'READY',
  );
}

/**
 * Converte resultados Special (*) dos Combat Dice usando os líderes presentes na batalha.
 * Cada líder converte no máximo 1 Special em seu Combat Strip (hits + shields),
 * priorizando os strips de maior soma (e depois mais hits).
 */
export function calculateSpecialCombatConversion(
  specialRolls: number,
  namedLeaderStrips: readonly CombatStrip[],
  genericLeadersCount: number,
): {
  readonly hits: number;
  readonly shields: number;
  readonly conversionsUsed: number;
  readonly unconvertedSpecials: number;
} {
  const safeSpecials = Math.max(0, Math.floor(specialRolls));
  const safeGenerics = Math.max(0, Math.floor(genericLeadersCount));
  const allStrips: CombatStrip[] = [
    ...namedLeaderStrips,
    ...Array.from({ length: safeGenerics }, () => GENERIC_LEADER_COMBAT_STRIP),
  ];

  // Prioriza o maior valor total (hits + shields) e, em empate, mais hits
  allStrips.sort(
    (a, b) => b.hits + b.shields - (a.hits + a.shields) || b.hits - a.hits,
  );

  const used = Math.min(safeSpecials, allStrips.length);
  let hits = 0;
  let shields = 0;
  for (let i = 0; i < used; i += 1) {
    hits += allStrips[i]!.hits;
    shields += allStrips[i]!.shields;
  }

  return {
    hits,
    shields,
    conversionsUsed: used,
    unconvertedSpecials: safeSpecials - used,
  };
}
