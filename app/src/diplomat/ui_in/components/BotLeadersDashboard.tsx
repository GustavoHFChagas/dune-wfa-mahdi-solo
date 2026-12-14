import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  HeartPulse,
  Shield,
  Swords,
} from 'lucide-react';
import {
  ACTION_DIE_LABELS,
  LEADER_AVAILABILITY_LABELS,
} from '../../../adapters/labels_adapter';
import type { GameController } from '../../../controllers/game_controller';
import type {
  GameSession,
  HarkonnenNamedLeader,
} from '../../../models/game';
import { LEADER_MINI_ASSETS, MiniThumb } from './DuneAssets';
import { ActionDieFaceIcon } from './DuneIcons';

interface BotLeadersDashboardProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onToggleSpentLeader: (leader: HarkonnenNamedLeader) => void;
  readonly onInjureLeader: (leader: HarkonnenNamedLeader) => void;
  readonly onToggleShaddam: () => void;
  readonly onToggleFeydEarly: () => void;
  readonly onSetHawatCount: (count: number) => void;
}

const BADGE_CLASSES = {
  emerald: 'border-emerald-600/70 bg-emerald-950/70 text-emerald-200',
  amber: 'border-amber-600/70 bg-amber-950/70 text-amber-200',
  red: 'border-red-700/70 bg-red-950/70 text-red-200',
  stone: 'border-stone-700 bg-stone-900 text-stone-400',
} as const;

export function BotLeadersDashboard({
  controller,
  session,
  onToggleSpentLeader,
  onInjureLeader,
  onToggleShaddam,
  onToggleFeydEarly,
  onSetHawatCount,
}: BotLeadersDashboardProps) {
  const [expanded, setExpanded] = useState(true);
  const leaders = controller.getBotLeaders();

  const readyCount = leaders.filter(
    (l) => controller.getBotLeaderAvailability(l.id, session) === 'READY',
  ).length;

  return (
    <section className="dune-card rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-400">
          <Crown className="h-5 w-5" />
          <div>
            <h2 className="text-sm font-semibold dune-title text-amber-200">
              Dashboard de Named Leaders ({readyCount} pronto(s))
            </h2>
            <p className="text-[11px] text-stone-400">
              Regra Mahdi (p. 39): se o dado cair no slot de um Leader pronto, ative a Ação Especial (e gaste a carta).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-800"
        >
          {expanded ? (
            <>
              Recolher
              <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              Expandir
              <ChevronDown className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {expanded && (
        <div className="space-y-3">
          {/* Gatilhos rápidos de entrada por carta */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-800 bg-stone-950/75 p-2.5 text-xs">
            <button
              type="button"
              onClick={onToggleShaddam}
              className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                session.emperorShaddamInPlay
                  ? 'border-amber-500 bg-amber-950/70 text-amber-200'
                  : 'border-stone-700 bg-stone-900 text-stone-400 hover:text-stone-200'
              }`}
            >
              Shaddam IV: {session.emperorShaddamInPlay ? 'Em Jogo' : 'Fora'}
            </button>

            <button
              type="button"
              onClick={onToggleFeydEarly}
              disabled={session.supremacy >= 6}
              className={`rounded-lg border px-2.5 py-1 font-semibold transition disabled:opacity-60 ${
                session.supremacy >= 6 || session.feydEnteredEarly
                  ? 'border-red-500 bg-red-950/70 text-red-200'
                  : 'border-stone-700 bg-stone-900 text-stone-400 hover:text-stone-200'
              }`}
            >
              Feyd-Rautha:{' '}
              {session.supremacy >= 6
                ? 'Em Jogo (Supremacy 6+)'
                : session.feydEnteredEarly
                  ? 'Em Jogo (Carta)'
                  : 'Aguardando'}
            </button>

            <div className="flex items-center gap-1.5 ml-auto">
              <span className="text-[11px] text-stone-400">
                Hawat&apos;s Scheming:
              </span>
              <button
                type="button"
                onClick={() => onSetHawatCount(session.hawatSchemingCount - 1)}
                className="h-6 w-6 rounded bg-stone-800 font-bold text-stone-200"
              >
                -
              </button>
              <span
                className={`w-8 text-center font-bold dune-tech ${
                  session.hawatSchemingCount >= 2
                    ? 'text-purple-300'
                    : 'text-amber-300'
                }`}
              >
                {session.hawatSchemingCount}/3
              </span>
              <button
                type="button"
                onClick={() => onSetHawatCount(session.hawatSchemingCount + 1)}
                className="h-6 w-6 rounded bg-stone-800 font-bold text-stone-200"
              >
                +
              </button>
            </div>
          </div>

          {/* Grid dos 7 Named Leaders */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {leaders.map((leader) => {
              const status = controller.getBotLeaderAvailability(
                leader.id,
                session,
              );
              const badge = LEADER_AVAILABILITY_LABELS[status];
              const isInactive =
                status === 'NOT_YET_IN_PLAY' || status === 'REMOVED';
              const isHighlightedSlot =
                session.lastRolledDie === leader.slot && status === 'READY';

              return (
                <div
                  key={leader.id}
                  className={`rounded-xl border p-3 space-y-2 transition ${
                    isHighlightedSlot
                      ? 'border-amber-400 bg-gradient-to-br from-amber-950/60 via-red-950/40 to-stone-950 shadow-md shadow-amber-900/30'
                      : isInactive
                        ? 'border-stone-800/70 bg-stone-950/50 opacity-65'
                        : 'border-stone-800 bg-stone-950/85'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <MiniThumb
                      src={LEADER_MINI_ASSETS[leader.id]}
                      alt={leader.name}
                      size="md"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <h3 className="text-xs font-bold dune-title text-amber-100">
                          {leader.name}
                        </h3>
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${BADGE_CLASSES[badge.tone]}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-300">
                        <span className="inline-flex items-center gap-1 rounded bg-stone-900 border border-stone-800 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          <ActionDieFaceIcon
                            face={leader.slot}
                            className="h-3 w-3"
                          />
                          {ACTION_DIE_LABELS[leader.slot].name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-stone-900 border border-stone-800 px-1.5 py-0.5 text-[10px] font-semibold text-stone-200 dune-tech">
                          <Swords className="h-3 w-3 text-red-400" />
                          {leader.combatStrip.hits} Hit
                          <span className="text-stone-600">·</span>
                          <Shield className="h-3 w-3 text-sky-400" />
                          {leader.combatStrip.shields} Shield
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-stone-200 leading-relaxed">
                    <strong className="text-amber-300">Especial:</strong>{' '}
                    {leader.specialActionPt}
                  </p>

                  {isInactive ? (
                    <p className="text-[10px] text-stone-400">
                      {leader.entrySummaryPt}
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {status !== 'IN_TANK' && (
                        <button
                          type="button"
                          onClick={() => onToggleSpentLeader(leader.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition ${
                            status === 'SPENT'
                              ? 'border-emerald-700/70 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/60'
                              : 'border-amber-600/70 bg-amber-600 text-stone-950 hover:bg-amber-500'
                          }`}
                        >
                          {status === 'SPENT'
                            ? 'Recuperar Carta'
                            : 'Gastar Carta (Usada)'}
                        </button>
                      )}
                      {status !== 'IN_TANK' && (
                        <button
                          type="button"
                          onClick={() => onInjureLeader(leader.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-900/70 bg-red-950/50 px-2 py-1 text-[11px] font-semibold text-red-200 hover:bg-red-900/60"
                        >
                          <HeartPulse className="h-3 w-3" />
                          Regen Tank
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
