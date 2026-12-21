import type { WizardFlowId, WizardNode } from '../models/game';

export interface SpecialRuleCard {
  readonly id: string;
  readonly title: string;
  readonly tag: 'BOT' | 'BANS' | 'LÍDERES' | 'CARTAS' | 'VEÍCULOS';
  readonly summary: string;
  readonly details: readonly string[];
}

export const SPECIAL_RULES_CATALOG: readonly SpecialRuleCard[] = [
  {
    id: 'bg-tokens',
    title: 'Harkonnen Bene Gesserit Tokens',
    tag: 'BOT',
    summary: 'Nunca guarda token BG: destrava Action Die do TSMF ou avança Supremacy.',
    details: [
      'Sempre que Harkonnen ganharia 1 Bene Gesserit token, pegue 1 Action Die travado em The Spice Must Flow e coloque nos Action Dice não usados.',
      'Se não houver nenhum Action Die disponível em TSMF, avance Supremacy em 1 passo.',
    ],
  },
  {
    id: 'harkonnen-deployment-tokens',
    title: 'Harkonnen Deployment Tokens',
    tag: 'BOT',
    summary: 'Ao sair de um Settlement, coloca 1 token Preto + 1 Prata virados para baixo.',
    details: [
      'Cada token tem Combat Power 2 e conta como 1 Unit para movimento e Stacking Limit (6).',
      'São revelados apenas quando a legião ataca, é atacada, ou por efeito de Planning Card / Action Die.',
      'Se ao revelar exceder o Stacking Limit, remova unidades de menor Combat Power e reembaralhe os tokens revelados no pool.',
      'Se não houver tokens no pool, revele 2 tokens (1 Preto e 1 Prata) no tabuleiro, coloque as unidades e reutilize esses tokens.',
    ],
  },
  {
    id: 'ornithopters-solo',
    title: 'Ornithopters no Solo (FAQ 3.1)',
    tag: 'VEÍCULOS',
    summary: 'Não fazem Scouting; bloqueiam Guerrilla Training voluntário, mas NÃO bloqueiam ataques.',
    details: [
      'Ornithopters NÃO podem ser usados para Scouting no modo solo e NÃO podem entrar em Air Zone ocupada por Carryall (FAQ 3.1).',
      'Atreides NÃO pode usar Guerrilla Training (revelação voluntária) em setores conectados a uma Air Zone com Ornithopter.',
      'FAQ 3.1: Atreides PODE atacar normalmente com uma legião contendo Deployment Token (revelando-o pelo ataque).',
      'Máximo de 1 Ornithopter por turno (nunca usado para atacar Legiões em A2).',
    ],
  },
  {
    id: 'voluntary-reveal',
    title: 'Revelação Voluntária de Sietch / Deployment Token',
    tag: 'BOT',
    summary: 'Cada revelação voluntária adiciona +1 Planning Card ao Reinforcements Deck.',
    details: [
      'Para cada Sietch ou Atreides Deployment Token revelado voluntariamente, adicione 1 carta ao Reinforcements Deck (alternando Harkonnen/Corrino como em C. Mentat).',
      'Exceção: NÃO faça isso se o Spacing Guild Ban estiver ativo.',
    ],
  },
  {
    id: 'landsraad-ban',
    title: 'Landsraad Ban',
    tag: 'BANS',
    summary: 'Impede o Bot de descartar cartas de reforço em combate.',
    details: [
      'Enquanto o Landsraad Ban estiver ativo, Harkonnen NÃO descarta cartas do Reinforcements Deck para aumentar seus Combat Dice até 6.',
    ],
  },
  {
    id: 'named-leaders-priority',
    title: 'Ações Especiais de Named Leaders & Thufir / Mohiam',
    tag: 'LÍDERES',
    summary: 'O Bot sempre prefere a ação especial do Named Leader disponível no dado rolado.',
    details: [
      'Regra geral: ao executar uma ação Harkonnen, sempre ative a ação especial de um Named Leader correspondente se possível (e vire a carta como gasta).',
      'Thufir Hawat: habilidade muda para "Sacar e jogar imediatamente 3 cartas do deck House Harkonnen".',
      'Gaius Helen Mohiam: habilidade muda para "Sacar e jogar imediatamente 3 cartas do deck Corrino Ally".',
      'Fim do round: nunca substitua Named Leaders Harkonnen no tabuleiro por Bashars.',
    ],
  },
  {
    id: 'faq-31-core-rulings',
    title: 'Regras Modificadas & Esclarecimentos (CMON FAQ 3.1)',
    tag: 'BOT',
    summary: 'Arrakeen vitória imediata, CHOAM Ban imediato (SL=5), recuo em Sandworm e avanço opcional.',
    details: [
      'Arrakeen destruído: avance os 3 marcadores de Prescience (+3) e cheque o Secret Objective IMEDIATAMENTE (vitória instantânea se atingir a meta).',
      'Recuo Harkonnen: o Bot nunca recua EM BATALHA, mas PODE e DEVE recuar quando um Sandworm surge de um Wormsign!',
      'CHOAM Ban: ao ativar (SL=5), qualquer legião Harkonnen já com 6 Units deve remover a 6ª unidade imediatamente.',
      'Vitória em batalha: a legião atacante vitoriosa NÃO é obrigada a avançar para a área atacada.',
      'Fim da Fase de Ação: quando Harkonnen gasta o último Action Die, a fase termina e dados Atreides restantes são perdidos.',
      'Escudos: resultado Shield NÃO pode cancelar o 1 Hit obrigatório para continuar ataque contra Settlement.',
    ],
  },
  {
    id: 'truthtrance-card',
    title: 'Truthtrance (Atreides Planning Card)',
    tag: 'CARTAS',
    summary: 'Permite escolher a face do próximo dado Harkonnen + sacar 2 ou jogar 1 carta.',
    details: [
      'Escolha qualquer resultado de Action Die (exceto se já houver 3 dados gastos com aquele resultado, ou 2 no caso de Deployment/House).',
      'No próximo turno Harkonnen, gaste qualquer dado não usado e jogue o resultado escolhido.',
      'Em seguida, saque 2 Planning Cards ou jogue 1 Planning Card.',
    ],
  },
  {
    id: 'hawat-scheming-card',
    title: "Hawat's Scheming (Harkonnen Planning Card)",
    tag: 'CARTAS',
    summary: '1ª carta fica reservada ao lado; 2ª carta descarta ambas e aplica o efeito.',
    details: [
      'Quando a primeira cópia for jogada pelo Bot, deixe-a separada ao lado do tabuleiro sem efeito imediato.',
      'Quando a segunda cópia for jogada, descarte ambas e aplique o efeito normal.',
    ],
  },
  {
    id: 'planning-reshuffle',
    title: 'Decks Harkonnen & Reinforcements Deck',
    tag: 'CARTAS',
    summary: 'Decks Harkonnen/Corrino são reembaralhados ao esvaziar; Reinforcements nunca é descartado no fim do round.',
    details: [
      'Quando o deck House Harkonnen ou Corrino Ally acabar, reembaralhe a respectiva pilha de descarte.',
      'No fim do round, NUNCA descarte cartas acumuladas no Reinforcements Deck.',
    ],
  },
] as const;

