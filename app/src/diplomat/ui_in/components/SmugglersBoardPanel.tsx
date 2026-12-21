import { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Dices,
  Handshake,
  Plus,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type { GameSession } from '../../../models/game';
import { MiniThumb, SMUGGLERS_MINI_ASSETS } from './DuneAssets';

interface SmugglersBoardPanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onPlayDroneOrnithopters: () => void;
  readonly onCaptureSmugglerHarvester: (areaId?: string) => void;
  readonly onAllySmugglers: (baseAreaId: string) => void;
  readonly onRollSmugglerDie: () => void;
  readonly onToggleSmugglerDieUsed: () => void;
  readonly onDeploySmugglersAtBase: () => void;
  readonly onDefeatSmugglers: () => void;
}

export function SmugglersBoardPanel({
  controller,
  session,
  onPlayDroneOrnithopters,
  onCaptureSmugglerHarvester,
  onAllySmugglers,
  onRollSmugglerDie,
  onToggleSmugglerDieUsed,
  onDeploySmugglersAtBase,
  onDefeatSmugglers,
}: SmugglersBoardPanelProps) {
  const [confirmDefeat, setConfirmDefeat] = useState(false);
  const eligibleBases = controller.listEligibleSmugglerBaseAreas(session);
  const [selectedBaseId, setSelectedBaseId] = useState<string>(
    eligibleBases[0]?.areaId ?? '',
  );

  if (
    !session.config.expansions.smugglers ||
    !session.config.appControls.auxiliaryBoards
  ) {
    return null;
  }

  const { smugglers } = session;
  const allianceReady = controller.isSmugglersAllianceReady(session);
  const effectiveBaseId = eligibleBases.some((b) => b.areaId === selectedBaseId)
    ? selectedBaseId
    : (eligibleBases[0]?.areaId ?? '');

  const harvestersOnMap = controller
    .getMapAreas()
    .filter((a) => session.board.areas[a.id]?.hasSmugglerHarvester);
  const baseAreaName = smugglers.smugglerBaseAreaId
    ? (controller
        .getMapAreas()
        .find((a) => a.id === smugglers.smugglerBaseAreaId)?.name ??
      smugglers.smugglerBaseAreaId)
    : null;
  const rolledSpec = smugglers.smugglerDieFace
    ? controller.getSmugglerDieSpec(smugglers.smugglerDieFace)
    : null;

  return (
    <section
      data-testid="smugglers-board-panel"
      className="dune-card rounded-2xl p-4 space-y-3 border-amber-600/60"
    >
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MiniThumb
            src={SMUGGLERS_MINI_ASSETS.stabanTuek}
            alt="Staban Tuek"
            size="sm"
            className="rounded-lg border border-amber-700/60 bg-stone-950"
          />
          <div>
            <h2 className="text-sm font-bold dune-title text-amber-200">
              The Smugglers · Smuggler Camp Board
            </h2>
            <p className="text-[11px] text-stone-400">
              {smugglers.status === 'NEUTRAL'
                ? 'Neutros: Harkonnen colhe +1 Spice por Smuggler Harvester até você selar a aliança.'
                : smugglers.status === 'ALLIED'
                  ? `Aliados aos Atreides · Base Rank 3 em ${baseAreaName ?? 'Arrakis'} · Staban Tuek + Gurney ativos.`
                  : 'Smugglers derrotados (Base destruída — fora da partida).'}
            </p>
          </div>
        </div>

        <span
          data-testid="smugglers-status-badge"
          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
            smugglers.status === 'NEUTRAL'
              ? 'border-amber-600/70 bg-amber-950/70 text-amber-200'
              : smugglers.status === 'ALLIED'
                ? 'border-emerald-500/80 bg-emerald-950/70 text-emerald-200'
                : 'border-stone-700 bg-stone-900 text-stone-400'
          }`}
        >
          {smugglers.status === 'NEUTRAL'
            ? 'NEUTROS'
            : smugglers.status === 'ALLIED'
              ? 'ALIADOS ATREIDES'
              : 'DERROTADOS'}
        </span>
      </div>

      {/* === FASE NEUTRA === */}
      {smugglers.status === 'NEUTRAL' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div
              className={`rounded-xl border p-2 ${
                allianceReady
                  ? 'border-emerald-400 bg-emerald-950/60'
                  : 'border-stone-800 bg-stone-950/80'
              }`}
            >
              <span className="text-[10px] font-bold uppercase text-stone-400">
                Staban Tuek
              </span>
              <p className="text-sm font-extrabold text-amber-200 mt-0.5">
                Passo {smugglers.stabanTuekStep}/7
              </p>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-2">
              <span className="text-[10px] font-bold uppercase text-stone-400">
                Smugglers no Board
              </span>
              <p className="text-sm font-extrabold text-amber-100 mt-0.5">
                {smugglers.smugglerRegularsOnBoard} unit(s)
              </p>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-2">
              <span className="text-[10px] font-bold uppercase text-stone-400">
                Smg Harvesters
              </span>
              <p className="text-sm font-extrabold text-amber-100 mt-0.5">
                {smugglers.availableSmugglerHarvesters}/3 disp.
              </p>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-2">
              <span className="text-[10px] font-bold uppercase text-stone-400">
                Smg Ornithopters
              </span>
              <p className="text-sm font-extrabold text-sky-200 mt-0.5">
                {smugglers.availableSmugglerOrnithopters}/3
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={smugglers.droneOrnithoptersPlayed >= 3}
              onClick={onPlayDroneOrnithopters}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-amber-700/70 bg-amber-950/50 px-3 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-900/60 disabled:opacity-40"
            >
              <MiniThumb
                src={SMUGGLERS_MINI_ASSETS.smugglerOrnithopter}
                alt="Smuggler Ornithopter"
                size="xs"
                className="h-5 w-5"
              />
              Jogar Drone Ornithopters (-1 Staban · +1 Orni)
            </button>

            {harvestersOnMap.length > 0 ? (
              harvestersOnMap.map((area) => (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => onCaptureSmugglerHarvester(area.id)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/70 bg-emerald-950/50 px-3 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-900/60"
                >
                  <MiniThumb
                    src={SMUGGLERS_MINI_ASSETS.smugglerHarvester}
                    alt="Smuggler Harvester"
                    size="xs"
                    className="h-5 w-5"
                  />
                  Capturar em {area.name} (-1 Staban)
                </button>
              ))
            ) : (
              <button
                type="button"
                disabled={smugglers.availableSmugglerHarvesters <= 0}
                onClick={() => onCaptureSmugglerHarvester()}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/70 bg-emerald-950/50 px-3 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-900/60 disabled:opacity-40"
              >
                <MiniThumb
                  src={SMUGGLERS_MINI_ASSETS.smugglerHarvester}
                  alt="Smuggler Harvester"
                  size="xs"
                  className="h-5 w-5"
                />
                Capturar Smuggler Harvester (-1 Staban)
              </button>
            )}
          </div>

          {/* Painel de Aliança com os Atreides */}
          <div
            className={`rounded-xl border p-3 space-y-2 ${
              allianceReady
                ? 'border-emerald-400 bg-emerald-950/45'
                : 'border-stone-800 bg-stone-950/75'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                <Handshake className="h-4 w-4 text-emerald-400" />
                {allianceReady
                  ? 'ALIANÇA PRONTA! Escolha o Deserto (4 setores inferiores) para a Smugglers Base:'
                  : `Aliança dispara quando qualquer Prescience atingir o passo ${smugglers.stabanTuekStep} (ou sele manualmente abaixo):`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Selecionar área da Smugglers Base"
                value={effectiveBaseId}
                onChange={(e) => setSelectedBaseId(e.target.value)}
                className="flex-1 min-w-[200px] rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-2 text-xs text-amber-100"
              >
                {eligibleBases.map((area) => (
                  <option key={area.areaId} value={area.areaId}>
                    {area.areaName} ({area.sector.replace(/_/g, ' ')})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!effectiveBaseId}
                onClick={() => onAllySmugglers(effectiveBaseId)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition disabled:opacity-40 ${
                  allianceReady
                    ? 'bg-emerald-500 text-stone-950 hover:bg-emerald-400'
                    : 'border border-emerald-700/70 bg-emerald-950/60 text-emerald-100 hover:bg-emerald-900/60'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Selar Aliança &amp; Instalar Base (Rank 3)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === FASE ALIADA AOS ATREIDES === */}
      {smugglers.status === 'ALLIED' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Smuggler Action Die */}
            <div className="rounded-xl border border-amber-700/60 bg-stone-950/85 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-200 inline-flex items-center gap-1.5">
                  <Dices className="h-4 w-4 text-amber-400" />
                  Smuggler Action Die
                </span>
                <button
                  type="button"
                  onClick={onRollSmugglerDie}
                  className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-stone-950 hover:bg-amber-500"
                >
                  Rolar Dado Smuggler
                </button>
              </div>

              {rolledSpec ? (
                <div className="rounded-lg border border-stone-800 bg-stone-900/80 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      data-testid="smuggler-die-face"
                      className="text-xs font-extrabold text-amber-300"
                    >
                      Face: {rolledSpec.labelPt}
                    </span>
                    <button
                      type="button"
                      onClick={onToggleSmugglerDieUsed}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        smugglers.smugglerDieUsed
                          ? 'border-emerald-600 bg-emerald-950/70 text-emerald-200'
                          : 'border-stone-700 bg-stone-950 text-stone-300'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {smugglers.smugglerDieUsed ? 'Usado' : 'Disponível'}
                    </button>
                  </div>
                  <p className="text-[11px] text-stone-200">
                    • {rolledSpec.primaryPt}
                  </p>
                  {rolledSpec.secondaryPt && (
                    <p className="text-[11px] text-stone-300">
                      • {rolledSpec.secondaryPt}
                    </p>
                  )}
                  {rolledSpec.notePt && (
                    <p className="text-[10px] text-amber-300/90">
                      {rolledSpec.notePt}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-stone-400">
                  Role junto com seus 4 Action Dice na Fase 2 (conta para Desert
                  Power, mas não ocupa slots do dashboard).
                </p>
              )}
            </div>

            {/* Base, Líderes & Veículos Smugglers */}
            <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/20 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <MiniThumb
                  src={SMUGGLERS_MINI_ASSETS.smugglersBase}
                  alt="Smugglers Base"
                  size="sm"
                  className="rounded-lg border border-amber-700/60 bg-stone-950"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-100 truncate">
                    Base (Rank 3): {baseAreaName ?? '—'}
                  </p>
                  <p className="text-[11px] text-stone-300">
                    <Compass className="inline h-3 w-3 text-sky-400 mr-1" />
                    {smugglers.availableSmugglerOrnithopters}/3 Smuggler
                    Ornithopter(s) · Fase 1b antes do Bot
                  </p>
                </div>
              </div>

              <p className="text-[10px] text-stone-300 leading-snug">
                <Swords className="inline h-3 w-3 text-amber-400 mr-1" />
                <strong>Staban Tuek</strong> (Desert Power · 1 Hit / 1 Shield): +1
                Smuggler na sua Legião e move/ataca · Wormsigns/Sandworms.
                Coriolis &amp; Wormsigns não afetam Smuggler Units!
              </p>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={onDeploySmugglersAtBase}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-600/70 bg-emerald-950/60 px-2.5 py-1 text-[11px] font-bold text-emerald-100 hover:bg-emerald-900/60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  +2 Smugglers na Base
                </button>

                {!confirmDefeat ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDefeat(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-900/70 bg-red-950/40 px-2.5 py-1 text-[11px] font-semibold text-red-200 hover:bg-red-900/50"
                  >
                    <Skull className="h-3.5 w-3.5" />
                    Base Destruída
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1 rounded-lg border border-red-600 bg-red-950 px-2 py-1 text-[10px]">
                    <span className="text-red-100 font-bold">Derrotar?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDefeat(false);
                        onDefeatSmugglers();
                      }}
                      className="rounded bg-red-600 px-1.5 py-0.5 font-bold text-white"
                    >
                      Sim
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDefeat(false)}
                      className="rounded bg-stone-800 px-1.5 py-0.5 text-stone-200"
                    >
                      Não
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
