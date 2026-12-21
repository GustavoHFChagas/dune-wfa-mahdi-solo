import type {
  ExpansionModuleSpec,
  ExpansionsConfig,
  PossibleFuturesConfig,
} from '../models/game';
import { ARRAKIS_AREAS } from './arrakis_map';
import { buildStretchGoalsSetupSteps } from './expansions/stretch_goals';

export interface SetupChecklistItem {
  readonly id: string;
  readonly titlePt: string;
  readonly detailPt: string;
  readonly badgePt?: string;
}

export interface ZeroManualSetupStep {
  readonly stepNumber: 1 | 2 | 3 | 4 | 5 | 6;
  readonly shortTitlePt: string;
  readonly titlePt: string;
  readonly subtitlePt: string;
  readonly items: readonly SetupChecklistItem[];
}

export interface ZeroManualSetupGuide {
  readonly settlements: readonly {
    readonly id: string;
    readonly name: string;
    readonly rank: 1 | 2 | 3;
    readonly sector: string;
    readonly defaultForcesPt: string;
  }[];
  readonly sietches: readonly {
    readonly id: string;
    readonly name: string;
    readonly sector: string;
  }[];
  readonly testingStations: readonly {
    readonly id: string;
    readonly name: string;
    readonly sector: string;
  }[];
  readonly steps: readonly ZeroManualSetupStep[];
}

/**
 * Catálogo das 4 expansões planejadas para o modo solo adaptável,
 * com passos de preparação reais extraídos dos resumos oficiais de regras.
 */
export const EXPANSION_MODULES_CATALOG: readonly ExpansionModuleSpec[] = [
  {
    key: 'stretchGoals',
    namePt: 'Stretch Goals (Possible Futures & Old Man of the Desert)',
    officialSoloStatusPt: 'Compatível (Líderes alternativos + Worm gigante)',
    summaryPt:
      'Adiciona os cenários Possible Futures (11 líderes alternativos + 9 Planning Cards) e o verme colossal Old Man of the Desert.',
    setupStepsPt: [
      'Escolha 1 cenário de Possible Futures (#1–#4) se desejar substituir líderes do Core e embaralhe suas Planning Cards nos decks correspondentes (FAQ 3.1: Irulan entra quando Thufir Hawat é removido e concede +1 BG Token).',
      'Se usar Old Man of the Desert, mantenha a miniatura colossal ao lado dos Sandworms para ativação nas regras de Desert Hazards.',
    ],
  },
  {
    key: 'smugglers',
    namePt: 'The Smugglers',
    officialSoloStatusPt: 'Solo Adaptado (Neutro → Aliado Atreides)',
    summaryPt:
      'Smugglers começam neutros ajudando a colheita Harkonnen (+1 Spice/Harvester) e se aliam aos Atreides conforme Staban Tuek desce na trilha de Prescience.',
    setupStepsPt: [
      'Posicione o Smugglers Board ao lado do tabuleiro com Staban Tuek na trilha de Prescience e as unidades/veículos Smugglers disponíveis.',
      'Enquanto neutros: na Fase 0 adicione +1 Smuggler Regular ao Smugglers Board; na Fase 1 o Bot posiciona Smuggler Harvesters e Smuggler Carryall; na Fase 3 coloque Wormsign também nos Smuggler Harvesters.',
      'Quando aliados aos Atreides: Gurney Halleck entra, você rola o Smuggler Action Die e posiciona Smuggler Ornithopters antes do Bot na Fase 1.',
    ],
  },
  {
    key: 'desertWar',
    namePt: 'The Desert War',
    officialSoloStatusPt: 'Solo Adaptado (Unidades & Veículos táticos)',
    summaryPt:
      'Adiciona Escort Ornithopters e Suspensor Troopers (Harkonnen) vs Fremen Camps, Rocket Launchers e Sandriders (Atreides).',
    setupStepsPt: [
      'Harkonnen: deixe 2 Escort Ornithopters, 6 Suspensor Troopers, 4 Desert War tokens e a carta de referência ao lado do dashboard (na Fase 1, coloque Desert War tokens nos slots vazios do TSMF).',
      'Atreides: deixe 2 Fremen Sandriders, 6 Rocket Launchers, 3 Fremen Camps (+ tokens) disponíveis e coloque a Sandriders Leader Card virada para cima na caixa Desert Power do seu dashboard.',
      'Na Fase 2 (início), coloque Fremen Camp tokens disponíveis em áreas de Deserto vazias, cada um em um setor diferente.',
    ],
  },
  {
    key: 'spacingGuild',
    namePt: 'The Spacing Guild',
    officialSoloStatusPt: 'Solo Adaptado (Heighliners, Frigates & Houses Major)',
    summaryPt:
      'Adiciona Heighliners em órbita, Imperium Actions na Fase 4, Space Frigates (Bombardeio Aéreo + Transporte de 3 áreas) e Houses Major Troops.',
    setupStepsPt: [
      'Coloque os Heighliner Boards (Harkonnen e Atreides) com os marcadores de Heighliner no espaço inicial.',
      'Fase 4 (Spice Harvesting): manter um marcador Imperium concede 1 Imperium Action; subir concede 2 Imperium Actions (Guild: avança Heighliner · CHOAM: +1 Frigate · Landsraad: +2 Houses Major Troops).',
      'Atreides ganha 1 Imperium Action imediata sempre que uma Legião sua destruir um Harvester Harkonnen ou Smuggler (FAQ 3.1).',
    ],
  },
];

