import { useState } from 'react';
import { ArrowLeft, Compass, RotateCcw, Swords } from 'lucide-react';
import { WIZARD_FLOW_LABELS } from '../../../adapters/labels_adapter';
import type { GameController } from '../../../controllers/game_controller';
import type { WizardFlowId } from '../../../models/game';
import {
  DeploymentIcon,
  HarvesterIcon,
  HouseIcon,
  MentatIcon,
  OrnithopterIcon,
  StrategyIcon,
} from './DuneIcons';

function WizardFlowIcon({
  flow,
  className = 'h-3.5 w-3.5',
}: {
  readonly flow: WizardFlowId;
  readonly className?: string;
}) {
  switch (flow) {
    case '1A_HARVESTERS':
      return <HarvesterIcon className={className} />;
    case '1B_AIR_VEHICLES':
      return <OrnithopterIcon className={className} />;
    case 'A_LEADERSHIP_STRATEGY':
      return <StrategyIcon className={className} />;
    case 'B_DEPLOYMENT':
      return <DeploymentIcon className={className} />;
    case 'C_MENTAT':
      return <MentatIcon className={className} />;
    case 'D_HOUSE':
      return <HouseIcon className={className} />;
    case 'E_COMBAT':
      return <Swords className={className} />;
  }
}

interface WizardPanelProps {
  readonly controller: GameController;
  readonly activeFlow: WizardFlowId;
  readonly activeNodeId: string;
  readonly onSelectFlow: (flow: WizardFlowId) => void;
  readonly onNavigateNode: (nextNodeId: string) => void;
}

const FLOW_ORDER: readonly WizardFlowId[] = [
  '1A_HARVESTERS',
  '1B_AIR_VEHICLES',
  'A_LEADERSHIP_STRATEGY',
  'B_DEPLOYMENT',
  'C_MENTAT',
  'D_HOUSE',
  'E_COMBAT',
];

export function WizardPanel({
  controller,
  activeFlow,
  activeNodeId,
  onSelectFlow,
  onNavigateNode,
}: WizardPanelProps) {
  const [history, setHistory] = useState<string[]>([]);
  const node = controller.getWizardNode(activeNodeId);

  function handleFlowChange(flow: WizardFlowId) {
    setHistory([]);
    onSelectFlow(flow);
  }

  function handleChooseOption(nextNodeId: string) {
    setHistory((prev) => [...prev, node.id]);
    onNavigateNode(nextNodeId);
  }

  function handleBack() {
    const prevId = history[history.length - 1];
    if (!prevId) return;
    setHistory((prev) => prev.slice(0, -1));
    onNavigateNode(prevId);
  }

  function handleReset() {
    setHistory([]);
    onSelectFlow(activeFlow);
  }

  return (
    <section className="rounded-2xl border border-amber-800/50 bg-stone-900/80 p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-400">
          <Compass className="h-5 w-5" />
          <h3 className="text-sm font-semibold uppercase tracking-wider">
            Wizard Mahdi (Fluxogramas)
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:bg-stone-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1.5 text-xs font-medium text-stone-300 hover:bg-stone-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Início
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FLOW_ORDER.map((flow) => {
          const selected = node.flowId === flow;
          return (
            <button
              key={flow}
              type="button"
              onClick={() => handleFlowChange(flow)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                selected
                  ? 'bg-amber-600 text-stone-950 font-semibold'
                  : 'border border-stone-800 bg-stone-950/70 text-stone-300 hover:border-amber-700/60'
              }`}
            >
              <WizardFlowIcon flow={flow} className="h-3.5 w-3.5 shrink-0" />
              {WIZARD_FLOW_LABELS[flow]}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-amber-700/40 bg-stone-950/80 p-4 space-y-3">
        <span className="inline-block rounded-md bg-amber-950/90 border border-amber-700/50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-300">
          {node.badge}
        </span>

        <h4 className="text-base font-semibold text-amber-50 leading-snug">
          {node.title}
        </h4>

        <p className="text-sm text-stone-300 leading-relaxed">{node.body}</p>

        {node.bullets && node.bullets.length > 0 && (
          <ul className="space-y-1.5 rounded-lg bg-stone-900/80 p-3 text-xs text-stone-200 border border-stone-800">
            {node.bullets.map((item) => (
              <li key={item} className="leading-relaxed">
                • {item}
              </li>
            ))}
          </ul>
        )}

        {node.reminder && (
          <p className="rounded-lg border border-amber-900/60 bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
            <strong>Atenção:</strong> {node.reminder}
          </p>
        )}

        {node.options && node.options.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
            {node.options.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => handleChooseOption(opt.nextNodeId)}
                className={`min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-semibold text-left transition ${
                  opt.tone === 'primary'
                    ? 'bg-amber-600 text-stone-950 hover:bg-amber-500'
                    : 'border border-stone-700 bg-stone-800/90 text-stone-100 hover:bg-stone-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {node.isTerminal && (
          <div className="pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="w-full sm:w-auto min-h-[44px] rounded-xl border border-amber-700/60 bg-amber-950/60 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-900/60"
            >
              Reiniciar este fluxograma
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
