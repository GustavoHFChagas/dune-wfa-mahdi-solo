import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenText,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { BOT_CARD_TAG_LABELS } from '../../../adapters/labels_adapter';
import type { GameController } from '../../../controllers/game_controller';
import type {
  BotPlanningCardSpec,
  GameSession,
  PlanningDeckSide,
} from '../../../models/game';
import {
  LEADER_MINI_ASSETS,
  MiniThumb,
  UNIT_MINI_ASSETS,
  VEHICLE_MINI_ASSETS,
} from './DuneAssets';

interface BotCardsCatalogPanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onRecordDiscard: (side: PlanningDeckSide) => void;
  readonly onBeneGesseritGain: () => void;
  readonly onIncrementHawatScheming: () => void;
  readonly onActivateShaddam: () => void;
  readonly onActivateFeyd: () => void;
  readonly onApplyCardEffect: (cardId: string) => void;
  readonly onOpenCardScanner?: (() => void) | undefined;
}

const QUICK_CARD_IDS = [
  'hawats_scheming',
  'beloved_feyd_rautha',
  'rage_overcame_shaddam_iv_a',
  'breeding_program',
  'explosive_artillery',
  'hunter_seeker',
] as const;

function getCardMiniAsset(card: BotPlanningCardSpec): string {
  if (card.entersLeader) {
    return LEADER_MINI_ASSETS[card.entersLeader];
  }
  if (card.id === 'barons_personal_guard') {
    return LEADER_MINI_ASSETS.BARON_HARKONNEN;
  }
  if (card.id === 'mudir_nahya_the_demon_ruler') {
    return LEADER_MINI_ASSETS.BEAST_RABBAN;
  }
  if (card.id === 'i_decide_what_best_serves_his_majesty') {
    return LEADER_MINI_ASSETS.CAPTAIN_ARAMSHAM;
  }
  if (card.id === 'sandmasters' || card.id === 'workhorse_of_arrakis') {
    return VEHICLE_MINI_ASSETS.harvester;
  }
  if (card.id === 'full_control_of_the_air') {
    return VEHICLE_MINI_ASSETS.ornithopter;
  }
  if (card.id === 'spotter_control') {
    return VEHICLE_MINI_ASSETS.sandworm;
  }
  if (card.deck === 'CORRINO') {
    return UNIT_MINI_ASSETS.harkonnenSardaukar;
  }
  return UNIT_MINI_ASSETS.harkonnenElite;
}

