import { useState } from 'react';
import {
  Camera,
  Cpu,
  Dices,
  HeartPulse,
  Layers,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { LEADER_MINI_ASSETS, MiniThumb } from './DuneAssets';
import { ActionDieFaceIcon } from './DuneIcons';
import { BotCardsCatalogPanel } from './BotCardsCatalogPanel';
import { BotLeadersDashboard } from './BotLeadersDashboard';
import {
  BotMentatAutoPanel,
  type MentatResolveAction,
} from './BotMentatAutoPanel';
import {
  ACTION_DIE_LABELS,
  LEADER_LABELS,
  TANK_SLOT_LABELS,
} from '../../../adapters/labels_adapter';
import type {
  DerivedRoundStats,
  GameController,
} from '../../../controllers/game_controller';
import {
  ALL_ACTION_DIE_FACES,
  HARKONNEN_NAMED_LEADERS,
  MAX_SPENT_DICE_PER_FACE,
  type ActionDieFace,
  type BotDeckMode,
  type GameSession,
  type HarkonnenNamedLeader,
  type MentatCombatTrigger,
  type PlanningDeckSide,
  type WizardFlowId,
} from '../../../models/game';
import { WizardPanel } from './WizardPanel';

interface BotTurnTabProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly stats: DerivedRoundStats;
  readonly activeWizardFlow: WizardFlowId;
  readonly activeWizardNodeId: string;
  readonly onSelectWizardFlow: (flow: WizardFlowId) => void;
  readonly onNavigateWizardNode: (nextNodeId: string) => void;
  readonly onRollDie: () => void;
  readonly onRecordManualDie: (face: ActionDieFace) => Promise<boolean>;
  readonly onBeneGesseritGain: () => void;
  readonly onInjureLeader: (leader: HarkonnenNamedLeader) => void;
  readonly onAdjustReinforcements: (delta: number) => void;
  readonly onVoluntaryRevealReinforcement: () => Promise<{
    readonly accepted: boolean;
    readonly reasonPt: string;
  }>;
  readonly onSetBotDeckMode: (mode: BotDeckMode) => void;
  readonly onRunAutomatedMentat: () => void;
  readonly onRunAndAutoResolveMentat: () => void;
  readonly onResolveAllPendingMentat: () => void;
  readonly onResolveMentatCard: (
    instanceId: string,
    action: MentatResolveAction,
  ) => void;
  readonly onClearActiveMentat: () => void;
  readonly onStartMentatCombat: (trigger: MentatCombatTrigger) => void;
  readonly onOpenMap: () => void;
  readonly onRecordDiscard: (side: PlanningDeckSide) => void;
  readonly onSetHawatCount: (count: number) => void;
  readonly onToggleSpentLeader: (leader: HarkonnenNamedLeader) => void;
  readonly onToggleShaddam: () => void;
  readonly onToggleFeydEarly: () => void;
  readonly onApplyCardEffect: (cardId: string) => void;
  readonly onOpenMapForDie: (face: ActionDieFace) => void;
  readonly onOpenCardScanner?: (() => void) | undefined;
  readonly onOpenDieScanner?: (() => void) | undefined;
}

