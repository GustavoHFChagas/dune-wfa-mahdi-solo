import {
  CheckCircle2,
  Cpu,
  Layers,
  Map as MapIcon,
  Package,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type {
  AppControlPresetId,
  AppControlsConfig,
  ExpansionAutomationMode,
  ExpansionKey,
  GameModeId,
  GameSession,
  PossibleFuturesConfig,
} from '../../../models/game';
import { MiniThumb, STRETCH_GOALS_MINI_ASSETS } from './DuneAssets';

interface GameModeAndControlsSelectorProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onSetGameMode: (mode: GameModeId) => void;
  readonly onSetExpansionAutomationMode: (mode: ExpansionAutomationMode) => void;
  readonly onApplyAppControlPreset: (
    preset: Exclude<AppControlPresetId, 'CUSTOM'>,
  ) => void;
  readonly onToggleAppControl: (key: keyof AppControlsConfig) => void;
  readonly onToggleExpansion: (key: ExpansionKey) => void;
  readonly onSetPossibleFutures: (patch: Partial<PossibleFuturesConfig>) => void;
}

const CONTROL_ITEMS: readonly {
  readonly key: keyof AppControlsConfig;
  readonly titlePt: string;
  readonly descPt: string;
  readonly icon: typeof Layers;
}[] = [
  {
    key: 'botDecks',
    titlePt: 'Baralhos do Bot no App',
    descPt:
      'Embaralha e sorteia House Harkonnen, Corrino Ally, Reinforcements e cartas das expansões digitalmente.',
    icon: Layers,
  },
  {
    key: 'expansionMapPieces',
    titlePt: 'Peças de Expansão no Mapa SVG',
    descPt:
      'Controla Old Man, Smuggler Base/Harvesters, Fremen Camps, Desert Troopers e Space Frigates direto no mapa.',
    icon: MapIcon,
  },
  {
    key: 'auxiliaryBoards',
    titlePt: 'Tabuleiros Auxiliares Digitais',
    descPt:
      'Rastreia Smugglers Board + Smuggler Die, Space/Heighliner Boards e Desert War Tokens no app.',
    icon: Sliders,
  },
  {
    key: 'expansionBotAutomation',
    titlePt: 'Automação do Bot nas Expansões',
    descPt:
      'O Bot calcula automaticamente jogadas das expansões no Preview (desligue para escolher manualmente).',
    icon: Cpu,
  },
];

