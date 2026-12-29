import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Compass,
  Dices,
  Eye,
  HelpCircle,
  Map as MapIcon,
  RotateCcw,
  Sparkles,
  Sun,
  Swords,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ACTION_DIE_LABELS,
  SIETCH_LABELS,
} from '../../adapters/labels_adapter';
import type { GameController } from '../../controllers/game_controller';
import type {
  ActiveCombatContext,
  BotAutonomousDecision,
  CombatOutcomeInput,
} from '../../models/board';
import type {
  ActionDieFace,
  GameSession,
  SessionUnlockAlert,
  WizardFlowId,
} from '../../models/game';
import { ART_ASSETS } from './components/DuneAssets';
import { SietchIcon } from './components/DuneIcons';
import { RoundTab } from './components/RoundTab';
import { TableHelperModal } from './components/TableHelperModal';

const GuidedSetupModal = lazy(() =>
  import('./components/GuidedSetupModal').then((m) => ({
    default: m.GuidedSetupModal,
  })),
);

const BotTurnTab = lazy(() =>
  import('./components/BotTurnTab').then((m) => ({ default: m.BotTurnTab })),
);
const CombatSpiceTab = lazy(() =>
  import('./components/CombatSpiceTab').then((m) => ({
    default: m.CombatSpiceTab,
  })),
);
const RulesSettingsTab = lazy(() =>
  import('./components/RulesSettingsTab').then((m) => ({
    default: m.RulesSettingsTab,
  })),
);
const MapTab = lazy(() =>
  import('./map/MapTab').then((m) => ({ default: m.MapTab })),
);

interface AppProps {
  readonly controller: GameController;
  readonly renderVisionModal?: (props: {
    readonly open: boolean;
    readonly initialMode: 'BOARD' | 'CARD' | 'DIE';
    readonly session: GameSession;
    readonly onClose: () => void;
    readonly onSessionUpdated: (next: GameSession) => void;
  }) => ReactNode;
}

type MainTab = 'ROUND' | 'MAP' | 'BOT' | 'COMBAT' | 'RULES';

const MAX_UNDO_HISTORY = 30;

