import { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Crosshair,
  Dices,
  Flame,
  Plus,
  Tent,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type {
  AirZoneId,
  FremenCampSymbol,
  MapSectorId,
} from '../../../models/board';
import type { GameSession } from '../../../models/game';
import { DESERT_WAR_MINI_ASSETS, MiniThumb } from './DuneAssets';

interface DesertWarPanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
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
}

const CAMP_LABELS: Record<FremenCampSymbol, string> = {
  KH: 'Kwisatz Haderach (KH)',
  SD: 'Sand Dwellers (SD)',
  JH: 'Jihad (JH)',
};

export function DesertWarPanel({
  controller,
  session,
  onPlaceFremenCamp,
  onDeployRockets,
  onApplyRocketAttack,
  onSpendBotDesertWarToken,
  onToggleSandridersCard,
}: DesertWarPanelProps) {
  const availableSymbols = controller.listAvailableFremenCampSymbols(session);
  const eligibleAreas = controller.listEligibleFremenCampAreas(session);

  const [selectedSymbol, setSelectedSymbol] = useState<FremenCampSymbol>(
    availableSymbols[0] ?? 'KH',
  );
  const [selectedCampAreaId, setSelectedCampAreaId] = useState<string>(
    eligibleAreas[0]?.areaId ?? '',
  );
  const [rocketRoll, setRocketRoll] = useState<{
    readonly sector: MapSectorId;
    readonly breakdownPt: string;
    readonly maxVehiclesDestroyed: number;
  } | null>(null);
  const [sacrificeCamp, setSacrificeCamp] = useState<boolean>(true);

  if (
    !session.config.expansions.desertWar ||
    !session.config.appControls.auxiliaryBoards
  ) {
    return null;
  }

  const remainingTokens = controller.getRemainingDesertWarTokens(session);
  const counts = controller.countDesertTroopers(session);
  const botSuggestion = controller.suggestBotDesertWarAction(session);
  const areas = controller.getMapAreas();
  const airZones = controller.getMapAirZones();

  const effectiveSymbol: FremenCampSymbol = availableSymbols.includes(
    selectedSymbol,
  )
    ? selectedSymbol
    : (availableSymbols[0] ?? 'KH');
  const effectiveAreaId: string = eligibleAreas.some(
    (a) => a.areaId === selectedCampAreaId,
  )
    ? selectedCampAreaId
    : (eligibleAreas[0]?.areaId ?? '');

  // Fremen Camps ativos no tabuleiro
  const activeCamps = areas
    .map((area) => {
      const st = session.board.areas[area.id];
      if (!st?.fremenCampSymbol) return null;
      return {
        areaId: area.id,
        areaName: area.name,
        sector: area.sector,
        symbol: st.fremenCampSymbol,
        rockets: st.rocketLaunchers ?? 0,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  // Setores com Rocket Launchers prontos para Ataque Especial
  const sectorsWithRockets = Array.from(
    new Set(
      areas
        .filter((a) => (session.board.areas[a.id]?.rocketLaunchers ?? 0) > 0)
        .map((a) => a.sector),
    ),
  );

  function handleRollRockets(sector: MapSectorId) {
    const count = areas
      .filter((a) => a.sector === sector)
      .reduce(
        (sum, a) => sum + (session.board.areas[a.id]?.rocketLaunchers ?? 0),
        0,
      );
    if (count <= 0) return;
    const roll = controller.rollRocketLauncherAttack(sector, count);
    setRocketRoll({
      sector,
      breakdownPt: roll.breakdownPt,
      maxVehiclesDestroyed: roll.maxVehiclesDestroyed,
    });
  }

  function handleQuickApplyRocketHits(sector: MapSectorId, maxHits: number) {
    // Seleciona automaticamente Harvesters no setor e depois Veículos aéreos conectados até maxHits
    const harvIds = areas
      .filter(
        (a) =>
          a.sector === sector && session.board.areas[a.id]?.hasHarvester,
      )
      .slice(0, maxHits)
      .map((a) => a.id);

    const remaining = Math.max(0, maxHits - harvIds.length);
    const airIds = airZones
      .filter((az) => {
        if (!az.connectedSectors.includes(sector)) return false;
        const v = session.board.airZones[az.id];
        return (
          v === 'CARRYALL' ||
          v === 'ORNITHOPTER' ||
          v === 'ESCORT_ORNITHOPTER'
        );
      })
      .slice(0, remaining)
      .map((az) => az.id);

    const campInSector = activeCamps.find((c) => c.sector === sector);
    onApplyRocketAttack(
      sector,
      harvIds,
      airIds,
      sacrificeCamp && harvIds.length > 0 ? campInSector?.areaId : undefined,
    );
    setRocketRoll(null);
  }

  return (
    <section
      data-testid="desert-war-panel"
      className="dune-card rounded-2xl p-4 space-y-3 border-orange-700/60"
    >
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MiniThumb
            src={DESERT_WAR_MINI_ASSETS.fremenRocketLauncher}
            alt="Rocket Launcher"
            size="sm"
            className="rounded-lg border border-orange-700/60 bg-stone-950"
          />
          <div>
            <h2 className="text-sm font-bold dune-title text-orange-200">
              The Desert War · Guerra no Deserto
            </h2>
            <p className="text-[11px] text-stone-400">
              Escort Orni, Suspensor Troopers &amp; Desert War Tokens vs Fremen
              Camps, Rocket Launchers &amp; Sandriders.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
          <span className="rounded-md border border-red-800/70 bg-red-950/60 px-2 py-0.5 text-red-200">
            Tokens Bot: {remainingTokens}/{session.desertWar.harkonnenTokensTotal}
          </span>
          <span className="rounded-md border border-emerald-800/70 bg-emerald-950/60 px-2 py-0.5 text-emerald-200">
            Camps: {counts.fremenCamps} · Rockets: {counts.rockets}/6 · Sandriders:{' '}
            {counts.sandriders}/2
          </span>
        </div>
      </div>

      {/* Bloco 1: Harkonnen Desert War Tokens + Sugestão Automática do Bot */}
      <div className="rounded-xl border border-red-900/60 bg-red-950/20 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MiniThumb
              src={DESERT_WAR_MINI_ASSETS.suspensorTrooper}
              alt="Suspensor Trooper"
              size="xs"
              className="rounded border border-red-800/60 bg-stone-950"
            />
            <div>
              <p className="text-xs font-bold text-red-100 flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-amber-400" />
                Harkonnen · Desert War Tokens ({remainingTokens} rest.) ·{' '}
                {counts.suspensors}/6 Suspensors no mapa
              </p>
              <p className="text-[11px] text-stone-300 mt-0.5">
                <strong>Sugestão Bot:</strong> {botSuggestion.titlePt}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={remainingTokens <= 0}
            onClick={() => onSpendBotDesertWarToken(true)}
            className="min-h-[36px] rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-40"
          >
            Gastar 1 Desert War Token
          </button>
        </div>
        {botSuggestion.detailPt && (
          <p className="text-[11px] text-stone-400 leading-snug">
            {botSuggestion.detailPt}
          </p>
        )}
      </div>

      {/* Bloco 2: Atreides — Fremen Camps, Rocket Launchers & Sandriders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Fremen Camps & Deploy Rocket Launchers */}
        <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/20 p-3 space-y-2.5">
          <p className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
            <Tent className="h-4 w-4 text-emerald-400" />
            Atreides · Fremen Camps (Início da Fase 2)
          </p>

          {availableSymbols.length > 0 && eligibleAreas.length > 0 ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1">
                {availableSymbols.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setSelectedSymbol(sym)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-bold ${
                      effectiveSymbol === sym
                        ? 'border-emerald-400 bg-emerald-600 text-stone-950'
                        : 'border-stone-700 bg-stone-900 text-stone-300'
                    }`}
                  >
                    {CAMP_LABELS[sym]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <select
                  aria-label="Selecionar área para Fremen Camp"
                  value={effectiveAreaId}
                  onChange={(e) => setSelectedCampAreaId(e.target.value)}
                  className="flex-1 min-w-[150px] rounded-lg border border-stone-700 bg-stone-900 px-2 py-1.5 text-xs text-amber-100"
                >
                  {eligibleAreas.map((a) => (
                    <option key={a.areaId} value={a.areaId}>
                      {a.areaName} ({a.sector.replace(/_/g, ' ')})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    onPlaceFremenCamp(effectiveAreaId, effectiveSymbol)
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-stone-950 hover:bg-emerald-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Posicionar Camp
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-stone-400">
              Todos os Fremen Camps disponíveis já estão no mapa (ou foram
              sacrificados).
            </p>
          )}

          {activeCamps.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-emerald-900/50">
              {activeCamps.map((camp) => (
                <div
                  key={camp.areaId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-800 bg-stone-950/75 px-2.5 py-1.5 text-xs"
                >
                  <span className="text-emerald-100 font-semibold">
                    Camp {camp.symbol}: {camp.areaName} ({camp.rockets} Rocket)
                  </span>
                  <button
                    type="button"
                    disabled={counts.rockets >= 6}
                    onClick={() => onDeployRockets(camp.areaId, 3)}
                    className="rounded-md border border-emerald-600/70 bg-emerald-950/60 px-2 py-0.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-900/60 disabled:opacity-40"
                  >
                    +3 Rocket Launchers
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ataque Especial Rocket Launchers + Sandriders Leader Card */}
        <div className="rounded-xl border border-amber-900/60 bg-stone-950/75 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
              <Crosshair className="h-4 w-4 text-orange-400" />
              Ataque de Rocket Launchers
            </p>
            <label className="inline-flex items-center gap-1 text-[10px] text-emerald-300 cursor-pointer">
              <input
                type="checkbox"
                checked={sacrificeCamp}
                onChange={(e) => setSacrificeCamp(e.target.checked)}
                className="accent-emerald-500"
              />
              Sacrificar Camp (+1 Prescience)
            </label>
          </div>

          {sectorsWithRockets.length === 0 ? (
            <p className="text-[11px] text-stone-400">
              Posicione Rocket Launchers em um Fremen Camp para liberar o Ataque
              Especial contra Veículos Harkonnen (1 dado por Rocket; Espada/Especial
              destrói veículo).
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {sectorsWithRockets.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleRollRockets(sec)}
                  className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1.5 text-xs font-bold text-stone-950 hover:bg-orange-500"
                >
                  <Dices className="h-3.5 w-3.5" />
                  Rolar Ataque ({sec.replace(/_/g, ' ')})
                </button>
              ))}
            </div>
          )}

          {rocketRoll && (
            <div
              data-testid="rocket-attack-result"
              className="rounded-lg border border-orange-600/70 bg-orange-950/40 p-2.5 space-y-2"
            >
              <p className="text-[11px] font-semibold text-orange-100">
                {rocketRoll.breakdownPt}
              </p>
              <button
                type="button"
                onClick={() =>
                  handleQuickApplyRocketHits(
                    rocketRoll.sector,
                    rocketRoll.maxVehiclesDestroyed,
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg bg-orange-500 px-3 py-1 text-[11px] font-bold text-stone-950 hover:bg-orange-400"
              >
                <Flame className="h-3.5 w-3.5" />
                Aplicar Ataque no Mapa
              </button>
            </div>
          )}

          {/* Carta de Líder Sandriders (Caixa Desert Power) */}
          <div className="pt-2 border-t border-stone-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MiniThumb
                src={DESERT_WAR_MINI_ASSETS.fremenSandrider}
                alt="Fremen Sandrider"
                size="xs"
                className="rounded border border-emerald-800/60 bg-stone-950"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-emerald-200 truncate">
                  Sandriders Leader Card (Desert Power)
                </p>
                <p className="text-[10px] text-stone-400">
                  Sandworm com Sandrider ataca até 3 áreas com 5 dados!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleSandridersCard}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold shrink-0 ${
                session.desertWar.sandridersCardSpent
                  ? 'border-stone-700 bg-stone-900 text-stone-400'
                  : 'border-emerald-600 bg-emerald-950/70 text-emerald-200'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {session.desertWar.sandridersCardSpent ? 'Gasta' : 'Pronta'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
