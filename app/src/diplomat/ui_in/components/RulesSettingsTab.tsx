import { useState } from 'react';
import {
  BookOpen,
  Download,
  HelpCircle,
  History,
  RotateCcw,
  Settings,
  Upload,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type {
  AppControlPresetId,
  AppControlsConfig,
  BotBrainId,
  ExpansionAutomationMode,
  ExpansionKey,
  GameConfig,
  GameModeId,
  GameSession,
  PossibleFuturesConfig,
} from '../../../models/game';
import { GameModeAndControlsSelector } from './GameModeAndControlsSelector';
import { MatchLogPanel } from './MatchLogPanel';
import { TableHelperContent } from './TableHelperModal';

interface RulesSettingsTabProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onSetCombatEndRule: (rule: GameConfig['combatEndRule']) => void;
  readonly onSetSoundEnabled: (enabled: boolean) => void;
  readonly onSetBotBrain: (brain: BotBrainId) => void;
  readonly onSetGameMode: (mode: GameModeId) => void;
  readonly onSetExpansionAutomationMode: (mode: ExpansionAutomationMode) => void;
  readonly onApplyAppControlPreset: (
    preset: Exclude<AppControlPresetId, 'CUSTOM'>,
  ) => void;
  readonly onToggleAppControl: (key: keyof AppControlsConfig) => void;
  readonly onToggleExpansion: (key: ExpansionKey) => void;
  readonly onSetPossibleFutures: (patch: Partial<PossibleFuturesConfig>) => void;
  readonly onClearMatchLog: () => void;
  readonly onResetSession: () => void;
  readonly onImportSessionJson: (raw: string) => Promise<boolean>;
}

const RULE_TAGS = ['TODAS', 'BOT', 'BANS', 'LÍDERES', 'CARTAS', 'VEÍCULOS'] as const;

