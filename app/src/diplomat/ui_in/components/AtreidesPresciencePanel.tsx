import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Flame,
  Plus,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type {
  GameSession,
  PrescienceId,
  PrescienceTriple,
} from '../../../models/game';
import { ATREIDES_LEADER_MINI_ASSETS, MiniThumb } from './DuneAssets';

interface AtreidesPresciencePanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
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
  readonly onSlotBgToken: () => void;
  readonly onAdjustAtreidesDice: (delta: number) => void;
  readonly onToggleEyesOfIbad: () => void;
}

const PRESCIENCE_TRACKS: readonly {
  readonly key: keyof PrescienceTriple;
  readonly label: string;
  readonly short: string;
  readonly color: string;
}[] = [
  {
    key: 'kwisatzHaderach',
    label: 'Kwisatz Haderach',
    short: 'KH',
    color: 'text-emerald-300',
  },
  {
    key: 'sandDwellers',
    label: 'Sand Dwellers',
    short: 'SD',
    color: 'text-amber-300',
  },
  {
    key: 'jihad',
    label: 'Jihad',
    short: 'JH',
    color: 'text-red-300',
  },
];

export function AtreidesPresciencePanel({
  controller,
  session,
  onAdjustPrescience,
  onSetSecretGoal,
  onAddRevealedPrescience,
  onRemoveRevealedPrescience,
  onClaimPrescience,
  onSlotBgToken,
  onAdjustAtreidesDice,
  onToggleEyesOfIbad,
}: AtreidesPresciencePanelProps) {
  const catalog = controller.getPrescienceCatalog();
  const availableToReveal = catalog.filter(
    (card) => !session.atreides.revealedPrescience.includes(card.id),
  );
  const [selectedToReveal, setSelectedToReveal] = useState<PrescienceId>(
    availableToReveal[0]?.id ?? 'stunted_worms',
  );

  const pool = controller.getAtreidesDicePool(session);
  const remaining = controller.getAtreidesRemainingDice(session);
  const desertPowerReady = controller.canAtreidesUseDesertPower(session);
  const victory = controller.hasAtreidesVictory(session);
  const maxPrescienceRow = controller.getMaxPrescienceRow(session);
  const p = session.atreides.prescience;
  const maxP = Math.max(p.kwisatzHaderach, p.sandDwellers, p.jihad);
  const claimsLeft = Math.max(
    0,
    2 - session.atreides.claimedPrescienceThisRound.length,
  );

  const effectiveSelected: PrescienceId = availableToReveal.some(
    (c) => c.id === selectedToReveal,
  )
    ? selectedToReveal
    : (availableToReveal[0]?.id ?? 'stunted_worms');

  return (
    <section className="dune-card-atreides rounded-2xl p-4 space-y-4">
      {/* Cabeçalho Atreides */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <MiniThumb
            src={ATREIDES_LEADER_MINI_ASSETS.PAUL_ATREIDES}
            alt="Paul Atreides"
            size="sm"
          />
          <div>
            <h2 className="text-sm font-semibold dune-title text-emerald-200 flex items-center gap-1.5">
              <Eye className="h-4 w-4 text-emerald-400" />
              Seu Lado (Atreides · Prescience &amp; Bene Gesserit)
            </h2>
            <p className="text-[11px] text-stone-300">
              Acompanhe seus Action Dice, Desert Power, Objetivo Secreto e as 16 Cartas de Prescience.
            </p>
          </div>
        </div>

        {victory && (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200">
            <Trophy className="h-4 w-4 text-amber-300" />
            Objetivo Secreto Atingido!
          </span>
        )}
      </div>

      {/* Action Dice Atreides + Desert Power + Bene Gesserit Tokens */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl border border-emerald-900/60 bg-stone-950/75 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-emerald-100">
                Seus Action Dice ({remaining} rest. de {pool})
              </p>
              <p className="text-[11px] text-stone-400">
                Gastos no round: {session.atreides.atreidesDiceUsed}/{pool}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Diminuir dados Atreides gastos"
                onClick={() => onAdjustAtreidesDice(-1)}
                className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-800 text-sm font-bold text-stone-100"
              >
                -
              </button>
              <span className="w-8 text-center text-sm font-bold text-emerald-200 dune-tech">
                {session.atreides.atreidesDiceUsed}/{pool}
              </span>
              <button
                type="button"
                aria-label="Aumentar dados Atreides gastos"
                onClick={() => onAdjustAtreidesDice(1)}
                className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-800 text-sm font-bold text-stone-100"
              >
                +
              </button>
            </div>
          </div>

          <div
            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold flex items-center gap-1.5 ${
              desertPowerReady
                ? 'border-amber-500/70 bg-amber-950/50 text-amber-200'
                : 'border-stone-800 bg-stone-900/70 text-stone-400'
            }`}
          >
            <Flame
              className={`h-3.5 w-3.5 ${desertPowerReady ? 'text-amber-400' : 'text-stone-500'}`}
            />
            {desertPowerReady
              ? 'Desert Power DISPONÍVEL (você tem menos dados não usados que Harkonnen)!'
              : 'Desert Power indisponível (precisa ter menos dados restantes que Harkonnen).'}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-900/60 bg-stone-950/75 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-purple-200 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                Bene Gesserit Tokens (Atreides)
              </p>
              <p className="text-[11px] text-stone-400">
                Na mão: <strong className="text-purple-200">{session.atreides.bgTokensHeld}</strong>{' '}
                · Reserva: {session.atreides.bgTokensReserve} (ganha +1 em Supremacy 4 e 7)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSlotBgToken}
            disabled={
              session.atreides.bgTokenSlotted ||
              session.atreides.bgTokensHeld <= 0
            }
            className="w-full rounded-lg border border-purple-700/70 bg-purple-950/60 px-3 py-1.5 text-xs font-semibold text-purple-100 hover:bg-purple-900/60 disabled:opacity-45"
          >
            {session.atreides.bgTokenSlotted
              ? '1 BG Token alocado neste round (+1 Action Die; volta se não usar)'
              : 'Alocar 1 BG Token no Dashboard (+1 Action Die)'}
          </button>
        </div>
      </div>

      {/* 3 Marcadores de Prescience + Metas do Secret Objective */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {PRESCIENCE_TRACKS.map((track) => {
          const current = session.atreides.prescience[track.key];
          const goal = session.atreides.secretObjective[track.key];
          const met = goal > 0 && current >= goal;

          return (
            <div
              key={track.key}
              className={`rounded-xl border p-3 space-y-2 ${
                met
                  ? 'border-amber-500/80 bg-amber-950/35'
                  : 'border-emerald-900/50 bg-stone-950/80'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${track.color}`}>
                  {track.label}
                </span>
                {met && <CheckCircle2 className="h-4 w-4 text-amber-400" />}
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label={`Diminuir ${track.label}`}
                  onClick={() => onAdjustPrescience(track.key, -1)}
                  className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-800 text-sm font-bold text-stone-100"
                >
                  -
                </button>
                <span className="text-xl font-bold text-amber-50 dune-tech">
                  {current}
                </span>
                <button
                  type="button"
                  aria-label={`Aumentar ${track.label}`}
                  onClick={() => onAdjustPrescience(track.key, 1)}
                  className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-800 text-sm font-bold text-stone-100"
                >
                  +
                </button>
              </div>

              <label className="flex items-center justify-between gap-2 text-[11px] text-stone-400 pt-1 border-t border-stone-800/80">
                <span>Meta Secreta:</span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={goal}
                  aria-label={`Meta secreta ${track.label}`}
                  onChange={(e) =>
                    onSetSecretGoal(track.key, Number(e.target.value) || 0)
                  }
                  className="w-14 rounded-md border border-stone-700 bg-stone-900 px-2 py-0.5 text-center text-xs font-bold text-amber-200 dune-tech"
                />
              </label>
            </div>
          );
        })}
      </div>

      {/* Status dos Desbloqueios Automáticos de Personagens & Atomics Atreides */}
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {(
          [
            {
              label: "Paul-Muad'Dib (KH 3)",
              unlocked: p.kwisatzHaderach >= 3,
            },
            {
              label: 'Rev. Mother Jessica (SD 3)',
              unlocked: p.sandDwellers >= 3,
            },
            { label: 'Chani (JH 3)', unlocked: p.jihad >= 3 },
            { label: 'Alia (Presc. 6)', unlocked: maxP >= 6 },
            { label: 'Family Atomics (Presc. 8)', unlocked: maxP >= 8 },
          ] as const
        ).map((item) => (
          <span
            key={item.label}
            className={`rounded-lg border px-2 py-0.5 font-semibold ${
              item.unlocked
                ? 'border-emerald-500/80 bg-emerald-950/70 text-emerald-200'
                : 'border-stone-800 bg-stone-950/60 text-stone-500'
            }`}
          >
            {item.unlocked ? '✓ ' : ''}
            {item.label}
          </span>
        ))}
      </div>

      {/* Linha de Cartas de Prescience Reveladas (16 Cartas com checagem no mapa) */}
      <div className="rounded-xl border border-emerald-900/60 bg-stone-950/80 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold text-emerald-200">
                Cartas de Prescience Reveladas ({session.atreides.revealedPrescience.length}/{maxPrescienceRow})
              </p>
              <button
                type="button"
                onClick={onToggleEyesOfIbad}
                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                  session.atreides.eyesOfIbadActive
                    ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                    : 'border-stone-700 bg-stone-900 text-stone-400 hover:text-stone-200'
                }`}
                title="FAQ 3.1: anexar Eyes of Ibad mantém 1 carta extra de Prescience aberta (até 4 simultâneas)"
              >
                Eyes of Ibad {session.atreides.eyesOfIbadActive ? 'ON (4 slots)' : 'OFF'}
              </button>
            </div>
            <p className="text-[11px] text-stone-400">
              Solo revela 2 por round · Reivindicações restantes neste round:{' '}
              <strong className="text-amber-300">{claimsLeft}/2</strong>
            </p>
          </div>

          {session.atreides.revealedPrescience.length < maxPrescienceRow && (
            <div className="flex items-center gap-1.5 w-full sm:w-auto min-w-0">
              <select
                value={effectiveSelected}
                onChange={(e) =>
                  setSelectedToReveal(e.target.value as PrescienceId)
                }
                aria-label="Selecionar carta de Prescience"
                className="min-w-0 flex-1 w-full sm:w-56 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-100 truncate"
              >
                {availableToReveal.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.titleEn} (+{card.advance.kwisatzHaderach}KH/+{card.advance.sandDwellers}SD/+{card.advance.jihad}J)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onAddRevealedPrescience(effectiveSelected)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-stone-950 hover:bg-emerald-500 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Revelar
              </button>
            </div>
          )}
        </div>

        {session.atreides.revealedPrescience.length === 0 ? (
          <p className="text-xs text-stone-500 py-1">
            Nenhuma carta de Prescience adicionada na linha ainda. Selecione acima as 2 cartas reveladas na Fase 0!
          </p>
        ) : (
          <div className="space-y-2">
            {session.atreides.revealedPrescience.map((cardId) => {
              const card = catalog.find((c) => c.id === cardId);
              if (!card) return null;
              const evaluation = controller.evaluatePrescienceCard(
                cardId,
                session,
              );
              const badgeColor =
                evaluation.status === 'MET'
                  ? 'border-emerald-500/80 bg-emerald-950/70 text-emerald-200'
                  : evaluation.status === 'WATCH'
                    ? 'border-amber-600/70 bg-amber-950/50 text-amber-200'
                    : 'border-stone-700 bg-stone-900 text-stone-400';

              return (
                <div
                  key={card.id}
                  className="rounded-xl border border-stone-800 bg-stone-900/75 p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-amber-100">
                          {card.titleEn}
                        </span>
                        <span className="rounded bg-stone-800 px-1.5 py-0.5 text-[10px] font-semibold text-stone-300">
                          {card.phase === 'ACTION_RESOLUTION'
                            ? 'Action Phase'
                            : 'Fim do Round'}
                        </span>
                        <span className="rounded bg-emerald-950/80 border border-emerald-700/60 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200 dune-tech">
                          {card.advance.kwisatzHaderach > 0
                            ? `+${card.advance.kwisatzHaderach} KH `
                            : ''}
                          {card.advance.sandDwellers > 0
                            ? `+${card.advance.sandDwellers} SD `
                            : ''}
                          {card.advance.jihad > 0
                            ? `+${card.advance.jihad} JH`
                            : ''}
                        </span>
                      </div>
                      <p className="text-xs text-stone-300">{card.summaryPt}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveRevealedPrescience(card.id)}
                      aria-label={`Descartar ${card.titleEn}`}
                      className="rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${badgeColor}`}
                    >
                      {evaluation.reasonPt}
                    </span>

                    <button
                      type="button"
                      onClick={() => onClaimPrescience(card.id)}
                      disabled={claimsLeft <= 0}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-500 disabled:opacity-40"
                    >
                      Reivindicar Carta
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