export const WIZARD_ENTRY_NODES: Record<WizardFlowId, string> = {
  '1A_HARVESTERS': '1a-start',
  '1B_AIR_VEHICLES': '1b-start',
  A_LEADERSHIP_STRATEGY: 'a1-start',
  B_DEPLOYMENT: 'b-start',
  C_MENTAT: 'c-start',
  D_HOUSE: 'd-start',
  E_COMBAT: 'e-start',
};

export const WIZARD_NODES: Readonly<Record<string, WizardNode>> = {
  // === 1A: HARVESTERS ===
  '1a-start': {
    id: '1a-start',
    flowId: '1A_HARVESTERS',
    badge: '1a · Harvesters',
    title: 'Há áreas de deserto vazias no Harvesting Sector [HS]?',
    body: 'Pegue 1 Harvester do pool alocado em The Spice Must Flow. Verifique o setor indicado pela Carta Tática [HS].',
    options: [
      { label: 'Sim, há deserto vazio em [HS]', nextNodeId: '1a-safe-check', tone: 'primary' },
      { label: 'Não há deserto vazio em [HS]', nextNodeId: '1a-adjacent-sector', tone: 'secondary' },
    ],
  },
  '1a-adjacent-sector': {
    id: '1a-adjacent-sector',
    flowId: '1A_HARVESTERS',
    badge: '1a · Setor Adjacente',
    title: 'Escolha um setor adjacente ao [HS] com áreas de deserto vazias',
    body: 'Esse setor adjacente NÃO pode ser o setor do Target Sietch [TS].',
    reminder: 'Se houver múltiplas opções válidas, o jogador Atreides escolhe a mais vantajosa.',
    options: [
      { label: 'Setor escolhido (não é o de [TS])', nextNodeId: '1a-safe-check', tone: 'primary' },
    ],
  },
  '1a-safe-check': {
    id: '1a-safe-check',
    flowId: '1A_HARVESTERS',
    badge: '1a · Prioridade de Segurança',
    title: 'Algum deserto vazio desse setor NÃO é adjacente a inimigos ou Sietch?',
    body: 'Priorize áreas vazias sem legião Atreides nem Sietch adjacentes.',
    options: [
      { label: 'Sim — filtrar áreas seguras', nextNodeId: '1a-terrain-safe', tone: 'primary' },
      { label: 'Não — usar qualquer deserto livre restante', nextNodeId: '1a-terrain-any', tone: 'secondary' },
    ],
  },
  '1a-terrain-safe': {
    id: '1a-terrain-safe',
    flowId: '1A_HARVESTERS',
    badge: '1a · Colocar Harvester',
    title: 'Priorize Deep Desert seguro; senão Desert seguro',
    body: 'Coloque o Harvester seguindo esta ordem entre as áreas vazias longe de inimigos/Sietch:',
    bullets: [
      '1º Deep Desert vazio (não adjacente a Atreides ou Sietch).',
      '2º Desert normal vazio (não adjacente a Atreides ou Sietch).',
    ],
    options: [
      { label: 'Próximo Harvester', nextNodeId: '1a-start', tone: 'secondary' },
      { label: 'Todos Harvesters colocados → Ir para 1b', nextNodeId: '1b-start', tone: 'primary' },
    ],
  },
  '1a-terrain-any': {
    id: '1a-terrain-any',
    flowId: '1A_HARVESTERS',
    badge: '1a · Colocar Harvester',
    title: 'Priorize Deep Desert livre; senão Desert livre',
    body: 'Entre as áreas de deserto livres restantes do setor escolhido:',
    bullets: [
      '3º Deep Desert livre restante.',
      '4º Desert normal livre restante.',
    ],
    options: [
      { label: 'Próximo Harvester', nextNodeId: '1a-start', tone: 'secondary' },
      { label: 'Todos Harvesters colocados → Ir para 1b', nextNodeId: '1b-start', tone: 'primary' },
    ],
  },

  // === 1B: CARRYALLS & ORNITHOPTERS ===
  '1b-start': {
    id: '1b-start',
    flowId: '1B_AIR_VEHICLES',
    badge: '1b · Carryalls',
    title: 'Coloque todos os Carryalls disponíveis primeiro',
    body: 'Posicione os Carryalls nas Air Zones que protejam o maior número de Harvesters no tabuleiro.',
    reminder: 'Em empate entre Air Zones, você (Atreides) escolhe a opção mais favorável.',
    options: [
      { label: 'Carryalls posicionados → Posicionar Ornithopters', nextNodeId: '1b-orni-attack', tone: 'primary' },
    ],
  },
  '1b-orni-attack': {
    id: '1b-orni-attack',
    flowId: '1B_AIR_VEHICLES',
    badge: '1b · Ornithopters',
    title: 'Há alguma legião Harkonnen a exatamente 2 áreas de um Sietch que ela possa atacar?',
    body: 'Considere o critério A1 (Combat Power Harkonnen > defensor do Sietch).',
    options: [
      { label: 'Sim, existe legião a 2 áreas', nextNodeId: '1b-orni-legion-zone', tone: 'primary' },
      { label: 'Não', nextNodeId: '1b-orni-ts-zone', tone: 'secondary' },
    ],
  },
  '1b-orni-legion-zone': {
    id: '1b-orni-legion-zone',
    flowId: '1B_AIR_VEHICLES',
    badge: '1b · Posicionar Ornithopter',
    title: 'Coloque 1 Ornithopter em Air Zone livre conectada ao setor dessa legião',
    body: 'Repita até não restarem Air Zones livres para essas legiões ou acabar o pool de Ornithopters.',
    options: [
      { label: 'Ainda há Ornithopters para colocar', nextNodeId: '1b-orni-attack', tone: 'secondary' },
      { label: 'Todos os Ornithopters posicionados', nextNodeId: '1b-done', tone: 'primary' },
    ],
  },
  '1b-orni-ts-zone': {
    id: '1b-orni-ts-zone',
    flowId: '1B_AIR_VEHICLES',
    badge: '1b · Ornithopters em [TS]',
    title: 'Há Air Zones livres conectadas ao setor do Target Sietch [TS]?',
    body: 'Verifique todas as Air Zones ligadas ao setor onde está o [TS].',
    options: [
      { label: 'Sim → Colocar em Air Zone conectada a [TS]', nextNodeId: '1b-orni-ts-place', tone: 'primary' },
      { label: 'Não → Setores adjacentes a [TS]', nextNodeId: '1b-orni-adj-place', tone: 'secondary' },
    ],
  },
  '1b-orni-ts-place': {
    id: '1b-orni-ts-place',
    flowId: '1B_AIR_VEHICLES',
    badge: '1b · Posicionar Ornithopter',
    title: 'Coloque o Ornithopter em uma Air Zone livre conectada ao setor de [TS]',
    body: 'Lembre-se: no solo, Ornithopters NÃO fazem Scouting, mas impedem revelação voluntária de Sietches/tokens nos setores conectados.',
    options: [
      { label: 'Ainda há Ornithopters', nextNodeId: '1b-orni-ts-zone', tone: 'secondary' },
      { label: 'Concluir Fase 1b', nextNodeId: '1b-done', tone: 'primary' },
    ],
  },
  '1b-orni-adj-place': {
    id: '1b-orni-adj-place',
    flowId: '1B_AIR_VEHICLES',
    badge: '1b · Posicionar Ornithopter',
    title: 'Coloque em Air Zones conectando setores adjacentes a [TS]',
    body: 'Priorize Air Zones que conectem Central Sectors com outros Central Sectors.',
    options: [
      { label: 'Concluir Fase 1b', nextNodeId: '1b-done', tone: 'primary' },
    ],
  },
  '1b-done': {
    id: '1b-done',
    flowId: '1B_AIR_VEHICLES',
    badge: '1b · Concluído',
    title: 'Vehicle Placement concluído!',
    body: 'Todos os Harvesters, Carryalls e Ornithopters foram posicionados. Avance para a Fase 2 (Action Resolution).',
    isTerminal: true,
  },

  // === A: LEADERSHIP & STRATEGY (A1 -> A2 -> A3) ===
  'a1-start': {
    id: 'a1-start',
    flowId: 'A_LEADERSHIP_STRATEGY',
    badge: 'A1 · Atacar Sietch',
    title: 'Algum Sietch está ao alcance de ataque Harkonnen?',
    body: 'Verifique se há legião Harkonnen adjacente a qualquer Sietch (ou a 2 áreas usando 1 Ornithopter, apenas se essencial). Em dado de LEADERSHIP, considere apenas legiões com pelo menos 1 Leader.',
    reminder: 'Lembre-se de ativar primeiro a ação especial de Named Leader no dado rolado, se disponível!',
    options: [
      { label: 'Sim, há Sietch alcançável', nextNodeId: 'a1-power-check', tone: 'primary' },
      { label: 'Não → Ir para A2 (Atacar Legião)', nextNodeId: 'a2-start', tone: 'secondary' },
    ],
  },
  'a1-power-check': {
    id: 'a1-power-check',
    flowId: 'A_LEADERSHIP_STRATEGY',
    badge: 'A1 · Combat Power',
    title: 'Alguma legião alcançável tem Combat Power MAIOR que o defensor do Sietch?',
    body: 'Compare usando Combat Power (Unit = 1, Leader = 1, Deployment Token = 2; Rank do Sietch NÃO conta). Em empate, use valor individual (Generic = 1, Regular/Named = 2, Elite = 3, Sardaukar/Fedaykin = 4).',
    options: [
      { label: 'Sim, Combat Power > defensor', nextNodeId: 'a1-execute', tone: 'primary' },
      { label: 'Não → Ir para A2 (Atacar Legião)', nextNodeId: 'a2-start', tone: 'secondary' },
    ],
  },
  'a1-execute': {
    id: 'a1-execute',
    flowId: 'A_LEADERSHIP_STRATEGY',
    badge: 'A1 · Executar Ataque ao Sietch',
    title: 'Ataque o Sietch elegível seguindo a ordem de prioridade',
    body: 'Se houver 2+ Sietches ou 2+ legiões elegíveis, desempate nesta ordem exata:',
    bullets: [
      '1º Sietch com MAIOR Rank (mesmo ainda não revelado).',
      '2º Legião com MAIOR diferença de Combat Power sobre o defensor.',
      '3º Legião que NÃO precise gastar Ornithopter.',
      '4º O Target Sietch [TS] do round.',
    ],
    reminder: 'Em dado de LEADERSHIP, o ataque conta como Surprise Attack (+1 hit no 1º round). Resolva o combate na aba Combate (Critério E).',
    isTerminal: true,
  },

  // === A2: ATTACK A LEGION ===
  'a2-start': {
    id: 'a2-start',
    flowId: 'A_LEADERSHIP_STRATEGY',
    badge: 'A2 · Atacar Legião',
    title: 'Há alguma legião Atreides adjacente a uma legião Harkonnen com Combat Power maior?',
    body: 'Harkonnen precisa ter Combat Power ESTRITAMENTE maior que a legião Atreides adjacente. Ornithopters NÃO podem ser usados para atacar legiões no solo.',
    reminder: 'Em dado de LEADERSHIP, considere apenas legiões Harkonnen com Leader.',
    options: [
      { label: 'Sim, ataque elegível', nextNodeId: 'a2-execute', tone: 'primary' },
      { label: 'Não → Ir para A3 (Mover Legiões)', nextNodeId: 'a3-start', tone: 'secondary' },
    ],
  },
  'a2-execute': {
    id: 'a2-execute',
    flowId: 'A_LEADERSHIP_STRATEGY',
    badge: 'A2 · Executar Ataque à Legião',
    title: 'Ataque a legião Atreides elegível',
    body: 'Se houver 2+ legiões Atreides elegíveis, priorize:',
    bullets: [
      '1º Legião Atreides com MAIOR Combat Power (desde que Harkonnen ainda tenha Combat Power maior).',
      '2º Legião Atreides contendo um Named Leader.',
    ],
    reminder: 'Resolva o combate usando a calculadora do Critério E.',
    isTerminal: true,
  },

  // === A3: MOVE THE LEGIONS ===
  'a3-start': {
    id: 'a3-start',
    flowId: 'A_LEADERSHIP_STRATEGY',
    badge: 'A3 · Mover Legiões',
    title: 'Existe legião Harkonnen (ainda não movida) com Combat Power > defensor em [TS]?',
    body: 'Verifique se há legiões elegíveis (com Leader se for dado de LEADERSHIP) mais fortes que a guarnição do Target Sietch [TS].',
    options: [
      { label: 'Sim, há legiões elegíveis para [TS]', nextNodeId: 'a3-move', tone: 'primary' },
      { label: 'Não → Escolher [TS] temporário', nextNodeId: 'a3-temp-ts', tone: 'secondary' },
    ],
  },
  'a3-temp-ts': {
    id: 'a3-temp-ts',
    flowId: 'A_LEADERSHIP_STRATEGY',
    badge: 'A3 · Target Sietch Temporário',
    title: 'Defina um [TS] temporário para este turno',
    body: 'Escolha um Sietch cujo defensor tenha Combat Power MENOR que a sua legião Harkonnen:',
    bullets: [
      '1º Sietch mais próximo do [TS] original.',
      '2º Em empate, o Sietch com MAIOR Rank (mesmo não revelado).',
    ],
    reminder: 'Este [TS] temporário vale apenas para este turno; no próximo turno reavalie o [TS] real.',
    options: [
      { label: 'Definido → Seguir para movimento', nextNodeId: 'a3-move', tone: 'primary' },
    ],
  },
  'a3-move': {
    id: 'a3-move',
    flowId: 'A_LEADERSHIP_STRATEGY',
    badge: 'A3 · Executar Movimento (até 2 legiões)',
    title: 'Mova até 2 legiões em direção ao [TS] pelo menor caminho',
    body: 'Mova uma por vez: comece pela mais próxima de [TS] (desempate: maior Combat Power). Harkonnen IGNORA bordas intransponíveis e usa no máx. 1 Ornithopter por turno.',
    bullets: [
      'Desempate de Shortest Path: (1) Terminar em legião Harkonnen abaixo do Stacking Limit (6) → (2) Mais perto de um Sietch → (3) Mountain → (4) Plateau ou Minor Erg → (5) Desert sem Wormsign.',
      'Legiões já adjacentes ao [TS] NÃO se movem, exceto se adjacentes a outra legião Harkonnen para se fundirem no maior Combat Power (até SL 6).',
      'Se uma legião deixar um Settlement Harkonnen, coloque 2 Harkonnen Deployment Tokens (1 Preto + 1 Prata) virados para baixo lá.',
    ],
    isTerminal: true,
  },

  // === B: DEPLOYMENT ACTION ===
  'b-start': {
    id: 'b-start',
    flowId: 'B_DEPLOYMENT',
    badge: 'B · Deployment Action',
    title: 'Qual Leader será recrutado com as 3 Regular Units?',
    body: 'Siga a ordem estrita de escolha do Leader disponível fora do tabuleiro (e fora do Regeneration Tank):',
    bullets: [
      '1º Beast Rabban ou Feyd-Rautha (se disponíveis).',
      '2º Qualquer outro Named Leader disponível.',
      '3º Bashar Leader (genérico).',
    ],
    options: [
      { label: 'Todas as 3 Regular Units estão disponíveis', nextNodeId: 'b-settlement', tone: 'primary' },
      { label: 'Faltam Regular Units no pool', nextNodeId: 'b-fallback-units', tone: 'secondary' },
    ],
  },
  'b-fallback-units': {
    id: 'b-fallback-units',
    flowId: 'B_DEPLOYMENT',
    badge: 'B · Substituição de Unidades',
    title: 'Substitua unidades indisponíveis pelo poder imediatamente superior',
    body: 'Se faltar alguma unidade do tipo pedido, coloque unidades disponíveis com Combat Power imediatamente superior (Elite → Sardaukar). Se não houver superior, use imediatamente inferior.',
    options: [
      { label: 'Unidades separadas → Escolher Settlement', nextNodeId: 'b-settlement', tone: 'primary' },
    ],
  },
  'b-settlement': {
    id: 'b-settlement',
    flowId: 'B_DEPLOYMENT',
    badge: 'B · Posicionar no Settlement',
    title: 'Coloque o Leader e as Unidades no Settlement prioritário',
    body: 'Escolha o Settlement Harkonnen seguindo esta ordem:',
    bullets: [
      '1º Settlement que contém a legião Harkonnen com MAIOR Combat Power.',
      '2º Em empate, o Settlement mais próximo do Target Sietch [TS].',
      'Stacking Limit (6): se exceder 6 unidades, coloque o excedente em outro Settlement seguindo as mesmas regras.',
    ],
    isTerminal: true,
  },

  // === C: MENTAT ACTION ===
  'c-start': {
    id: 'c-start',
    flowId: 'C_MENTAT',
    badge: 'C · Mentat Action',
    title: 'Saque e jogue 2 cartas alternando House Harkonnen e Corrino Ally',
    body: 'Olhe a pilha de descarte para saber de qual deck começar:',
    bullets: [
      'Pilha de descarte vazia → comece pelo deck House Harkonnen.',
      'Carta do topo é Harkonnen → comece pelo deck Corrino Ally.',
      'Carta do topo é Corrino → comece pelo deck House Harkonnen.',
    ],
    options: [
      { label: 'Carta diz Deploy, Move ou Attack', nextNodeId: 'c-route-military', tone: 'primary' },
      { label: 'Carta diz Place/Replace Units ou Vehicles', nextNodeId: 'c-route-house-veh', tone: 'secondary' },
      { label: 'Carta diz Draw/Play Cards ou outro efeito', nextNodeId: 'c-route-other', tone: 'secondary' },
    ],
  },
  'c-route-military': {
    id: 'c-route-military',
    flowId: 'C_MENTAT',
    badge: 'C · Resolução Militar',
    title: 'Redirecione para B (Deployment) ou A (Leadership & Strategy)',
    body: 'Use exatamente os critérios de B. Deployment para recrutar, ou A1 → A2 → A3 para mover/atacar.',
    options: [
      { label: 'Abrir Critério A (Atacar/Mover)', nextNodeId: 'a1-start', tone: 'primary' },
      { label: 'Abrir Critério B (Deployment)', nextNodeId: 'b-start', tone: 'secondary' },
    ],
  },
  'c-route-house-veh': {
    id: 'c-route-house-veh',
    flowId: 'C_MENTAT',
    badge: 'C · Unidades / Veículos',
    title: 'Redirecione para D (House) ou 1 (Vehicle Placement)',
    body: 'Para colocar/substituir unidades use os critérios de D. House; para colocar veículos use os critérios de 1a/1b.',
    options: [
      { label: 'Abrir Critério D (House)', nextNodeId: 'd-start', tone: 'primary' },
      { label: 'Abrir Fase 1a (Harvesters)', nextNodeId: '1a-start', tone: 'secondary' },
    ],
  },
  'c-route-other': {
    id: 'c-route-other',
    flowId: 'C_MENTAT',
    badge: 'C · Outros Efeitos',
    title: 'Resolva conforme o texto ou envie ao Reinforcements Deck',
    body: 'Regras para demais cartas sacadas em Mentat:',
    bullets: [
      'Carta manda sacar cartas → saque alternando os decks e adicione ao Reinforcements Deck.',
      'Carta manda jogar outra carta → saque alternando e jogue imediatamente.',
      'Efeito não análogo a nenhuma ação → resolva o mais próximo possível ou em direção ao [TS].',
      'Se NENHUMA parte da carta puder ser resolvida → coloque a carta no Reinforcements Deck.',
    ],
    isTerminal: true,
  },

  // === D: HOUSE ACTION ===
  'd-start': {
    id: 'd-start',
    flowId: 'D_HOUSE',
    badge: 'D · House Action (Aplica AMBOS os efeitos)',
    title: '1º Substitua 2 Regular Units por 2 Elite Units + 2º Coloque 1 Harvester e 1 Ornithopter',
    body: 'No modo solo, o dado HOUSE aplica AMBOS os efeitos de cima para baixo!',
    bullets: [
      'Upgrade de Regular → Elite (ordem de prioridade): (1) Legião mais próxima de um Sietch → (2) Maior Combat Power relativo aos defensores do Sietch → (3) Legião mais próxima de [TS].',
      'Veículos: coloque 1 Harvester (critério 1a) e 1 Ornithopter (critério 1b).',
    ],
    options: [
      { label: 'Abrir guia 1a para o Harvester', nextNodeId: '1a-start', tone: 'secondary' },
      { label: 'Concluir House Action', nextNodeId: 'd-done', tone: 'primary' },
    ],
  },
  'd-done': {
    id: 'd-done',
    flowId: 'D_HOUSE',
    badge: 'D · Concluído',
    title: 'House Action concluída!',
    body: 'Upgrades aplicados e 1 Harvester + 1 Ornithopter posicionados.',
    isTerminal: true,
  },

  // === E: COMBAT QUICK FLOW ===
  'e-start': {
    id: 'e-start',
    flowId: 'E_COMBAT',
    badge: 'E · Combate Harkonnen',
    title: 'Sequência do Round de Combate Solo',
    body: 'Use a aba "Combate & Especiaria" para calcular automaticamente descarte de reforço, baixas e continuação. Resumo rápido:',
    bullets: [
      'Antes de rolar: descarte cartas do Reinforcements Deck até atingir 6 Combat Dice (NÃO faça se Landsraad Ban estiver ativo).',
      'Baixas Harkonnen: (1) Leaders (Bashar primeiro) até sobrar 1 (Named ideal) → (2) Elite vira Regular → (3) Sardaukar vira Regular → (4) Eliminar Regular (elimine o último Leader antes da última Regular).',
      'Harkonnen NUNCA recua e NÃO sofre 1 hit para continuar atacando Sietch.',
      'Se Atreides recuar, priorize áreas vazias.',
    ],
    isTerminal: true,
  },
};

export function getWizardNode(nodeId: string): WizardNode {
  return WIZARD_NODES[nodeId] ?? WIZARD_NODES['a1-start']!;
}

export function getWizardEntryNode(flowId: WizardFlowId): WizardNode {
  return getWizardNode(WIZARD_ENTRY_NODES[flowId]);
}