export function BotTurnTab({
  controller,
  session,
  stats,
  activeWizardFlow,
  activeWizardNodeId,
  onSelectWizardFlow,
  onNavigateWizardNode,
  onRollDie,
  onRecordManualDie,
  onBeneGesseritGain,
  onInjureLeader,
  onAdjustReinforcements,
  onVoluntaryRevealReinforcement,
  onSetBotDeckMode,
  onRunAutomatedMentat,
  onRunAndAutoResolveMentat,
  onResolveAllPendingMentat,
  onResolveMentatCard,
  onClearActiveMentat,
  onStartMentatCombat,
  onOpenMap,
  onRecordDiscard,
  onSetHawatCount,
  onToggleSpentLeader,
  onToggleShaddam,
  onToggleFeydEarly,
  onApplyCardEffect,
  onOpenMapForDie,
  onOpenCardScanner,
  onOpenDieScanner,
}: BotTurnTabProps) {
  const [rejectedMessage, setRejectedMessage] = useState<string | null>(null);
  const [selectedLeader, setSelectedLeader] =
    useState<HarkonnenNamedLeader>('BEAST_RABBAN');

  const readyLeadersForLastDie = session.lastRolledDie
    ? controller.getReadyBotLeadersForDie(session.lastRolledDie, session)
    : [];

  async function handleManualFace(face: ActionDieFace) {
    const accepted = await onRecordManualDie(face);
    if (!accepted) {
      setRejectedMessage(
        `${ACTION_DIE_LABELS[face].name} já tem 3 dados gastos no dashboard — role novamente!`,
      );
      return;
    }
    setRejectedMessage(null);
  }

  return (
    <div className="space-y-4">
      {/* Rolador e Tracker de Dados Harkonnen */}
      <section className="dune-card-harkonnen rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-400">
            <Dices className="h-5 w-5" />
            <h2 className="text-sm font-semibold uppercase tracking-wider">
              Action Dice Harkonnen ({stats.remainingDice} restantes de {stats.availableDice})
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenDieScanner && (
              <button
                type="button"
                onClick={onOpenDieScanner}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-700/70 bg-amber-950/60 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-900/60"
              >
                <Camera className="h-3.5 w-3.5" />
                Escanear Dado
              </button>
            )}
            <button
              type="button"
              onClick={onBeneGesseritGain}
              className="inline-flex items-center gap-1 rounded-lg border border-purple-700/60 bg-purple-950/60 px-2.5 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-900/60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              +1 BG Token
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setRejectedMessage(null);
            onRollDie();
          }}
          disabled={stats.remainingDice <= 0}
          className="w-full min-h-[48px] rounded-xl bg-amber-600 px-4 py-3 text-sm font-bold text-stone-950 hover:bg-amber-500 disabled:opacity-40 transition flex items-center justify-center gap-2"
        >
          <Dices className="h-5 w-5" />
          {stats.remainingDice > 0
            ? 'Rolar 1 Action Die Harkonnen (Digital)'
            : 'Todos os Action Dice Harkonnen já foram usados neste round'}
        </button>

        {session.lastRolledDie && (
          <div className="rounded-xl border border-amber-600/50 bg-gradient-to-br from-amber-950/60 via-stone-950/80 to-red-950/40 p-3.5 flex items-start gap-3">
            <div className="h-12 w-12 shrink-0 rounded-xl border border-amber-500/60 bg-stone-950/90 flex items-center justify-center text-amber-400 shadow-inner">
              <ActionDieFaceIcon face={session.lastRolledDie} className="h-7 w-7" />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs uppercase font-semibold text-amber-400">
                  Último dado gasto pelo Bot
                </span>
                {session.lastRollRerolls > 0 && (
                  <span className="text-[11px] rounded bg-amber-800/60 px-2 py-0.5 text-amber-100">
                    {session.lastRollRerolls} reroll(s) por 3 iguais
                  </span>
                )}
              </div>
              <p className="text-base font-bold text-amber-50">
                {ACTION_DIE_LABELS[session.lastRolledDie].name}
              </p>
              <p className="text-xs text-stone-300">
                {ACTION_DIE_LABELS[session.lastRolledDie].summary}
              </p>
              <div className="pt-1.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onOpenMapForDie(session.lastRolledDie!)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-500"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  Calcular {ACTION_DIE_LABELS[session.lastRolledDie].name} no Mapa & Bot
                </button>
                {session.lastRolledDie === 'MENTAT' && (
                  <button
                    type="button"
                    onClick={onRunAndAutoResolveMentat}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/80 bg-emerald-950/70 px-3 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-900/70"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    Sortear &amp; Aplicar Mentat no Mapa
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Alerta Prioritário de Named Leader Pronto para o Dado Rolado (Mahdi p. 39) */}
        {readyLeadersForLastDie.length > 0 && (
          <div className="space-y-2">
            {readyLeadersForLastDie.map((leader) => (
              <div
                key={leader.id}
                className="rounded-xl border border-amber-400/80 bg-gradient-to-r from-red-950/80 via-amber-950/50 to-stone-950 p-3 flex items-start gap-3"
              >
                <MiniThumb
                  src={LEADER_MINI_ASSETS[leader.id]}
                  alt={leader.name}
                  size="md"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Prioridade Mahdi (p. 39) · Especial de {leader.name} disponível!
                  </p>
                  <p className="text-xs text-amber-50 leading-relaxed">
                    {leader.specialActionPt}
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onToggleSpentLeader(leader.id)}
                      className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-400"
                    >
                      Ativar Especial &amp; Gastar Carta de {leader.name}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {session.recentlyExitedLeaders.length > 0 && (
          <div className="rounded-xl border border-emerald-600/60 bg-emerald-950/50 p-3 text-xs text-emerald-200">
            <strong>Saiu do Regeneration Tank!</strong>{' '}
            {session.recentlyExitedLeaders.map((l) => LEADER_LABELS[l]).join(', ')} voltou
            a ficar ativo para Deployment e ações especiais.
          </div>
        )}

        {rejectedMessage && (
          <div className="rounded-xl border border-red-700/70 bg-red-950/60 p-3 text-xs text-red-200 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{rejectedMessage}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <p className="text-xs text-stone-400">
            Ou registre a face do dado físico rolado na mesa (máx. 3 por face):
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {ALL_ACTION_DIE_FACES.map((face) => {
              const count = stats.spentByFace[face];
              const blocked = count >= MAX_SPENT_DICE_PER_FACE;
              return (
                <button
                  key={face}
                  type="button"
                  onClick={() => void handleManualFace(face)}
                  disabled={stats.remainingDice <= 0}
                  className={`min-h-[74px] rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1 transition active:scale-95 ${
                    blocked
                      ? 'border-red-900/70 bg-red-950/40 text-red-300'
                      : 'border-amber-900/60 bg-gradient-to-b from-stone-900 to-stone-950 text-amber-100 hover:border-amber-500/80 shadow-sm'
                  } disabled:opacity-40`}
                >
                  <ActionDieFaceIcon
                    face={face}
                    className={`h-6 w-6 ${blocked ? 'text-red-400' : 'text-amber-400'}`}
                  />
                  <div className="text-xs font-semibold leading-tight">
                    {ACTION_DIE_LABELS[face].name}
                  </div>
                  <div className="text-[10px] text-stone-400">
                    {count}/{MAX_SPENT_DICE_PER_FACE} {blocked ? '(Reroll!)' : ''}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ação MENTAT Automática & Controle Real dos Decks do Bot (PR 3B) */}
      <BotMentatAutoPanel
        controller={controller}
        session={session}
        onSetDeckMode={onSetBotDeckMode}
        onAdjustReinforcements={onAdjustReinforcements}
        onVoluntaryRevealReinforcement={onVoluntaryRevealReinforcement}
        onRunAutomatedMentat={onRunAutomatedMentat}
        onRunAndAutoResolveMentat={onRunAndAutoResolveMentat}
        onResolveAllPendingMentat={onResolveAllPendingMentat}
        onResolveMentatCard={onResolveMentatCard}
        onClearActiveMentat={onClearActiveMentat}
        onRecordDiscard={onRecordDiscard}
        onStartMentatCombat={onStartMentatCombat}
        onOpenMap={onOpenMap}
      />

      {/* Resolvedor de Cartas do Bot (36 Planning Cards) */}
      <BotCardsCatalogPanel
        controller={controller}
        session={session}
        onRecordDiscard={onRecordDiscard}
        onBeneGesseritGain={onBeneGesseritGain}
        onIncrementHawatScheming={() =>
          onSetHawatCount(session.hawatSchemingCount + 1)
        }
        onActivateShaddam={onToggleShaddam}
        onActivateFeyd={onToggleFeydEarly}
        onApplyCardEffect={onApplyCardEffect}
        onOpenCardScanner={onOpenCardScanner}
      />

      {/* Dashboard de Named Leaders do Bot (7 Líderes + Combat Strips) */}
      <BotLeadersDashboard
        controller={controller}
        session={session}
        onToggleSpentLeader={onToggleSpentLeader}
        onInjureLeader={onInjureLeader}
        onToggleShaddam={onToggleShaddam}
        onToggleFeydEarly={onToggleFeydEarly}
        onSetHawatCount={onSetHawatCount}
      />

      {/* Wizard Mahdi */}
      <WizardPanel
        controller={controller}
        activeFlow={activeWizardFlow}
        activeNodeId={activeWizardNodeId}
        onSelectFlow={onSelectWizardFlow}
        onNavigateNode={onNavigateWizardNode}
      />

      {/* Regeneration Tank + Reinforcements + Mentat Deck */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="dune-card-harkonnen rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-red-400">
            <HeartPulse className="h-4 w-4" />
            <h3 className="text-sm font-semibold dune-title">
              Regeneration Tank (Avança a cada dado)
            </h3>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {session.regenerationTank.map((leader, idx) => (
              <div
                key={TANK_SLOT_LABELS[idx]}
                className={`rounded-xl border p-2 text-center min-h-[104px] flex flex-col items-center justify-between ${
                  leader
                    ? 'border-red-700/70 bg-gradient-to-b from-red-950/60 to-stone-950/90'
                    : 'border-stone-800 bg-stone-950/80'
                }`}
              >
                <span className="text-[10px] font-bold text-stone-500">
                  {TANK_SLOT_LABELS[idx]}
                </span>
                {leader ? (
                  <>
                    <MiniThumb
                      src={LEADER_MINI_ASSETS[leader]}
                      alt={LEADER_LABELS[leader]}
                      size="md"
                    />
                    <span className="text-[10px] font-semibold leading-tight text-red-200">
                      {LEADER_LABELS[leader]}
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] font-medium text-stone-700 my-auto">
                    Vazio
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <MiniThumb
              src={LEADER_MINI_ASSETS[selectedLeader]}
              alt={LEADER_LABELS[selectedLeader]}
              size="sm"
            />
            <select
              value={selectedLeader}
              onChange={(e) =>
                setSelectedLeader(e.target.value as HarkonnenNamedLeader)
              }
              className="flex-1 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-stone-100"
            >
              {HARKONNEN_NAMED_LEADERS.map((leader) => (
                <option key={leader} value={leader}>
                  {LEADER_LABELS[leader]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onInjureLeader(selectedLeader)}
              className="rounded-xl bg-red-800/90 px-3 py-2 text-xs font-semibold text-red-50 hover:bg-red-700"
            >
              Inserir
            </button>
          </div>
        </section>

        <section className="dune-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-400">
            <Layers className="h-4 w-4" />
            <h3 className="text-sm font-semibold uppercase tracking-wider">
              Decks Harkonnen & Mentat
            </h3>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-950/80 p-3">
            <div>
              <p className="text-xs font-semibold text-amber-100">
                Reinforcements Deck
              </p>
              <p className="text-[11px] text-stone-400">
                Nunca descartado no fim do round
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAdjustReinforcements(-1)}
                className="h-9 w-9 rounded-lg border border-stone-700 bg-stone-800 text-base font-bold text-stone-100"
              >
                -
              </button>
              <span className="w-8 text-center text-lg font-bold text-amber-300">
                {session.reinforcementsDeckCount}
              </span>
              <button
                type="button"
                onClick={() => onAdjustReinforcements(1)}
                className="h-9 w-9 rounded-lg border border-stone-700 bg-stone-800 text-base font-bold text-stone-100"
              >
                +
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-stone-400">Próximo deck (Mentat):</span>
              <span className="text-xs font-bold text-amber-300">
                {stats.nextMentatDeck === 'HARKONNEN'
                  ? 'House Harkonnen'
                  : 'Corrino Ally'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onRecordDiscard('HARKONNEN')}
                className={`rounded-lg py-1.5 text-xs font-medium border ${
                  session.lastDiscardDeck === 'HARKONNEN'
                    ? 'border-red-600 bg-red-950/60 text-red-200'
                    : 'border-stone-700 bg-stone-900 text-stone-300'
                }`}
              >
                Topo descarte: Harkonnen
              </button>
              <button
                type="button"
                onClick={() => onRecordDiscard('CORRINO')}
                className={`rounded-lg py-1.5 text-xs font-medium border ${
                  session.lastDiscardDeck === 'CORRINO'
                    ? 'border-amber-600 bg-amber-950/60 text-amber-200'
                    : 'border-stone-700 bg-stone-900 text-stone-300'
                }`}
              >
                Topo descarte: Corrino
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-950/80 px-3 py-2.5 text-xs text-stone-300">
            <div>
              <p className="font-semibold text-amber-100">
                Hawat&apos;s Scheming separadas
              </p>
              <p className="text-[11px] text-stone-400">
                {session.hawatSchemingCount >= 2
                  ? 'Thufir removido → Gaius Helen Mohiam em jogo!'
                  : 'Com 2+ cartas, Mohiam substitui Thufir Hawat'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetHawatCount(session.hawatSchemingCount - 1)}
                className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-800 font-bold text-stone-100"
              >
                -
              </button>
              <span className="w-8 text-center text-sm font-bold text-amber-300 dune-tech">
                {session.hawatSchemingCount}/3
              </span>
              <button
                type="button"
                onClick={() => onSetHawatCount(session.hawatSchemingCount + 1)}
                className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-800 font-bold text-stone-100"
              >
                +
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
