import { useMemo, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  Layers,
  MapPin,
  Package,
  Play,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type {
  BotBrainId,
  BotDeckMode,
  ExpansionKey,
  GameSession,
  PrescienceId,
  PrescienceTriple,
} from '../../../models/game';

interface GuidedSetupModalProps {
  readonly open: boolean;
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onClose: () => void;
  readonly onSetBotBrain: (brain: BotBrainId) => void;
  readonly onSetBotDeckMode: (mode: BotDeckMode) => void;
  readonly onToggleExpansion: (key: ExpansionKey) => void;
  readonly onResetBoardToSetup: () => void;
  readonly onSetSecretGoal: (
    key: keyof PrescienceTriple,
    goal: number,
  ) => void;
  readonly onDrawRandomPrescience: () => void;
  readonly onAddRevealedPrescience: (cardId: PrescienceId) => void;
  readonly onStartRoundZero: () => void;
}

export function GuidedSetupModal({
  open,
  controller,
  session,
  onClose,
  onSetBotBrain,
  onSetBotDeckMode,
  onToggleExpansion,
  onResetBoardToSetup,
  onSetSecretGoal,
  onDrawRandomPrescience,
  onAddRevealedPrescience,
  onStartRoundZero,
}: GuidedSetupModalProps) {
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [checkedIds, setCheckedIds] = useState<readonly string[]>([]);
  const [boardSyncedNotice, setBoardSyncedNotice] = useState<boolean>(false);

  const guide = useMemo(
    () => controller.getZeroManualSetupGuide(session),
    [controller, session],
  );
  const expansionsCatalog = useMemo(
    () => controller.getExpansionCatalog(),
    [controller],
  );
  const brainProfiles = useMemo(
    () => controller.getBotBrainProfiles(),
    [controller],
  );
  const prescienceCatalog = useMemo(
    () => controller.getPrescienceCatalog(),
    [controller],
  );
  const availablePrescience = prescienceCatalog.filter(
    (c) => !session.atreides.revealedPrescience.includes(c.id),
  );
  const [selectedPrescience, setSelectedPrescience] = useState<PrescienceId>(
    availablePrescience[0]?.id ?? 'stunted_worms',
  );

  if (!open) return null;

  const currentStepSpec =
    guide.steps.find((s) => s.stepNumber === activeStep) ?? guide.steps[0]!;
  const totalChecklistItems = guide.steps.reduce(
    (sum, step) => sum + step.items.length,
    0,
  );
  const enabledExpansions = expansionsCatalog.filter(
    (mod) => session.config.expansions[mod.key],
  );
  const effectiveSelectedPrescience: PrescienceId = availablePrescience.some(
    (c) => c.id === selectedPrescience,
  )
    ? selectedPrescience
    : (availablePrescience[0]?.id ?? 'stunted_worms');

  function toggleItem(id: string) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function goPrev() {
    if (activeStep > 1) {
      setActiveStep((activeStep - 1) as 1 | 2 | 3 | 4 | 5 | 6);
    }
  }

  function goNext() {
    if (activeStep < 6) {
      setActiveStep((activeStep + 1) as 1 | 2 | 3 | 4 | 5 | 6);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Setup Guiado de Partida Solo"
    >
      <div className="dune-card w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl overflow-hidden">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-amber-800/50 bg-stone-950/90 px-4 py-3">
          <div className="flex items-center gap-2 text-amber-300 min-w-0">
            <ClipboardCheck className="h-5 w-5 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold dune-title text-amber-100 truncate">
                Setup Zero-Manual · Mahdi Solo (Passo {activeStep}/6)
              </h2>
              <p className="text-[11px] text-stone-400 truncate">
                Monte toda a mesa física + digital sem precisar abrir o livro de regras ({checkedIds.length}/{totalChecklistItems} itens).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Setup Guiado"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-stone-100 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Barra de Navegação dos 6 Passos */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 border-b border-stone-800 bg-stone-950/80 px-3 py-2 text-[10px] sm:text-[11px] font-bold">
          {guide.steps.map((step) => {
            const isCurrent = step.stepNumber === activeStep;
            const stepChecked = step.items.every((i) =>
              checkedIds.includes(i.id),
            );
            return (
              <button
                key={step.stepNumber}
                type="button"
                onClick={() => setActiveStep(step.stepNumber)}
                className={`rounded-lg py-1.5 px-1.5 text-center transition truncate ${
                  isCurrent
                    ? 'bg-amber-600 text-stone-950'
                    : stepChecked
                      ? 'border border-emerald-700/70 bg-emerald-950/40 text-emerald-200'
                      : 'border border-stone-800 bg-stone-900 text-stone-300 hover:border-amber-800/60'
                }`}
              >
                {step.shortTitlePt}
              </button>
            );
          })}
        </div>

        {/* Corpo do Passo Atual */}
        <div className="overflow-y-auto p-4 space-y-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-amber-100 dune-title">
              Passo {currentStepSpec.stepNumber}: {currentStepSpec.titlePt}
            </h3>
            <p className="text-xs text-stone-400">
              {currentStepSpec.subtitlePt}
            </p>
          </div>

          {/* === PASSO 1: CÉREBRO, DECKS DO BOT & EXPANSÕES === */}
          {activeStep === 1 && (
            <div className="space-y-4">
              {/* Cérebro do Bot */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Brain className="h-4 w-4" />
                  Cérebro do Bot Harkonnen
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {brainProfiles.map((profile) => {
                    const selected = session.config.botBrain === profile.id;
                    return (
                      <button
                        key={profile.id}
                        type="button"
                        onClick={() => onSetBotBrain(profile.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          selected
                            ? 'border-amber-400 bg-amber-950/50 text-amber-100'
                            : 'border-stone-800 bg-stone-950/70 text-stone-300 hover:border-stone-700'
                        }`}
                      >
                        <div className="text-xs font-bold">{profile.namePt}</div>
                        <div className="text-[11px] text-stone-400 mt-0.5">
                          {profile.taglinePt}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Modo dos Baralhos do Bot */}
              <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-amber-100 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-amber-400" />
                    Baralhos do Bot (Harkonnen, Corrino &amp; Reinforcements)
                  </p>
                  <p className="text-[11px] text-stone-400">
                    No modo Digital, o app embaralha as 36 cartas e sorteia automaticamente no Mentat.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-stone-800 bg-stone-900 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => onSetBotDeckMode('DIGITAL')}
                    className={`rounded-md px-2.5 py-1 ${
                      session.config.botDeckMode === 'DIGITAL'
                        ? 'bg-amber-600 text-stone-950'
                        : 'text-stone-400'
                    }`}
                  >
                    Digital no App
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetBotDeckMode('PHYSICAL')}
                    className={`rounded-md px-2.5 py-1 ${
                      session.config.botDeckMode === 'PHYSICAL'
                        ? 'bg-amber-600 text-stone-950'
                        : 'text-stone-400'
                    }`}
                  >
                    Mesa Física
                  </button>
                </div>
              </div>

              {/* Seletor de Expansões */}
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Package className="h-4 w-4" />
                  Expansões Ativas nesta Partida ({enabledExpansions.length}/4)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {expansionsCatalog.map((mod) => {
                    const active = session.config.expansions[mod.key];
                    return (
                      <button
                        key={mod.key}
                        type="button"
                        onClick={() => onToggleExpansion(mod.key)}
                        className={`rounded-xl border p-2.5 text-left transition space-y-1 ${
                          active
                            ? 'border-emerald-500/80 bg-emerald-950/35 text-emerald-100'
                            : 'border-stone-800 bg-stone-950/70 text-stone-300 hover:border-stone-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{mod.namePt}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                              active
                                ? 'bg-emerald-600 text-stone-950'
                                : 'bg-stone-800 text-stone-400'
                            }`}
                          >
                            {active ? 'ATIVA' : 'OFF'}
                          </span>
                        </div>
                        <p className="text-[10px] font-semibold text-amber-300/90">
                          {mod.officialSoloStatusPt}
                        </p>
                        <p className="text-[11px] text-stone-400 leading-snug">
                          {mod.summaryPt}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* === PASSO 2: TABULEIRO HARKONNEN (6 SETTLEMENTS) === */}
          {activeStep === 2 && (
            <div className="space-y-3">
              <div className="rounded-xl border border-red-900/60 bg-stone-950/80 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-red-200 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-red-400" />
                    Os 6 Settlements Harkonnen no Mapa
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onResetBoardToSetup();
                      setBoardSyncedNotice(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-700/70 bg-amber-950/50 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-900/50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Resetar Mapa Digital
                  </button>
                </div>
                {boardSyncedNotice && (
                  <p className="text-[11px] text-emerald-300 font-semibold">
                    Mapa digital sincronizado com as 6 guarnições e 8 Sietches iniciais!
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                  {guide.settlements.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-lg border border-stone-800 bg-stone-900/70 px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-amber-100">{s.name}</span>
                        <span className="ml-1.5 text-[10px] text-stone-400">
                          ({s.sector})
                        </span>
                        <p className="text-[10px] text-stone-400 truncate">
                          {s.defaultForcesPt}
                        </p>
                      </div>
                      <span className="rounded bg-red-950/80 border border-red-800/70 px-1.5 py-0.5 text-[10px] font-bold text-red-200 shrink-0">
                        Rank {s.rank}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === PASSO 3: TABULEIRO ATREIDES (8 SIETCHES + 6 TESTING STATIONS) === */}
          {activeStep === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-900/60 bg-stone-950/80 p-3 space-y-2">
                <p className="text-xs font-bold text-emerald-200">
                  8 Sietches (1 Sietch + 1 Garrison Token + 1 Naib)
                </p>
                <div className="grid grid-cols-1 gap-1 text-[11px]">
                  {guide.sietches.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-md border border-stone-800/80 bg-stone-900/60 px-2 py-1"
                    >
                      <span className="font-semibold text-emerald-100">{s.name}</span>
                      <span className="text-[10px] text-stone-400">{s.sector}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-sky-900/60 bg-stone-950/80 p-3 space-y-2">
                <p className="text-xs font-bold text-sky-200">
                  6 Ecological Testing Stations (viradas para baixo)
                </p>
                <div className="grid grid-cols-1 gap-1 text-[11px]">
                  {guide.testingStations.map((ts) => (
                    <div
                      key={ts.id}
                      className="flex items-center justify-between rounded-md border border-stone-800/80 bg-stone-900/60 px-2 py-1"
                    >
                      <span className="font-semibold text-sky-100">{ts.name}</span>
                      <span className="text-[10px] text-stone-400">{ts.sector}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === PASSO 5: SECRET OBJECTIVE + 2 PRESCIENCE INICIAIS (SOLO) === */}
          {activeStep === 5 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <Eye className="h-4 w-4" />
                  Seu Secret Objective Atreides (Digite os 3 valores sorteados)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'kwisatzHaderach', label: 'Kwisatz Haderach' },
                      { key: 'sandDwellers', label: 'Sand Dwellers' },
                      { key: 'jihad', label: 'Jihad' },
                    ] as const
                  ).map(({ key, label }) => (
                    <label
                      key={key}
                      className="rounded-xl border border-emerald-900/60 bg-stone-950/80 p-2.5 flex flex-col gap-1 text-center"
                    >
                      <span className="text-[11px] font-semibold text-emerald-200">
                        {label}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        aria-label={`Setup Meta ${label}`}
                        value={session.atreides.secretObjective[key]}
                        onChange={(e) =>
                          onSetSecretGoal(key, Number(e.target.value) || 0)
                        }
                        className="w-full rounded-lg border border-stone-700 bg-stone-900 py-1 text-center text-sm font-bold text-amber-200 dune-tech"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* 2 Cartas de Prescience Iniciais (Regra Solo) */}
              <div className="rounded-xl border border-emerald-900/60 bg-stone-950/80 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-emerald-200">
                      Cartas de Prescience Iniciais ({session.atreides.revealedPrescience.length}/2 no Solo)
                    </p>
                    <p className="text-[11px] text-stone-400">
                      Sorteie 2 aleatórias aqui ou selecione as 2 que você comprou na mesa.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={session.atreides.revealedPrescience.length >= 2}
                    onClick={onDrawRandomPrescience}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-emerald-500 disabled:opacity-40"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    Sortear 2 Prescience
                  </button>
                </div>

                {session.atreides.revealedPrescience.length < 3 && (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <select
                      value={effectiveSelectedPrescience}
                      onChange={(e) =>
                        setSelectedPrescience(e.target.value as PrescienceId)
                      }
                      aria-label="Selecionar Prescience inicial no Setup"
                      className="min-w-0 flex-1 w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-100 truncate"
                    >
                      {availablePrescience.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.titleEn}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onAddRevealedPrescience(effectiveSelectedPrescience)
                      }
                      className="rounded-lg border border-emerald-700/70 bg-emerald-950/50 px-2.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-900/50 shrink-0"
                    >
                      Adicionar
                    </button>
                  </div>
                )}

                {session.atreides.revealedPrescience.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {session.atreides.revealedPrescience.map((id) => {
                      const spec = prescienceCatalog.find((c) => c.id === id);
                      return (
                        <span
                          key={id}
                          className="rounded-lg border border-emerald-700/70 bg-emerald-950/50 px-2 py-1 text-[11px] font-semibold text-emerald-200"
                        >
                          {spec?.titleEn ?? id}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* === PASSO 6: RESUMO FINAL DE PRONTIDÃO === */}
          {activeStep === 6 && (
            <div className="rounded-xl border border-amber-700/60 bg-stone-950/90 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <span className="text-stone-400">Cérebro do Bot:</span>{' '}
                <strong className="text-amber-200">
                  {controller.getActiveBrainProfile(session).namePt}
                </strong>
              </div>
              <div>
                <span className="text-stone-400">Decks do Bot:</span>{' '}
                <strong className="text-amber-200">
                  {session.config.botDeckMode === 'DIGITAL'
                    ? 'Digitais no App (36 cartas)'
                    : 'Mesa Física'}
                </strong>
              </div>
              <div>
                <span className="text-stone-400">Secret Objective:</span>{' '}
                <strong className="text-emerald-300 dune-tech">
                  KH {session.atreides.secretObjective.kwisatzHaderach} · SD{' '}
                  {session.atreides.secretObjective.sandDwellers} · JH{' '}
                  {session.atreides.secretObjective.jihad}
                </strong>
              </div>
              <div>
                <span className="text-stone-400">Prescience Iniciais:</span>{' '}
                <strong className="text-emerald-300">
                  {session.atreides.revealedPrescience.length} revelada(s)
                </strong>
              </div>
              <div className="sm:col-span-2">
                <span className="text-stone-400">Expansões Ativas:</span>{' '}
                <strong className="text-amber-100">
                  {enabledExpansions.length > 0
                    ? enabledExpansions.map((e) => e.namePt).join(', ')
                    : 'Apenas Core Game + Mahdi Solo + FAQ 3.1'}
                </strong>
              </div>
            </div>
          )}

          {/* Checklist Interativo do Passo Atual */}
          <div className="space-y-2">
            {currentStepSpec.items.map((item) => {
              const checked = checkedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`w-full text-left rounded-xl border p-3 flex items-start gap-2.5 transition ${
                    checked
                      ? 'border-emerald-600/70 bg-emerald-950/35'
                      : 'border-stone-800 bg-stone-950/80 hover:border-amber-800/60'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      checked ? 'text-emerald-400' : 'text-stone-600'
                    }`}
                  />
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p
                        className={`text-xs font-bold ${
                          checked
                            ? 'text-emerald-200 line-through'
                            : 'text-amber-100'
                        }`}
                      >
                        {item.titlePt}
                      </p>
                      {item.badgePt && (
                        <span className="rounded bg-stone-900 border border-stone-700 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          {item.badgePt}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-400 leading-relaxed">
                      {item.detailPt}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rodapé com Navegação de Passos + Iniciar Round 1 */}
        <div className="border-t border-amber-800/40 bg-stone-950/90 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={activeStep === 1}
              onClick={goPrev}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Voltar
            </button>
            {activeStep < 6 && (
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-700/70 bg-amber-950/60 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-900/60"
              >
                Próximo Passo
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-700 bg-stone-900 px-3.5 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
            >
              Fechar
            </button>
            {session.harvestingSectorCard === null && (
              <button
                type="button"
                onClick={() => {
                  onStartRoundZero();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
              >
                <Play className="h-3.5 w-3.5" />
                Iniciar Round 1 (Sortear [HS]/[TS])
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
