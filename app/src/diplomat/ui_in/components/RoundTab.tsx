import { lazy, Suspense } from 'react';
import {
  AlertTriangle,
  ChevronRight,
  ClipboardCheck,
  Cpu,
  Dices,
  Layers,
  MapPin,
  RefreshCw,
  Swords,
  Wind,
} from 'lucide-react';
import { AtreidesPresciencePanel } from './AtreidesPresciencePanel';

const StretchGoalsActivePanel = lazy(() =>
  import('./StretchGoalsActivePanel').then((m) => ({
    default: m.StretchGoalsActivePanel,
  })),
);
const SmugglersBoardPanel = lazy(() =>
  import('./SmugglersBoardPanel').then((m) => ({
    default: m.SmugglersBoardPanel,
  })),
);
const DesertWarPanel = lazy(() =>
  import('./DesertWarPanel').then((m) => ({
    default: m.DesertWarPanel,
  })),
);
const SpacingGuildPanel = lazy(() =>
  import('./SpacingGuildPanel').then((m) => ({
    default: m.SpacingGuildPanel,
  })),
);
import {
  ART_ASSETS,
  MiniThumb,
  VEHICLE_MINI_ASSETS,
} from './DuneAssets';
import {
  ImperiumFactionIcon,
  SietchIcon,
  SpiceIcon,
} from './DuneIcons';
import {
  IMPERIUM_FACTION_LABELS,
  PHASE_LABELS,
  SECTOR_LABELS,
  SIETCH_LABELS,
} from '../../../adapters/labels_adapter';
import type {
  DerivedRoundStats,
  GameController,
} from '../../../controllers/game_controller';
import type {
  AirZoneId,
  FamilyAtomicsTargetId,
  FremenCampSymbol,
  MapSectorId,
} from '../../../models/board';
import {
  IMPERIUM_FACTIONS,
  ROUND_PHASE_ORDER,
  TSMF_ROWS,
  type GameSession,
  type ImperiumFaction,
  type ImperiumStep,
  type OuterSectorId,
  type PrescienceId,
  type PrescienceTriple,
  type RoundPhase,
  type SietchId,
  type SpacingGuildStaysInPlayKey,
  type WizardFlowId,
} from '../../../models/game';

interface RoundTabProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly stats: DerivedRoundStats;
  readonly onSetPhase: (phase: RoundPhase) => void;
  readonly onAdvancePhase: () => void;
  readonly onDrawRoundStart: () => void;
  readonly onFinishRound: () => void;
  readonly onSetImperiumLevel: (faction: ImperiumFaction, step: ImperiumStep) => void;
  readonly onToggleBan: (faction: ImperiumFaction) => void;
  readonly onToggleSpiceReserve: () => void;
  readonly onToggleDestroyedSietch: (sietch: SietchId) => void;
  readonly onOpenWizard: (flow: WizardFlowId) => void;
  readonly onOpenBotTurn: () => void;
  readonly onOpenMapAction: (mode: 'NONE' | 'HARVESTERS' | 'AIR' | 'CORIOLIS') => void;
  readonly onOpenSpiceOptimizer: () => void;
  readonly onAdjustPrescience: (
    key: keyof PrescienceTriple,
    delta: number,
  ) => void;
  readonly onSetSecretGoal: (
    key: keyof PrescienceTriple,
    goal: number,
  ) => void;
  readonly onAddRevealedPrescience: (cardId: PrescienceId) => void;
  readonly onRemoveRevealedPrescience: (cardId: PrescienceId) => void;
  readonly onClaimPrescience: (cardId: PrescienceId) => void;
  readonly onSlotAtreidesBg: () => void;
  readonly onAdjustAtreidesDice: (delta: number) => void;
  readonly onToggleEyesOfIbad: () => void;
  readonly onDetonateFamilyAtomics: (
    target: FamilyAtomicsTargetId,
    displacementAreaId?: string,
  ) => void;
  readonly onOpenGuidedSetup: () => void;
  readonly onSummonOldMan: (sector: OuterSectorId) => void;
  readonly onMoveOldMan: (nextSector: OuterSectorId) => void;
  readonly onExecuteOldManAttack: (
    kind: 'DESTROY_HARVESTER' | 'WILD_MAKER_ATTACK',
    targetAreaId?: string,
  ) => void;
  readonly onDismissOldMan: () => void;
  readonly onToggleDrYuehLoyalty: () => void;
  readonly onToggleStretchGoalLeader: (
    leader: 'IAKIN_NEFUD' | 'LADY_FENRING',
  ) => void;
  readonly onPlayDroneOrnithopters: () => void;
  readonly onCaptureSmugglerHarvester: (areaId?: string) => void;
  readonly onAllySmugglers: (baseAreaId: string) => void;
  readonly onRollSmugglerDie: () => void;
  readonly onToggleSmugglerDieUsed: () => void;
  readonly onDeploySmugglersAtBase: () => void;
  readonly onDefeatSmugglers: () => void;
  readonly onPlaceFremenCamp: (areaId: string, symbol: FremenCampSymbol) => void;
  readonly onDeployRockets: (areaId: string, count?: number) => void;
  readonly onApplyRocketAttack: (
    sector: MapSectorId,
    destroyedHarvesterAreaIds: readonly string[],
    destroyedAirZoneIds: readonly AirZoneId[],
    sacrificeCampAreaId?: string,
  ) => void;
  readonly onSpendBotDesertWarToken: (autoApplyDeploy?: boolean) => void;
  readonly onToggleSandridersCard: () => void;
  readonly onApplyImperiumAction: (
    faction: 'HARKONNEN' | 'ATREIDES',
    imperium: ImperiumFaction,
  ) => void;
  readonly onResolveAtreidesLanding: (landingAreaId: string) => void;
  readonly onApplyAtreidesBombardment: (
    frigateAirZoneId: AirZoneId,
    targetAreaId: string,
    incomingHits: number,
  ) => void;
  readonly onPlaceGuildNavigator: () => void;
  readonly onToggleSpacingGuildStaysInPlay: (
    key: SpacingGuildStaysInPlayKey,
  ) => void;
}

