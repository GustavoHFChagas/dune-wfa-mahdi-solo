import type {
  BotPlanningCardSpec,
  GameSession,
  PlanningDeckSide,
} from '../models/game';
import { POSSIBLE_FUTURES_HARKONNEN_CARDS } from './expansions/stretch_goals';
import { SPACING_GUILD_BOT_CARDS } from './expansions/spacing_guild';
import { getHarkonnenStackingLimit } from './imperium_bans';

/**
 * Catálogo completo das 36 cartas físicas dos decks do Bot Harkonnen:
 * - House Harkonnen: 16 cartas únicas (18 físicas, pois Hawat's Scheming tem 3 cópias)
 * - Corrino Ally: 18 cartas físicas
 * Total: 36 cartas de Planejamento.
 */
export const HOUSE_HARKONNEN_CARDS: readonly BotPlanningCardSpec[] = [
  {
    id: 'hard_times_and_oppression',
    deck: 'HARKONNEN',
    nameEn: 'Hard Times and Oppression',
    copies: 1,
    printedTextEn:
      'Place 1 Regular Unit in each Village and 1 Elite Unit in both Carthag and Arrakeen Settlements.',
    summaryPt:
      'Reforço geral nos Settlements: +1 Regular em cada Village e +1 Elite em Carthag e Arrakeen.',
    soloStepsPt: [
      'Coloque 1 Regular Unit em cada Village Harkonnen intacta (Arsunt, Hagga Basin, Imperial Basin, North Pole) que não esteja no Stacking Limit.',
      'Coloque 1 Elite Unit em Carthag e 1 Elite Unit em Arrakeen (se intactos e com espaço).',
      'Se faltarem peças na reserva, priorize os Settlements mais próximos do Target Sietch.',
    ],
    tags: ['DEPLOY'],
  },
  {
    id: 'forced_recruitment',
    deck: 'HARKONNEN',
    nameEn: 'Forced Recruitment',
    copies: 1,
    printedTextEn:
      'Place 3 Elite Units and 1 Leader (Named or Bashar) in the Arrakeen Settlement.',
    summaryPt: 'Posicione 3 Elite Units + 1 Leader em Arrakeen.',
    soloStepsPt: [
      'Se Arrakeen estiver intacto e com espaço no Stacking Limit, coloque até 3 Elite Units ali.',
      'Adicione 1 Leader seguindo a prioridade solo: Beast Rabban/Feyd-Rautha → outro Named Leader disponível → Bashar.',
    ],
    tags: ['DEPLOY', 'LEADER'],
  },
  {
    id: 'beloved_feyd_rautha',
    deck: 'HARKONNEN',
    nameEn: 'Beloved Feyd-Rautha',
    copies: 1,
    printedTextEn:
      'Feyd-Rautha enters play. Permanently remove Beast Rabban from play. Then, play 1 Planning card. If Feyd-Rautha is already in play: Place 2 Elite Units in the Legion containing Feyd-Rautha.',
    summaryPt:
      'Feyd-Rautha entra (removendo Rabban) + joga +1 carta; ou +2 Elites na legião de Feyd se já estiver em jogo.',
    soloStepsPt: [
      'Se Feyd-Rautha AINDA NÃO está em jogo: coloque Feyd em jogo, remova Beast Rabban permanentemente (do tabuleiro/reserva/tanque) e saque/jogue imediatamente +1 Planning Card do outro deck.',
      'Se Feyd-Rautha JÁ está em jogo: coloque 2 Elite Units na Legião que contém Feyd-Rautha (respeitando o Stacking Limit).',
    ],
    tags: ['LEADER', 'DEPLOY', 'PLAY_EXTRA'],
    chainsExtraCard: true,
    entersLeader: 'FEYD_RAUTHA',
  },
  {
    id: 'harkonnen_patrols',
    deck: 'HARKONNEN',
    nameEn: 'Harkonnen Patrols',
    copies: 1,
    printedTextEn:
      'Place 3 Regular Units in empty Desert Areas of your choice (1 Unit per Area).',
    summaryPt: 'Posicione 3 Regular Units em 3 áreas de Deserto vazias (1 por área).',
    soloStepsPt: [
      'Escolha 3 áreas de Deserto vazias (sem unidades, sem Sietch e sem Sandworm) o mais próximas possível do Target Sietch.',
      'Coloque 1 Regular Unit em cada uma dessas 3 áreas.',
    ],
    tags: ['DEPLOY'],
  },
  {
    id: 'arsunt_legion',
    deck: 'HARKONNEN',
    nameEn: 'Arsunt Legion',
    copies: 1,
    printedTextEn:
      'Place 1 Leader (Named or Bashar), 1 Elite Unit, and 1 Regular Unit in the Arsunt Settlement. Then, move or attack with the Legion in the Arsunt Settlement.',
    summaryPt:
      'Reforça Arsunt (+1 Leader, +1 Elite, +1 Regular) e depois move ou ataca com a Legião de Arsunt.',
    soloStepsPt: [
      'Em Arsunt (se intacto), coloque 1 Elite Unit, 1 Regular Unit (respeitando Stacking Limit) e 1 Leader (prioridade: Beast/Feyd → Named → Bashar).',
      'Em seguida, avalie Critérios A1 → A2 → A3 especificamente para a Legião em Arsunt (atacar Sietch/Legião mais fraca adjacente, ou mover rumo ao Target Sietch).',
    ],
    tags: ['DEPLOY', 'LEADER', 'MOVE', 'ATTACK'],
  },
  {
    id: 'barons_personal_guard',
    deck: 'HARKONNEN',
    nameEn: "Baron's Personal Guard",
    copies: 1,
    printedTextEn:
      'Place Baron Harkonnen and 2 Elite Units in the Carthag or Arrakeen Settlements. Then, move any Legion.',
    summaryPt:
      'Posiciona Baron Harkonnen + 2 Elites em Carthag ou Arrakeen, e depois move 1 Legião.',
    soloStepsPt: [
      'Escolha entre Carthag ou Arrakeen o Settlement mais próximo do Target Sietch que tenha espaço no Stacking Limit.',
      'Coloque Baron Harkonnen (se disponível na reserva) e 2 Elite Units nesse Settlement.',
      'Em seguida, mova 1 Legião Harkonnen usando Critério A3 rumo ao Target Sietch.',
    ],
    tags: ['DEPLOY', 'LEADER', 'MOVE'],
  },
  {
    id: 'hawats_scheming',
    deck: 'HARKONNEN',
    nameEn: "Hawat's Scheming",
    copies: 3,
    printedTextEn:
      "This card may not be played or discarded in the usual way. As a free Action, discard 2 or 3 Hawat's Scheming cards to remove Thufir Hawat from the game. Then, Gaius Helen Mohiam enters play.",
    summaryPt:
      'Separe ao lado do dashboard! Ao acumular 2 cartas (no solo), remova Thufir Hawat e coloque Gaius Helen Mohiam em jogo.',
    soloStepsPt: [
      'Regra Especial Mahdi Solo: NÃO descarte nem resolva normalmente. Deixe esta carta separada ao lado do dashboard (registre no contador Hawat\'s Scheming).',
      'Se esta for a 2ª (ou 3ª) carta Hawat\'s Scheming separada: remova Thufir Hawat permanentemente do jogo e coloque Gaius Helen Mohiam em jogo imediatamente!',
      'Atenção: comprar esta carta pelo Mentat ainda consome 1 das compras da ação.',
    ],
    tags: ['SPECIAL', 'LEADER'],
    entersLeader: 'GAIUS_HELEN_MOHIAM',
  },
  {
    id: 'evidence_of_rebellion',
    deck: 'HARKONNEN',
    nameEn: 'Evidence of Rebellion',
    copies: 1,
    printedTextEn:
      'Place 2 Elite Units in any Settlement. Then, draw 2 Planning cards.',
    summaryPt: 'Posiciona 2 Elites no Settlement mais próximo do [TS] + 2 cartas ao Reinforcements Deck.',
    soloStepsPt: [
      'Escolha o Settlement Harkonnen intacto mais próximo do Target Sietch com espaço no Stacking Limit e coloque 2 Elite Units.',
      'Regra Mahdi Solo ("draw Planning cards"): adicione +2 cartas ao Reinforcements Deck (alternando Harkonnen/Corrino) em vez de comprar para a mão.',
    ],
    tags: ['DEPLOY', 'DRAW'],
  },
  {
    id: 'polar_cap_factories',
    deck: 'HARKONNEN',
    nameEn: 'Polar-Cap Factories',
    copies: 1,
    printedTextEn:
      'Place 2 Regular Units, 1 Elite Unit, and 1 Bashar Leader in the North Pole Settlement. Then, discard all Wormsigns in Areas adjacent to the North Pole Settlement.',
    summaryPt:
      'Reforça North Pole (+2 Regulars, +1 Elite, +1 Bashar) e descarta Wormsigns adjacentes.',
    soloStepsPt: [
      'Em North Pole (se intacto), coloque 1 Elite Unit, 2 Regular Units (respeitando Stacking Limit) e 1 Bashar Leader.',
      'Descarte todos os tokens de Wormsign nas áreas adjacentes a North Pole.',
    ],
    tags: ['DEPLOY', 'WORMSIGN'],
  },
  {
    id: 'carthag_the_former_capital',
    deck: 'HARKONNEN',
    nameEn: 'Carthag, the Former Capital',
    copies: 1,
    printedTextEn:
      'Place 3 Regular Units, 1 Elite Unit, and 1 Leader (Named or Bashar) in the Carthag Settlement.',
    summaryPt: 'Reforça Carthag com 3 Regulars, 1 Elite e 1 Leader.',
    soloStepsPt: [
      'Em Carthag (se intacto), coloque 1 Elite Unit e até 3 Regular Units (respeitando o Stacking Limit).',
      'Adicione 1 Leader pela prioridade solo (Beast/Feyd → Named → Bashar).',
    ],
    tags: ['DEPLOY', 'LEADER'],
  },
  {
    id: 'workhorse_of_arrakis',
    deck: 'HARKONNEN',
    nameEn: 'Workhorse of Arrakis',
    copies: 1,
    printedTextEn:
      'Place 1 Harvester and 1 Carryall on the board. Then, draw 2 Planning cards.',
    summaryPt:
      'Posiciona 1 Harvester + 1 Carryall (Critérios 1a/1b) e adiciona +2 cartas ao Reinforcements Deck.',
    soloStepsPt: [
      'Posicione 1 Harvester disponível usando o Critério 1a (no Harvesting Sector, priorizando Deep Desert seguro).',
      'Posicione 1 Carryall disponível usando o Critério 1b (na Air Zone protegendo mais Harvesters em Deep Desert).',
      'Regra Mahdi Solo: adicione +2 cartas ao Reinforcements Deck.',
    ],
    tags: ['VEHICLES', 'DRAW'],
  },
  {
    id: 'spotter_control',
    deck: 'HARKONNEN',
    nameEn: 'Spotter Control',
    copies: 1,
    printedTextEn:
      'Discard 3 Wormsigns of your choice. Then, draw 2 Planning cards.',
    summaryPt:
      'Descarta até 3 Wormsigns mais perigosos e adiciona +2 cartas ao Reinforcements Deck.',
    soloStepsPt: [
      'Descarte até 3 Wormsigns no tabuleiro, priorizando áreas com Harvesters em Deep Desert, depois Harvesters em Desert, depois áreas com Legiões Harkonnen.',
      'Regra Mahdi Solo: adicione +2 cartas ao Reinforcements Deck.',
    ],
    tags: ['WORMSIGN', 'DRAW'],
  },
  {
    id: 'explosive_artillery',
    deck: 'HARKONNEN',
    nameEn: 'Explosive Artillery',
    copies: 1,
    printedTextEn:
      'Move any Legion. Then, make the following special attack against an enemy Legion of your choice that is adjacent to one of your Legions: Roll 4 Combat dice and score 1 Hit for each sword and special result.',
    summaryPt:
      'Move 1 Legião (A3) e faz ataque especial de artilharia (4 dados: Espadas + Especiais = Hits) contra Legião Atreides adjacente.',
    soloStepsPt: [
      'Mova 1 Legião Harkonnen usando Critério A3 (priorizando aproximar do Target Sietch ou ficar adjacente a uma Legião Atreides).',
      'Escolha a Legião Atreides de maior Combat Power adjacente a qualquer Legião Harkonnen.',
      'Role 4 Combat Dice: cada Espada (Sword) e cada Especial (*) causa 1 Hit na Legião Atreides (sem contra-ataque!).',
    ],
    tags: ['MOVE', 'ATTACK', 'SPECIAL'],
  },
  {
    id: 'sandmasters',
    deck: 'HARKONNEN',
    nameEn: 'Sandmasters',
    copies: 1,
    printedTextEn:
      'Place 3 Harkonnen Harvesters on the board. Then, draw 1 Planning card.',
    summaryPt:
      'Posiciona até 3 Harvesters (Critério 1a) e adiciona +1 carta ao Reinforcements Deck.',
    soloStepsPt: [
      'Posicione até 3 Harvesters disponíveis seguindo o Critério 1a (Harvesting Sector, priorizando Deep Desert seguro).',
      'Regra Mahdi Solo: adicione +1 carta ao Reinforcements Deck.',
    ],
    tags: ['VEHICLES', 'DRAW'],
  },
  {
    id: 'mudir_nahya_the_demon_ruler',
    deck: 'HARKONNEN',
    nameEn: 'Mudir-Nahya, the Demon Ruler',
    copies: 1,
    printedTextEn:
      'Place Beast Rabban and 1 Elite Unit in any Legion. Then, make a Surprise Attack with this Legion. If Rabban has been removed from play: Place 1 Leader (Named or Bashar) and 2 Elite Units in any Legion.',
    summaryPt:
      'Coloca Rabban + 1 Elite em uma Legião e faz Surprise Attack (ou 1 Leader + 2 Elites se Rabban já saiu).',
    soloStepsPt: [
      'Se Beast Rabban NÃO foi removido: coloque Beast Rabban (da reserva ou movendo) + 1 Elite Unit na Legião Harkonnen melhor posicionada para atacar um Sietch ou Legião Atreides adjacente (ou mais próxima do Target Sietch).',
      'Faça imediatamente um Surprise Attack (+1 dado no 1º round) com essa Legião se houver alvo válido (CP Harkonnen > CP Atreides).',
      'Se Beast Rabban JÁ foi removido do jogo: coloque 1 Leader (Feyd → Named → Bashar) + 2 Elite Units na Legião mais forte/próxima ao Target Sietch (sem ataque extra).',
    ],
    tags: ['LEADER', 'DEPLOY', 'SURPRISE', 'ATTACK'],
  },
  {
    id: 'hunter_seeker',
    deck: 'HARKONNEN',
    nameEn: 'Hunter-Seeker',
    copies: 1,
    printedTextEn:
      'Choose 1 enemy Named Leader that is in an Area in the same Sector as a Harkonnen Legion. Place that Leader in the Regeneration Tank.',
    summaryPt:
      'Envia 1 Named Leader Atreides no mesmo Setor de uma Legião Harkonnen direto para o Regeneration Tank!',
    soloStepsPt: [
      'Verifique todos os Named Leaders Atreides em áreas do mesmo Setor que qualquer Legião Harkonnen.',
      'Priorize Paul / Paul-Muad\'Dib → Lady Jessica / Rev. Mother → líder de maior Combat Strip e envie-o imediatamente ao Regeneration Tank Atreides.',
    ],
    tags: ['LEADER', 'SPECIAL'],
  },
];