export function GameModeAndControlsSelector({
  controller,
  session,
  onSetGameMode,
  onSetExpansionAutomationMode,
  onApplyAppControlPreset,
  onToggleAppControl,
  onToggleExpansion,
  onSetPossibleFutures,
}: GameModeAndControlsSelectorProps) {
  const expansionsCatalog = controller.getExpansionCatalog();
  const pfScenarios = controller.getPossibleFuturesScenarios();
  const activePreset = controller.detectAppControlPreset(session);
  const { gameMode, expansions, possibleFutures, appControls } = session.config;
  const activeExpansionCount = Object.values(expansions).filter(Boolean).length;

  return (
    <div data-testid="mode-and-controls-selector" className="space-y-4">
      {/* Bloco 1: Modo de Jogo & Versão */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4" />
          Modo de Jogo &amp; Versão das Regras
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onSetGameMode('CORE_PURE')}
            className={`rounded-xl border p-3 text-left transition ${
              gameMode === 'CORE_PURE'
                ? 'border-amber-400 bg-amber-950/55 text-amber-100'
                : 'border-stone-800 bg-stone-950/70 text-stone-300 hover:border-stone-700'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">Jogo Base Puro (Core)</span>
              <span className="rounded bg-stone-900 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                Mahdi v1.0.1 + FAQ 3.1
              </span>
            </div>
            <p className="text-[11px] text-stone-400 mt-1">
              Experiência 100% fiel e limpa do jogo base, sem painéis ou peças de
              expansão na tela.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSetGameMode('SOLO_EXPANDED')}
            className={`rounded-xl border p-3 text-left transition ${
              gameMode === 'SOLO_EXPANDED'
                ? 'border-emerald-400 bg-emerald-950/45 text-emerald-100'
                : 'border-stone-800 bg-stone-950/70 text-stone-300 hover:border-stone-700'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">Solo Expandido (Modular)</span>
              <span className="rounded bg-emerald-950/90 border border-emerald-700/60 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                {activeExpansionCount > 0
                  ? `${activeExpansionCount} ativa(s)`
                  : 'Mahdi Adaptado v1.0'}
              </span>
            </div>
            <p className="text-[11px] text-stone-400 mt-1">
              Combine livremente Stretch Goals, Smugglers, Desert War e Spacing
              Guild com heurísticas solo adaptadas.
            </p>
          </button>
        </div>

        {gameMode === 'SOLO_EXPANDED' && (
          <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold text-amber-200">
                Versão de Automação das Expansões no Bot
              </p>
              <p className="text-[10px] text-stone-400">
                Escolha se o Bot decide sozinho as ações de expansão ou apenas exibe
                lembretes assistidos.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-stone-800 bg-stone-900 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => onSetExpansionAutomationMode('AUTO')}
                className={`rounded-md px-2.5 py-1 ${
                  session.config.expansionAutomationMode === 'AUTO'
                    ? 'bg-emerald-600 text-stone-950'
                    : 'text-stone-400'
                }`}
              >
                Autônomo
              </button>
              <button
                type="button"
                onClick={() => onSetExpansionAutomationMode('ASSISTED')}
                className={`rounded-md px-2.5 py-1 ${
                  session.config.expansionAutomationMode === 'ASSISTED'
                    ? 'bg-amber-600 text-stone-950'
                    : 'text-stone-400'
                }`}
              >
                Assistido
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bloco 2: O que será controlado no App vs na Mesa Física */}
      <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5" />
              O que será controlado no App vs Mesa Física
            </p>
            <p className="text-[11px] text-stone-400">
              Escolha um preset ou ligue/desligue cada módulo conforme prefere jogar
              na mesa.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onApplyAppControlPreset('FULL_APP')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition ${
                activePreset === 'FULL_APP'
                  ? 'border-amber-400 bg-amber-600 text-stone-950'
                  : 'border-stone-700 bg-stone-900 text-stone-300 hover:border-amber-700'
              }`}
            >
              App Completo
            </button>
            <button
              type="button"
              onClick={() => onApplyAppControlPreset('BOT_AND_TRACKERS')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition ${
                activePreset === 'BOT_AND_TRACKERS'
                  ? 'border-amber-400 bg-amber-600 text-stone-950'
                  : 'border-stone-700 bg-stone-900 text-stone-300 hover:border-amber-700'
              }`}
            >
              Só Bot &amp; Trackers
            </button>
            {activePreset === 'CUSTOM' && (
              <span className="rounded-lg border border-sky-700/70 bg-sky-950/60 px-2 py-1 text-[10px] font-bold text-sky-200">
                Personalizado
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {CONTROL_ITEMS.map(({ key, titlePt, descPt, icon: Icon }) => {
            const active = appControls[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onToggleAppControl(key)}
                className={`rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-amber-500/70 bg-amber-950/35 text-amber-100'
                    : 'border-stone-800 bg-stone-900/70 text-stone-400 hover:border-stone-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                    <Icon className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    {titlePt}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                      active
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-stone-800 text-stone-400'
                    }`}
                  >
                    {active ? 'No App' : 'Na Mesa'}
                  </span>
                </div>
                <p className="text-[10px] opacity-85 mt-1 leading-relaxed">
                  {descPt}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bloco 3: Expansões Modulares (aparece apenas no modo Solo Expandido) */}
      {gameMode === 'SOLO_EXPANDED' && (
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Package className="h-4 w-4" />
            Expansões Ativas nesta Partida ({activeExpansionCount}/4)
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {expansionsCatalog.map((mod) => {
              const enabled = expansions[mod.key];
              return (
                <button
                  key={mod.key}
                  type="button"
                  onClick={() => onToggleExpansion(mod.key)}
                  className={`rounded-xl border p-3 text-left transition space-y-1 ${
                    enabled
                      ? 'border-emerald-500/80 bg-emerald-950/35 text-emerald-100'
                      : 'border-stone-800 bg-stone-950/70 text-stone-300 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{mod.namePt}</span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                        enabled
                          ? 'bg-emerald-500 text-stone-950'
                          : 'bg-stone-800 text-stone-400'
                      }`}
                    >
                      {enabled ? 'ATIVA' : 'OFF'}
                    </span>
                  </div>
                  <p className="text-[10px] font-semibold text-amber-300">
                    {mod.officialSoloStatusPt}
                  </p>
                  <p className="text-[11px] text-stone-400 leading-relaxed">
                    {mod.summaryPt}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Sub-seletor detalhado de Stretch Goals (Possible Futures #1-#7 + Old Man) */}
          {expansions.stretchGoals && (
            <div
              data-testid="stretch-goals-config-panel"
              className="rounded-xl border border-amber-600/60 bg-gradient-to-br from-amber-950/45 to-stone-950 p-3.5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-amber-100">
                    Configuração de Stretch Goals · Possible Futures &amp; Old Man
                  </p>
                  <p className="text-[11px] text-stone-400">
                    Ao selecionar #1, #2 ou #4, o app substitui automaticamente as 3
                    cartas Hawat&apos;s Scheming no baralho digital do Bot.
                  </p>
                </div>
              </div>

              {/* Cenário Principal #1-#4 */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Cenário Principal Possible Futures (escolha 1 ou Core)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {pfScenarios.map((scenario) => {
                    const selected =
                      possibleFutures.primaryScenario === scenario.id;
                    return (
                      <button
                        key={scenario.id}
                        type="button"
                        onClick={() =>
                          onSetPossibleFutures({ primaryScenario: scenario.id })
                        }
                        className={`rounded-lg border p-2 text-left transition ${
                          selected
                            ? 'border-amber-400 bg-amber-900/50 text-amber-50'
                            : 'border-stone-800 bg-stone-950/75 text-stone-300 hover:border-stone-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-bold">
                            {scenario.numberLabel} · {scenario.nameEn}
                          </span>
                          {selected && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] text-stone-400 mt-0.5 leading-snug">
                          {scenario.summaryPt}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Módulos combináveis (#5, #6, #7) + Old Man of the Desert */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Módulos Combináveis Oficiais (#5, #6, #7) &amp; Old Man of the
                  Desert
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onSetPossibleFutures({
                        includeDuncan: !possibleFutures.includeDuncan,
                      })
                    }
                    className={`rounded-lg border p-2 text-left flex items-center gap-2 transition ${
                      possibleFutures.includeDuncan
                        ? 'border-emerald-400 bg-emerald-950/50 text-emerald-100'
                        : 'border-stone-800 bg-stone-950/75 text-stone-300'
                    }`}
                  >
                    <MiniThumb
                      src={STRETCH_GOALS_MINI_ASSETS.duncanIdaho}
                      alt="Duncan Idaho"
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold truncate">
                        #5 · Duncan Idaho (Swordmaster)
                      </p>
                      <p className="text-[10px] text-stone-400">
                        2 Hits / 1 Shield · +1 Sardaukar Bot
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSetPossibleFutures({
                        includeYueh: !possibleFutures.includeYueh,
                      })
                    }
                    className={`rounded-lg border p-2 text-left flex items-center gap-2 transition ${
                      possibleFutures.includeYueh
                        ? 'border-emerald-400 bg-emerald-950/50 text-emerald-100'
                        : 'border-stone-800 bg-stone-950/75 text-stone-300'
                    }`}
                  >
                    <MiniThumb
                      src={STRETCH_GOALS_MINI_ASSETS.drYueh}
                      alt="Dr. Yueh"
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold truncate">
                        #6 · Dr. Yueh (Redemption)
                      </p>
                      <p className="text-[10px] text-stone-400">
                        Imune a Hits · troca de lado ao perder
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSetPossibleFutures({
                        includeIrulan: !possibleFutures.includeIrulan,
                      })
                    }
                    className={`rounded-lg border p-2 text-left flex items-center gap-2 transition ${
                      possibleFutures.includeIrulan
                        ? 'border-red-400 bg-red-950/50 text-red-100'
                        : 'border-stone-800 bg-stone-950/75 text-stone-300'
                    }`}
                  >
                    <MiniThumb
                      src={STRETCH_GOALS_MINI_ASSETS.princessIrulan}
                      alt="Princess Irulan"
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold truncate">
                        #7 · Princess Irulan (substitui Mohiam)
                      </p>
                      <p className="text-[10px] text-stone-400">
                        +1 BG Token · eleva marcador Imperium
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSetPossibleFutures({
                        oldManOfTheDesert: !possibleFutures.oldManOfTheDesert,
                      })
                    }
                    className={`rounded-lg border p-2 text-left flex items-center gap-2 transition ${
                      possibleFutures.oldManOfTheDesert
                        ? 'border-amber-400 bg-amber-950/60 text-amber-100'
                        : 'border-stone-800 bg-stone-950/75 text-stone-300'
                    }`}
                  >
                    <MiniThumb
                      src={STRETCH_GOALS_MINI_ASSETS.oldManOfTheDesert}
                      alt="Old Man of the Desert"
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold truncate">
                        Old Man of the Desert (Opcional)
                      </p>
                      <p className="text-[10px] text-stone-400">
                        Verme colossal de Setor Externo inteiro
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
