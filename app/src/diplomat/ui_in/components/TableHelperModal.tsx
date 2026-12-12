import { HelpCircle, X } from 'lucide-react';

interface GuideSection {
  readonly id: string;
  readonly badge: string;
  readonly title: string;
  readonly steps: readonly string[];
}

export const TABLE_GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: 'setup',
    badge: 'Preparação',
    title: 'Antes do Round 1',
    steps: [
      'Monte o tabuleiro físico normalmente conforme o setup solo (Mahdi).',
      'Clique em "Novo Jogo" no topo para zerar o app e carregar as guarnições iniciais dos 6 Settlements Harkonnen e 8 Sietches Atreides no mapa.',
      'Opcional (Modo Autônomo): em "Mapa & Bot", toque nos Settlements Harkonnen para ajustar exatamente as unidades que saíram nos Starting Deployment Tokens.',
    ],
  },
  {
    id: 'phase-0',
    badge: 'Fase 0',
    title: 'Início do Round (aba Round & TSMF)',
    steps: [
      'Na mesa, revele 2 cartas de Prescience (não 3).',
      'No app, clique em "Sortear [HS] + [TS] e adicionar +2 Reforços" — o app sorteia Harvesting Sector [HS] e Target Sietch [TS] (já descartando colisões de setor ou Sietches destruídos) e soma +2 no Reinforcements Deck.',
      'Na mesa, adicione 1 carta Corrino e 1 carta Harkonnen viradas para baixo ao Reinforcements Deck.',
    ],
  },
  {
    id: 'phase-1',
    badge: 'Fases 1a & 1b',
    title: 'Vehicle Placement (Mapa & Bot ou Wizard)',
    steps: [
      'Modo Autônomo (recomendado): clique direto nos botões "Calcular 1a Harvesters no Mapa & Bot" e "Calcular 1b Veículos Ar no Mapa & Bot" — o app destaca as áreas/Air Zones ótimas e explica cada regra.',
      'Confira o preview no mapa, toque em "Aplicar jogada do Bot no Mapa" e replique os veículos no tabuleiro físico.',
      'Modo Guiado: se preferir não manter o mapa atualizado, clique em "Wizard Guiado 1a / 1b" para responder passo a passo.',
    ],
  },
  {
    id: 'phase-2',
    badge: 'Fase 2',
    title: 'Action Resolution (Turno + Mapa & Bot + Combate)',
    steps: [
      'Seu turno (Atreides): jogue normalmente na mesa. Se usar o Bot Autônomo, toque nas áreas alteradas em "Mapa & Bot" para mantê-lo sincronizado.',
      'Turno do Bot (Harkonnen): na aba "Turno", clique em "Rolar 1 Action Die Harkonnen" (ou toque na face do dado físico). O app controla o limite de 3 faces iguais e avança o Regeneration Tank automaticamente.',
      'No cartão do dado rolado, toque em "Calcular no Mapa & Bot" para o Bot desenhar as setas (vermelho = ataque A1/A2, amarelo = movimento A3, azul tracejado = Ornithopter) e listar cada critério aplicado.',
      'Se sair Mentat: siga o indicador "Próximo deck (Mentat)" na aba Turno; quando a carta mandar mover, atacar, recrutar ou colocar veículos, acione o botão correspondente no Mapa & Bot.',
      'Em batalha: use "Combate & Spice" para calcular Combat Power, cartas do Reinforcements Deck até 6 dados (respeitando Landsraad Ban), baixas Harkonnen na ordem 1→4 e se o Bot continua o ataque.',
      'Sietch destruído? Marque-o em "Round & TSMF" (se era o [TS], o app sorteia o substituto na hora!) e ajuste Supremacy no topo.',
    ],
  },
  {
    id: 'phase-3',
    badge: 'Fase 3',
    title: 'Desert Hazards (Deserto)',
    steps: [
      'Resolva os Wormsigns na mesa (Carryalls sempre priorizam salvar Harvesters em Deep Desert).',
      'Para baixas de Coriolis Storms em legiões Harkonnen, use o simulador de baixas em "Combate & Spice".',
      'Atualize Harvesters perdidos ou Sandworms no "Mapa & Bot" se estiver usando o modo autônomo.',
    ],
  },
  {
    id: 'phase-4',
    badge: 'Fase 4',
    title: 'Spice Harvesting (aba Combate & Spice)',
    steps: [
      'Informe quantos Harvesters sobreviveram em Desert (1 Spice) e Deep Desert (2 Spice).',
      'O Otimizador soma o Spice Reserve, calcula como manter/subir marcadores mais baixos, se gera +1 Supremacy (7+ no topo), quais Imperium Bans ativam e o que fica na reserva.',
      'Clique em "Aplicar Fase 4 ao TSMF" — isso já atualiza TSMF, Bans, Reserva e limpa os Harvesters do mapa.',
    ],
  },
  {
    id: 'phase-5',
    badge: 'Fase 5',
    title: 'Fim do Round (aba Round & TSMF)',
    steps: [
      'Verifique na mesa suas cartas de Prescience e seu Secret Objective.',
      'Na aba "Round & TSMF", selecione "5. Fim" e clique em "Encerrar Round (+1 Supremacy)".',
      'O app avança Supremacy +1, remove Ornithopters e Carryalls das Air Zones, limpa os dados gastos, preserva o Reinforcements Deck e reembaralha as 8 Cartas Táticas.',
    ],
  },
  {
    id: 'map-tips',
    badge: 'Dicas Rápidas',
    title: 'Como usar o Mapa & Bot com agilidade',
    steps: [
      'Toque em qualquer área (círculo) para editar legiões Harkonnen (H#), Atreides (A#), Harvester (H), Wormsign (~), Sandworm (W) ou Rank do Sietch (R1–R3).',
      'Toque em qualquer Air Zone (AZ) na borda dos setores para alternar rapidamente: Vazia → Carryall (C) → Ornithopter (O).',
      'Use o Zoom (100% / 135% / 175%) no celular Android para tocar áreas centrais com facilidade.',
      'Preview seguro: clicar nos botões do Bot apenas pré-visualiza a jogada; o tabuleiro só muda ao confirmar em "Aplicar jogada do Bot no Mapa" — e o botão Undo no topo sempre desfaz.',
    ],
  },
] as const;

