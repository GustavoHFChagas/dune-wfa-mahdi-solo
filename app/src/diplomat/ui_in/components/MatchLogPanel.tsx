import { useState } from 'react';
import { History, Trash2 } from 'lucide-react';
import type { MatchLogCategory, MatchLogEntry } from '../../../models/game';

interface MatchLogPanelProps {
  readonly entries: readonly MatchLogEntry[];
  readonly onClearLog: () => void;
}

const CATEGORY_FILTERS: readonly {
  readonly id: 'ALL' | MatchLogCategory;
  readonly label: string;
}[] = [
  { id: 'ALL', label: 'Tudo' },
  { id: 'ROUND', label: 'Round' },
  { id: 'BOT_DIE', label: 'Dados Bot' },
  { id: 'BOT_CARD', label: 'Cartas Bot' },
  { id: 'MAP', label: 'Mapa' },
  { id: 'COMBAT', label: 'Combate' },
  { id: 'ATREIDES', label: 'Atreides' },
  { id: 'SPICE', label: 'Especiaria' },
];

const CATEGORY_STYLES: Record<MatchLogCategory, string> = {
  ROUND: 'border-amber-700/60 bg-amber-950/50 text-amber-200',
  BOT_DIE: 'border-red-800/60 bg-red-950/50 text-red-200',
  BOT_CARD: 'border-purple-700/60 bg-purple-950/50 text-purple-200',
  MAP: 'border-sky-700/60 bg-sky-950/50 text-sky-200',
  COMBAT: 'border-rose-700/60 bg-rose-950/50 text-rose-200',
  ATREIDES: 'border-emerald-700/60 bg-emerald-950/50 text-emerald-200',
  SPICE: 'border-yellow-700/60 bg-yellow-950/50 text-yellow-200',
};

export function MatchLogPanel({ entries, onClearLog }: MatchLogPanelProps) {
  const [filter, setFilter] = useState<'ALL' | MatchLogCategory>('ALL');

  const filtered = [...entries]
    .reverse()
    .filter((entry) => filter === 'ALL' || entry.category === filter);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-300">
          <History className="h-4 w-4" />
          <h3 className="text-xs font-bold uppercase tracking-wider">
            Histórico da Partida ({entries.length} eventos)
          </h3>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearLog}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-stone-300 hover:bg-stone-800"
          >
            <Trash2 className="h-3 w-3" />
            Limpar Log
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORY_FILTERS.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setFilter(cat.id)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              filter === cat.id
                ? 'bg-amber-600 text-stone-950'
                : 'border border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-stone-800 bg-stone-950/70 p-4 text-center text-xs text-stone-500">
          Nenhum evento registrado ainda para este filtro. Conforme você sorteia cartas, rola dados do Bot ou aplica jogadas, o histórico aparece aqui automaticamente!
        </p>
      ) : (
        <ol className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
          {filtered.map((entry) => (
            <li
              key={entry.id}
              className="rounded-xl border border-stone-800/90 bg-stone-950/80 px-3 py-2 flex items-start gap-2.5 text-xs"
            >
              <span className="rounded bg-stone-900 border border-stone-700 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 shrink-0 dune-tech">
                R{entry.round}
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${CATEGORY_STYLES[entry.category]}`}
              >
                {entry.category}
              </span>
              <span className="text-stone-200 leading-relaxed">{entry.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