export function RulesSettingsTab({
  controller,
  session,
  onSetCombatEndRule,
  onSetSoundEnabled,
  onSetBotBrain,
  onSetGameMode,
  onSetExpansionAutomationMode,
  onApplyAppControlPreset,
  onToggleAppControl,
  onToggleExpansion,
  onSetPossibleFutures,
  onClearMatchLog,
  onResetSession,
  onImportSessionJson,
}: RulesSettingsTabProps) {
  const [sectionView, setSectionView] = useState<'GUIDE' | 'LOG' | 'RULES'>('GUIDE');
  const [selectedTag, setSelectedTag] = useState<(typeof RULE_TAGS)[number]>('TODAS');
  const [jsonBuffer, setJsonBuffer] = useState<string>('');
  const [ioMessage, setIoMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const rules = controller.getSpecialRules();
  const filteredRules =
    selectedTag === 'TODAS'
      ? rules
      : rules.filter((rule) => rule.tag === selectedTag);

  function handleExport() {
    const exported = controller.exportSessionJson(session);
    setJsonBuffer(exported);
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(exported).then(() => {
        setIoMessage('JSON copiado para a área de transferência!');
      });
    } else {
      setIoMessage('JSON gerado abaixo — copie manualmente.');
    }
  }

  async function handleImport() {
    const ok = await onImportSessionJson(jsonBuffer);
    setIoMessage(
      ok
        ? 'Partida importada com sucesso!'
        : 'JSON inválido ou incompatível com o schema v2.',
    );
  }

  return (
    <div className="space-y-4">
      {/* Alternador: Guia de Mesa vs Histórico da Partida vs Regras Especiais Mahdi */}
      <section className="dune-card rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setSectionView('GUIDE')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition ${
              sectionView === 'GUIDE'
                ? 'bg-amber-600 text-stone-950'
                : 'border border-stone-800 bg-stone-950 text-stone-300 hover:border-amber-700/60'
            }`}
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">Guia de Mesa</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionView('LOG')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition ${
              sectionView === 'LOG'
                ? 'bg-amber-600 text-stone-950'
                : 'border border-stone-800 bg-stone-950 text-stone-300 hover:border-amber-700/60'
            }`}
          >
            <History className="h-4 w-4 shrink-0" />
            <span className="truncate">
              Histórico ({session.matchLog.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSectionView('RULES')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-bold transition ${
              sectionView === 'RULES'
                ? 'bg-amber-600 text-stone-950'
                : 'border border-stone-800 bg-stone-950 text-stone-300 hover:border-amber-700/60'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span className="truncate">Regras Mahdi</span>
          </button>
        </div>

        {sectionView === 'GUIDE' ? (
          <TableHelperContent />
        ) : sectionView === 'LOG' ? (
          <MatchLogPanel
            entries={session.matchLog}
            onClearLog={onClearMatchLog}
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {RULE_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    selectedTag === tag
                      ? 'bg-amber-600 text-stone-950'
                      : 'border border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredRules.map((rule) => (
                <article
                  key={rule.id}
                  className="rounded-xl border border-stone-800 bg-stone-950/80 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-amber-100">
                      {rule.title}
                    </h3>
                    <span className="rounded bg-amber-950/90 border border-amber-800/50 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      {rule.tag}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-amber-200/90">{rule.summary}</p>
                  <ul className="space-y-1 text-xs text-stone-300">
                    {rule.details.map((line) => (
                      <li key={line}>• {line}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Configurações & Transferência de Partida */}
      <section className="dune-card rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2 text-amber-400">
          <Settings className="h-5 w-5" />
          <h2 className="text-sm font-semibold uppercase tracking-wider">
            Modo de Jogo, Expansões &amp; Controle no App
          </h2>
        </div>

        <GameModeAndControlsSelector
          controller={controller}
          session={session}
          onSetGameMode={onSetGameMode}
          onSetExpansionAutomationMode={onSetExpansionAutomationMode}
          onApplyAppControlPreset={onApplyAppControlPreset}
          onToggleAppControl={onToggleAppControl}
          onToggleExpansion={onToggleExpansion}
          onSetPossibleFutures={onSetPossibleFutures}
        />

        <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3.5 space-y-2">
          <p className="text-xs font-semibold text-amber-100">
            Critério de encerramento de ataque Harkonnen (divergência entre PDFs)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSetCombatEndRule('OFFICIAL_HALF')}
              className={`rounded-xl border p-3 text-left text-xs transition ${
                session.config.combatEndRule === 'OFFICIAL_HALF'
                  ? 'border-amber-500 bg-amber-950/50 text-amber-100'
                  : 'border-stone-800 bg-stone-900 text-stone-400'
              }`}
            >
              <div className="font-bold">Oficial EOG v2.1 (Padrão)</div>
              <div className="text-[11px] mt-0.5 opacity-80">
                Cessa ataque quando poder individual Harkonnen ≤ metade do Atreides.
              </div>
            </button>
            <button
              type="button"
              onClick={() => onSetCombatEndRule('FLOWCHART_STRICT')}
              className={`rounded-xl border p-3 text-left text-xs transition ${
                session.config.combatEndRule === 'FLOWCHART_STRICT'
                  ? 'border-amber-500 bg-amber-950/50 text-amber-100'
                  : 'border-stone-800 bg-stone-900 text-stone-400'
              }`}
            >
              <div className="font-bold">Fluxograma Estrito (PDF v1.0.1)</div>
              <div className="text-[11px] mt-0.5 opacity-80">
                Cessa ataque quando Combat Power base Harkonnen ≤ Atreides.
              </div>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3.5 space-y-2">
          <p className="text-xs font-semibold text-amber-100">
            Cérebro de IA do Oponente Harkonnen
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {controller.getBotBrainProfiles().map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => onSetBotBrain(profile.id)}
                className={`rounded-xl border p-2.5 text-left text-xs transition ${
                  session.config.botBrain === profile.id
                    ? 'border-amber-500 bg-amber-950/50 text-amber-100'
                    : 'border-stone-800 bg-stone-900 text-stone-400 hover:border-stone-700'
                }`}
              >
                <div className="font-bold">{profile.namePt}</div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {profile.taglinePt}
                </div>
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-950/80 px-3.5 py-3 text-xs text-stone-200 cursor-pointer">
          <div>
            <p className="font-semibold text-amber-100">
              Feedback Sonoro Sutil (WebAudio Offline)
            </p>
            <p className="text-[11px] text-stone-400">
              Toca um toque discreto ao rolar dados, aplicar jogadas, reivindicar Prescience ou vencer.
            </p>
          </div>
          <input
            type="checkbox"
            checked={session.config.soundEnabled}
            onChange={(e) => onSetSoundEnabled(e.target.checked)}
            className="h-4 w-4 accent-amber-500"
          />
        </label>

        {/* Export / Import JSON */}
        <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3.5 space-y-2">
          <p className="text-xs font-semibold text-amber-100">
            Exportar / Importar Partida (Linux ↔ Android)
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-700/60 bg-amber-950/60 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar JSON
            </button>
            <button
              type="button"
              onClick={() => void handleImport()}
              disabled={jsonBuffer.trim().length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-700 disabled:opacity-40"
            >
              <Upload className="h-3.5 w-3.5" />
              Importar JSON
            </button>
          </div>
          <textarea
            value={jsonBuffer}
            onChange={(e) => setJsonBuffer(e.target.value)}
            rows={4}
            placeholder="Cole aqui o JSON exportado de outro dispositivo..."
            className="w-full rounded-lg border border-stone-800 bg-stone-900 p-2 font-mono text-[11px] text-stone-200"
          />
          {ioMessage && <p className="text-xs text-amber-300">{ioMessage}</p>}
        </div>

        {/* Reset Partida */}
        <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-red-200">Reiniciar Partida</p>
            <p className="text-[11px] text-stone-400">
              Zera Round, Supremacy, TSMF, Tanque e reembaralha Cartas Táticas.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-800 bg-red-950/80 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Nova Partida
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-semibold text-stone-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetSession();
                }}
                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
              >
                Confirmar Reset
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
