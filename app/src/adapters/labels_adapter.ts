import type {
  ActionDieFace,
  BotCardTag,
  BotLeaderAvailability,
  HarkonnenNamedLeader,
  ImperiumFaction,
  RoundPhase,
  SectorId,
  SietchId,
  WizardFlowId,
} from '../models/game';

export const PHASE_LABELS: Record<
  RoundPhase,
  { readonly short: string; readonly title: string; readonly hint: string }
> = {
  ROUND_START: {
    short: '0. Início',
    title: '0. Início do Round',
    hint: 'Revele 2 Prescience Cards, sorteie [HS] e [TS] e adicione +2 cartas (1 Corrino + 1 Harkonnen) ao Reinforcements Deck.',
  },
  VEHICLE_PLACEMENT_HARVESTERS: {
    short: '1a. Harvesters',
    title: '1a. Vehicle Placement (Harvesters)',
    hint: 'Confira The Spice Must Flow e posicione os Harvesters no [HS] (priorizando Deep Desert seguro).',
  },
  VEHICLE_PLACEMENT_AIR: {
    short: '1b. Ar',
    title: '1b. Carryalls & Ornithopters',
    hint: 'Posicione Carryalls protegendo mais Harvesters e depois Ornithopters (legiões a 2 áreas de Sietch → setor de [TS]).',
  },
  ACTION_RESOLUTION: {
    short: '2. Ações',
    title: '2. Action Resolution',
    hint: 'Alterne turnos: jogue seu turno Atreides e role 1 Action Die Harkonnen por vez (máx. 3 iguais).',
  },
  DESERT_HAZARDS: {
    short: '3. Deserto',
    title: '3. Desert Hazards',
    hint: 'Resolva Wormsigns (Carryalls salvam Harvesters em Deep Desert primeiro) e Coriolis Storms usando Critério E para baixas.',
  },
  SPICE_HARVESTING: {
    short: '4. Spice',
    title: '4. Spice Harvesting',
    hint: 'Colete Especiaria (1 Desert, 2 Deep Desert) e use o Otimizador na aba Combate & Especiaria para atualizar o TSMF.',
  },
  ROUND_END: {
    short: '5. Fim',
    title: '5. Fim do Round',
    hint: 'Verifique Prescience/Objetivo Secreto Atreides, remova veículos aéreos, recupere cartas de líder gastas e finalize o round (+1 Supremacy e reembaralha 8 Cartas Táticas).',
  },
};

export const SECTOR_LABELS: Record<SectorId, string> = {
  OUTER_NW: 'Outer North-West (NO)',
  OUTER_NE: 'Outer North-East (NE)',
  OUTER_SE: 'Outer South-East (SE)',
  OUTER_SW: 'Outer South-West (SO)',
  CENTRAL: 'Central Sectors (todos os 4)',
};

export const SIETCH_LABELS: Record<SietchId, string> = {
  ROCK_OUTCROPPINGS: 'Rock Outcroppings',
  BIGHT_OF_THE_CLIFF: 'Bight of the Cliff',
  SIHAYA_RIDGE: 'Sihaya Ridge',
  GARA_KULON: 'Gara Kulon',
  TASMIN_SINK: 'Tasmin Sink',
  HOBARS_GAP: 'Hobars Gap',
  HABBANYA_RIDGE: 'Habbanya Ridge',
  WIND_GAP: 'Wind Gap',
};

export const IMPERIUM_FACTION_LABELS: Record<
  ImperiumFaction,
  { readonly name: string; readonly banSummary: string }
> = {
  CHOAM: {
    name: 'CHOAM',
    banSummary:
      'Higher Costs of Maintenance: Stacking Limit das Legiões Harkonnen reduzido de 6 para 5 Units.',
  },
  SPACING_GUILD: {
    name: 'Spacing Guild',
    banSummary:
      'Prohibitive Price for Weather Satellites: sem Scouting; revelar Sietch/Token voluntariamente NÃO gera carta de reforço.',
  },
  LANDSRAAD: {
    name: 'Landsraad',
    banSummary:
      'The Forms Must Be Obeyed: Bot Harkonnen NÃO pode descartar cartas do Reinforcements Deck em combate.',
  },
};

