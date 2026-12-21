import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Dices,
  Shield,
  Sparkles,
  Swords,
  Wind,
  X,
} from 'lucide-react';
import { LEADER_LABELS } from '../../../adapters/labels_adapter';
import type { GameController } from '../../../controllers/game_controller';
import type {
  CombatDieFace,
  CoriolisAreaAssessment,
  CoriolisRollResult,
  TerrainType,
} from '../../../models/board';
import {
  HARKONNEN_NAMED_LEADERS,
  type GameSession,
  type HarkonnenNamedLeader,
  type LegionComposition,
} from '../../../models/game';

interface CoriolisStormPanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly selectedAreaId: string | null;
  readonly resolvedAreaIds: readonly string[];
  readonly onSelectArea: (areaId: string) => void;
  readonly onApplyCoriolis: (
    areaId: string,
    incomingHits: number,
    rollFaces?: readonly CombatDieFace[],
  ) => void;
  readonly onInjureNamedLeader: (leader: HarkonnenNamedLeader) => void;
  readonly onResetResolved: () => void;
  readonly onClose: () => void;
}

const TERRAIN_BADGE: Record<TerrainType, { label: string; rule: string }> = {
  DEEP_DESERT: { label: 'Deep Desert', rule: '✦ = 2 hits' },
  DESERT: { label: 'Desert', rule: '✦ = 1 hit' },
  MINOR_ERG: { label: 'Minor Erg', rule: '✦ = 0' },
  PLATEAU: { label: 'Plateau', rule: '✦ = 0' },
  MOUNTAIN: { label: 'Mountain', rule: 'Protegida' },
};

const QUICK_NAMED_LEADERS: readonly HarkonnenNamedLeader[] =
  HARKONNEN_NAMED_LEADERS;

function formatLegionSummary(legion: LegionComposition | null): string {
  if (!legion) return 'Eliminada (0 unidades)';
  const parts: string[] = [];
  if (legion.regularUnits > 0) parts.push(`${legion.regularUnits} Reg`);
  if (legion.eliteUnits > 0) parts.push(`${legion.eliteUnits} Elite`);
  if (legion.specialEliteUnits > 0) parts.push(`${legion.specialEliteUnits} Sardaukar`);
  if (legion.genericLeaders > 0) parts.push(`${legion.genericLeaders} Bashar`);
  if (legion.namedLeaders > 0) parts.push(`${legion.namedLeaders} Named`);
  if (legion.deploymentTokens > 0) parts.push(`${legion.deploymentTokens} Token`);
  return parts.length > 0 ? parts.join(' · ') : 'Eliminada (0 unidades)';
}

