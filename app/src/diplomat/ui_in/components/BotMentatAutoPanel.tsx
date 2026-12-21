import { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  Layers,
  Shuffle,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type {
  BotDeckMode,
  GameSession,
  PlanningDeckSide,
} from '../../../models/game';

export type MentatResolveAction =
  | 'APPLY_ON_MAP'
  | 'MARK_MANUAL_DONE'
  | 'SEND_TO_REINFORCEMENTS';

interface BotMentatAutoPanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onSetDeckMode: (mode: BotDeckMode) => void;
  readonly onAdjustReinforcements: (delta: number) => void;
  readonly onVoluntaryRevealReinforcement: () => Promise<{
    readonly accepted: boolean;
    readonly reasonPt: string;
  }>;
  readonly onRunAutomatedMentat: () => void;
  readonly onResolveMentatCard: (
    instanceId: string,
    action: MentatResolveAction,
  ) => void;
  readonly onClearActiveMentat: () => void;
  readonly onRecordDiscard: (side: PlanningDeckSide) => void;
}

export function BotMentatAutoPanel({
  controller,
  session,
  onSetDeckMode,
  onAdjustReinforcements,
  onVoluntaryRevealReinforcement,
  onRunAutomatedMentat,
  onResolveMentatCard,
  onClearActiveMentat,
  onRecordDiscard,
}: BotMentatAutoPanelProps) {
  const [revealFeedback, setRevealFeedback] = useState<{
    readonly ok: boolean;
    readonly text: string;
  } | null>(null);

  const isDigital = session.config.botDeckMode === 'DIGITAL';
  const nextMentat = controller.previewNextMentat(session);
  const activeMentat = session.activeMentat;
  const pendingCount = activeMentat
    ? activeMentat.queue.filter((q) => q.status === 'PENDING').length
    : 0;

  const spacingGuildBanned = session.activeBans.includes('SPACING_GUILD');
  const landsraadBanned = session.activeBans.includes('LANDSRAAD');

  const lastHarkDiscardId =
    session.botDecks.harkonnenDiscard[
      session.botDecks.harkonnenDiscard.length - 1
    ];
  const lastCorrDiscardId =
    session.botDecks.corrinoDiscard[session.botDecks.corrinoDiscard.length - 1];
  const lastHarkName = lastHarkDiscardId
    ? (controller.getBotPlanningCardById(lastHarkDiscardId)?.nameEn ??
      lastHarkDiscardId)
    : 'Vazio';
  const lastCorrName = lastCorrDiscardId
    ? (controller.getBotPlanningCardById(lastCorrDiscardId)?.nameEn ??
      lastCorrDiscardId)
    : 'Vazio';

  async function handleVoluntaryReveal() {
    const res = await onVoluntaryRevealReinforcement();
    setRevealFeedback({ ok: res.accepted, text: res.reasonPt });
  }

  return (
    <section className="dune-card rounded-2xl p-4 space-y-3.5">
      {/* Cabeçalho + Modo Digital vs Físico */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-300">
          <Shuffle className="h-5 w-5 text-amber-400" />
          <div>
            <h2 className="text-sm font-bold dune-title text-amber-100">
              Ação MENTAT Automática &amp; Decks do Bot (36 Cartas)
            </h2>
            <p className="text-[11px] text-stone-400">
              Controle real dos baralhos House Harkonnen, Corrino Ally e Reinforcements Deck.
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-stone-800 bg-stone-950 p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => onSetDeckMode('DIGITAL')}
            className={`rounded-lg px-2.5 py-1 transition ${
              isDigital
                ? 'bg-amber-600 text-stone-950'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Decks Digitais
          </button>
          <button
            type="button"
            onClick={() => onSetDeckMode('PHYSICAL')}
            className={`rounded-lg px-2.5 py-1 transition ${
              !isDigital
                ? 'bg-amber-600 text-stone-950'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Mesa Física
          </button>
        </div>
      </div>

      {/* Painel das 3 Pilhas Reais do Bot */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="rounded-xl border border-red-900/50 bg-stone-950/80 p-2.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-300">
              House Harkonnen
            </span>
            <span className="text-xs font-bold text-amber-100 dune-tech">
              {session.botDecks.harkonnenDeck.length}/18
            </span>
          </div>
          <p className="text-[10px] text-stone-400 truncate" title={lastHarkName}>
            Descarte ({session.botDecks.harkonnenDiscard.length}): {lastHarkName}
          </p>
        </div>

        <div className="rounded-xl border border-amber-800/50 bg-stone-950/80 p-2.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Corrino Ally
            </span>
            <span className="text-xs font-bold text-amber-100 dune-tech">
              {session.botDecks.corrinoDeck.length}/18
            </span>
          </div>
          <p className="text-[10px] text-stone-400 truncate" title={lastCorrName}>
            Descarte ({session.botDecks.corrinoDiscard.length}): {lastCorrName}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-800/50 bg-stone-950/80 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Reinforcements Deck
            </span>
            <span className="text-sm font-bold text-amber-300 dune-tech">
              {session.reinforcementsDeckCount}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Descartar 1 carta do Reinforcements Deck"
              onClick={() => onAdjustReinforcements(-1)}
              disabled={session.reinforcementsDeckCount <= 0}
              className="flex-1 rounded-md border border-stone-700 bg-stone-900 py-1 text-[10px] font-bold text-stone-200 hover:bg-stone-800 disabled:opacity-40"
            >
              -1 Descartar
            </button>
            <button
              type="button"
              aria-label="Adicionar 1 carta ao Reinforcements Deck"
              onClick={() => onAdjustReinforcements(1)}
              className="flex-1 rounded-md border border-stone-700 bg-stone-900 py-1 text-[10px] font-bold text-stone-200 hover:bg-stone-800"
            >
              +1 Carta
            </button>
          </div>
        </div>
      </div>

      {/* Ações rápidas do Reinforcements Deck (Revelação Voluntária Atreides + Avisos de Bans) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-800 bg-stone-950/70 px-3 py-2">
        <div className="text-[11px] text-stone-300">
          <span className="font-semibold text-amber-200">
            Revelação voluntária Atreides (Sietch / Deployment Token):
          </span>{' '}
          {spacingGuildBanned ? (
            <span className="text-red-300 font-semibold">
              Bloqueada pelo Spacing Guild Ban!
            </span>
          ) : (
            <span>adiciona +1 carta alternada ao Reinforcements Deck.</span>
          )}
          {landsraadBanned && (
            <span className="block text-red-300 font-semibold mt-0.5">
              Landsraad Ban ATIVO: Bot não pode descartar Reinforcements em combate.
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void handleVoluntaryReveal()}
          className="inline-flex items-center gap-1 rounded-lg border border-amber-700/70 bg-amber-950/50 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-900/50 shrink-0"
        >
          <Layers className="h-3.5 w-3.5" />
          +1 Revelação Atreides
        </button>
      </div>

      {revealFeedback && (
        <p
          className={`rounded-xl border px-3 py-2 text-xs ${
            revealFeedback.ok
              ? 'border-emerald-800/70 bg-emerald-950/40 text-emerald-200'
              : 'border-red-800/70 bg-red-950/50 text-red-200'
          }`}
        >
          {revealFeedback.text}
        </p>
      )}

      {/* Botão Principal: Sortear & Resolver Ação MENTAT */}
      <div className="rounded-xl border border-amber-700/60 bg-gradient-to-br from-amber-950/45 via-stone-950/90 to-stone-950 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Próxima Ação MENTAT detectada automaticamente
            </p>
            <p className="text-xs font-bold text-amber-100">{nextMentat.labelPt}</p>
          </div>
          {!isDigital && (
            <div className="flex items-center gap-1 text-[10px]">
              <button
                type="button"
                onClick={() => onRecordDiscard('HARKONNEN')}
                className={`rounded-md border px-2 py-1 font-semibold ${
                  session.lastDiscardDeck === 'HARKONNEN'
                    ? 'border-red-500 bg-red-950/70 text-red-200'
                    : 'border-stone-700 bg-stone-900 text-stone-400'
                }`}
              >
                Topo: Harkonnen
              </button>
              <button
                type="button"
                onClick={() => onRecordDiscard('CORRINO')}
                className={`rounded-md border px-2 py-1 font-semibold ${
                  session.lastDiscardDeck === 'CORRINO'
                    ? 'border-amber-500 bg-amber-950/70 text-amber-200'
                    : 'border-stone-700 bg-stone-900 text-stone-400'
                }`}
              >
                Topo: Corrino
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onRunAutomatedMentat}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-stone-950 hover:bg-amber-500 transition"
        >
          <Sparkles className="h-4 w-4" />
          Sortear &amp; Resolver Mentat (Automático)
        </button>
      </div>

      {/* Fila Interativa de Cartas Sorteadas pelo Mentat */}
      {activeMentat && (
        <div className="rounded-xl border border-amber-500/60 bg-stone-950/95 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Fila de Resolução Mentat ({pendingCount} pendente(s))
              </span>
              <h3 className="text-xs font-bold text-amber-100">
                {activeMentat.modeLabelPt}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClearActiveMentat}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-stone-300 hover:bg-stone-800"
            >
              {pendingCount === 0 ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Concluir Mentat
                </>
              ) : (
                <>
                  <X className="h-3.5 w-3.5" />
                  Limpar
                </>
              )}
            </button>
          </div>

          <div className="space-y-2.5">
            {activeMentat.queue.map((item, index) => {
              const card = controller.getBotPlanningCardById(item.cardId);
              if (!card) return null;
              const alerts = controller.getBotCardAlerts(card, session);
              const preview =
                item.status === 'PENDING'
                  ? controller.previewBotCardExecution(card.id, session)
                  : null;

              const statusBadge =
                item.status === 'PENDING'
                  ? { label: 'Pendente', cls: 'border-amber-600/70 bg-amber-950/60 text-amber-200' }
                  : item.status === 'APPLIED'
                    ? { label: 'Resolvida', cls: 'border-emerald-700/70 bg-emerald-950/60 text-emerald-200' }
                    : item.status === 'SET_ASIDE_HAWAT'
                      ? { label: 'Separada (Hawat)', cls: 'border-purple-600/70 bg-purple-950/60 text-purple-200' }
                      : { label: '→ Reinforcements', cls: 'border-sky-700/70 bg-sky-950/60 text-sky-200' };

              return (
                <div
                  key={item.instanceId}
                  className={`rounded-xl border p-3 space-y-2 ${
                    item.status === 'PENDING'
                      ? 'border-amber-700/60 bg-stone-900/80'
                      : 'border-stone-800 bg-stone-950/70 opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                        <span className="text-stone-400">Carta #{index + 1}</span>
                        <span
                          className={
                            item.deck === 'HARKONNEN'
                              ? 'text-red-300'
                              : 'text-amber-300'
                          }
                        >
                          {item.deck === 'HARKONNEN'
                            ? 'House Harkonnen'
                            : 'Corrino Ally'}
                        </span>
                        {item.chainedFrom && (
                          <span className="rounded bg-purple-950/80 border border-purple-700/60 px-1.5 py-0.5 text-purple-200">
                            Cadeia de {item.chainedFrom}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-amber-100 dune-title">
                        {card.nameEn}
                      </h4>
                    </div>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${statusBadge.cls}`}
                    >
                      {statusBadge.label}
                    </span>
                  </div>

                  <p className="text-xs text-stone-200">{card.summaryPt}</p>

                  {item.status === 'SET_ASIDE_HAWAT' && (
                    <p className="rounded-lg border border-purple-700/60 bg-purple-950/40 px-2.5 py-1.5 text-[11px] text-purple-200">
                      Separada automaticamente no contador Hawat&apos;s Scheming ({session.hawatSchemingCount}/3).
                    </p>
                  )}

                  {item.status === 'PENDING' && (
                    <>
                      {alerts.length > 0 && (
                        <div className="space-y-1">
                          {alerts.map((alert) => (
                            <p
                              key={alert}
                              className="flex items-start gap-1.5 rounded-lg border border-amber-700/50 bg-amber-950/35 px-2.5 py-1 text-[11px] text-amber-200"
                            >
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                              <span>{alert}</span>
                            </p>
                          ))}
                        </div>
                      )}

                      <ol className="list-decimal list-inside space-y-1 text-[11px] text-stone-300">
                        {card.soloStepsPt.map((stepText) => (
                          <li key={stepText}>{stepText}</li>
                        ))}
                      </ol>

                      {preview && (
                        <div className="rounded-lg border border-emerald-800/60 bg-emerald-950/30 px-2.5 py-1.5 text-[11px] text-emerald-200">
                          <strong>Prévia no Mapa:</strong> {preview.summaryPt}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {preview?.canAutoApply && (
                          <button
                            type="button"
                            onClick={() =>
                              onResolveMentatCard(item.instanceId, 'APPLY_ON_MAP')
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-emerald-500"
                          >
                            <Wand2 className="h-3.5 w-3.5" />
                            Aplicar no Mapa
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onResolveMentatCard(item.instanceId, 'MARK_MANUAL_DONE')
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-700/70 bg-amber-950/50 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Resolvido na Mesa
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onResolveMentatCard(
                              item.instanceId,
                              'SEND_TO_REINFORCEMENTS',
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-[11px] font-semibold text-stone-300 hover:border-sky-600/60 hover:text-sky-200"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          Sem Efeito → Reinforcements
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
