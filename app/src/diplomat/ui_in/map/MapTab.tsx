import { useState } from 'react';
import {
  Brain,
  Camera,
  Check,
  Cpu,
  MoveRight,
  Radiation,
  RotateCcw,
  Swords,
  Trash2,
  Wind,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import {
  EMPTY_LEGION_COMPOSITION,
  type AirVehicleType,
  type AirZoneId,
  type AreaBoardState,
  type BotAutonomousDecision,
  type CombatDieFace,
  type FamilyAtomicsTargetId,
} from '../../../models/board';
import type {
  ActionDieFace,
  BotBrainId,
  GameSession,
  HarkonnenNamedLeader,
  LegionComposition,
} from '../../../models/game';
import {
  DESERT_WAR_MINI_ASSETS,
  MiniThumb,
  SMUGGLERS_MINI_ASSETS,
  UNIT_MINI_ASSETS,
  VEHICLE_MINI_ASSETS,
} from '../components/DuneAssets';
import {
  ActionDieFaceIcon,
  HarvesterIcon,
  OrnithopterIcon,
} from '../components/DuneIcons';
import { ArrakisSvgMap, type MapColorMode } from './ArrakisSvgMap';
import { CoriolisStormPanel } from './CoriolisStormPanel';

interface MapTabProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly previewDecision: BotAutonomousDecision | null;
  readonly onPreviewDecisionChange: (next: BotAutonomousDecision | null) => void;
  readonly coriolisMode: boolean;
  readonly onCoriolisModeChange: (active: boolean) => void;
  readonly onApplyCoriolisStorm: (
    areaId: string,
    incomingHits: number,
    rollFaces?: readonly CombatDieFace[],
  ) => void;
  readonly onInjureNamedLeader: (leader: HarkonnenNamedLeader) => void;
  readonly onUpdateArea: (areaId: string, nextArea: AreaBoardState) => void;
  readonly onSetAirZone: (airZoneId: AirZoneId, vehicle: AirVehicleType) => void;
  readonly onApplyBotDecision: (decision: BotAutonomousDecision) => void;
  readonly onResetBoard: () => void;
  readonly onMoveAtreides: (fromAreaId: string, toAreaId: string) => void;
  readonly onStartAtreidesCombat: (fromAreaId: string, targetAreaId: string) => void;
  readonly onStartCombatFromDecision: (decision: BotAutonomousDecision) => void;
  readonly onSetBotBrain: (brain: BotBrainId) => void;
  readonly onDetonateFamilyAtomics: (
    target: FamilyAtomicsTargetId,
    displacementAreaId?: string,
  ) => void;
  readonly onOpenVisionScanner?: (() => void) | undefined;
}

function MiniStepper({
  label,
  value,
  miniSrc,
  onChange,
}: {
  readonly label: string;
  readonly value: number;
  readonly miniSrc?: string;
  readonly onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-0.5">
      <div className="flex items-center gap-1.5 min-w-0">
        {miniSrc && <MiniThumb src={miniSrc} alt={label} size="xs" />}
        <span className="text-[11px] text-stone-200 truncate">{label}</span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          className="h-7 w-7 rounded bg-stone-800 text-xs font-bold text-stone-200 hover:bg-stone-700"
        >
          -
        </button>
        <span className="w-5 text-center text-xs font-bold text-amber-100">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          className="h-7 w-7 rounded bg-stone-800 text-xs font-bold text-stone-200 hover:bg-stone-700"
        >
          +
        </button>
      </div>
    </div>
  );
}

function normalizeLegion(legion: LegionComposition): LegionComposition | null {
  const total =
    legion.regularUnits +
    legion.eliteUnits +
    legion.specialEliteUnits +
    legion.genericLeaders +
    legion.namedLeaders +
    legion.deploymentTokens;
  return total === 0 ? null : legion;
}