export function TableHelperContent() {
  return (
    <div className="space-y-3">
      {TABLE_GUIDE_SECTIONS.map((section) => (
        <article
          key={section.id}
          className="rounded-xl border border-stone-800 bg-stone-950/80 p-3.5 space-y-2"
        >
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-amber-700/60 bg-amber-950/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-300">
              {section.badge}
            </span>
            <h3 className="text-sm font-semibold text-amber-100">
              {section.title}
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-stone-300 leading-relaxed">
            {section.steps.map((step) => (
              <li key={step}>• {step}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

interface TableHelperModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function TableHelperModal({ open, onClose }: TableHelperModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Guia de Mesa — Como jogar fase a fase"
    >
      <div className="w-full max-w-2xl max-h-[88dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-amber-800/60 bg-stone-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-amber-900/50 bg-stone-950/90 px-4 py-3">
          <div className="flex items-center gap-2 text-amber-400">
            <HelpCircle className="h-5 w-5" />
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-100">
                Guia de Mesa — Fase a Fase & Mapa
              </h2>
              <p className="text-[11px] text-stone-400">
                Referência rápida para conduzir o modo solo Mahdi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-stone-700 bg-stone-800 p-1.5 text-stone-200 hover:bg-stone-700"
            aria-label="Fechar guia"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4">
          <TableHelperContent />
        </div>

        <div className="border-t border-stone-800 bg-stone-950/80 px-4 py-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
          >
            Entendido, voltar ao jogo
          </button>
        </div>
      </div>
    </div>
  );
}