export const CORRINO_ALLY_CARDS: readonly BotPlanningCardSpec[] = [
  {
    id: 'rage_overcame_shaddam_iv_a',
    deck: 'CORRINO',
    nameEn: 'Rage Overcame Shaddam IV (4 Regulars)',
    copies: 1,
    printedTextEn:
      'Emperor Shaddam IV enters play. Then, play 1 Planning card. If the Emperor is already in play: Place Emperor Shaddam IV and 4 Regular Units in a Harkonnen Settlement of your choice.',
    summaryPt:
      'Shaddam IV entra + joga +1 carta; se já está em jogo, coloca Shaddam IV + 4 Regulars em um Settlement.',
    soloStepsPt: [
      'Se Emperor Shaddam IV AINDA NÃO está em jogo: coloque-o em jogo (marque no Dashboard de Líderes) e saque/jogue imediatamente +1 carta do deck House Harkonnen.',
      'Se Shaddam IV JÁ está em jogo: posicione Shaddam IV + até 4 Regular Units no Settlement Harkonnen mais próximo do Target Sietch (respeitando Stacking Limit).',
    ],
    tags: ['LEADER', 'DEPLOY', 'PLAY_EXTRA'],
    chainsExtraCard: true,
    entersLeader: 'EMPEROR_SHADDAM_IV',
  },
  {
    id: 'rage_overcame_shaddam_iv_b',
    deck: 'CORRINO',
    nameEn: 'Rage Overcame Shaddam IV (2 Sardaukar)',
    copies: 1,
    printedTextEn:
      'Emperor Shaddam IV enters play. Then, play 1 Planning card. If the Emperor is already in play: Place Emperor Shaddam IV and 2 Sardaukar Units in any Legion.',
    summaryPt:
      'Shaddam IV entra + joga +1 carta; se já está em jogo, coloca Shaddam IV + 2 Sardaukar em qualquer Legião.',
    soloStepsPt: [
      'Se Emperor Shaddam IV AINDA NÃO está em jogo: coloque-o em jogo e saque/jogue imediatamente +1 carta do deck House Harkonnen.',
      'Se Shaddam IV JÁ está em jogo: coloque Shaddam IV + 2 Sardaukar Units na Legião Harkonnen mais próxima do Target Sietch com espaço no Stacking Limit.',
    ],
    tags: ['LEADER', 'DEPLOY', 'PLAY_EXTRA'],
    chainsExtraCard: true,
    entersLeader: 'EMPEROR_SHADDAM_IV',
  },
  {
    id: 'rage_overcame_shaddam_iv_c',
    deck: 'CORRINO',
    nameEn: 'Rage Overcame Shaddam IV (Sardaukar Surprise)',
    copies: 1,
    printedTextEn:
      'Emperor Shaddam IV enters play. Then, play 1 Planning card. If the Emperor is already in play: Place Emperor Shaddam IV in a Legion containing a Sardaukar. Then, move and make a Surprise Attack with this Legion.',
    summaryPt:
      'Shaddam IV entra + joga +1 carta; se já está em jogo, entra em Legião com Sardaukar, move e faz Surprise Attack.',
    soloStepsPt: [
      'Se Emperor Shaddam IV AINDA NÃO está em jogo: coloque-o em jogo e saque/jogue imediatamente +1 carta do deck House Harkonnen.',
      'Se Shaddam IV JÁ está em jogo: coloque Shaddam IV na Legião com Sardaukar mais forte/próxima ao Target Sietch, mova (A3) e faça Surprise Attack (+1 dado no 1º round) se houver alvo elegível.',
    ],
    tags: ['LEADER', 'MOVE', 'SURPRISE', 'ATTACK', 'PLAY_EXTRA'],
    chainsExtraCard: true,
    entersLeader: 'EMPEROR_SHADDAM_IV',
  },
  {
    id: 'manipulation_of_others',
    deck: 'CORRINO',
    nameEn: 'Manipulation of Others',
    copies: 1,
    printedTextEn:
      'Force your opponent to discard 2 Planning cards of their choice. Then, draw 2 Planning cards.',
    summaryPt:
      'Você (Atreides) descarta 2 Planning Cards da sua mão + Bot adiciona 2 cartas ao Reinforcements Deck.',
    soloStepsPt: [
      'Jogador Atreides: escolha e descarte 2 Planning Cards da sua mão (se tiver menos, descarte todas).',
      'Regra Mahdi Solo: adicione +2 cartas ao Reinforcements Deck Harkonnen.',
    ],
    tags: ['DRAW', 'SPECIAL'],
  },
  {
    id: 'breeding_program',
    deck: 'CORRINO',
    nameEn: 'Breeding Program',
    copies: 1,
    printedTextEn:
      'Take 1 Bene Gesserit token from the reserve. Then, play 1 Planning card.',
    summaryPt:
      'Bot ganha 1 Bene Gesserit Token (destrava 1 Action Die no TSMF ou +1 Supremacy) e joga +1 carta!',
    soloStepsPt: [
      'Regra Especial Mahdi Solo (BG Token): clique em "+1 BG Token" no topo da aba Turno Bot (destrava 1 Action Die travado do TSMF; se todos os 8 já estiverem livres, avança +1 Supremacy).',
      'Em seguida, saque e jogue imediatamente +1 Planning Card do deck House Harkonnen.',
    ],
    tags: ['BG_TOKEN', 'PLAY_EXTRA'],
    chainsExtraCard: true,
    grantsBgToken: true,
  },
  {
    id: 'troop_carriers',
    deck: 'CORRINO',
    nameEn: 'Troop Carriers',
    copies: 1,
    printedTextEn:
      'Move a Legion from a Settlement directly to an Area containing one of your Legions.',
    summaryPt:
      'Teletransporta uma Legião de um Settlement direto para outra Legião Harkonnen (fusão rumo ao [TS]).',
    soloStepsPt: [
      'Escolha a Legião em Settlement com maior força excedente e transfira suas unidades diretamente para a Legião Harkonnen mais próxima do Target Sietch (respeitando o Stacking Limit).',
      'Lembre-se de revelar eventuais Deployment Tokens ao sair do Settlement.',
    ],
    tags: ['MOVE'],
  },
  {
    id: 'shigawire',
    deck: 'CORRINO',
    nameEn: 'Shigawire',
    copies: 1,
    printedTextEn:
      'Move a Legion containing a Sardaukar. Then, choose 1 enemy Named Leader that is in an Area adjacent to this Legion and place them in the Regeneration Tank.',
    summaryPt:
      'Move 1 Legião com Sardaukar e manda 1 Named Leader Atreides adjacente para o Regeneration Tank.',
    soloStepsPt: [
      'Mova 1 Legião Harkonnen contendo Sardaukar (priorizando terminar adjacente a um Named Leader Atreides; senão, Critério A3 rumo ao Target Sietch).',
      'Se houver Named Leader Atreides adjacente após o movimento, envie-o imediatamente ao Regeneration Tank Atreides.',
    ],
    tags: ['MOVE', 'LEADER', 'SPECIAL'],
  },
  {
    id: 'hope_clouds_observation',
    deck: 'CORRINO',
    nameEn: 'Hope Clouds Observation',
    copies: 1,
    printedTextEn:
      'Shuffle 1 revealed Prescience card of your choice back into the deck.',
    summaryPt:
      'Embaralhe de volta no deck 1 carta de Prescience revelada do jogador Atreides.',
    soloStepsPt: [
      'Escolha a carta de Prescience revelada atualmente que mais avança marcadores (ou mais próxima de ser reivindicada pelo jogador) e embaralhe-a de volta no deck de Prescience.',
    ],
    tags: ['SPECIAL'],
  },
  {
    id: 'reports_of_traitors',
    deck: 'CORRINO',
    nameEn: 'Reports of Traitors',
    copies: 1,
    printedTextEn:
      "Discard 1 of your opponent's unused Action dice with a House result.",
    summaryPt:
      'Descarte 1 Action Die Atreides ainda não usado mostrando face House (se houver).',
    soloStepsPt: [
      'Jogador Atreides: se você tiver algum Action Die não gasto com resultado House, descarte-o imediatamente neste round.',
    ],
    tags: ['SPECIAL'],
  },
  {
    id: 'sardaukar_pogrom',
    deck: 'CORRINO',
    nameEn: 'Sardaukar Pogrom',
    copies: 1,
    printedTextEn: 'Move 3 Legions containing a Sardaukar.',
    summaryPt: 'Mova até 3 Legiões Harkonnen que contenham Sardaukar (Critério A3).',
    soloStepsPt: [
      'Identifique até 3 Legiões Harkonnen contendo pelo menos 1 Sardaukar Unit.',
      'Mova cada uma sequencialmente usando o Critério A3 rumo ao Target Sietch (lembre que Deployment Tokens virados podem esconder Sardaukar).',
    ],
    tags: ['MOVE'],
  },
  {
    id: 'sardaukars_manner',
    deck: 'CORRINO',
    nameEn: "Sardaukar's Manner",
    copies: 1,
    printedTextEn:
      'Move or make a Surprise Attack with a Legion containing a Sardaukar.',
    summaryPt:
      'Move ou faz Surprise Attack (+1 dado R1) com 1 Legião contendo Sardaukar.',
    soloStepsPt: [
      'Avalie Critérios A1 → A2 → A3 apenas para Legiões Harkonnen contendo Sardaukar.',
      'Se resultar em ataque (Sietch ou Legião), marque como Surprise Attack (+1 Combat Die no 1º round).',
    ],
    tags: ['MOVE', 'ATTACK', 'SURPRISE'],
  },
  {
    id: 'spies_all_over_arrakis',
    deck: 'CORRINO',
    nameEn: 'Spies All Over Arrakis',
    copies: 1,
    printedTextEn:
      'Reveal any Sietch and all Deployment tokens in an Area of your choice. Then, draw 2 Planning cards.',
    summaryPt:
      'Revela o Sietch / Deployment Tokens mais próximos do Bot + adiciona 2 cartas ao Reinforcements Deck.',
    soloStepsPt: [
      'Revele 1 Sietch oculto (priorizando o Target Sietch, ou o mais próximo de uma Legião Harkonnen) e todos os Deployment Tokens Atreides nessa área.',
      'Regra Mahdi Solo: adicione +2 cartas ao Reinforcements Deck.',
    ],
    tags: ['DRAW', 'SPECIAL'],
  },
  {
    id: 'full_control_of_the_air',
    deck: 'CORRINO',
    nameEn: 'Full Control of the Air',
    copies: 1,
    printedTextEn:
      'Place 2 Ornithopters on the board. Then, move a Legion of your choice.',
    summaryPt:
      'Posiciona até 2 Ornithopters (Critério 1b) e depois move 1 Legião (Critério A3).',
    soloStepsPt: [
      'Posicione até 2 Ornithopters disponíveis nas Air Zones usando Critério 1b (priorizando legiões a 2 áreas de Sietch → setor do Target Sietch).',
      'Em seguida, mova 1 Legião Harkonnen usando Critério A3 (pode aproveitar 1 Ornithopter recém-colocado).',
    ],
    tags: ['VEHICLES', 'MOVE'],
  },
  {
    id: 'moving_the_battle_group',
    deck: 'CORRINO',
    nameEn: 'Moving the Battle Group',
    copies: 1,
    printedTextEn:
      'Place 1 Bashar Leader and 2 Elite Units in a free Mountain Area of your choice.',
    summaryPt:
      'Posiciona 1 Bashar + 2 Elites em uma área de Montanha livre próxima ao Target Sietch.',
    soloStepsPt: [
      'Escolha a área de Montanha livre (sem unidades Atreides e sem Sandworm) mais próxima do Target Sietch que respeite o Stacking Limit.',
      'Coloque 1 Bashar Leader e 2 Elite Units nessa área.',
    ],
    tags: ['DEPLOY', 'LEADER'],
  },
  {
    id: 'killers_without_mercy',
    deck: 'CORRINO',
    nameEn: 'Killers Without Mercy',
    copies: 1,
    printedTextEn:
      'Attack with a Legion containing a Sardaukar. At the end of each battle round, you may continue the battle without taking 1 Hit, even if the defending Legion is in a Sietch.',
    summaryPt:
      'Ataque implacável com Legião Sardaukar: continua batalha contra Sietch SEM sofrer o 1 Hit de penalidade entre rounds!',
    soloStepsPt: [
      'Avalie Critérios A1 → A2 apenas para Legiões contendo Sardaukar (priorizando atacar um Sietch).',
      'Durante esta batalha, ao final de cada round de combate, o Bot pode continuar o ataque SEM tomar o 1 Hit de cerco mesmo contra Sietch!',
    ],
    tags: ['ATTACK', 'SPECIAL'],
  },
  {
    id: 'sardaukar_disguised',
    deck: 'CORRINO',
    nameEn: 'Sardaukar Disguised',
    copies: 1,
    printedTextEn:
      'Replace 2 Elite Units on the board with 2 Sardaukar Units. Then, move 2 Legions each containing a Sardaukar.',
    summaryPt:
      'Substitui 2 Elites por 2 Sardaukar no tabuleiro e depois move 2 Legiões com Sardaukar.',
    soloStepsPt: [
      'Substitua até 2 Elite Units Harkonnen no tabuleiro por 2 Sardaukar Units (priorizando a legião mais forte / mais próxima do Target Sietch).',
      'Em seguida, mova até 2 Legiões contendo Sardaukar usando o Critério A3.',
    ],
    tags: ['DEPLOY', 'MOVE'],
  },
  {
    id: 'i_decide_what_best_serves_his_majesty',
    deck: 'CORRINO',
    nameEn: '"I Decide What Best Serves His Majesty"',
    copies: 1,
    printedTextEn:
      'Place Captain Aramsham in a Legion containing a Sardaukar. Then, move or make a Surprise Attack with this Legion.',
    summaryPt:
      'Coloca Captain Aramsham em uma Legião com Sardaukar e move ou faz Surprise Attack com ela.',
    soloStepsPt: [
      'Coloque Captain Aramsham (se disponível na reserva ou reposicionando) na Legião com Sardaukar melhor posicionada para atacar ou avançar rumo ao Target Sietch.',
      'Execute Critérios A1 → A2 → A3 com essa Legião; se atacar, é Surprise Attack (+1 dado no 1º round).',
    ],
    tags: ['LEADER', 'MOVE', 'ATTACK', 'SURPRISE'],
  },
  {
    id: 'seek_out_the_mahdi',
    deck: 'CORRINO',
    nameEn: "Seek Out the 'Mahdi'",
    copies: 1,
    printedTextEn:
      'Move a Legion of your choice. In their next Action turn, your opponent cannot place or deploy Paul on the board, nor move or attack with a Legion containing him.',
    summaryPt:
      'Move 1 Legião (A3) e trava Paul no próximo turno de ação Atreides (não pode ser posicionado, movido ou atacar).',
    soloStepsPt: [
      'Mova 1 Legião Harkonnen usando Critério A3 rumo ao Target Sietch.',
      'Restrição ao jogador Atreides: no seu PRÓXIMO turno de ação, você NÃO pode posicionar/fazer deploy de Paul nem mover/atacar com uma Legião que contenha Paul (ou Paul-Muad\'Dib).',
    ],
    tags: ['MOVE', 'SPECIAL'],
  },
];