function DieFacePill({
  face,
  specialHitsEach,
}: {
  readonly face: CombatDieFace;
  readonly specialHitsEach: 0 | 1 | 2;
}) {
  if (face === 'HIT') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg border border-red-600/70 bg-red-950/70 px-2.5 py-1 text-xs font-bold text-red-100">
        <Swords className="h-3.5 w-3.5 text-red-400" />
        Espada (+1)
      </span>
    );
  }
  if (face === 'SHIELD') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-xs font-semibold text-stone-300">
        <Shield className="h-3.5 w-3.5 text-stone-400" />
        Escudo (0)
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold ${
        specialHitsEach > 0
          ? 'border-orange-500/80 bg-orange-950/80 text-orange-100'
          : 'border-stone-700 bg-stone-900 text-stone-300'
      }`}
    >
      <Sparkles
        className={`h-3.5 w-3.5 ${specialHitsEach > 0 ? 'text-orange-400' : 'text-stone-400'}`}
      />
      Especial (+{specialHitsEach})
    </span>
  );
}

export function CoriolisStormPanel({
  controller,
  session,
  selectedAreaId,
  resolvedAreaIds,
  onSelectArea,
  onApplyCoriolis,
  onInjureNamedLeader,
  onResetResolved,
  onClose,
}: CoriolisStormPanelProps) {
  const [diceCount, setDiceCount] = useState<number>(2);
  const [incomingHits, setIncomingHits] = useState<number>(0);
  const [lastRoll, setLastRoll] = useState<{
    readonly areaId: string;
    readonly result: CoriolisRollResult;
  } | null>(null);
  const [lastAppliedMessage, setLastAppliedMessage] = useState<string | null>(null);

  const allTargets = controller.listAllHarkonnenCoriolisTargets(session);
  const vulnerableTargets = allTargets.filter((t) => t.vulnerability === 'VULNERABLE');
  const protectedTargets = allTargets.filter((t) => t.vulnerability !== 'VULNERABLE');
  const resolvedSet = new Set(resolvedAreaIds);

  const assessment: CoriolisAreaAssessment | null = selectedAreaId
    ? controller.assessCoriolisArea(session, selectedAreaId)
    : null;

  const activeRoll =
    lastRoll && selectedAreaId && lastRoll.areaId === selectedAreaId
      ? lastRoll.result
      : null;

  const preview =
    selectedAreaId && assessment?.hasHarkonnenLegion
      ? controller.previewCoriolisStorm(session, selectedAreaId, incomingHits)
      : null;

  function handleSelectTarget(areaId: string) {
    onSelectArea(areaId);
    setIncomingHits(0);
    setLastRoll(null);
    setLastAppliedMessage(null);
  }

  function handleRollDice() {
    if (!assessment) return;
    const roll = controller.rollCoriolisDice(assessment.terrain, diceCount);
    setLastRoll({ areaId: assessment.areaId, result: roll });
    setIncomingHits(roll.totalHits);
    setLastAppliedMessage(null);
  }

  function handleManualHitsChange(nextHits: number) {
    setIncomingHits(Math.max(0, Math.min(12, nextHits)));
    setLastRoll(null);
    setLastAppliedMessage(null);
  }

  function handleApply() {
    if (!assessment || !assessment.hasHarkonnenLegion) return;
    onApplyCoriolis(assessment.areaId, incomingHits, activeRoll?.faces);
    setLastAppliedMessage(
      `Coriolis Storm aplicado em ${assessment.areaName}: ${incomingHits} hit(s) resolvidos no mapa e salvos no histórico.`,
    );
    setIncomingHits(0);
    setLastRoll(null);
  }

  const nextUnresolved = vulnerableTargets.find(
    (t) => t.areaId !== selectedAreaId && !resolvedSet.has(t.areaId),
  );

  return (
    <div
      data-testid="coriolis-storm-panel"
      className="rounded-xl border border-orange-500/70 bg-gradient-to-br from-orange-950/65 via-stone-950 to-stone-950 p-3.5 space-y-3"
    >
      {/* Cabeçalho do modo Coriolis */}
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Wind className="h-4 w-4 text-orange-400 shrink-0" />
            <h3 className="text-sm font-bold text-orange-200">
              Tempestade de Coriolis · Aplicar no Mapa (Critério E)
            </h3>
            <span className="rounded-md border border-orange-600/60 bg-orange-950/80 px-2 py-0.5 text-[10px] font-bold text-orange-200">
              {vulnerableTargets.length} área(s) exposta(s)
            </span>
          </div>
          <p className="text-xs text-stone-300">
            Clique em qualquer área com legião Harkonnen no mapa abaixo (ou nos
            atalhos) para rolar/informar os hits e aplicar as baixas automaticamente.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-stone-100 shrink-0"
          title="Sair do modo Tempestade de Coriolis"
          aria-label="Fechar modo Coriolis"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Feedback de aplicação recente */}
      {lastAppliedMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-700/70 bg-emerald-950/60 px-3 py-2 text-xs text-emerald-100"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            {lastAppliedMessage}
          </span>
          {nextUnresolved && (
            <button
              type="button"
              onClick={() => handleSelectTarget(nextUnresolved.areaId)}
              className="rounded-lg bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-stone-950 hover:bg-orange-400 shrink-0"
            >
              Próxima exposta: {nextUnresolved.areaName}
            </button>
          )}
        </div>
      )}

      {/* Atalhos rápidos de áreas expostas */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-orange-300">
            Legiões Harkonnen Expostas à Tempestade ({vulnerableTargets.length})
          </span>
          {resolvedAreaIds.length > 0 && (
            <button
              type="button"
              onClick={onResetResolved}
              className="text-[11px] font-semibold text-stone-400 hover:text-orange-200 underline"
            >
              Limpar marcas ({resolvedAreaIds.length})
            </button>
          )}
        </div>

        {vulnerableTargets.length === 0 ? (
          <p className="text-xs text-stone-400 rounded-lg border border-stone-800 bg-stone-950/70 px-3 py-2">
            Nenhuma legião Harkonnen está em área normalmente exposta (Deep Desert,
            Desert, Minor Erg ou Platô externo). Você ainda pode clicar em qualquer
            área no mapa abaixo (ex.: Platô exposto por Family Atomics).
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {vulnerableTargets.map((target) => {
              const isSelected = selectedAreaId === target.areaId;
              const isResolved = resolvedSet.has(target.areaId);
              const badge = TERRAIN_BADGE[target.terrain];
              return (
                <button
                  key={target.areaId}
                  type="button"
                  onClick={() => handleSelectTarget(target.areaId)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? 'border-orange-300 bg-orange-500 text-stone-950'
                      : isResolved
                        ? 'border-emerald-700/70 bg-emerald-950/50 text-emerald-200'
                        : 'border-orange-800/70 bg-stone-950/80 text-orange-100 hover:border-orange-500'
                  }`}
                >
                  {isResolved && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                  <span>{target.areaName}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      isSelected
                        ? 'bg-stone-950/20 text-stone-950'
                        : 'bg-stone-900 text-amber-300'
                    }`}
                  >
                    {badge.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {protectedTargets.length > 0 && (
          <div className="pt-1 space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
              Áreas protegidas com Harkonnen (selecione para Family Atomics / Carta):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {protectedTargets.map((target) => {
                const isSelected = selectedAreaId === target.areaId;
                return (
                  <button
                    key={target.areaId}
                    type="button"
                    onClick={() => handleSelectTarget(target.areaId)}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                      isSelected
                        ? 'border-amber-300 bg-amber-500 text-stone-950'
                        : 'border-stone-800 bg-stone-950/70 text-stone-300 hover:border-stone-600'
                    }`}
                  >
                    {target.areaName}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Painel de Resolução da Área Selecionada */}
      {assessment ? (
        <div className="rounded-xl border border-stone-800 bg-stone-950/85 p-3 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-amber-100">
                  Alvo no Mapa: {assessment.areaName}
                </p>
                <span className="rounded bg-stone-800 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  {TERRAIN_BADGE[assessment.terrain].label} ·{' '}
                  {TERRAIN_BADGE[assessment.terrain].rule}
                </span>
              </div>
              <p className="text-[11px] text-stone-400 mt-0.5">
                {assessment.reasonPt}
              </p>
            </div>

            {assessment.vulnerability !== 'VULNERABLE' &&
              assessment.hasHarkonnenLegion && (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-700/70 bg-amber-950/70 px-2 py-1 text-[10px] font-bold text-amber-200">
                  <AlertTriangle className="h-3 w-3 text-amber-400" />
                  Override (Atomics / Carta)
                </span>
              )}
          </div>

          {!assessment.hasHarkonnenLegion ? (
            <p className="text-xs text-stone-400">
              Toque em uma área no mapa com badge vermelho{' '}
              <strong className="text-red-300">H#</strong> (ou escolha um atalho
              acima) para aplicar o dano da Coriolis Storm.
            </p>
          ) : (
            <>
              {/* Controles de Rolagem Digital + Entrada Manual de Hits */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-lg border border-stone-800 bg-stone-900/60 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-orange-300">
                      Rolagem Digital (Regra Oficial)
                    </span>
                    <div className="inline-flex items-center gap-1">
                      <span className="text-[11px] text-stone-400">Dados:</span>
                      <button
                        type="button"
                        aria-label="Diminuir dados de Coriolis"
                        onClick={() => setDiceCount((c) => Math.max(1, c - 1))}
                        className="h-6 w-6 rounded bg-stone-800 text-xs font-bold text-stone-200"
                      >
                        -
                      </button>
                      <span className="w-5 text-center text-xs font-bold text-amber-100">
                        {diceCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Aumentar dados de Coriolis"
                        onClick={() => setDiceCount((c) => Math.min(6, c + 1))}
                        className="h-6 w-6 rounded bg-stone-800 text-xs font-bold text-stone-200"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRollDice}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold text-stone-950 hover:bg-orange-500"
                  >
                    <Dices className="h-4 w-4" />
                    Rolar {diceCount} Dado(s) de Coriolis
                  </button>
                  {activeRoll && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {activeRoll.faces.map((face, i) => (
                          <DieFacePill
                            key={`${face}-${i}`}
                            face={face}
                            specialHitsEach={activeRoll.specialHitsEach}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-stone-300">
                        {activeRoll.breakdownPt}
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-stone-800 bg-stone-900/60 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-amber-300">
                      Ou informe Hits da mesa
                    </span>
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Diminuir hits de Coriolis"
                        onClick={() => handleManualHitsChange(incomingHits - 1)}
                        className="h-6 w-6 rounded bg-stone-800 text-xs font-bold text-stone-200"
                      >
                        -
                      </button>
                      <span
                        data-testid="coriolis-hits-value"
                        className="w-7 text-center text-sm font-extrabold text-orange-300"
                      >
                        {incomingHits}
                      </span>
                      <button
                        type="button"
                        aria-label="Aumentar hits de Coriolis"
                        onClick={() => handleManualHitsChange(incomingHits + 1)}
                        className="h-6 w-6 rounded bg-stone-800 text-xs font-bold text-stone-200"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => handleManualHitsChange(h)}
                        className={`min-h-[34px] rounded-lg border text-xs font-bold transition ${
                          incomingHits === h
                            ? 'border-orange-400 bg-orange-600 text-stone-950'
                            : 'border-stone-700 bg-stone-950 text-stone-200 hover:border-orange-700'
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-stone-400">
                    Escolha o total de hits já calculado nos dados físicos ou ajuste
                    o resultado da rolagem digital.
                  </p>
                </div>
              </div>

              {/* Prévia Automática de Baixas (Critério E) */}
              {preview && (
                <div className="rounded-lg border border-red-900/60 bg-red-950/20 p-3 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-stone-800 bg-stone-950/75 p-2">
                      <span className="text-[10px] font-bold uppercase text-stone-400">
                        Legião Atual
                      </span>
                      <p className="font-semibold text-stone-100 mt-0.5">
                        {formatLegionSummary(preview.previousLegion)}
                      </p>
                    </div>
                    <div
                      className={`rounded-lg border p-2 ${
                        preview.eliminated
                          ? 'border-red-700/80 bg-red-950/60'
                          : 'border-amber-800/60 bg-stone-950/75'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase text-amber-300">
                        Após {preview.incomingHits} Hit(s) · Critério E
                      </span>
                      <p
                        data-testid="coriolis-preview-next-legion"
                        className={`font-bold mt-0.5 ${
                          preview.eliminated ? 'text-red-200' : 'text-amber-100'
                        }`}
                      >
                        {formatLegionSummary(preview.nextLegion)}
                      </p>
                    </div>
                  </div>

                  {preview.casualtyResult.steps.length > 0 ? (
                    <ul className="space-y-0.5 text-[11px] text-stone-300 bg-stone-950/70 rounded-lg p-2 border border-stone-800">
                      {preview.casualtyResult.steps.map((step, idx) => (
                        <li key={`${step}-${idx}`}>• {step}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-stone-400">
                      0 hits — a legião sobrevive intacta à Coriolis Storm.
                    </p>
                  )}

                  {(preview.settlementPreserved || preview.harvesterPreserved) && (
                    <p className="text-[11px] text-amber-200/90">
                      {preview.settlementPreserved
                        ? '• Settlement preservado (Coriolis Storm nunca destrói Settlements).'
                        : ''}
                      {preview.settlementPreserved && preview.harvesterPreserved
                        ? ' '
                        : ''}
                      {preview.harvesterPreserved
                        ? '• Harvester preservado (apenas Sandworms destroem Harvesters).'
                        : ''}
                    </p>
                  )}

                  {preview.namedLeadersLost > 0 && (
                    <div className="rounded-lg border border-red-600/80 bg-red-950/65 p-2.5 space-y-2">
                      <p className="text-xs font-bold text-red-100 flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                        {preview.namedLeadersLost} Named Leader eliminado — envie para o
                        Regeneration Tank:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_NAMED_LEADERS.map((leader) => {
                          const inTank = session.regenerationTank.includes(leader);
                          return (
                            <button
                              key={leader}
                              type="button"
                              disabled={inTank}
                              onClick={() => onInjureNamedLeader(leader)}
                              className="rounded-md border border-red-700/70 bg-stone-950 px-2 py-1 text-[11px] font-semibold text-red-100 hover:bg-red-900/60 disabled:opacity-40"
                            >
                              {inTank
                                ? `${LEADER_LABELS[leader]} (no Tank)`
                                : `Enviar ${LEADER_LABELS[leader]}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleApply}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-orange-400"
                    >
                      <Check className="h-4 w-4" />
                      Aplicar Dano de Coriolis no Mapa
                    </button>
                    <span className="text-[11px] text-stone-400">
                      Atualiza a área na hora e grava no Histórico (Undo disponível).
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <p className="text-xs text-stone-400">
          Toque em qualquer área do mapa abaixo para inspecionar e aplicar a
          Coriolis Storm.
        </p>
      )}
    </div>
  );
}