export function App({ controller, renderVisionModal }: AppProps) {
  const [session, setSession] = useState<GameSession | null>(null);
  const [undoStack, setUndoStack] = useState<readonly GameSession[]>([]);
  const [activeTab, setActiveTab] = useState<MainTab>('ROUND');
  const [wizardFlow, setWizardFlow] = useState<WizardFlowId>('A_LEADERSHIP_STRATEGY');
  const [wizardNodeId, setWizardNodeId] = useState<string>('a1-start');
  const [confirmHeaderReset, setConfirmHeaderReset] = useState<boolean>(false);
  const [helperOpen, setHelperOpen] = useState<boolean>(false);
  const [setupOpen, setSetupOpen] = useState<boolean>(false);
  const [visionOpen, setVisionOpen] = useState<boolean>(false);
  const [visionMode, setVisionMode] = useState<'BOARD' | 'CARD' | 'DIE'>('BOARD');
  const [unlockAlerts, setUnlockAlerts] = useState<readonly SessionUnlockAlert[]>(
    [],
  );
  const [mapPreviewDecision, setMapPreviewDecision] =
    useState<BotAutonomousDecision | null>(null);
  const [mapCoriolisMode, setMapCoriolisMode] = useState<boolean>(false);
  const [activeCombat, setActiveCombat] = useState<ActiveCombatContext | null>(
    null,
  );
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const wakeLockSupported = controller.isWakeLockSupported();

  useEffect(() => {
    void controller.loadOrCreateSession().then(setSession);
  }, [controller]);

  function pushUnlockAlerts(previous: GameSession, next: GameSession) {
    const triggered = controller.detectUnlockAlerts(previous, next);
    if (triggered.length === 0) return;
    setUnlockAlerts((curr) => {
      const existingIds = new Set(curr.map((a) => a.id));
      const fresh = triggered.filter((a) => !existingIds.has(a.id));
      return fresh.length > 0 ? [...fresh, ...curr].slice(0, 6) : curr;
    });
  }

  function applySessionUpdate(promise: Promise<GameSession>) {
    if (!session) return;
    const previous = session;
    void promise.then((next) => {
      setUndoStack((prev) => [...prev.slice(-(MAX_UNDO_HISTORY - 1)), previous]);
      pushUnlockAlerts(previous, next);
      setSession(next);
    });
  }

  function handleUndo() {
    const previous = undoStack[undoStack.length - 1];
    if (!previous) return;
    setUndoStack((prev) => prev.slice(0, -1));
    setSession(previous);
    void controller.commitUpdate(previous);
  }

  function openWizardFlow(flow: WizardFlowId) {
    const entry = controller.getWizardEntry(flow);
    setWizardFlow(flow);
    setWizardNodeId(entry.id);
    setActiveTab('BOT');
  }

  function openMapWithMode(mode: 'NONE' | 'HARVESTERS' | 'AIR' | 'CORIOLIS') {
    if (!session) return;
    if (mode === 'HARVESTERS') {
      setMapCoriolisMode(false);
      setMapPreviewDecision(controller.planAutonomousHarvesters(session));
    } else if (mode === 'AIR') {
      setMapCoriolisMode(false);
      setMapPreviewDecision(controller.planAutonomousAirVehicles(session));
    } else if (mode === 'CORIOLIS') {
      setMapPreviewDecision(null);
      setMapCoriolisMode(true);
    } else {
      setMapCoriolisMode(false);
      setMapPreviewDecision(null);
    }
    setActiveTab('MAP');
  }

  function openMapForDie(face: ActionDieFace) {
    if (!session) return;
    setMapCoriolisMode(false);
    setMapPreviewDecision(controller.planAutonomousActionForDie(session, face));
    setActiveTab('MAP');
  }

  function handleStartCombatFromDecision(decision: BotAutonomousDecision) {
    if (!session) return;
    const context = controller.buildCombatContext(session, decision);
    applySessionUpdate(controller.logBotAttackDecision(session, decision));
    setActiveCombat(context);
    setMapPreviewDecision(null);
    setActiveTab('COMBAT');
  }

  function handleStartAtreidesCombat(fromAreaId: string, targetAreaId: string) {
    if (!session) return;
    const context = controller.buildManualAtreidesCombat(
      session,
      fromAreaId,
      targetAreaId,
    );
    if (!context) return;
    setActiveCombat(context);
    setMapPreviewDecision(null);
    setActiveTab('COMBAT');
  }

  function handleToggleWakeLock() {
    const nextDesired = !wakeLockActive;
    void controller.setWakeLockEnabled(nextDesired).then(setWakeLockActive);
  }

  function handleApplyCombatOutcomeToMap(outcome: CombatOutcomeInput) {
    if (!session) return;
    applySessionUpdate(controller.applyCombatOutcome(session, outcome));
    setActiveCombat(null);
    setActiveTab('MAP');
  }

  if (!session) {
    return (
      <div className="min-h-dvh bg-stone-950 text-amber-200 flex items-center justify-center p-6 text-sm">
        Carregando Mahdi Solo Companion...
      </div>
    );
  }

  const stats = controller.getDerivedStats(session);
  const atreidesRemainingDice = controller.getAtreidesRemainingDice(session);
  const stackingViolations = controller.getStackingViolations(session);

  return (
    <div className="min-h-dvh text-amber-50 flex flex-col pb-20 sm:pb-6">
      {/* Header fixo com arte atmosférica de Arrakis e indicadores de mesa */}
      <header
        className="sticky top-0 z-20 border-b border-amber-700/50 bg-stone-950/95 backdrop-blur px-4 py-2.5 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(14, 9, 5, 0.72) 0%, rgba(17, 11, 6, 0.94) 100%), url(${ART_ASSETS.arrakisBanner})`,
        }}
      >
        <div className="mx-auto max-w-4xl flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-amber-500">
              Dune: War for Arrakis · Mahdi Solo
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-bold text-amber-100">
                Round {session.round}
              </h1>
              <button
                type="button"
                onClick={() => setSetupOpen(true)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                  session.config.gameMode === 'CORE_PURE'
                    ? 'border-stone-700 bg-stone-900/90 text-stone-300 hover:border-amber-600'
                    : 'border-emerald-700/70 bg-emerald-950/70 text-emerald-200 hover:border-emerald-400'
                }`}
                title="Abrir seletor de Modo de Jogo, Expansões e Controle no App"
              >
                {session.config.gameMode === 'CORE_PURE'
                  ? 'Core Puro'
                  : `Expandido · ${Object.values(session.config.expansions).filter(Boolean).length} exp.`}
              </button>
              {session.targetSietchCard && (
                <span className="inline-flex items-center gap-1 rounded-md border border-red-800/60 bg-red-950/60 px-2 py-0.5 text-[11px] font-semibold text-red-200">
                  <SietchIcon className="h-3.5 w-3.5 text-red-400" />
                  [TS] {SIETCH_LABELS[session.targetSietchCard.targetSietch]}
                </span>
              )}
              <span
                className="inline-flex items-center gap-1 rounded-md border border-emerald-800/60 bg-emerald-950/60 px-2 py-0.5 text-[11px] font-bold text-emerald-200 dune-tech"
                title="Prescience (Kwisatz Haderach · Sand Dwellers · Jihad)"
              >
                <Eye className="h-3 w-3 text-emerald-400" />
                {session.atreides.prescience.kwisatzHaderach}·
                {session.atreides.prescience.sandDwellers}·
                {session.atreides.prescience.jihad}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Controle rápido de Supremacy */}
            <div className="flex items-center gap-1 rounded-xl border border-amber-800/50 bg-stone-900 px-2 py-1">
              <span className="text-[11px] font-semibold text-stone-400 mr-1">
                Supremacy
              </span>
              <button
                type="button"
                aria-label="Diminuir Supremacy"
                onClick={() =>
                  applySessionUpdate(controller.adjustSupremacy(session, -1))
                }
                className="h-6 w-6 rounded bg-stone-800 text-xs font-bold text-stone-200"
              >
                -
              </button>
              <span
                className={`w-10 text-center text-xs font-bold ${
                  session.supremacy >= 10 ? 'text-red-400' : 'text-amber-300'
                }`}
              >
                {session.supremacy}/10
              </span>
              <button
                type="button"
                aria-label="Aumentar Supremacy"
                onClick={() =>
                  applySessionUpdate(controller.adjustSupremacy(session, 1))
                }
                className="h-6 w-6 rounded bg-stone-800 text-xs font-bold text-stone-200"
              >
                +
              </button>
            </div>

            {wakeLockSupported && (
              <button
                type="button"
                onClick={handleToggleWakeLock}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                  wakeLockActive
                    ? 'border-amber-500 bg-amber-600/25 text-amber-200'
                    : 'border-stone-700 bg-stone-900 text-stone-400 hover:bg-stone-800'
                }`}
                title={
                  wakeLockActive
                    ? 'Tela travada acesa (Wake Lock ativo) — clique para desativar'
                    : 'Manter tela acesa durante a partida (Wake Lock)'
                }
              >
                <Sun className={`h-3.5 w-3.5 ${wakeLockActive ? 'text-amber-400' : ''}`} />
                <span className="hidden sm:inline">
                  {wakeLockActive ? 'Tela On' : 'Tela'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                applySessionUpdate(
                  controller.setSoundEnabled(session, !session.config.soundEnabled),
                )
              }
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-semibold transition ${
                session.config.soundEnabled
                  ? 'border-amber-800/70 bg-stone-900 text-amber-300 hover:bg-stone-800'
                  : 'border-stone-700 bg-stone-900 text-stone-500 hover:bg-stone-800'
              }`}
              title={
                session.config.soundEnabled
                  ? 'Sons sutis ativados — clique para silenciar'
                  : 'Sons silenciados — clique para ativar'
              }
              aria-label="Alternar sons"
            >
              {session.config.soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>

            {renderVisionModal && (
              <button
                type="button"
                onClick={() => {
                  setVisionMode(activeTab === 'BOT' ? 'CARD' : 'BOARD');
                  setVisionOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-700/70 bg-amber-950/60 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
                title="Abrir Scanner por Câmera (V2: Tabuleiro e Cartas)"
                aria-label="Abrir Scanner de Câmera"
              >
                <Camera className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Câmera</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setHelperOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-amber-800/70 bg-amber-950/50 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
              title="Abrir Guia de Mesa (passo a passo)"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Guia</span>
            </button>

            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-800 disabled:opacity-35"
              title="Desfazer última ação"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>

            {!confirmHeaderReset ? (
              <button
                type="button"
                onClick={() => setConfirmHeaderReset(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-red-900/70 bg-red-950/50 px-2.5 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-900/60"
                title="Começar novo jogo"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Novo Jogo</span>
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-xl border border-red-700 bg-red-950/90 px-2 py-1">
                <span className="text-[11px] font-semibold text-red-100">
                  Resetar?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmHeaderReset(false);
                    setUndoStack([]);
                    setMapPreviewDecision(null);
                    setMapCoriolisMode(false);
                    setActiveCombat(null);
                    setActiveTab('ROUND');
                    void controller.resetSession().then(setSession);
                  }}
                  className="rounded-lg bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-red-500"
                >
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmHeaderReset(false)}
                  className="rounded-lg bg-stone-800 px-2 py-0.5 text-[11px] font-semibold text-stone-200 hover:bg-stone-700"
                >
                  Não
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Navegação Desktop */}
        <nav className="mx-auto max-w-4xl hidden sm:grid grid-cols-5 gap-2 pt-2.5">
          {(
            [
              { id: 'ROUND', label: 'Round & TSMF', icon: Compass },
              { id: 'MAP', label: 'Mapa & Bot', icon: MapIcon },
              {
                id: 'BOT',
                label: `Turno (${stats.remainingDice}d)`,
                icon: Dices,
              },
              { id: 'COMBAT', label: 'Combate & Spice', icon: Swords },
              { id: 'RULES', label: 'Regras & Config', icon: BookOpen },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition ${
                activeTab === id
                  ? 'bg-amber-600 text-stone-950'
                  : 'border border-stone-800 bg-stone-900/70 text-stone-300 hover:border-amber-800/60'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* Banner de Vitória Harkonnen em 10 Supremacy */}
      {session.supremacy >= 10 && (
        <div className="bg-red-950 border-b border-red-700 px-4 py-2 text-center text-xs font-bold text-red-100">
          ALERTA: House Harkonnen atingiu 10 Supremacy Points — Vitória imediata do Bot!
        </div>
      )}

      {/* Banner de Vitória Atreides pelo Secret Objective */}
      {controller.hasAtreidesVictory(session) && (
        <div className="bg-emerald-950 border-b border-emerald-600 px-4 py-2 text-center text-xs font-bold text-emerald-100">
          VITÓRIA ATREIDES! Todos os 3 marcadores de Prescience atingiram o seu Secret Objective!
        </div>
      )}

      {/* FAQ 3.1: Fim da Fase de Ação quando Harkonnen gasta o último Action Die */}
      {session.phase === 'ACTION_RESOLUTION' &&
        stats.remainingDice === 0 &&
        atreidesRemainingDice > 0 && (
          <div className="bg-amber-950/90 border-b border-amber-600/70 px-4 py-2 text-center text-xs font-semibold text-amber-100">
            FAQ 3.1: Harkonnen gastou o último Action Die — a Fase de Ação terminou (os {atreidesRemainingDice} dado(s) Atreides restantes são perdidos).
          </div>
        )}

      {/* FAQ 3.1: CHOAM Ban retroativo (SL = 5) com legiões acima do limite */}
      {stackingViolations.length > 0 && (
        <div className="bg-red-950/90 border-b border-red-700/80 px-4 py-2">
          <div className="mx-auto max-w-4xl flex flex-wrap items-center justify-between gap-2 text-xs text-red-100">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              FAQ 3.1 · CHOAM Ban (SL=5): remova excesso imediatamente em{' '}
              {stackingViolations
                .map((v) => `${v.areaName} (${v.currentUnits}/5)`)
                .join(', ')}
              .
            </span>
            <button
              type="button"
              onClick={() =>
                applySessionUpdate(controller.trimStackingViolations(session))
              }
              className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-bold text-stone-950 hover:bg-amber-500 shrink-0"
            >
              Aparar Excesso (SL=5)
            </button>
          </div>
        </div>
      )}

      {/* Banners Automáticos de Desbloqueio de Personagens & Marcos */}
      {unlockAlerts.length > 0 && (
        <div className="mx-auto w-full max-w-4xl px-4 pt-3 space-y-2">
          {unlockAlerts.map((alert) => {
            const toneClass =
              alert.severity === 'VICTORY'
                ? 'border-amber-400 bg-amber-950/90 text-amber-100'
                : alert.severity === 'HARKONNEN'
                  ? 'border-red-600/80 bg-red-950/85 text-red-100'
                  : alert.severity === 'WARNING'
                    ? 'border-amber-600/80 bg-amber-950/80 text-amber-100'
                    : 'border-emerald-600/80 bg-emerald-950/85 text-emerald-100';

            return (
              <div
                key={alert.id}
                role="status"
                className={`rounded-xl border px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs shadow-lg ${toneClass}`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <Sparkles className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-bold">
                      {alert.titlePt}
                      {alert.faq31 && (
                        <span className="ml-1.5 rounded bg-stone-950/70 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          FAQ 3.1
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] opacity-90">{alert.detailPt}</p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Dispensar alerta ${alert.titlePt}`}
                  onClick={() =>
                    setUnlockAlerts((curr) =>
                      curr.filter((item) => item.id !== alert.id),
                    )
                  }
                  className="rounded-lg p-1 opacity-75 hover:opacity-100 hover:bg-black/25 shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Conteúdo Principal */}
      <main className="mx-auto w-full max-w-4xl flex-1 p-4">
        {activeTab === 'ROUND' && (
          <RoundTab
            controller={controller}
            session={session}
            stats={stats}
            onSetPhase={(phase) =>
              applySessionUpdate(controller.setPhase(session, phase))
            }
            onAdvancePhase={() =>
              applySessionUpdate(controller.advancePhase(session))
            }
            onDrawRoundStart={() =>
              applySessionUpdate(controller.drawRoundStart(session))
            }
            onFinishRound={() =>
              applySessionUpdate(controller.finishRound(session))
            }
            onSetImperiumLevel={(faction, step) =>
              applySessionUpdate(controller.setImperiumLevel(session, faction, step))
            }
            onToggleBan={(faction) =>
              applySessionUpdate(controller.toggleImperiumBan(session, faction))
            }
            onToggleSpiceReserve={() =>
              applySessionUpdate(controller.toggleSpiceReserve(session))
            }
            onToggleDestroyedSietch={(sietch) =>
              applySessionUpdate(controller.toggleDestroyedSietch(session, sietch))
            }
            onOpenWizard={openWizardFlow}
            onOpenBotTurn={() => setActiveTab('BOT')}
            onOpenMapAction={openMapWithMode}
            onOpenSpiceOptimizer={() => setActiveTab('COMBAT')}
            onAdjustPrescience={(key, delta) =>
              applySessionUpdate(controller.adjustPrescience(session, key, delta))
            }
            onSetSecretGoal={(key, goal) =>
              applySessionUpdate(
                controller.setSecretObjectiveGoal(session, key, goal),
              )
            }
            onAddRevealedPrescience={(cardId) =>
              applySessionUpdate(
                controller.addRevealedPrescience(session, cardId),
              )
            }
            onRemoveRevealedPrescience={(cardId) =>
              applySessionUpdate(
                controller.removeRevealedPrescience(session, cardId),
              )
            }
            onClaimPrescience={(cardId) =>
              applySessionUpdate(controller.claimPrescience(session, cardId))
            }
            onSlotAtreidesBg={() =>
              applySessionUpdate(controller.slotAtreidesBg(session))
            }
            onAdjustAtreidesDice={(delta) =>
              applySessionUpdate(
                controller.adjustAtreidesDiceUsed(session, delta),
              )
            }
            onToggleEyesOfIbad={() =>
              applySessionUpdate(controller.toggleEyesOfIbad(session))
            }
            onDetonateFamilyAtomics={(target, displacementAreaId) =>
              applySessionUpdate(
                controller.detonateFamilyAtomics(
                  session,
                  target,
                  displacementAreaId,
                ),
              )
            }
            onOpenGuidedSetup={() => setSetupOpen(true)}
            onSummonOldMan={(sector) =>
              applySessionUpdate(controller.summonOldMan(session, sector))
            }
            onMoveOldMan={(sector) =>
              applySessionUpdate(controller.moveOldMan(session, sector))
            }
            onExecuteOldManAttack={(kind, targetAreaId) =>
              applySessionUpdate(
                controller.executeOldManAttack(session, kind, targetAreaId),
              )
            }
            onDismissOldMan={() =>
              applySessionUpdate(controller.dismissOldMan(session))
            }
            onToggleDrYuehLoyalty={() =>
              applySessionUpdate(controller.toggleDrYuehLoyalty(session))
            }
            onToggleStretchGoalLeader={(leader) =>
              applySessionUpdate(
                controller.toggleStretchGoalLeader(session, leader),
              )
            }
            onPlayDroneOrnithopters={() =>
              applySessionUpdate(controller.playDroneOrnithopters(session))
            }
            onCaptureSmugglerHarvester={(areaId) =>
              applySessionUpdate(
                controller.captureSmugglerHarvester(session, areaId),
              )
            }
            onAllySmugglers={(baseAreaId) =>
              applySessionUpdate(controller.allySmugglers(session, baseAreaId))
            }
            onRollSmugglerDie={() =>
              applySessionUpdate(controller.rollSmugglerDie(session))
            }
            onToggleSmugglerDieUsed={() =>
              applySessionUpdate(controller.toggleSmugglerDieUsed(session))
            }
            onDeploySmugglersAtBase={() =>
              applySessionUpdate(controller.deploySmugglersAtBase(session))
            }
            onDefeatSmugglers={() =>
              applySessionUpdate(controller.defeatSmugglers(session))
            }
            onPlaceFremenCamp={(areaId, symbol) =>
              applySessionUpdate(
                controller.placeFremenCamp(session, areaId, symbol),
              )
            }
            onDeployRockets={(areaId, count) =>
              applySessionUpdate(
                controller.deployRocketLaunchersAtCamp(session, areaId, count),
              )
            }
            onApplyRocketAttack={(sector, harvIds, airIds, sacrificeCampId) =>
              applySessionUpdate(
                controller.applyRocketLauncherAttack(
                  session,
                  sector,
                  harvIds,
                  airIds,
                  sacrificeCampId,
                ),
              )
            }
            onSpendBotDesertWarToken={(autoApply) =>
              applySessionUpdate(
                controller.spendBotDesertWarToken(session, autoApply),
              )
            }
            onToggleSandridersCard={() =>
              applySessionUpdate(controller.toggleSandridersCard(session))
            }
            onApplyImperiumAction={(faction, imperium) =>
              applySessionUpdate(
                controller.applyImperiumAction(session, faction, imperium),
              )
            }
            onResolveAtreidesLanding={(landingAreaId) =>
              applySessionUpdate(
                controller.resolveAtreidesLanding(session, landingAreaId),
              )
            }
            onApplyAtreidesBombardment={(azId, targetId, hits) =>
              applySessionUpdate(
                controller.applyAtreidesBombardment(
                  session,
                  azId,
                  targetId,
                  hits,
                ),
              )
            }
            onPlaceGuildNavigator={() =>
              applySessionUpdate(controller.placeGuildNavigator(session))
            }
            onToggleSpacingGuildStaysInPlay={(key) =>
              applySessionUpdate(
                controller.toggleSpacingGuildStaysInPlay(session, key),
              )
            }
          />
        )}

        <Suspense
          fallback={
            <div className="dune-card rounded-2xl p-6 text-center text-xs text-amber-200/80">
              Carregando módulo de Arrakis...
            </div>
          }
        >
        {activeTab === 'MAP' && (
          <MapTab
            controller={controller}
            session={session}
            previewDecision={mapPreviewDecision}
            onPreviewDecisionChange={setMapPreviewDecision}
            coriolisMode={mapCoriolisMode}
            onCoriolisModeChange={setMapCoriolisMode}
            onApplyCoriolisStorm={(areaId, incomingHits, rollFaces) =>
              applySessionUpdate(
                controller.applyCoriolisStorm(
                  session,
                  areaId,
                  incomingHits,
                  rollFaces,
                ),
              )
            }
            onInjureNamedLeader={(leader) =>
              applySessionUpdate(controller.injureLeader(session, leader))
            }
            onUpdateArea={(areaId, nextArea) =>
              applySessionUpdate(
                controller.updateAreaState(session, areaId, nextArea),
              )
            }
            onSetAirZone={(airZoneId, vehicle) =>
              applySessionUpdate(
                controller.setAirZoneVehicle(session, airZoneId, vehicle),
              )
            }
            onApplyBotDecision={(decision) =>
              applySessionUpdate(controller.applyBotDecision(session, decision))
            }
            onResetBoard={() =>
              applySessionUpdate(controller.resetBoardToSetup(session))
            }
            onMoveAtreides={(fromId, toId) =>
              applySessionUpdate(controller.moveAtreides(session, fromId, toId))
            }
            onStartAtreidesCombat={handleStartAtreidesCombat}
            onStartCombatFromDecision={handleStartCombatFromDecision}
            onSetBotBrain={(brain) =>
              applySessionUpdate(controller.setBotBrain(session, brain))
            }
            onDetonateFamilyAtomics={(target, displacementAreaId) =>
              applySessionUpdate(
                controller.detonateFamilyAtomics(
                  session,
                  target,
                  displacementAreaId,
                ),
              )
            }
            onOpenVisionScanner={
              renderVisionModal
                ? () => {
                    setVisionMode('BOARD');
                    setVisionOpen(true);
                  }
                : undefined
            }
          />
        )}

        {activeTab === 'BOT' && (
          <BotTurnTab
            controller={controller}
            session={session}
            stats={stats}
            activeWizardFlow={wizardFlow}
            activeWizardNodeId={wizardNodeId}
            onSelectWizardFlow={openWizardFlow}
            onNavigateWizardNode={setWizardNodeId}
            onRollDie={() => {
              const previous = session;
              void controller.rollHarkonnenDie(session).then((next) => {
                setUndoStack((prev) => [
                  ...prev.slice(-(MAX_UNDO_HISTORY - 1)),
                  previous,
                ]);
                setSession(next);
                if (next.lastRolledDie) {
                  const targetFlow = ACTION_DIE_LABELS[next.lastRolledDie].wizardFlow;
                  const entry = controller.getWizardEntry(targetFlow);
                  setWizardFlow(targetFlow);
                  setWizardNodeId(entry.id);
                }
              });
            }}
            onRecordManualDie={async (face) => {
              const previous = session;
              const result = await controller.recordManualDie(session, face);
              if (!result.accepted) return false;
              setUndoStack((prev) => [
                ...prev.slice(-(MAX_UNDO_HISTORY - 1)),
                previous,
              ]);
              setSession(result.session);
              const targetFlow = ACTION_DIE_LABELS[face].wizardFlow;
              const entry = controller.getWizardEntry(targetFlow);
              setWizardFlow(targetFlow);
              setWizardNodeId(entry.id);
              return true;
            }}
            onBeneGesseritGain={() =>
              applySessionUpdate(controller.applyBeneGesseritToken(session))
            }
            onInjureLeader={(leader) =>
              applySessionUpdate(controller.injureLeader(session, leader))
            }
            onAdjustReinforcements={(delta) =>
              applySessionUpdate(controller.adjustReinforcementsDeck(session, delta))
            }
            onVoluntaryRevealReinforcement={async () => {
              const previous = session;
              const res = await controller.addVoluntaryRevealReinforcement(session);
              if (res.accepted) {
                setUndoStack((prev) => [
                  ...prev.slice(-(MAX_UNDO_HISTORY - 1)),
                  previous,
                ]);
                pushUnlockAlerts(previous, res.session);
                setSession(res.session);
              }
              return { accepted: res.accepted, reasonPt: res.reasonPt };
            }}
            onSetBotDeckMode={(mode) =>
              applySessionUpdate(controller.setBotDeckMode(session, mode))
            }
            onRunAutomatedMentat={() =>
              applySessionUpdate(controller.runAutomatedMentat(session))
            }
            onRunAndAutoResolveMentat={() =>
              applySessionUpdate(controller.runAndAutoResolveMentat(session))
            }
            onResolveAllPendingMentat={() =>
              applySessionUpdate(controller.resolveAllPendingMentat(session))
            }
            onResolveMentatCard={(instanceId, action) =>
              applySessionUpdate(
                controller.resolveMentatCard(session, instanceId, action),
              )
            }
            onClearActiveMentat={() =>
              applySessionUpdate(controller.clearActiveMentat(session))
            }
            onStartMentatCombat={(trigger) => {
              const ctx = controller.buildMentatCombatContext(session, trigger);
              if (!ctx) return;
              setActiveCombat(ctx);
              setActiveTab('COMBAT');
            }}
            onOpenMap={() => openMapWithMode('NONE')}
            onRecordDiscard={(side) =>
              applySessionUpdate(controller.recordPlanningDiscard(session, side))
            }
            onSetHawatCount={(count) =>
              applySessionUpdate(controller.setHawatSchemingCount(session, count))
            }
            onToggleSpentLeader={(leader) =>
              applySessionUpdate(controller.toggleSpentLeader(session, leader))
            }
            onToggleShaddam={() =>
              applySessionUpdate(controller.toggleEmperorShaddamInPlay(session))
            }
            onToggleFeydEarly={() =>
              applySessionUpdate(controller.toggleFeydEnteredEarly(session))
            }
            onApplyCardEffect={(cardId) =>
              applySessionUpdate(controller.applyBotCardExecution(cardId, session))
            }
            onOpenMapForDie={openMapForDie}
            onOpenCardScanner={
              renderVisionModal
                ? () => {
                    setVisionMode('CARD');
                    setVisionOpen(true);
                  }
                : undefined
            }
            onOpenDieScanner={
              renderVisionModal
                ? () => {
                    setVisionMode('DIE');
                    setVisionOpen(true);
                  }
                : undefined
            }
          />
        )}

        {activeTab === 'COMBAT' && (
          <CombatSpiceTab
            controller={controller}
            session={session}
            activeCombat={activeCombat}
            onClearActiveCombat={() => setActiveCombat(null)}
            onApplyCombatOutcomeToMap={handleApplyCombatOutcomeToMap}
            onSpendReinforcements={(count) =>
              applySessionUpdate(
                controller.adjustReinforcementsDeck(session, -count),
              )
            }
            onApplySpiceHarvest={(collected) =>
              applySessionUpdate(controller.applySpiceHarvest(session, collected))
            }
          />
        )}

        {activeTab === 'RULES' && (
          <RulesSettingsTab
            controller={controller}
            session={session}
            onSetCombatEndRule={(rule) =>
              applySessionUpdate(controller.setCombatEndRule(session, rule))
            }
            onSetSoundEnabled={(enabled) =>
              applySessionUpdate(controller.setSoundEnabled(session, enabled))
            }
            onSetBotBrain={(brain) =>
              applySessionUpdate(controller.setBotBrain(session, brain))
            }
            onSetGameMode={(mode) =>
              applySessionUpdate(controller.setGameMode(session, mode))
            }
            onSetExpansionAutomationMode={(mode) =>
              applySessionUpdate(
                controller.setExpansionAutomationMode(session, mode),
              )
            }
            onApplyAppControlPreset={(preset) =>
              applySessionUpdate(
                controller.applyAppControlPreset(session, preset),
              )
            }
            onToggleAppControl={(key) =>
              applySessionUpdate(controller.toggleAppControl(session, key))
            }
            onToggleExpansion={(key) =>
              applySessionUpdate(controller.toggleExpansion(session, key))
            }
            onSetPossibleFutures={(patch) =>
              applySessionUpdate(
                controller.setPossibleFuturesConfig(session, patch),
              )
            }
            onClearMatchLog={() =>
              applySessionUpdate(controller.clearMatchLog(session))
            }
            onResetSession={() => {
              setUndoStack([]);
              void controller.resetSession().then(setSession);
            }}
            onImportSessionJson={async (raw) => {
              const imported = await controller.importSessionJson(raw);
              if (!imported) return false;
              setUndoStack([]);
              setSession(imported);
              return true;
            }}
          />
        )}
        </Suspense>
      </main>

      {/* Modal do Guia de Mesa (Helper) */}
      <TableHelperModal
        open={helperOpen}
        onClose={() => setHelperOpen(false)}
      />

      {/* Modal de Setup Guiado Zero-Manual da Partida (lazy chunk dedicado) */}
      {setupOpen && (
        <Suspense fallback={null}>
          <GuidedSetupModal
            open={setupOpen}
            controller={controller}
            session={session}
            onClose={() => setSetupOpen(false)}
            onSetBotBrain={(brain) =>
              applySessionUpdate(controller.setBotBrain(session, brain))
            }
            onSetGameMode={(mode) =>
              applySessionUpdate(controller.setGameMode(session, mode))
            }
            onSetExpansionAutomationMode={(mode) =>
              applySessionUpdate(
                controller.setExpansionAutomationMode(session, mode),
              )
            }
            onApplyAppControlPreset={(preset) =>
              applySessionUpdate(
                controller.applyAppControlPreset(session, preset),
              )
            }
            onToggleAppControl={(key) =>
              applySessionUpdate(controller.toggleAppControl(session, key))
            }
            onToggleExpansion={(key) =>
              applySessionUpdate(controller.toggleExpansion(session, key))
            }
            onSetPossibleFutures={(patch) =>
              applySessionUpdate(
                controller.setPossibleFuturesConfig(session, patch),
              )
            }
            onResetBoardToSetup={() =>
              applySessionUpdate(controller.resetBoardToSetup(session))
            }
            onSetSecretGoal={(key, goal) =>
              applySessionUpdate(
                controller.setSecretObjectiveGoal(session, key, goal),
              )
            }
            onDrawRandomPrescience={() =>
              applySessionUpdate(
                controller.drawRandomPrescienceForSetup(session, 2),
              )
            }
            onAddRevealedPrescience={(cardId) =>
              applySessionUpdate(
                controller.addRevealedPrescience(session, cardId),
              )
            }
            onStartRoundZero={() =>
              applySessionUpdate(controller.drawRoundStart(session))
            }
          />
        </Suspense>
      )}

      {/* Modal V2 de Visão Computacional (injetado via main.tsx para preservar isolamento de fronteira) */}
      {renderVisionModal?.({
        open: visionOpen,
        initialMode: visionMode,
        session,
        onClose: () => setVisionOpen(false),
        onSessionUpdated: (next) => {
          setUndoStack((prev) => [
            ...prev.slice(-(MAX_UNDO_HISTORY - 1)),
            session,
          ]);
          pushUnlockAlerts(session, next);
          setSession(next);
        },
      })}

      {/* Navegação Mobile fixa inferior (Android portrait 390x844) */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-20 border-t border-amber-900/50 bg-stone-950/95 backdrop-blur grid grid-cols-5 gap-1 px-1.5 py-2">
        {(
          [
            { id: 'ROUND', label: 'Round', icon: Compass },
            { id: 'MAP', label: 'Mapa', icon: MapIcon },
            { id: 'BOT', label: `Bot (${stats.remainingDice}d)`, icon: Dices },
            { id: 'COMBAT', label: 'Combate', icon: Swords },
            { id: 'RULES', label: 'Regras', icon: BookOpen },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
              activeTab === id
                ? 'bg-amber-600 text-stone-950'
                : 'text-stone-400 hover:text-amber-200'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