export function MapTab({
  controller,
  session,
  previewDecision,
  onPreviewDecisionChange,
  coriolisMode,
  onCoriolisModeChange,
  onApplyCoriolisStorm,
  onInjureNamedLeader,
  onUpdateArea,
  onSetAirZone,
  onApplyBotDecision,
  onResetBoard,
  onMoveAtreides,
  onStartAtreidesCombat,
  onStartCombatFromDecision,
  onSetBotBrain,
  onDetonateFamilyAtomics,
  onOpenVisionScanner,
}: MapTabProps) {
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(() => {
    if (coriolisMode) {
      const firstExposed = controller.listCoriolisVulnerableAreas(session)[0];
      if (firstExposed) return firstExposed.areaId;
    }
    return 'arrakeen';
  });
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [colorMode, setColorMode] = useState<MapColorMode>('TERRAIN');
  const [coriolisResolvedAreaIds, setCoriolisResolvedAreaIds] = useState<
    readonly string[]
  >([]);

  const coriolisVulnerableAreas = controller.listCoriolisVulnerableAreas(session);
  const coriolisVulnerableAreaIds = coriolisVulnerableAreas.map((a) => a.areaId);

  function handleToggleCoriolisMode() {
    const next = !coriolisMode;
    if (next) {
      onPreviewDecisionChange(null);
      const firstVulnerable = coriolisVulnerableAreas[0];
      if (firstVulnerable) {
        setSelectedAreaId(firstVulnerable.areaId);
      }
    }
    onCoriolisModeChange(next);
  }

  function handleApplyCoriolisAndTrack(
    areaId: string,
    incomingHits: number,
    rollFaces?: readonly CombatDieFace[],
  ) {
    onApplyCoriolisStorm(areaId, incomingHits, rollFaces);
    setCoriolisResolvedAreaIds((prev) =>
      prev.includes(areaId) ? prev : [...prev, areaId],
    );
  }

  const areas = controller.getMapAreas();
  const airZones = controller.getMapAirZones();
  const impassableBorders = controller.getMapImpassableBorders(session);
  const canDetonateAtomics = controller.canDetonateFamilyAtomics(session);
  const detonatedAtomicsTarget = session.board.familyAtomicsTarget ?? null;
  const detonatedAtomicsSpec = detonatedAtomicsTarget
    ? controller.getFamilyAtomicsOptionSpec(detonatedAtomicsTarget)
    : null;
  const atomicsOptions = controller.getFamilyAtomicsOptions();
  const [atomicsDrawerOpen, setAtomicsDrawerOpen] = useState<boolean>(false);
  const [atomicsTarget, setAtomicsTarget] =
    useState<FamilyAtomicsTargetId>('rimwall-west');
  const [atomicsDisplaceId, setAtomicsDisplaceId] = useState<string>('');
  const brainProfiles = controller.getBotBrainProfiles();
  const activeBrain = controller.getActiveBrainProfile(session);
  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const selectedSpec = selectedAreaId
    ? areas.find((a) => a.id === selectedAreaId) ?? null
    : null;
  const selectedState = selectedAreaId
    ? session.board.areas[selectedAreaId] ?? null
    : null;
  const atreidesReach = selectedAreaId
    ? controller.getAtreidesReach(session, selectedAreaId)
    : { adjacentMoveIds: [], sandridingMoveIds: [], attackableTargetIds: [] };

  function handleCycleAirZone(azId: AirZoneId) {
    const current = session.board.airZones[azId];
    const mapExpOn = session.config.appControls.expansionMapPieces;
    const cycle: AirVehicleType[] = [null, 'CARRYALL', 'ORNITHOPTER'];
    if (session.config.expansions.desertWar && mapExpOn) {
      cycle.push('ESCORT_ORNITHOPTER');
    }
    if (session.config.expansions.smugglers && mapExpOn) {
      if (session.smugglers.status === 'NEUTRAL') cycle.push('SMUGGLER_CARRYALL');
      else if (session.smugglers.status === 'ALLIED')
        cycle.push('SMUGGLER_ORNITHOPTER');
    }
    if (session.config.expansions.spacingGuild && mapExpOn) {
      cycle.push('HARKONNEN_FRIGATE', 'ATREIDES_FRIGATE', 'GUILD_NAVIGATOR');
    }
    const idx = cycle.indexOf(current);
    const next = cycle[(idx + 1) % cycle.length] ?? null;

    onPreviewDecisionChange(null);
    onSetAirZone(azId, next);
  }

  function runAutonomousDie(face: ActionDieFace) {
    const decision = controller.planAutonomousActionForDie(session, face);
    onPreviewDecisionChange(decision);
  }

  function updateLegionField(
    side: 'harkonnenLegion' | 'atreidesLegion',
    field: keyof LegionComposition,
    value: number,
  ) {
    if (!selectedAreaId || !selectedState) return;
    const base = selectedState[side] ?? EMPTY_LEGION_COMPOSITION;
    const updated = normalizeLegion({ ...base, [field]: value });
    onPreviewDecisionChange(null);
    onUpdateArea(selectedAreaId, { ...selectedState, [side]: updated });
  }

  return (
    <div className="space-y-4">
      {/* Painel do Bot Autônomo */}
      <section className="dune-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-400">
            <Cpu className="h-5 w-5" />
            <h2 className="text-sm font-semibold dune-title">
              Bot Autônomo · Mapa Real (101 Áreas)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-lg border border-stone-700 bg-stone-950 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setColorMode('TERRAIN')}
                className={`rounded-md px-2 py-1 transition ${
                  colorMode === 'TERRAIN'
                    ? 'bg-amber-600 text-stone-950'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                Terreno
              </button>
              <button
                type="button"
                onClick={() => setColorMode('SECTOR')}
                className={`rounded-md px-2 py-1 transition ${
                  colorMode === 'SECTOR'
                    ? 'bg-amber-600 text-stone-950'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                Setores
              </button>
            </div>
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.max(100, z - 35))}
              className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-950 flex items-center justify-center text-stone-300"
              title="Reduzir zoom"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="text-[11px] font-semibold text-stone-400 w-10 text-center">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.min(205, z + 35))}
              className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-950 flex items-center justify-center text-stone-300"
              title="Aumentar zoom"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            {onOpenVisionScanner && (
              <button
                type="button"
                onClick={onOpenVisionScanner}
                className="ml-1 inline-flex items-center gap-1 rounded-lg border border-amber-700/70 bg-amber-950/60 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-900/60"
                title="Escanear tabuleiro físico com a câmera (V2)"
              >
                <Camera className="h-3.5 w-3.5" />
                Escanear
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onPreviewDecisionChange(null);
                onResetBoard();
              }}
              className="ml-1 inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-[11px] font-semibold text-stone-300 hover:bg-stone-800"
              title="Restaurar peças para Setup inicial"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Setup
            </button>
          </div>
        </div>

        <p className="text-xs text-stone-400">
          Toque em uma ação abaixo para o Bot calcular automaticamente a jogada ótima
          com base no tabuleiro atual, [HS], [TS] e Air Zones. Toque nas Air Zones (AZ)
          para alternar Carryall (C) / Ornithopter (O).
        </p>

        {/* Seletor de Cérebro do Bot (Mahdi Oficial + 4 Cérebros Humanos) */}
        <div className="rounded-xl border border-stone-800 bg-stone-950/75 p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Brain className="h-3.5 w-3.5 text-amber-400" />
              Cérebro do Bot: {activeBrain.namePt}
            </span>
            {session.brainPlan && (
              <span className="rounded-md border border-purple-700/60 bg-purple-950/60 px-2 py-0.5 text-[10px] font-semibold text-purple-200">
                Plano Ativo:{' '}
                {session.brainPlan.kind === 'DEFEND_SETTLEMENT'
                  ? 'Defender'
                  : 'Pressionar'}{' '}
                {areaById[session.brainPlan.targetAreaId]?.name ??
                  session.brainPlan.targetAreaId}{' '}
                (R{session.brainPlan.createdAtRound})
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {brainProfiles.map((profile) => {
              const selected = session.config.botBrain === profile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => {
                    onPreviewDecisionChange(null);
                    onSetBotBrain(profile.id);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    selected
                      ? 'border-amber-400 bg-amber-600 text-stone-950'
                      : 'border-stone-800 bg-stone-900 text-stone-300 hover:border-amber-700/60'
                  }`}
                  title={profile.descriptionPt}
                >
                  {profile.namePt}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-stone-400">
            <strong className="text-stone-200">{activeBrain.taglinePt}:</strong>{' '}
            {activeBrain.descriptionPt}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          <button
            type="button"
            onClick={() => {
              onCoriolisModeChange(false);
              onPreviewDecisionChange(controller.planAutonomousHarvesters(session));
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-800/60 bg-stone-950 px-2.5 py-2 text-xs font-semibold text-amber-200 hover:border-amber-500"
          >
            <HarvesterIcon className="h-4 w-4 text-amber-400" />
            1a Harvesters
          </button>

          <button
            type="button"
            onClick={() => {
              onCoriolisModeChange(false);
              onPreviewDecisionChange(controller.planAutonomousAirVehicles(session));
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-800/60 bg-stone-950 px-2.5 py-2 text-xs font-semibold text-amber-200 hover:border-amber-500"
          >
            <OrnithopterIcon className="h-4 w-4 text-sky-400" />
            1b Veículos Ar
          </button>

          <button
            type="button"
            onClick={() => {
              onCoriolisModeChange(false);
              runAutonomousDie('LEADERSHIP');
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-900/60 bg-stone-950 px-2.5 py-2 text-xs font-semibold text-red-200 hover:border-red-500"
          >
            <ActionDieFaceIcon face="LEADERSHIP" className="h-4 w-4 text-amber-400" />
            Leadership
          </button>

          <button
            type="button"
            onClick={() => {
              onCoriolisModeChange(false);
              runAutonomousDie('STRATEGY');
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-900/60 bg-stone-950 px-2.5 py-2 text-xs font-semibold text-red-200 hover:border-red-500"
          >
            <ActionDieFaceIcon face="STRATEGY" className="h-4 w-4 text-amber-400" />
            Strategy
          </button>

          <button
            type="button"
            onClick={() => {
              onCoriolisModeChange(false);
              runAutonomousDie('DEPLOYMENT');
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-800/60 bg-stone-950 px-2.5 py-2 text-xs font-semibold text-amber-200 hover:border-amber-500"
          >
            <ActionDieFaceIcon face="DEPLOYMENT" className="h-4 w-4 text-amber-400" />
            Deployment
          </button>

          <button
            type="button"
            onClick={() => {
              onCoriolisModeChange(false);
              runAutonomousDie('HOUSE');
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-800/60 bg-stone-950 px-2.5 py-2 text-xs font-semibold text-amber-200 hover:border-amber-500"
          >
            <ActionDieFaceIcon face="HOUSE" className="h-4 w-4 text-amber-400" />
            House
          </button>

          <button
            type="button"
            onClick={handleToggleCoriolisMode}
            className={`min-h-[44px] col-span-2 sm:col-span-2 lg:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
              coriolisMode
                ? 'border-orange-400 bg-orange-500 text-stone-950'
                : 'border-orange-700/70 bg-orange-950/50 text-orange-200 hover:border-orange-400'
            }`}
            title="Selecionar áreas no mapa e aplicar dano de Tempestade de Coriolis automaticamente"
          >
            <Wind className="h-4 w-4" />
            Coriolis ({coriolisVulnerableAreas.length})
          </button>
        </div>

        {/* Painel Interativo da Tempestade de Coriolis */}
        {coriolisMode && (
          <CoriolisStormPanel
            controller={controller}
            session={session}
            selectedAreaId={selectedAreaId}
            resolvedAreaIds={coriolisResolvedAreaIds}
            onSelectArea={setSelectedAreaId}
            onApplyCoriolis={handleApplyCoriolisAndTrack}
            onInjureNamedLeader={onInjureNamedLeader}
            onResetResolved={() => setCoriolisResolvedAreaIds([])}
            onClose={() => onCoriolisModeChange(false)}
          />
        )}

        {/* Cartão de Preview da Decisão Autônoma */}
        {previewDecision && (
          <div className="rounded-xl border border-amber-500/60 bg-gradient-to-br from-amber-950/60 to-stone-950 p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-amber-200">
                  {previewDecision.title}
                </p>
                <p className="text-xs text-stone-200 mt-0.5">
                  {previewDecision.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onPreviewDecisionChange(null)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
                title="Fechar preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="space-y-1 text-xs text-stone-300 bg-stone-950/70 rounded-lg p-2.5 border border-stone-800">
              {previewDecision.reasons.map((r, i) => (
                <li key={`${r}-${i}`}>• {r}</li>
              ))}
            </ul>

            {previewDecision.kind !== 'NO_ACTION' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onApplyBotDecision(previewDecision);
                    onPreviewDecisionChange(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
                >
                  <Check className="h-4 w-4" />
                  Aplicar jogada do Bot no Mapa
                </button>
                {(previewDecision.kind === 'ATTACK_SIETCH' ||
                  previewDecision.kind === 'ATTACK_LEGION') && (
                  <button
                    type="button"
                    onClick={() => onStartCombatFromDecision(previewDecision)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-700/70 bg-red-950/70 px-3.5 py-2 text-xs font-semibold text-red-100 hover:bg-red-900/70"
                  >
                    <Swords className="h-4 w-4" />
                    Resolver Combate na Calculadora (E)
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Barra Rápida de Family Atomics no Mapa (quando Prescience 8+ ou já detonada) */}
      {(canDetonateAtomics || detonatedAtomicsSpec) && (
        <section
          data-testid="map-family-atomics-bar"
          className="rounded-2xl border border-orange-600/60 bg-gradient-to-r from-orange-950/50 via-stone-950/90 to-red-950/40 p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-orange-300">
              <Radiation className="h-4 w-4 text-orange-400 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-orange-100">
                  {detonatedAtomicsSpec
                    ? `Family Atomics Detonadas: ${detonatedAtomicsSpec.nameEn}`
                    : 'Family Atomics Prontas para Detonar no Mapa! (Prescience 8+)'}
                </p>
                <p className="text-[11px] text-stone-300">
                  {detonatedAtomicsSpec
                    ? detonatedAtomicsSpec.summaryPt
                    : 'Escolha Splintered Rock, Hole in the Rock ou Rimwall West para converter em Deserto e expor Platôs.'}
                </p>
              </div>
            </div>
            {canDetonateAtomics && (
              <button
                type="button"
                onClick={() => setAtomicsDrawerOpen((open) => !open)}
                className="rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-orange-500"
              >
                {atomicsDrawerOpen ? 'Fechar Opções' : 'Escolher Alvo Atomics'}
              </button>
            )}
          </div>

          {canDetonateAtomics && atomicsDrawerOpen && (
            <div className="space-y-2 pt-1 border-t border-orange-900/50">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {atomicsOptions.map((opt) => {
                  const selected = atomicsTarget === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setAtomicsTarget(opt.id);
                        setAtomicsDisplaceId('');
                        setSelectedAreaId(opt.id);
                      }}
                      className={`rounded-xl border p-2 text-left text-xs transition ${
                        selected
                          ? 'border-amber-400 bg-amber-950/60 text-amber-50'
                          : 'border-stone-800 bg-stone-900/80 text-stone-300'
                      }`}
                    >
                      <p className="font-bold text-amber-200">{opt.nameEn}</p>
                      <p className="text-[10px] text-stone-300">
                        Expõe: {opt.exposedPlateauNamesPt.join(' + ')}
                        {opt.breachedBorders.length > 0
                          ? ' · Abre Shield Wall (S1-4/S1-5)'
                          : ''}
                      </p>
                    </button>
                  );
                })}
              </div>
              {(() => {
                const disp = controller.inspectFamilyAtomicsDisplacement(
                  session,
                  atomicsTarget,
                );
                const chosenDisp = disp.freeNeighborIds.includes(atomicsDisplaceId)
                  ? atomicsDisplaceId
                  : (disp.freeNeighborIds[0] ?? '');
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {disp.occupantFaction ? (
                      disp.willBeDestroyedIfDetonated ? (
                        <span className="text-[11px] font-semibold text-red-300">
                          Legião na área será destruída (sem área livre adjacente).
                        </span>
                      ) : (
                        <label className="flex items-center gap-1.5 text-[11px] text-amber-200">
                          <span>Deslocar legião para:</span>
                          <select
                            value={chosenDisp}
                            onChange={(e) => setAtomicsDisplaceId(e.target.value)}
                            className="rounded-md border border-stone-700 bg-stone-900 px-2 py-1 text-xs text-amber-100"
                          >
                            {disp.freeNeighborIds.map((id) => (
                              <option key={id} value={id}>
                                {areaById[id]?.name ?? id}
                              </option>
                            ))}
                          </select>
                        </label>
                      )
                    ) : (
                      <span className="text-[11px] text-stone-400">
                        Nenhuma legião ocupando {areaById[atomicsTarget]?.name ?? atomicsTarget}.
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onDetonateFamilyAtomics(
                          atomicsTarget,
                          chosenDisp || undefined,
                        );
                        setAtomicsDrawerOpen(false);
                        setSelectedAreaId(atomicsTarget);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-orange-500"
                    >
                      <Radiation className="h-3.5 w-3.5" />
                      Confirmar Detonação no Mapa
                    </button>
                  </div>
                );
              })()}
            </div>
          )}
        </section>
      )}

      {/* Mapa Interativo SVG (101 Áreas Reais com Polígonos e Texturas) */}
      <ArrakisSvgMap
        areas={areas}
        airZones={airZones}
        impassableBorders={impassableBorders}
        board={previewDecision ? previewDecision.proposedBoardState : session.board}
        destroyedSietches={session.destroyedSietches}
        targetSietchId={session.targetSietchCard?.targetSietch ?? null}
        selectedAreaId={selectedAreaId}
        previewDecision={previewDecision}
        coriolisMode={coriolisMode}
        coriolisVulnerableAreaIds={coriolisVulnerableAreaIds}
        coriolisResolvedAreaIds={coriolisResolvedAreaIds}
        smugglerBaseAreaId={
          session.config.expansions.smugglers
            ? session.smugglers.smugglerBaseAreaId
            : null
        }
        zoomPercent={zoomPercent}
        colorMode={colorMode}
        onSelectArea={setSelectedAreaId}
        onCycleAirZone={handleCycleAirZone}
      />

      {/* Legenda compacta */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-400 px-1">
        <span className="inline-flex items-center gap-1">
          <span className="h-3 w-3 rounded-full bg-[#96652b]" /> Deep Desert
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-3 w-3 rounded-full bg-[#bb8e4e]" /> Desert
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-3 w-3 rounded-full bg-[#cab57a]" /> Minor Erg
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-3 w-3 rounded-full bg-[#564738]" /> Mountain
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-3 w-3 rounded-full bg-[#92582b]" /> Plateau
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-4 rounded-full bg-red-600 border border-stone-200" /> Muro Intransponível
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400 border border-stone-900" /> Testing Station
        </span>
        <span className="text-amber-300 font-semibold">
          H# = CP Harkonnen · A# = CP Atreides · C = Carryall · O = Ornithopter
        </span>
        {coriolisMode && (
          <span className="inline-flex items-center gap-1 text-orange-300 font-semibold">
            <span className="h-3 w-3 rounded-sm border border-dashed border-orange-400 bg-orange-500/40" />{' '}
            Exposta a Coriolis (clique no mapa para selecionar)
          </span>
        )}
      </div>

      {/* Inspetor / Editor da Área Selecionada */}
      {selectedSpec && selectedState && (
        <section className="dune-card rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-amber-100">
                {selectedSpec.name}
              </h3>
              <p className="text-[11px] text-stone-400">
                Setor: {selectedSpec.isAllCentral ? 'ALL CENTRAL' : selectedSpec.sector}{' '}
                · Terreno:{' '}
                {session.board.familyAtomicsTarget === selectedSpec.id
                  ? 'DESERT (Family Atomics)'
                  : selectedSpec.terrain}
                {selectedSpec.settlement
                  ? ` · Settlement Rank ${selectedSpec.settlement.rank}`
                  : ''}
                {selectedSpec.sietchId ? ` · Sietch (${selectedSpec.sietchId})` : ''}
                {selectedSpec.hasTestingStation ? ' · Ecological Testing Station' : ''}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateArea(selectedSpec.id, {
                    ...selectedState,
                    hasHarvester: !selectedState.hasHarvester,
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                  selectedState.hasHarvester
                    ? 'border-amber-500 bg-amber-600/20 text-amber-200'
                    : 'border-stone-700 bg-stone-950 text-stone-400'
                }`}
              >
                <MiniThumb src={VEHICLE_MINI_ASSETS.harvester} alt="Harvester" size="xs" className="h-5 w-5" />
                Harvester: {selectedState.hasHarvester ? 'Sim' : 'Não'}
              </button>
              {session.config.expansions.smugglers &&
                session.config.appControls.expansionMapPieces &&
                session.smugglers.status === 'NEUTRAL' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateArea(selectedSpec.id, {
                        ...selectedState,
                        hasSmugglerHarvester: !selectedState.hasSmugglerHarvester,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                      selectedState.hasSmugglerHarvester
                        ? 'border-amber-400 bg-amber-900/50 text-amber-100'
                        : 'border-stone-700 bg-stone-950 text-stone-400'
                    }`}
                  >
                    <MiniThumb
                      src={SMUGGLERS_MINI_ASSETS.smugglerHarvester}
                      alt="Smuggler Harvester"
                      size="xs"
                      className="h-5 w-5"
                    />
                    Smg Harvester: {selectedState.hasSmugglerHarvester ? 'Sim' : 'Não'}
                  </button>
                )}
              <button
                type="button"
                onClick={() =>
                  onUpdateArea(selectedSpec.id, {
                    ...selectedState,
                    hasWormsign: !selectedState.hasWormsign,
                  })
                }
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                  selectedState.hasWormsign
                    ? 'border-yellow-600 bg-yellow-950/60 text-yellow-200'
                    : 'border-stone-700 bg-stone-950 text-stone-400'
                }`}
              >
                Wormsign
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateArea(selectedSpec.id, {
                    ...selectedState,
                    hasSandworm: !selectedState.hasSandworm,
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                  selectedState.hasSandworm
                    ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                    : 'border-stone-700 bg-stone-950 text-stone-400'
                }`}
              >
                <MiniThumb src={VEHICLE_MINI_ASSETS.sandworm} alt="Sandworm" size="xs" className="h-5 w-5" />
                Sandworm
              </button>

              {selectedSpec.sietchId && (
                <div className="inline-flex items-center gap-1 rounded-lg border border-emerald-900 bg-stone-950 px-2 py-0.5 text-xs">
                  <span className="text-emerald-300">Rank:</span>
                  {([1, 2, 3] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() =>
                        onUpdateArea(selectedSpec.id, {
                          ...selectedState,
                          sietchRank: r,
                        })
                      }
                      className={`h-5 w-5 rounded text-[11px] font-bold ${
                        selectedState.sietchRank === r
                          ? 'bg-emerald-600 text-white'
                          : 'text-stone-400'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}

              {selectedSpec.settlement && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateArea(selectedSpec.id, {
                      ...selectedState,
                      settlementDestroyed: !selectedState.settlementDestroyed,
                    })
                  }
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                    selectedState.settlementDestroyed
                      ? 'border-red-600 bg-red-950/60 text-red-200'
                      : 'border-stone-700 bg-stone-950 text-stone-400'
                  }`}
                >
                  {selectedState.settlementDestroyed
                    ? 'Settlement Destruído'
                    : 'Settlement Ativo'}
                </button>
              )}
            </div>
          </div>

          {/* Ações Rápidas Atreides (Turno do Jogador) */}
          {(atreidesReach.adjacentMoveIds.length > 0 ||
            atreidesReach.sandridingMoveIds.length > 0 ||
            atreidesReach.attackableTargetIds.length > 0) && (
            <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/25 p-3 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
                Ações Rápidas Atreides a partir de {selectedSpec.name}
              </p>

              {(atreidesReach.adjacentMoveIds.length > 0 ||
                atreidesReach.sandridingMoveIds.length > 0) && (
                <div className="space-y-1.5">
                  <p className="text-[11px] text-stone-300 flex items-center gap-1">
                    <MoveRight className="h-3.5 w-3.5 text-emerald-400" />
                    Mover legião Atreides para:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {atreidesReach.adjacentMoveIds.map((destId) => (
                      <button
                        key={destId}
                        type="button"
                        onClick={() => {
                          onPreviewDecisionChange(null);
                          onMoveAtreides(selectedSpec.id, destId);
                          setSelectedAreaId(destId);
                        }}
                        className="rounded-lg border border-emerald-700/60 bg-stone-950 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/50"
                      >
                        {areaById[destId]?.name ?? destId}
                      </button>
                    ))}
                    {atreidesReach.sandridingMoveIds.map((destId) => (
                      <button
                        key={destId}
                        type="button"
                        onClick={() => {
                          onPreviewDecisionChange(null);
                          onMoveAtreides(selectedSpec.id, destId);
                          setSelectedAreaId(destId);
                        }}
                        className="rounded-lg border border-sky-600/70 bg-sky-950/50 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/60"
                        title="Alcançável via Sandriding (Wormsigns/Sandworms)"
                      >
                        ⚡ {areaById[destId]?.name ?? destId} (Sandriding)
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {atreidesReach.attackableTargetIds.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] text-stone-300 flex items-center gap-1">
                    <Swords className="h-3.5 w-3.5 text-red-400" />
                    Atacar Harkonnen (abre Calculadora E vinculada):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {atreidesReach.attackableTargetIds.map((targetId) => (
                      <button
                        key={targetId}
                        type="button"
                        onClick={() =>
                          onStartAtreidesCombat(selectedSpec.id, targetId)
                        }
                        className="rounded-lg border border-red-700/70 bg-red-950/60 px-2.5 py-1.5 text-xs font-semibold text-red-100 hover:bg-red-900/70"
                      >
                        Atacar {areaById[targetId]?.name ?? targetId}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Editor Legião Harkonnen */}
            <div className="dune-card-harkonnen rounded-xl p-3 space-y-1">
              <div className="flex items-center justify-between pb-1 border-b border-red-900/50">
                <span className="text-xs font-bold uppercase text-red-300">
                  Harkonnen (Bot)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateArea(selectedSpec.id, {
                      ...selectedState,
                      harkonnenLegion: null,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-red-300"
                >
                  <Trash2 className="h-3 w-3" />
                  Limpar
                </button>
              </div>
              <MiniStepper
                label="Regular Units"
                miniSrc={UNIT_MINI_ASSETS.harkonnenRegular}
                value={selectedState.harkonnenLegion?.regularUnits ?? 0}
                onChange={(v) => updateLegionField('harkonnenLegion', 'regularUnits', v)}
              />
              <MiniStepper
                label="Elite Units"
                miniSrc={UNIT_MINI_ASSETS.harkonnenElite}
                value={selectedState.harkonnenLegion?.eliteUnits ?? 0}
                onChange={(v) => updateLegionField('harkonnenLegion', 'eliteUnits', v)}
              />
              <MiniStepper
                label="Sardaukar Units"
                miniSrc={UNIT_MINI_ASSETS.harkonnenSardaukar}
                value={selectedState.harkonnenLegion?.specialEliteUnits ?? 0}
                onChange={(v) =>
                  updateLegionField('harkonnenLegion', 'specialEliteUnits', v)
                }
              />
              <MiniStepper
                label="Bashar Leaders"
                miniSrc={UNIT_MINI_ASSETS.harkonnenBashar}
                value={selectedState.harkonnenLegion?.genericLeaders ?? 0}
                onChange={(v) => updateLegionField('harkonnenLegion', 'genericLeaders', v)}
              />
              <MiniStepper
                label="Named Leaders"
                miniSrc={UNIT_MINI_ASSETS.harkonnenNamed}
                value={selectedState.harkonnenLegion?.namedLeaders ?? 0}
                onChange={(v) => updateLegionField('harkonnenLegion', 'namedLeaders', v)}
              />
              <MiniStepper
                label="Deployment Tokens (2 CP)"
                value={selectedState.harkonnenLegion?.deploymentTokens ?? 0}
                onChange={(v) =>
                  updateLegionField('harkonnenLegion', 'deploymentTokens', v)
                }
              />
            </div>

            {/* Editor Legião Atreides */}
            <div className="dune-card-atreides rounded-xl p-3 space-y-1">
              <div className="flex items-center justify-between pb-1 border-b border-emerald-900/50">
                <span className="text-xs font-bold uppercase text-emerald-300">
                  Atreides (Você)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateArea(selectedSpec.id, {
                      ...selectedState,
                      atreidesLegion: null,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-emerald-300"
                >
                  <Trash2 className="h-3 w-3" />
                  Limpar
                </button>
              </div>
              <MiniStepper
                label="Regular Units"
                miniSrc={UNIT_MINI_ASSETS.atreidesRegular}
                value={selectedState.atreidesLegion?.regularUnits ?? 0}
                onChange={(v) => updateLegionField('atreidesLegion', 'regularUnits', v)}
              />
              <MiniStepper
                label="Elite Units"
                miniSrc={UNIT_MINI_ASSETS.atreidesElite}
                value={selectedState.atreidesLegion?.eliteUnits ?? 0}
                onChange={(v) => updateLegionField('atreidesLegion', 'eliteUnits', v)}
              />
              <MiniStepper
                label="Fedaykin Units"
                miniSrc={UNIT_MINI_ASSETS.atreidesFedaykin}
                value={selectedState.atreidesLegion?.specialEliteUnits ?? 0}
                onChange={(v) =>
                  updateLegionField('atreidesLegion', 'specialEliteUnits', v)
                }
              />
              <MiniStepper
                label="Naib Leaders"
                miniSrc={UNIT_MINI_ASSETS.atreidesNaib}
                value={selectedState.atreidesLegion?.genericLeaders ?? 0}
                onChange={(v) => updateLegionField('atreidesLegion', 'genericLeaders', v)}
              />
              <MiniStepper
                label="Named Leaders"
                miniSrc={UNIT_MINI_ASSETS.atreidesNamed}
                value={selectedState.atreidesLegion?.namedLeaders ?? 0}
                onChange={(v) => updateLegionField('atreidesLegion', 'namedLeaders', v)}
              />
              <MiniStepper
                label="Deployment Tokens (2 CP)"
                value={selectedState.atreidesLegion?.deploymentTokens ?? 0}
                onChange={(v) =>
                  updateLegionField('atreidesLegion', 'deploymentTokens', v)
                }
              />
            </div>
          </div>

          {session.config.expansions.desertWar &&
            session.config.appControls.expansionMapPieces && (
              <div className="rounded-xl border border-orange-800/60 bg-orange-950/20 p-3 space-y-1.5">
                <p className="text-xs font-bold uppercase text-orange-300">
                  The Desert War · Desert Troopers em {selectedSpec.name}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <MiniStepper
                    label="Suspensor Troopers"
                    miniSrc={DESERT_WAR_MINI_ASSETS.suspensorTrooper}
                    value={selectedState.suspensorTroopers ?? 0}
                    onChange={(v) =>
                      onUpdateArea(selectedSpec.id, {
                        ...selectedState,
                        suspensorTroopers: Math.min(6, v),
                      })
                    }
                  />
                  <MiniStepper
                    label="Rocket Launchers"
                    miniSrc={DESERT_WAR_MINI_ASSETS.fremenRocketLauncher}
                    value={selectedState.rocketLaunchers ?? 0}
                    onChange={(v) =>
                      onUpdateArea(selectedSpec.id, {
                        ...selectedState,
                        rocketLaunchers: Math.min(6, v),
                      })
                    }
                  />
                  <MiniStepper
                    label="Fremen Sandriders"
                    miniSrc={DESERT_WAR_MINI_ASSETS.fremenSandrider}
                    value={selectedState.sandriders ?? 0}
                    onChange={(v) =>
                      onUpdateArea(selectedSpec.id, {
                        ...selectedState,
                        sandriders: Math.min(2, v),
                      })
                    }
                  />
                </div>
              </div>
            )}
        </section>
      )}
    </div>
  );
}