const ALL_SIETCHES: readonly SietchId[] = [
  'ROCK_OUTCROPPINGS',
  'BIGHT_OF_THE_CLIFF',
  'SIHAYA_RIDGE',
  'GARA_KULON',
  'TASMIN_SINK',
  'HOBARS_GAP',
  'HABBANYA_RIDGE',
  'WIND_GAP',
];

export function RoundTab({
  controller,
  session,
  stats,
  onSetPhase,
  onAdvancePhase,
  onDrawRoundStart,
  onFinishRound,
  onSetImperiumLevel,
  onToggleBan,
  onToggleSpiceReserve,
  onToggleDestroyedSietch,
  onOpenWizard,
  onOpenBotTurn,
  onOpenMapAction,
  onOpenSpiceOptimizer,
  onAdjustPrescience,
  onSetSecretGoal,
  onAddRevealedPrescience,
  onRemoveRevealedPrescience,
  onClaimPrescience,
  onSlotAtreidesBg,
  onAdjustAtreidesDice,
  onToggleEyesOfIbad,
  onDetonateFamilyAtomics,
  onOpenGuidedSetup,
  onSummonOldMan,
  onMoveOldMan,
  onExecuteOldManAttack,
  onDismissOldMan,
  onToggleDrYuehLoyalty,
  onToggleStretchGoalLeader,
  onPlayDroneOrnithopters,
  onCaptureSmugglerHarvester,
  onAllySmugglers,
  onRollSmugglerDie,
  onToggleSmugglerDieUsed,
  onDeploySmugglersAtBase,
  onDefeatSmugglers,
  onPlaceFremenCamp,
  onDeployRockets,
  onApplyRocketAttack,
  onSpendBotDesertWarToken,
  onToggleSandridersCard,
  onApplyImperiumAction,
  onResolveAtreidesLanding,
  onApplyAtreidesBombardment,
  onPlaceGuildNavigator,
  onToggleSpacingGuildStaysInPlay,
}: RoundTabProps) {
  const currentPhaseInfo = PHASE_LABELS[session.phase];

  return (
    <div className="space-y-4">
      {/* Stepper de Fases do Round */}
      <section className="dune-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400">
            Sequência do Round {session.round}
          </h2>
          {session.phase !== 'ROUND_END' ? (
            <button
              type="button"
              onClick={onAdvancePhase}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-500"
            >
              Próxima Fase
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinishRound}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Encerrar Round (+1 Supremacy)
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {ROUND_PHASE_ORDER.map((phase) => {
            const active = session.phase === phase;
            return (
              <button
                key={phase}
                type="button"
                onClick={() => onSetPhase(phase)}
                className={`shrink-0 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                  active
                    ? 'bg-amber-500 text-stone-950 font-semibold'
                    : 'border border-stone-800 bg-stone-950/70 text-stone-400 hover:text-stone-200'
                }`}
              >
                {PHASE_LABELS[phase].short}
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-3.5 space-y-2.5">
          <p className="text-sm font-semibold text-amber-100">
            {currentPhaseInfo.title}
          </p>
          <p className="text-xs text-stone-300 leading-relaxed">
            {currentPhaseInfo.hint}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {session.phase === 'ROUND_START' && (
              <>
                <button
                  type="button"
                  onClick={onDrawRoundStart}
                  disabled={session.harvestingSectorCard !== null}
                  className="min-h-[40px] rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-500 disabled:opacity-40"
                >
                  {session.harvestingSectorCard
                    ? 'Cartas Táticas do Round já sorteadas'
                    : 'Sortear [HS] + [TS] e adicionar +2 Reforços'}
                </button>
                <button
                  type="button"
                  onClick={onOpenGuidedSetup}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-amber-700/60 bg-stone-900 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-stone-800"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Setup Guiado
                </button>
              </>
            )}
            {session.phase === 'VEHICLE_PLACEMENT_HARVESTERS' && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenMapAction('HARVESTERS')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
                >
                  <Cpu className="h-4 w-4" />
                  Calcular 1a Harvesters no Mapa & Bot ({stats.activeRow.harvesters} disp.)
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWizard('1A_HARVESTERS')}
                  className="min-h-[40px] rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
                >
                  Wizard Guiado 1a
                </button>
              </>
            )}
            {session.phase === 'VEHICLE_PLACEMENT_AIR' && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenMapAction('AIR')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
                >
                  <Cpu className="h-4 w-4" />
                  Calcular 1b Ar no Mapa & Bot ({stats.activeRow.carryalls}C /{' '}
                  {stats.activeRow.ornithopters}O)
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWizard('1B_AIR_VEHICLES')}
                  className="min-h-[40px] rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
                >
                  Wizard Guiado 1b
                </button>
              </>
            )}
            {session.phase === 'ACTION_RESOLUTION' && (
              <>
                <button
                  type="button"
                  onClick={onOpenBotTurn}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
                >
                  <Dices className="h-4 w-4" />
                  Ir para Turno Bot ({stats.remainingDice} dado(s))
                </button>
                <button
                  type="button"
                  onClick={() => onOpenMapAction('NONE')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-amber-700/60 bg-amber-950/50 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
                >
                  <Cpu className="h-4 w-4" />
                  Abrir Mapa & Bot
                </button>
              </>
            )}
            {session.phase === 'DESERT_HAZARDS' && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenMapAction('CORIOLIS')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-orange-400"
                >
                  <Wind className="h-4 w-4" />
                  Resolver Tempestade de Coriolis no Mapa
                </button>
                <button
                  type="button"
                  onClick={() => onOpenMapAction('NONE')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-amber-700/60 bg-stone-900 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-stone-800"
                >
                  <Cpu className="h-4 w-4" />
                  Atualizar Harvesters / Sandworms
                </button>
                <button
                  type="button"
                  onClick={onOpenSpiceOptimizer}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
                >
                  <Swords className="h-4 w-4" />
                  Calculadora Manual (E)
                </button>
              </>
            )}
            {session.phase === 'SPICE_HARVESTING' && (
              <button
                type="button"
                onClick={onOpenSpiceOptimizer}
                className="min-h-[40px] rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
              >
                Abrir Otimizador de Especiaria (Fase 4)
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Stretch Goals Ativos (Possible Futures & Old Man of the Desert) — lazy-loaded apenas se ativo */}
      {session.config.expansions.stretchGoals && (
        <Suspense fallback={null}>
          <StretchGoalsActivePanel
            controller={controller}
            session={session}
            onSummonOldMan={onSummonOldMan}
            onMoveOldMan={onMoveOldMan}
            onExecuteOldManAttack={onExecuteOldManAttack}
            onDismissOldMan={onDismissOldMan}
            onToggleDrYuehLoyalty={onToggleDrYuehLoyalty}
            onToggleStretchGoalLeader={onToggleStretchGoalLeader}
          />
        </Suspense>
      )}

      {/* The Smugglers · Smuggler Camp Board — lazy-loaded apenas se ativo */}
      {session.config.expansions.smugglers && (
        <Suspense fallback={null}>
          <SmugglersBoardPanel
            controller={controller}
            session={session}
            onPlayDroneOrnithopters={onPlayDroneOrnithopters}
            onCaptureSmugglerHarvester={onCaptureSmugglerHarvester}
            onAllySmugglers={onAllySmugglers}
            onRollSmugglerDie={onRollSmugglerDie}
            onToggleSmugglerDieUsed={onToggleSmugglerDieUsed}
            onDeploySmugglersAtBase={onDeploySmugglersAtBase}
            onDefeatSmugglers={onDefeatSmugglers}
          />
        </Suspense>
      )}

      {/* The Desert War · Guerra no Deserto — lazy-loaded apenas se ativo */}
      {session.config.expansions.desertWar && (
        <Suspense fallback={null}>
          <DesertWarPanel
            controller={controller}
            session={session}
            onPlaceFremenCamp={onPlaceFremenCamp}
            onDeployRockets={onDeployRockets}
            onApplyRocketAttack={onApplyRocketAttack}
            onSpendBotDesertWarToken={onSpendBotDesertWarToken}
            onToggleSandridersCard={onToggleSandridersCard}
          />
        </Suspense>
      )}

      {/* The Spacing Guild · Space & Heighliner Boards — lazy-loaded apenas se ativo */}
      {session.config.expansions.spacingGuild && (
        <Suspense fallback={null}>
          <SpacingGuildPanel
            controller={controller}
            session={session}
            onApplyImperiumAction={onApplyImperiumAction}
            onResolveAtreidesLanding={onResolveAtreidesLanding}
            onApplyAtreidesBombardment={onApplyAtreidesBombardment}
            onPlaceGuildNavigator={onPlaceGuildNavigator}
            onToggleStaysInPlay={onToggleSpacingGuildStaysInPlay}
          />
        </Suspense>
      )}

      {/* Cartas Táticas: [HS] e [TS] */}
      <section className="dune-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-400">
            <Layers className="h-4 w-4" />
            <h2 className="text-sm font-semibold uppercase tracking-wider">
              Cartas Táticas ({session.tacticalDeck.length}/8 no deck)
            </h2>
          </div>
          {!session.harvestingSectorCard && (
            <button
              type="button"
              onClick={onDrawRoundStart}
              className="rounded-lg border border-amber-700/60 bg-amber-950/60 px-3 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
            >
              Sortear agora
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-amber-700/40 bg-stone-950/70 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-amber-400">
              <MapPin className="h-3.5 w-3.5" />
              Harvesting Sector [HS]
            </div>
            <p className="text-base font-bold text-amber-50">
              {session.harvestingSectorCard
                ? SECTOR_LABELS[session.harvestingSectorCard.harvestingSector]
                : 'Aguardando sorteio (Fase 0)'}
            </p>
          </div>

          <div className="rounded-xl border border-red-800/50 bg-stone-950/70 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-red-400">
              <SietchIcon className="h-4 w-4" />
              Target Sietch [TS]
            </div>
            <p className="text-base font-bold text-red-100">
              {session.targetSietchCard
                ? SIETCH_LABELS[session.targetSietchCard.targetSietch]
                : 'Aguardando sorteio (Fase 0)'}
            </p>
            {session.targetSietchCard && (
              <p className="text-xs text-stone-400">
                Setor: {SECTOR_LABELS[session.targetSietchCard.targetSietchSector]}
              </p>
            )}
          </div>
        </div>

        <div className="pt-1 space-y-2">
          <p className="text-xs text-stone-400">
            Sietches destruídos (tocar no [TS] atual sorteia substituto automaticamente):
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {ALL_SIETCHES.map((sietch) => {
              const destroyed = session.destroyedSietches.includes(sietch);
              const isTarget = session.targetSietchCard?.targetSietch === sietch;
              return (
                <button
                  key={sietch}
                  type="button"
                  onClick={() => onToggleDestroyedSietch(sietch)}
                  className={`rounded-lg px-2 py-1.5 text-xs font-medium text-left transition border ${
                    destroyed
                      ? 'border-red-900/70 bg-red-950/50 text-red-300 line-through'
                      : isTarget
                        ? 'border-red-500/80 bg-red-950/30 text-amber-100'
                        : 'border-stone-800 bg-stone-950/70 text-stone-300 hover:border-stone-700'
                  }`}
                >
                  {SIETCH_LABELS[sietch]}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* The Spice Must Flow Board */}
      <section className="dune-card rounded-2xl overflow-hidden">
        <div
          className="px-4 py-3 border-b border-amber-800/40 bg-cover bg-center flex flex-wrap items-center justify-between gap-2"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(20, 12, 7, 0.92) 0%, rgba(20, 12, 7, 0.68) 65%, rgba(20, 12, 7, 0.85) 100%), url(${ART_ASSETS.harvesterDune})`,
          }}
        >
          <div className="flex items-center gap-2 text-amber-400">
            <SpiceIcon className="h-5 w-5" />
            <h2 className="text-sm font-semibold dune-title">
              The Spice Must Flow
            </h2>
          </div>
          <button
            type="button"
            onClick={onToggleSpiceReserve}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border transition backdrop-blur-sm ${
              session.spiceReserve === 1
                ? 'border-amber-500 bg-amber-600/30 text-amber-100'
                : 'border-stone-700 bg-stone-950/80 text-stone-300'
            }`}
          >
            <SpiceIcon className="h-3.5 w-3.5" />
            Spice Reserve: {session.spiceReserve}/1
          </button>
        </div>

        <div className="p-4 space-y-3">
        <div className="grid grid-cols-4 gap-2 rounded-xl border border-amber-800/40 bg-stone-950/80 p-3 text-center items-center">
          <div className="flex flex-col items-center justify-center">
            <p className="text-[11px] text-stone-400">Dados Disp.</p>
            <p className="text-xl font-bold text-amber-300">{stats.availableDice}</p>
            <p className="text-[10px] text-stone-500">({stats.lockedDice} trav.)</p>
          </div>
          <div className="flex flex-col items-center">
            <MiniThumb src={VEHICLE_MINI_ASSETS.harvester} alt="Harvester" size="sm" />
            <p className="text-[10px] text-stone-400 mt-0.5">Harvesters</p>
            <p className="text-lg font-bold text-amber-100 leading-tight">
              {stats.activeRow.harvesters}
            </p>
          </div>
          <div className="flex flex-col items-center">
            <MiniThumb src={VEHICLE_MINI_ASSETS.ornithopter} alt="Ornithopter" size="sm" />
            <p className="text-[10px] text-stone-400 mt-0.5">Ornithopters</p>
            <p className="text-lg font-bold text-amber-100 leading-tight">
              {stats.activeRow.ornithopters}
            </p>
          </div>
          <div className="flex flex-col items-center">
            <MiniThumb src={VEHICLE_MINI_ASSETS.carryall} alt="Carryall" size="sm" />
            <p className="text-[10px] text-stone-400 mt-0.5">Carryalls</p>
            <p className="text-lg font-bold text-amber-100 leading-tight">
              {stats.activeRow.carryalls}
            </p>
          </div>
        </div>

        {/* Trilha interativa de 5 passos (4 topo -> 0 fundo) */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-4 gap-2 text-[11px] font-semibold uppercase text-stone-400 px-1">
            <span>Passo (Dados/H/O/C)</span>
            {IMPERIUM_FACTIONS.map((f) => (
              <span key={f} className="inline-flex items-center justify-center gap-1 text-center">
                <ImperiumFactionIcon faction={f} className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span className="truncate">{IMPERIUM_FACTION_LABELS[f].name}</span>
              </span>
            ))}
          </div>

          {TSMF_ROWS.map((row) => {
            const isActiveRow = row.step === stats.activeRow.step;
            return (
              <div
                key={row.step}
                className={`grid grid-cols-4 gap-2 items-center rounded-xl border px-2 py-1.5 ${
                  isActiveRow
                    ? 'border-amber-500/80 bg-amber-950/40'
                    : 'border-stone-800/80 bg-stone-950/60'
                }`}
              >
                <div className="text-[11px] text-stone-300 leading-tight">
                  <span className="font-bold text-amber-200">
                    {row.step === 0 ? '0 (Ban)' : `Passo ${row.step}`}
                  </span>
                  <div className="text-[10px] text-stone-400">
                    {row.lockedDice}D · {row.harvesters}H · {row.ornithopters}O ·{' '}
                    {row.carryalls}C
                  </div>
                </div>

                {IMPERIUM_FACTIONS.map((faction) => {
                  const selected = session.imperiumLevels[faction] === row.step;
                  return (
                    <button
                      key={faction}
                      type="button"
                      onClick={() => onSetImperiumLevel(faction, row.step)}
                      className={`min-h-[36px] rounded-lg text-xs font-bold transition ${
                        selected
                          ? row.step === 0
                            ? 'bg-red-600 text-white'
                            : 'bg-amber-500 text-stone-950'
                          : 'bg-stone-900/80 text-stone-600 hover:bg-stone-800 hover:text-stone-300'
                      }`}
                    >
                      {selected ? '●' : '·'}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Imperium Bans */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-stone-300 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
              Imperium Bans Ativos
            </p>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-bold dune-tech ${
                controller.getHarkonnenStackingLimit(session) < 6
                  ? 'border-red-600/80 bg-red-950/70 text-red-200'
                  : 'border-stone-700 bg-stone-900 text-stone-300'
              }`}
            >
              Stacking Limit Bot: {controller.getHarkonnenStackingLimit(session)} Units
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {IMPERIUM_FACTIONS.map((faction) => {
              const active = session.activeBans.includes(faction);
              return (
                <button
                  key={faction}
                  type="button"
                  onClick={() => onToggleBan(faction)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border transition ${
                    active
                      ? 'border-red-500 bg-red-950/80 text-red-200'
                      : 'border-stone-800 bg-stone-950 text-stone-400 hover:border-stone-700'
                  }`}
                >
                  <ImperiumFactionIcon faction={faction} className="h-3.5 w-3.5" />
                  {IMPERIUM_FACTION_LABELS[faction].name}: {active ? 'ATIVO' : 'Inativo'}
                </button>
              );
            })}
          </div>
          {session.activeBans.map((ban) => {
            const spec = controller.getImperiumBanSpec(ban);
            return (
              <div
                key={ban}
                className="rounded-xl border border-red-800/70 bg-gradient-to-r from-red-950/60 to-stone-950/90 px-3.5 py-2.5 space-y-1 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <strong className="text-red-200 dune-title">
                    {IMPERIUM_FACTION_LABELS[ban].name} · {spec.cardNameEn}
                  </strong>
                  <span className="text-[10px] italic text-red-300/80">
                    &ldquo;{spec.officialTextEn}&rdquo;
                  </span>
                </div>
                <p className="text-red-100 leading-relaxed">{spec.soloEffectPt}</p>
                <p className="text-[11px] text-amber-300/90">{spec.mechanicalNotePt}</p>
              </div>
            );
          })}
        </div>
        </div>
      </section>

      {/* Painel do Jogador Atreides: Prescience, Secret Objective, BG Tokens & Desert Power */}
      <AtreidesPresciencePanel
        controller={controller}
        session={session}
        onAdjustPrescience={onAdjustPrescience}
        onSetSecretGoal={onSetSecretGoal}
        onAddRevealedPrescience={onAddRevealedPrescience}
        onRemoveRevealedPrescience={onRemoveRevealedPrescience}
        onClaimPrescience={onClaimPrescience}
        onSlotBgToken={onSlotAtreidesBg}
        onAdjustAtreidesDice={onAdjustAtreidesDice}
        onToggleEyesOfIbad={onToggleEyesOfIbad}
        onDetonateFamilyAtomics={onDetonateFamilyAtomics}
        onOpenMap={() => onOpenMapAction('NONE')}
      />
    </div>
  );
}