export function BotCardsCatalogPanel({
  controller,
  session,
  onRecordDiscard,
  onBeneGesseritGain,
  onIncrementHawatScheming,
  onActivateShaddam,
  onActivateFeyd,
  onApplyCardEffect,
  onOpenCardScanner,
}: BotCardsCatalogPanelProps) {
  const [expanded, setExpanded] = useState(true);
  const [query, setQuery] = useState('');
  const [deckFilter, setDeckFilter] = useState<'ALL' | PlanningDeckSide>('ALL');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const filteredCards = useMemo(
    () => controller.searchBotCards(query, deckFilter),
    [controller, query, deckFilter],
  );

  const selectedCard = useMemo(
    () =>
      filteredCards.find((c) => c.id === selectedCardId) ??
      controller.searchBotCards('', 'ALL').find((c) => c.id === selectedCardId) ??
      null,
    [controller, filteredCards, selectedCardId],
  );

  const dynamicAlerts = useMemo(
    () => (selectedCard ? controller.getBotCardAlerts(selectedCard, session) : []),
    [controller, selectedCard, session],
  );

  const executionPreview = useMemo(
    () =>
      selectedCard
        ? controller.previewBotCardExecution(selectedCard.id, session)
        : null,
    [controller, selectedCard, session],
  );

  function triggerQuickFeedback(message: string) {
    setActionFeedback(message);
    window.setTimeout(() => {
      setActionFeedback((curr) => (curr === message ? null : curr));
    }, 3000);
  }

  return (
    <section className="dune-card rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-400">
          <BookOpenText className="h-5 w-5" />
          <div>
            <h2 className="text-sm font-semibold dune-title text-amber-200">
              Resolvedor de Cartas do Bot (36 Planning Cards)
            </h2>
            <p className="text-[11px] text-stone-400">
              Busque a carta física sacada pelo Bot (Mentat / Especial) para ver o passo a passo exato no Solo.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {onOpenCardScanner && (
            <button
              type="button"
              onClick={onOpenCardScanner}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-700/70 bg-amber-950/50 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-900/60"
            >
              <Camera className="h-3.5 w-3.5" />
              Escanear Carta
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-800"
          >
            {expanded ? (
              <>
                Ocultar
                <ChevronUp className="h-4 w-4" />
              </>
            ) : (
              <>
                Abrir Catálogo
                <ChevronDown className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3">
          {/* Busca + Filtro de Deck */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Digite o nome da carta (ex.: Artillery, Shaddam, Hawat, Sardaukar)..."
                aria-label="Buscar carta do Bot"
                className="w-full rounded-xl border border-stone-700 bg-stone-950 pl-9 pr-8 py-2 text-xs text-amber-50 placeholder:text-stone-500 focus:border-amber-500 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'Todas (36)' },
                  { id: 'HARKONNEN', label: 'Harkonnen (18)' },
                  { id: 'CORRINO', label: 'Corrino (18)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDeckFilter(tab.id)}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                    deckFilter === tab.id
                      ? tab.id === 'HARKONNEN'
                        ? 'border-red-500 bg-red-950/80 text-red-100'
                        : tab.id === 'CORRINO'
                          ? 'border-amber-500 bg-amber-950/80 text-amber-100'
                          : 'border-amber-500 bg-amber-600 text-stone-950'
                      : 'border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Atalhos rápidos das cartas de maior impacto */}
          {!query && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-wider text-stone-500 mr-1">
                Acesso rápido:
              </span>
              {QUICK_CARD_IDS.map((id) => {
                const card = controller
                  .searchBotCards('', 'ALL')
                  .find((c) => c.id === id);
                if (!card) return null;
                const active = selectedCard?.id === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedCardId(card.id)}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-stone-800 bg-stone-900/80 text-stone-300 hover:border-amber-700/60'
                    }`}
                  >
                    {card.nameEn.replace(' (4 Regulars)', '')}
                  </button>
                );
              })}
            </div>
          )}

          {/* Detalhe completo da Carta Selecionada */}
          {selectedCard && (
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                selectedCard.deck === 'HARKONNEN'
                  ? 'border-red-700/70 bg-gradient-to-br from-red-950/55 via-stone-950 to-stone-950'
                  : 'border-amber-600/70 bg-gradient-to-br from-amber-950/50 via-stone-950 to-stone-950'
              }`}
            >
              <div className="flex items-start gap-3">
                <MiniThumb
                  src={getCardMiniAsset(selectedCard)}
                  alt={selectedCard.nameEn}
                  size="lg"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          selectedCard.deck === 'HARKONNEN'
                            ? 'bg-red-900/80 text-red-100'
                            : 'bg-amber-800/80 text-amber-100'
                        }`}
                      >
                        {selectedCard.deck === 'HARKONNEN'
                          ? 'House Harkonnen'
                          : 'Corrino Ally'}
                      </span>
                      {selectedCard.copies > 1 && (
                        <span className="rounded bg-stone-800 px-2 py-0.5 text-[10px] font-bold text-stone-200">
                          ×{selectedCard.copies} cópias no deck
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCardId(null)}
                      className="rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
                      aria-label="Fechar detalhes da carta"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <h3 className="text-base font-bold dune-title text-amber-100 leading-snug">
                    {selectedCard.nameEn}
                  </h3>
                  <p className="text-xs text-stone-200">{selectedCard.summaryPt}</p>

                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {selectedCard.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-stone-700/80 bg-stone-900/90 px-1.5 py-0.5 text-[10px] font-semibold text-stone-300"
                      >
                        {BOT_CARD_TAG_LABELS[tag]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Alertas dinâmicos da sessão atual */}
              {dynamicAlerts.length > 0 && (
                <div className="space-y-1.5">
                  {dynamicAlerts.map((alert) => (
                    <div
                      key={alert}
                      className="flex items-start gap-2 rounded-xl border border-amber-600/50 bg-amber-950/40 px-3 py-2 text-xs text-amber-100"
                    >
                      <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{alert}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Passo a passo Mahdi Solo */}
              <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  Como o Bot Mahdi resolve na mesa:
                </p>
                <ol className="space-y-1.5 text-xs text-stone-200 list-decimal pl-4">
                  {selectedCard.soloStepsPt.map((step) => (
                    <li key={step} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Texto oficial impresso na carta */}
              <div className="rounded-xl border border-stone-800/80 bg-stone-900/60 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-stone-500">
                  Texto original da carta (EN)
                </p>
                <p className="text-xs italic text-stone-300 mt-0.5">
                  &ldquo;{selectedCard.printedTextEn}&rdquo;
                </p>
              </div>

              {/* Prévia de Auto-Aplicação no Mapa & Sessão */}
              {executionPreview && executionPreview.canAutoApply && (
                <div className="rounded-xl border border-emerald-700/60 bg-emerald-950/35 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      <Wand2 className="h-3.5 w-3.5" />
                      Auto-Aplicar Efeito no Mapa &amp; Sessão
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyCardEffect(selectedCard.id);
                        triggerQuickFeedback(
                          `Efeito de "${selectedCard.nameEn}" aplicado automaticamente no Mapa e salvo no Histórico!`,
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-emerald-500"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Aplicar Efeito no Mapa
                    </button>
                  </div>
                  <ul className="space-y-1 text-xs text-emerald-100">
                    {executionPreview.appliedStepsPt.map((line) => (
                      <li key={line}>• {line}</li>
                    ))}
                  </ul>
                  {executionPreview.manualFollowUpPt.length > 0 && (
                    <div className="pt-1 border-t border-emerald-800/50 text-[11px] text-amber-200 space-y-0.5">
                      {executionPreview.manualFollowUpPt.map((step) => (
                        <p key={step}>Próximo passo manual: {step}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Ações rápidas integradas ao estado da partida */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onRecordDiscard(selectedCard.deck);
                    triggerQuickFeedback(
                      `Topo do descarte atualizado para ${
                        selectedCard.deck === 'HARKONNEN'
                          ? 'House Harkonnen'
                          : 'Corrino Ally'
                      }.`,
                    );
                  }}
                  className="rounded-xl border border-amber-700/70 bg-amber-950/60 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-900/60"
                >
                  Marcar carta jogada (atualiza Mentat)
                </button>

                {selectedCard.grantsBgToken && (
                  <button
                    type="button"
                    onClick={() => {
                      onBeneGesseritGain();
                      triggerQuickFeedback(
                        'Bene Gesserit Token aplicado ao Bot!',
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-purple-700 px-3 py-2 text-xs font-bold text-white hover:bg-purple-600"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Aplicar +1 BG Token
                  </button>
                )}

                {selectedCard.id === 'hawats_scheming' &&
                  session.hawatSchemingCount < 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        onIncrementHawatScheming();
                        triggerQuickFeedback(
                          `Hawat's Scheming atualizado para ${Math.min(3, session.hawatSchemingCount + 1)}/3.`,
                        );
                      }}
                      className="rounded-xl bg-red-700 px-3 py-2 text-xs font-bold text-white hover:bg-red-600"
                    >
                      Separar +1 Hawat&apos;s Scheming ({session.hawatSchemingCount}
                      /3)
                    </button>
                  )}

                {selectedCard.id.startsWith('rage_overcame_shaddam_iv') &&
                  !session.emperorShaddamInPlay && (
                    <button
                      type="button"
                      onClick={() => {
                        onActivateShaddam();
                        triggerQuickFeedback(
                          'Emperor Shaddam IV agora está em jogo!',
                        );
                      }}
                      className="rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
                    >
                      Ativar Emperor Shaddam IV em Jogo
                    </button>
                  )}

                {selectedCard.id === 'beloved_feyd_rautha' &&
                  session.supremacy < 6 &&
                  !session.feydEnteredEarly && (
                    <button
                      type="button"
                      onClick={() => {
                        onActivateFeyd();
                        triggerQuickFeedback(
                          'Feyd-Rautha entrou em jogo (Beast Rabban removido)!',
                        );
                      }}
                      className="rounded-xl bg-red-700 px-3 py-2 text-xs font-bold text-white hover:bg-red-600"
                    >
                      Ativar Feyd-Rautha (Remover Rabban)
                    </button>
                  )}
              </div>

              {actionFeedback && (
                <p className="text-xs font-semibold text-emerald-300">
                  {actionFeedback}
                </p>
              )}
            </div>
          )}

          {/* Lista compacta de resultados */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
            {filteredCards.map((card) => {
              const isSelected = selectedCard?.id === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedCardId(card.id)}
                  className={`text-left rounded-xl border p-2.5 flex items-center gap-2.5 transition ${
                    isSelected
                      ? 'border-amber-400 bg-amber-950/50'
                      : 'border-stone-800 bg-stone-950/80 hover:border-amber-800/70 hover:bg-stone-900/90'
                  }`}
                >
                  <MiniThumb
                    src={getCardMiniAsset(card)}
                    alt={card.nameEn}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          card.deck === 'HARKONNEN'
                            ? 'bg-red-500'
                            : 'bg-amber-400'
                        }`}
                      />
                      <span className="text-xs font-bold text-amber-100 truncate">
                        {card.nameEn}
                      </span>
                      {card.copies > 1 && (
                        <span className="text-[10px] text-stone-400 shrink-0">
                          ×{card.copies}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-400 line-clamp-1 mt-0.5">
                      {card.summaryPt}
                    </p>
                  </div>
                </button>
              );
            })}
            {filteredCards.length === 0 && (
              <p className="col-span-full text-center text-xs text-stone-500 py-4">
                Nenhuma carta encontrada para &ldquo;{query}&rdquo;.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