export const ACTION_DIE_LABELS: Record<
  ActionDieFace,
  { readonly name: string; readonly wizardFlow: WizardFlowId; readonly summary: string }
> = {
  LEADERSHIP: {
    name: 'Leadership',
    wizardFlow: 'A_LEADERSHIP_STRATEGY',
    summary: 'Critério A1→A2→A3 (apenas legiões com Leader; ataque é Surprise Attack).',
  },
  STRATEGY: {
    name: 'Strategy',
    wizardFlow: 'A_LEADERSHIP_STRATEGY',
    summary: 'Critério A1 (Atacar Sietch) → A2 (Atacar Legião) → A3 (Mover até 2 Legiões).',
  },
  DEPLOYMENT: {
    name: 'Deployment',
    wizardFlow: 'B_DEPLOYMENT',
    summary: 'Critério B: 3 Regular Units + 1 Leader (Beast/Feyd → Named → Bashar).',
  },
  MENTAT: {
    name: 'Mentat',
    wizardFlow: 'C_MENTAT',
    summary: 'Critério C: Sacar e jogar 2 cartas alternando Harkonnen/Corrino.',
  },
  HOUSE: {
    name: 'House',
    wizardFlow: 'D_HOUSE',
    summary: 'Critério D: AMBOS os efeitos (2 Regular→Elite + 1 Harvester e 1 Ornithopter).',
  },
};

export const LEADER_LABELS: Record<HarkonnenNamedLeader, string> = {
  BEAST_RABBAN: 'Beast Rabban',
  FEYD_RAUTHA: 'Feyd-Rautha',
  BARON_HARKONNEN: 'Baron Harkonnen',
  THUFIR_HAWAT: 'Thufir Hawat',
  CAPTAIN_ARAMSHAM: 'Captain Aramsham',
  GAIUS_HELEN_MOHIAM: 'Gaius Helen Mohiam',
  EMPEROR_SHADDAM_IV: 'Emperor Shaddam IV',
};

export const LEADER_AVAILABILITY_LABELS: Record<
  BotLeaderAvailability,
  { readonly label: string; readonly tone: 'emerald' | 'amber' | 'red' | 'stone' }
> = {
  READY: { label: 'Pronto (Ativar!)', tone: 'emerald' },
  SPENT: { label: 'Gasto no Round', tone: 'amber' },
  IN_TANK: { label: 'No Regen Tank', tone: 'red' },
  NOT_YET_IN_PLAY: { label: 'Fora de Jogo', tone: 'stone' },
  REMOVED: { label: 'Removido', tone: 'stone' },
};

export const BOT_CARD_TAG_LABELS: Record<BotCardTag, string> = {
  DEPLOY: 'Deployment',
  MOVE: 'Movimento',
  ATTACK: 'Ataque',
  SURPRISE: 'Surprise Attack',
  LEADER: 'Leader',
  VEHICLES: 'Veículos',
  WORMSIGN: 'Wormsign',
  DRAW: '+Reforços',
  PLAY_EXTRA: '+1 Carta',
  BG_TOKEN: 'BG Token',
  SPECIAL: 'Especial',
};

export const WIZARD_FLOW_LABELS: Record<WizardFlowId, string> = {
  '1A_HARVESTERS': '1a · Harvesters',
  '1B_AIR_VEHICLES': '1b · Carryalls & Ornith.',
  A_LEADERSHIP_STRATEGY: 'A · Leadership / Strategy',
  B_DEPLOYMENT: 'B · Deployment',
  C_MENTAT: 'C · Mentat',
  D_HOUSE: 'D · House',
  E_COMBAT: 'E · Combate',
};

export const TANK_SLOT_LABELS: readonly [string, string, string, string] = [
  'START HERE',
  '3 >',
  '2 >',
  '1 >',
];
