import { useState } from 'react';
import {
  Brain,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Play,
  X,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type {
  BotBrainId,
  GameSession,
  PrescienceTriple,
} from '../../../models/game';

interface GuidedSetupModalProps {
  readonly open: boolean;
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onClose: () => void;
  readonly onSetBotBrain: (brain: BotBrainId) => void;
  readonly onSetSecretGoal: (
    key: keyof PrescienceTriple,
    goal: number,
  ) => void;
  readonly onStartRoundZero: () => void;
}

const SETUP_CHECKLIST: readonly {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
}[] = [
  {
    id: 'board',
    title: 'Tabuleiro, Settlements & Sietches',
    detail:
      'Guarneça os 6 Settlements Harkonnen (Arrakeen, Carthag e 4 Villages), os 8 Sietches ocultos (1 Deployment Token + 1 Naib cada) e as 6 Ecological Testing Stations.',
  },
  {
    id: 'tsmf',
    title: 'The Spice Must Flow & Action Dice',
    detail:
      'Coloque CHOAM, Spacing Guild e Landsraad no topo (Passo 4), separe 8 Action Dice Harkonnen, 4 Atreides e 1 Bene Gesserit Token para você (+4 na reserva).',
  },
  {
    id: 'leaders',
    title: 'Named Leaders Iniciais',
    detail:
      'Harkonnen inicia com Baron Harkonnen, Beast Rabban e Captain Aramsham prontos (Thufir entra no Supremacy 1, Feyd no 6). Atreides inicia com Paul, Lady Jessica e Stilgar.',
  },
  {
    id: 'decks',
    title: 'Decks de Planejamento & Prescience',
    detail:
      'Embaralhe os decks House Harkonnen e Corrino Ally separados. O Reinforcements Deck começa vazio e recebe +2 cartas na Fase 0.',
  },
];

export function GuidedSetupModal({
  open,
  controller,
  session,
  onClose,
  onSetBotBrain,
  onSetSecretGoal,
  onStartRoundZero,
}: GuidedSetupModalProps) {
  const [checkedIds, setCheckedIds] = useState<readonly string[]>([]);

  if (!open) return null;

  const brainProfiles = controller.getBotBrainProfiles();

  function toggleItem(id: string) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Setup Guiado de Partida Solo"
    >
      <div className="dune-card w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-amber-800/50 bg-stone-950/90 px-4 py-3">
          <div className="flex items-center gap-2 text-amber-300">
            <ClipboardCheck className="h-5 w-5" />
            <div>
              <h2 className="text-sm font-bold dune-title text-amber-100">
                Setup Guiado · Nova Partida Mahdi Solo
              </h2>
              <p className="text-[11px] text-stone-400">
                Configure o oponente, seu Secret Objective e confira a mesa em 1 minuto.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Setup Guiado"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-4">
          {/* 1. Cérebro do Oponente */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Brain className="h-4 w-4" />
              1. Escolha o Cérebro do Bot Harkonnen
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {brainProfiles.map((profile) => {
                const selected = session.config.botBrain === profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => onSetBotBrain(profile.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      selected
                        ? 'border-amber-400 bg-amber-950/50 text-amber-100'
                        : 'border-stone-800 bg-stone-950/70 text-stone-300 hover:border-stone-700'
                    }`}
                  >
                    <div className="text-xs font-bold">{profile.namePt}</div>
                    <div className="text-[11px] text-stone-400 mt-0.5">
                      {profile.taglinePt}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Metas do Secret Objective */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <Eye className="h-4 w-4" />
              2. Seu Secret Objective Atreides (Opcional)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: 'kwisatzHaderach', label: 'Kwisatz Haderach' },
                  { key: 'sandDwellers', label: 'Sand Dwellers' },
                  { key: 'jihad', label: 'Jihad' },
                ] as const
              ).map(({ key, label }) => (
                <label
                  key={key}
                  className="rounded-xl border border-emerald-900/60 bg-stone-950/80 p-2.5 flex flex-col gap-1 text-center"
                >
                  <span className="text-[11px] font-semibold text-emerald-200">
                    {label}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={session.atreides.secretObjective[key]}
                    onChange={(e) =>
                      onSetSecretGoal(key, Number(e.target.value) || 0)
                    }
                    className="w-full rounded-lg border border-stone-700 bg-stone-900 py-1 text-center text-sm font-bold text-amber-200 dune-tech"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* 3. Checklist físico da mesa */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
              3. Checklist de Preparação da Mesa ({checkedIds.length}/
              {SETUP_CHECKLIST.length})
            </p>
            <div className="space-y-2">
              {SETUP_CHECKLIST.map((item) => {
                const checked = checkedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className={`w-full text-left rounded-xl border p-3 flex items-start gap-2.5 transition ${
                      checked
                        ? 'border-emerald-600/70 bg-emerald-950/35'
                        : 'border-stone-800 bg-stone-950/80 hover:border-amber-800/60'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        checked ? 'text-emerald-400' : 'text-stone-600'
                      }`}
                    />
                    <div className="space-y-0.5">
                      <p
                        className={`text-xs font-bold ${
                          checked
                            ? 'text-emerald-200 line-through'
                            : 'text-amber-100'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[11px] text-stone-400 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="border-t border-amber-800/40 bg-stone-950/90 px-4 py-3 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-700 bg-stone-900 px-3.5 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
          >
            Fechar
          </button>
          {session.harvestingSectorCard === null && (
            <button
              type="button"
              onClick={() => {
                onStartRoundZero();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
            >
              <Play className="h-3.5 w-3.5" />
              Iniciar Round 1 (Sortear [HS]/[TS])
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