export function buildZeroManualSetupGuide(
  expansions: ExpansionsConfig,
  possibleFutures?: PossibleFuturesConfig,
): ZeroManualSetupGuide {
  const settlements = ARRAKIS_AREAS.filter((a) => a.settlement !== undefined)
    .sort((a, b) => (b.settlement!.rank - a.settlement!.rank) || a.name.localeCompare(b.name))
    .map((a) => ({
      id: a.id,
      name: a.name,
      rank: a.settlement!.rank,
      sector: a.sector.replace(/_/g, ' '),
      defaultForcesPt:
        a.settlement!.rank === 3
          ? '1 Token Preto + 1 Prata (padrão digital: 3 Regular + 1 Elite + 1 Bashar)'
          : a.settlement!.rank === 2
            ? '1 Token Preto + 1 Prata (padrão digital: 2 Regular + 1 Elite + 1 Bashar)'
            : '1 Token Preto + 1 Prata (padrão digital: 2 Regular + 1 Bashar)',
    }));

  const sietches = ARRAKIS_AREAS.filter((a) => a.sietchId !== undefined)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((a) => ({
      id: a.id,
      name: a.name,
      sector: a.sector.replace(/_/g, ' '),
    }));

  const testingStations = ARRAKIS_AREAS.filter((a) => a.hasTestingStation)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((a) => ({
      id: a.id,
      name: a.name,
      sector: a.sector.replace(/_/g, ' '),
    }));

  const enabledExpansionModules = EXPANSION_MODULES_CATALOG.filter(
    (mod) => expansions[mod.key],
  );

  const expansionExtraItems: SetupChecklistItem[] = enabledExpansionModules.flatMap(
    (mod) => {
      const steps =
        mod.key === 'stretchGoals' && possibleFutures
          ? buildStretchGoalsSetupSteps(possibleFutures)
          : mod.setupStepsPt;
      return steps.map((stepText, idx) => ({
        id: `exp-${mod.key}-${idx}`,
        titlePt: `${mod.namePt} · Preparação ${idx + 1}`,
        detailPt: stepText,
        badgePt: mod.officialSoloStatusPt,
      }));
    },
  );

  const steps: ZeroManualSetupStep[] = [
    {
      stepNumber: 1,
      shortTitlePt: '1. Modo & Exp.',
      titlePt: 'Modo de Jogo, Cérebro do Bot & Expansões',
      subtitlePt:
        'Escolha a personalidade do Bot, se quer os baralhos do Bot 100% digitais no app e quais expansões entram nesta partida.',
      items: [
        {
          id: 's1-board-halves',
          titlePt: 'Encaixe as duas metades do tabuleiro de Arrakis',
          detailPt:
            'Monte o tabuleiro central de Arrakis na mesa com espaço ao lado para o The Spice Must Flow board e o seu Sietch Tabr dashboard.',
          badgePt: 'Manual p. 14 · Passo 1',
        },
        ...expansionExtraItems,
      ],
    },
    {
      stepNumber: 2,
      shortTitlePt: '2. Harkonnen',
      titlePt: 'Tabuleiro Harkonnen (6 Settlements + Guarnições)',
      subtitlePt:
        'Posicione os 6 Settlements públicos e revele os 2 conjuntos de Harkonnen Garrison Deployment Tokens (Preto e Prata).',
      items: [
        {
          id: 's2-settlements',
          titlePt: 'Coloque os 6 Settlements Harkonnen nas áreas marcadas',
          detailPt:
            'Arrakeen (Rank 3), Carthag (Rank 2) e as 4 Pyon Villages (Rank 1): Arsunt, Hagga Basin, Imperial Basin e North Pole. O rank fica sempre público.',
          badgePt: 'Manual p. 14 · Passo 5',
        },
        {
          id: 's2-garrisons',
          titlePt: 'Embaralhe separadamente os tokens Preto e Prata de guarnição',
          detailPt:
            'Coloque 1 token Preto + 1 token Prata virados para baixo em cada um dos 6 Settlements, vire-os para cima e substitua pelas miniaturas Harkonnen/Sardaukar/Bashar indicadas!',
          badgePt: 'Manual p. 14 · Passo 6',
        },
        {
          id: 's2-vehicles-pool',
          titlePt: 'Separe os Veículos Harkonnen fora do tabuleiro',
          detailPt:
            'Deixe todos os Harvesters, Carryalls e Ornithopters no pool ao lado (serão posicionados pelo Bot na Fase 1 conforme The Spice Must Flow).',
        },
      ],
    },
    {
      stepNumber: 3,
      shortTitlePt: '3. Atreides',
      titlePt: 'Tabuleiro Atreides (8 Sietches, 6 Testing Stations & Wormsign)',
      subtitlePt:
        'Monte os segredos do deserto: Sietches ocultos, guarnições Fremen, Ecological Testing Stations e pilha de Wormsign.',
      items: [
        {
          id: 's3-sietches',
          titlePt: 'Embaralhe os 8 Sietch Tokens virados para baixo',
          detailPt:
            'Coloque 1 token em cada uma das 8 áreas de Sietch listadas abaixo. Apenas você (Atreides) pode consultar o rank oculto a qualquer momento.',
          badgePt: 'Manual p. 14 · Passo 2',
        },
        {
          id: 's3-atreides-garrisons',
          titlePt: 'Guarneça cada Sietch com 1 Garrison Deployment Token + 1 Naib',
          detailPt:
            'Embaralhe os Atreides Garrison Deployment Tokens virados para baixo e coloque 1 token + 1 miniatura Naib Leader em cada um dos 8 Sietches. Deixe os Deployment Tokens padrão embaralhados no saco/pilha ao lado.',
          badgePt: 'Manual p. 14 · Passos 3–4',
        },
        {
          id: 's3-testing-stations',
          titlePt: 'Coloque as 6 Ecological Testing Stations viradas para baixo',
          detailPt:
            'Embaralhe os 6 tokens e coloque 1 em cada uma das 6 áreas exatas listadas abaixo (ninguém olha o verso até uma Legião Atreides entrar na área).',
          badgePt: 'Manual p. 14 · Passo 7',
        },
        {
          id: 's3-wormsign',
          titlePt: 'Embaralhe os 16 Wormsign Tokens virados para baixo',
          detailPt:
            'Forme a pilha fechada de Wormsign ao lado do tabuleiro e deixe as miniaturas de Sandworm (+ Wild Maker) ao alcance.',
          badgePt: 'Manual p. 15 · Passo 10',
        },
      ],
    },
    {
      stepNumber: 4,
      shortTitlePt: '4. Trilhas & Líderes',
      titlePt: 'Trilhas, Dashboards, Dados & Named Leaders Iniciais',
      subtitlePt:
        'Posicione marcadores iniciais e deixe apenas os Líderes de início de jogo ativos nos dashboards.',
      items: [
        {
          id: 's4-tracks',
          titlePt: 'Marcadores nas Trilhas Oficiais',
          detailPt:
            'Coloque os 3 marcadores de Prescience no 0 · marcador de Supremacy no 0 · e os 3 marcadores Imperium (CHOAM, Spacing Guild, Landsraad) no topo ("Start Here" · Passo 4) do The Spice Must Flow.',
          badgePt: 'Manual p. 15 · Passos 8 e 12',
        },
        {
          id: 's4-harkonnen-leaders',
          titlePt: 'Named Leaders Iniciais do Bot Harkonnen (3 ativos)',
          detailPt:
            'Deixe prontos: Baron Harkonnen (House), Beast Rabban (Leadership) e Captain Aramsham (Deployment). Separe fora de jogo: Thufir Hawat (entra no Supremacy 1), Feyd-Rautha (Supremacy 6, removendo Rabban), Gaius Helen Mohiam (2 Hawat\'s Scheming) e Emperor Shaddam IV (por carta).',
          badgePt: 'Manual p. 15 · Passo 11',
        },
        {
          id: 's4-atreides-leaders',
          titlePt: 'Named Leaders Iniciais Atreides (3 ativos)',
          detailPt:
            'Coloque no seu Sietch Tabr dashboard: Paul Atreides, Lady Jessica e Stilgar (+ carta genérica Naib). Separe fora de jogo: Paul-Muad\'Dib (KH 3), Rev. Mother Jessica (SD 3), Chani (JH 3), Alia (Prescience 6) e Gurney Halleck (carta Smugglers).',
          badgePt: 'Manual p. 15 · Passo 11',
        },
        {
          id: 's4-dice-bg',
          titlePt: 'Action Dice, Combat Dice & Bene Gesserit Tokens',
          detailPt:
            'Separe 8 Action Dice Harkonnen (ou role digitalmente no app), 4 Action Dice Atreides, Combat Dice e 5 Bene Gesserit Tokens: você começa com 1 BG Token na mão e 4 na reserva (recebe +1 no Supremacy 4 e +1 no 7).',
          badgePt: 'Manual p. 15 · Passo 15',
        },
      ],
    },
    {
      stepNumber: 5,
      shortTitlePt: '5. Decks & Meta',
      titlePt: 'Decks, Secret Objective & 2 Cartas de Prescience (Solo)',
      subtitlePt:
        'Configure seu Objetivo Secreto e revele as 2 cartas iniciais de Prescience (no Mahdi Solo são 2 por round, não 3!).',
      items: [
        {
          id: 's5-atreides-decks',
          titlePt: 'Embaralhe seus decks Atreides (House Atreides 18 + Fremen Ally 18)',
          detailPt:
            'Mantenha seus dois baralhos separados ao alcance (você compra 1 de cada na Fase 0). Os baralhos do Bot (House Harkonnen 18, Corrino Ally 18 e Tactical Deck) já podem ser gerenciados 100% digitalmente aqui no app!',
          badgePt: 'Manual p. 15 · Passo 13',
        },
        {
          id: 's5-secret-objective',
          titlePt: 'Sorteie 1 das 6 cartas de Secret Objective e registre abaixo',
          detailPt:
            'Devolva as outras 5 à caixa. Registrando os 3 números abaixo, o app acompanha automaticamente seu progresso e avisa vitória imediata (inclusive se Arrakeen cair pela FAQ 3.1!).',
          badgePt: 'Manual p. 15 · Passo 14',
        },
        {
          id: 's5-prescience-2',
          titlePt: 'Embaralhe o deck de Prescience (16) e revele 2 cartas (Solo)',
          detailPt:
            'Regra Mahdi Solo: na Fase 0 do Round 1, revele apenas 2 cartas de Prescience (em vez de 3 no jogo 2p). Você já pode selecioná-las ou sortear 2 abaixo!',
          badgePt: 'Mahdi Solo · Fase 0',
        },
      ],
    },
    {
      stepNumber: 6,
      shortTitlePt: '6. Iniciar R1',
      titlePt: 'Conferência Final & Disparar Fase 0 do Round 1',
      subtitlePt:
        'Tudo pronto! O app vai sortear o Harvesting Sector [HS], o Target Sietch [TS] e comprar as 2 primeiras cartas para o Reinforcements Deck.',
      items: [
        {
          id: 's6-ready',
          titlePt: 'Lembrete Rápido da FAQ 3.1 antes de começar',
          detailPt:
            'Todos os marcadores Imperium que descem ativam seus Bans · Arrakeen destruído dá vitória imediata se atingir o Secret Objective · Harkonnen recua se surgir Sandworm em Wormsign · Vitória em batalha tem avanço opcional.',
          badgePt: 'CMON FAQ 3.1',
        },
      ],
    },
  ];

  return {
    settlements,
    sietches,
    testingStations,
    steps,
  };
}