export const ALL_BOT_PLANNING_CARDS: readonly BotPlanningCardSpec[] = [
  ...HOUSE_HARKONNEN_CARDS,
  ...CORRINO_ALLY_CARDS,
];

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function searchBotCards(
  query: string,
  deckFilter: 'ALL' | PlanningDeckSide = 'ALL',
  includePossibleFutures = false,
): readonly BotPlanningCardSpec[] {
  const pool = includePossibleFutures
    ? [...ALL_BOT_PLANNING_CARDS, ...POSSIBLE_FUTURES_HARKONNEN_CARDS]
    : ALL_BOT_PLANNING_CARDS;
  const normalizedQuery = normalizeText(query);
  return pool.filter((card) => {
    if (deckFilter !== 'ALL' && card.deck !== deckFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = normalizeText(
      `${card.nameEn} ${card.summaryPt} ${card.printedTextEn} ${card.tags.join(' ')}`,
    );
    return haystack.includes(normalizedQuery);
  });
}

export function getBotCardById(id: string): BotPlanningCardSpec | undefined {
  return (
    ALL_BOT_PLANNING_CARDS.find((card) => card.id === id) ??
    POSSIBLE_FUTURES_HARKONNEN_CARDS.find((card) => card.id === id) ??
    SPACING_GUILD_BOT_CARDS.find((card) => card.id === id)
  );
}

export function getBotDeckTotals(): {
  readonly harkonnenUnique: number;
  readonly harkonnenPhysical: number;
  readonly corrinoUnique: number;
  readonly corrinoPhysical: number;
  readonly totalPhysical: number;
} {
  const harkonnenPhysical = HOUSE_HARKONNEN_CARDS.reduce(
    (sum, card) => sum + card.copies,
    0,
  );
  const corrinoPhysical = CORRINO_ALLY_CARDS.reduce(
    (sum, card) => sum + card.copies,
    0,
  );
  return {
    harkonnenUnique: HOUSE_HARKONNEN_CARDS.length,
    harkonnenPhysical,
    corrinoUnique: CORRINO_ALLY_CARDS.length,
    corrinoPhysical,
    totalPhysical: harkonnenPhysical + corrinoPhysical,
  };
}

/**
 * Gera alertas dinâmicos contextualizados com o estado atual da sessão
 * (Target Sietch atual, CHOAM Ban SL=5, se Shaddam/Feyd já estão em jogo,
 * qual deck sacar a seguir em caso de cadeia "play 1 Planning card").
 */
export function getCardDynamicSoloAlerts(
  card: BotPlanningCardSpec,
  session: Pick<
    GameSession,
    | 'activeBans'
    | 'supremacy'
    | 'emperorShaddamInPlay'
    | 'feydEnteredEarly'
    | 'hawatSchemingCount'
    | 'targetSietchCard'
    | 'harvestingSectorCard'
  >,
): readonly string[] {
  const alerts: string[] = [];
  const sl = getHarkonnenStackingLimit(session.activeBans);

  if (sl === 5 && (card.tags.includes('DEPLOY') || card.tags.includes('MOVE'))) {
    alerts.push(
      'CHOAM Imperium Ban ATIVO: o Stacking Limit das Legiões Harkonnen está reduzido para 5 Units!',
    );
  }

  if (card.id.startsWith('rage_overcame_shaddam_iv')) {
    if (session.emperorShaddamInPlay) {
      alerts.push(
        'Emperor Shaddam IV JÁ está em jogo: resolva o efeito alternativo ("If the Emperor is already in play").',
      );
    } else {
      alerts.push(
        'Emperor Shaddam IV ainda NÃO está em jogo: ative-o agora e saque +1 carta do deck House Harkonnen.',
      );
    }
  }

  if (card.id === 'beloved_feyd_rautha') {
    const feydIn = session.supremacy >= 6 || session.feydEnteredEarly;
    if (feydIn) {
      alerts.push(
        'Feyd-Rautha JÁ está em jogo: coloque +2 Elite Units na Legião contendo Feyd-Rautha.',
      );
    } else {
      alerts.push(
        'Feyd-Rautha entra agora e REMOVE Beast Rabban permanentemente! Depois jogue +1 carta do deck Corrino Ally.',
      );
    }
  }

  if (card.id === 'mudir_nahya_the_demon_ruler') {
    const rabbanRemoved = session.supremacy >= 6 || session.feydEnteredEarly;
    if (rabbanRemoved) {
      alerts.push(
        'Beast Rabban já foi removido (Feyd em jogo): aplique o efeito alternativo (1 Leader + 2 Elite Units em qualquer Legião).',
      );
    }
  }

  if (card.id === 'hawats_scheming') {
    const nextCount = Math.min(3, session.hawatSchemingCount + 1);
    alerts.push(
      nextCount >= 2
        ? `Ao registrar esta carta (${nextCount}/3), Thufir Hawat é removido e Gaius Helen Mohiam entra em jogo!`
        : `Contador atual: ${session.hawatSchemingCount}/3. Separe ao lado — com 2 cartas, Mohiam substitui Thufir.`,
    );
  }

  if (card.chainsExtraCard) {
    const oppositeDeck =
      card.deck === 'HARKONNEN' ? 'Corrino Ally' : 'House Harkonnen';
    alerts.push(
      `Cadeia de carta (Solo p. 40): quando esta carta mandar jogar "+1 Planning card", saque do outro deck (${oppositeDeck}).`,
    );
  }

  if (session.targetSietchCard && (card.tags.includes('MOVE') || card.tags.includes('DEPLOY') || card.tags.includes('ATTACK'))) {
    alerts.push(
      `Direção padrão do Bot neste round: rumo ao Target Sietch atual (${session.targetSietchCard.targetSietch.replace(/_/g, ' ')}).`,
    );
  }

  return alerts;
}
