import {
  ArrowRightLeft,
  Flame,
  MoveRight,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type { GameSession, OuterSectorId } from '../../../models/game';
import { MiniThumb, STRETCH_GOALS_MINI_ASSETS } from './DuneAssets';

interface StretchGoalsActivePanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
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
}

const OUTER_SECTORS: readonly {
  readonly id: OuterSectorId;
  readonly short: string;
  readonly label: string;
}[] = [
  { id: 'OUTER_NW', short: 'NO', label: 'Outer NW' },
  { id: 'OUTER_NE', short: 'NE', label: 'Outer NE' },
  { id: 'OUTER_SE', short: 'SE', label: 'Outer SE' },
  { id: 'OUTER_SW', short: 'SO', label: 'Outer SW' },
];

export function StretchGoalsActivePanel({
  controller,
  session,
  onSummonOldMan,
  onMoveOldMan,
  onExecuteOldManAttack,
  onDismissOldMan,
  onToggleDrYuehLoyalty,
  onToggleStretchGoalLeader,
}: StretchGoalsActivePanelProps) {
  if (!session.config.expansions.stretchGoals) return null;

  const { possibleFutures } = session.config;
  const activeLeaders = controller.getActivePossibleFuturesLeaders(session);
  const scenarios = controller.getPossibleFuturesScenarios();
  const primarySpec = scenarios.find(
    (s) => s.id === possibleFutures.primaryScenario,
  );
  const sandwormCount = controller.countSandwormsOnBoard(session);
  const canSummon = controller.canSummonOldMan(session);
  const { oldMan, iakinNefudInPlay, ladyFenringInPlay, drYuehLoyalty } =
    session.stretchGoals;

  // Harvesters atualmente presentes no setor do Old Man (para ataque 1-toque)
  const sectorHarvesters = oldMan.activeSector
    ? controller
        .getMapAreas()
        .filter(
          (area) =>
            area.sector === oldMan.activeSector &&
            session.board.areas[area.id]?.hasHarvester,
        )
    : [];

  const hasAnySubmodule =
    activeLeaders.length > 0 || possibleFutures.oldManOfTheDesert;

  if (!hasAnySubmodule) return null;

  return (
    <section
      data-testid="stretch-goals-active-panel"
      className="dune-card rounded-2xl p-4 space-y-3 border-amber-700/60"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-300">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-bold dune-title">
            Stretch Goals Ativos
            {primarySpec && primarySpec.id !== 'NONE'
              ? ` · PF ${primarySpec.numberLabel} (${primarySpec.nameEn})`
              : ''}
          </h2>
        </div>
        {primarySpec?.mohiamAtSupremacy8 && (
          <span className="rounded-md border border-red-800/60 bg-red-950/60 px-2 py-0.5 text-[10px] font-bold text-red-200">
            {possibleFutures.includeIrulan ? 'Irulan' : 'Mohiam'} entra no Supremacy 8
          </span>
        )}
      </div>

      {/* Líderes Alternativos de Possible Futures */}
      {activeLeaders.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {activeLeaders.map((leader) => {
            const isHarkonnen = leader.faction === 'HARKONNEN';
            return (
              <div
                key={leader.id}
                className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${
                  isHarkonnen
                    ? 'border-red-900/60 bg-red-950/25'
                    : 'border-emerald-900/60 bg-emerald-950/25'
                }`}
              >
                <MiniThumb
                  src={STRETCH_GOALS_MINI_ASSETS[leader.miniAssetKey]}
                  alt={leader.name}
                  size="md"
                  className="rounded-lg border border-stone-700/70 bg-stone-950/70"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p
                      className={`text-xs font-bold ${
                        isHarkonnen ? 'text-red-100' : 'text-emerald-100'
                      }`}
                    >
                      {leader.name}
                    </p>
                    <span className="rounded bg-stone-900 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      {leader.scenarioLabel}
                      {leader.actionBox ? ` · ${leader.actionBox}` : ''}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-stone-300">
                    <span className="inline-flex items-center gap-0.5 font-semibold text-amber-200">
                      <Swords className="h-3 w-3 text-red-400" />
                      {leader.combatStrip.hits} Hit
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-semibold text-sky-200">
                      <Shield className="h-3 w-3 text-sky-400" />
                      {leader.combatStrip.shields} Shield
                    </span>
                  </div>
                  <p className="text-[10px] text-stone-400 leading-snug">
                    {leader.specialActionPt}
                  </p>

                  {leader.id === 'iakin_nefud' && (
                    <button
                      type="button"
                      onClick={() => onToggleStretchGoalLeader('IAKIN_NEFUD')}
                      className={`mt-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        iakinNefudInPlay
                          ? 'border-red-500 bg-red-800/70 text-white'
                          : 'border-stone-700 bg-stone-900 text-stone-300'
                      }`}
                    >
                      {iakinNefudInPlay
                        ? 'Em Jogo (Guard Captain)'
                        : 'Marcar como Em Jogo'}
                    </button>
                  )}

                  {leader.id === 'lady_fenring' && (
                    <button
                      type="button"
                      onClick={() => onToggleStretchGoalLeader('LADY_FENRING')}
                      className={`mt-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        ladyFenringInPlay
                          ? 'border-red-500 bg-red-800/70 text-white'
                          : 'border-stone-700 bg-stone-900 text-stone-300'
                      }`}
                    >
                      {ladyFenringInPlay
                        ? 'Em Jogo (BG Ways)'
                        : 'Marcar como Em Jogo'}
                    </button>
                  )}

                  {leader.id === 'dr_yueh' && (
                    <button
                      type="button"
                      onClick={onToggleDrYuehLoyalty}
                      className={`mt-1 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        drYuehLoyalty === 'ATREIDES'
                          ? 'border-emerald-500 bg-emerald-950/70 text-emerald-200'
                          : 'border-red-500 bg-red-950/70 text-red-200'
                      }`}
                    >
                      <ArrowRightLeft className="h-3 w-3" />
                      Lealdade: {drYuehLoyalty}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Controlador Interativo: Old Man of the Desert */}
      {possibleFutures.oldManOfTheDesert && (
        <div
          data-testid="old-man-desert-panel"
          className="rounded-xl border border-amber-600/60 bg-stone-950/85 p-3 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MiniThumb
                src={STRETCH_GOALS_MINI_ASSETS.oldManOfTheDesert}
                alt="Old Man of the Desert"
                size="md"
                className="rounded-lg border border-amber-700/70 bg-stone-900"
              />
              <div>
                <p className="text-xs font-bold text-amber-200">
                  Old Man of the Desert (Shai-Hulud Colossal)
                </p>
                <p className="text-[11px] text-stone-400">
                  {oldMan.activeSector
                    ? `Ativo em ${OUTER_SECTORS.find((s) => s.id === oldMan.activeSector)?.label} · Sandriding livre em todo o Setor · ${oldMan.storedSandworms} Sandworm(s) guardado(s).`
                    : `Na reserva · ${sandwormCount} Sandworm(s) no mapa (precisa ≥1 para invocar via Desert Power).`}
                </p>
              </div>
            </div>
            {oldMan.activeSector && (
              <button
                type="button"
                onClick={onDismissOldMan}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-[10px] font-semibold text-stone-300 hover:text-amber-200"
                title="Remover Old Man manualmente (também ocorre automaticamente ao entrar na Fase 3)"
              >
                <X className="h-3 w-3" />
                Remover
              </button>
            )}
          </div>

          {!oldMan.activeSector ? (
            <div className="space-y-1.5">
              <p className="text-[11px] text-stone-300">
                Invocar via <strong>Desert Power</strong> (remove todos os
                Sandworms/Wormsigns do mapa e guarda os Sandworms como munição):
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {OUTER_SECTORS.map((sector) => (
                  <button
                    key={sector.id}
                    type="button"
                    disabled={!canSummon}
                    onClick={() => onSummonOldMan(sector.id)}
                    className="min-h-[36px] rounded-lg border border-amber-600/70 bg-amber-950/50 px-2 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-800/60 disabled:opacity-40"
                  >
                    Invocar em {sector.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-stone-300 inline-flex items-center gap-1">
                  <MoveRight className="h-3.5 w-3.5 text-amber-400" />
                  Mover Setor (-1 Sandworm):
                </span>
                {OUTER_SECTORS.filter((s) => s.id !== oldMan.activeSector).map(
                  (sector) => (
                    <button
                      key={sector.id}
                      type="button"
                      disabled={oldMan.storedSandworms <= 0}
                      onClick={() => onMoveOldMan(sector.id)}
                      className="rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:border-amber-500 disabled:opacity-40"
                    >
                      {sector.label}
                    </button>
                  ),
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={oldMan.storedSandworms <= 0}
                  onClick={() => onExecuteOldManAttack('WILD_MAKER_ATTACK')}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-700/70 bg-red-950/60 px-2.5 py-1.5 text-[11px] font-bold text-red-100 hover:bg-red-900/60 disabled:opacity-40"
                >
                  <Flame className="h-3.5 w-3.5 text-orange-400" />
                  Atacar Legião (6 dados Wild Maker · -1 Worm)
                </button>

                {sectorHarvesters.map((area) => (
                  <button
                    key={area.id}
                    type="button"
                    disabled={oldMan.storedSandworms <= 0}
                    onClick={() =>
                      onExecuteOldManAttack('DESTROY_HARVESTER', area.id)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-600/70 bg-amber-950/60 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 hover:bg-amber-900/60 disabled:opacity-40"
                  >
                    Destruir Harvester: {area.name} (-1 Worm)
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-stone-400">
                Regra oficial: o Old Man NUNCA é removido após atacar; ele sai
                automaticamente no início da Fase 3 (Desert Hazards), devolvendo os
                Sandworms guardados.
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
