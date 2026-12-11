import { useEffect, useState } from 'react';
import { Compass, Shield, Swords } from 'lucide-react';
import type { GameController } from '../../controllers/game_controller';
import type { GameSession } from '../../models/game';

interface AppProps {
  readonly controller: GameController;
}

export function App({ controller }: AppProps) {
  const [session, setSession] = useState<GameSession | null>(null);

  useEffect(() => {
    void controller.loadOrCreateSession().then(setSession);
  }, [controller]);

  return (
    <div className="min-h-dvh bg-stone-950 text-amber-50 flex flex-col">
      <header className="border-b border-amber-900/40 bg-stone-900/80 backdrop-blur px-4 py-3">
        <div className="mx-auto max-w-3xl flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-amber-500">
              Dune: War for Arrakis
            </p>
            <h1 className="text-lg font-semibold text-amber-100">
              Mahdi Solo Companion
            </h1>
          </div>
          {session && (
            <span className="rounded-full border border-amber-700/50 bg-amber-950/60 px-3 py-1 text-xs font-medium text-amber-300">
              Round {session.round} · Supremacy {session.supremacy}/10
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 p-4 space-y-4">
        <section className="rounded-2xl border border-amber-900/40 bg-stone-900/70 p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-400">
            <Compass className="h-5 w-5" />
            <h2 className="text-base font-semibold">Fundação PWA + Arquitetura Diplomática pronta</h2>
          </div>
          <p className="text-sm text-stone-300 leading-relaxed">
            Estrutura offline-first configurada para Chrome (Linux) e Android. Pronto para iniciar a
            implementação da <strong>Fase 1 — Modo Guiado (Wizard Mahdi + Trackers)</strong>.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl border border-stone-800 bg-stone-950/60 p-3 flex items-start gap-3">
              <Swords className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-100">Modo Guiado (Fase 1)</p>
                <p className="text-xs text-stone-400">
                  Fluxogramas A1–E, Cartas Táticas, Dados Harkonnen, Combate e Especiaria.
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-950/60 p-3 flex items-start gap-3">
              <Shield className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-100">Bot Autônomo + Mapa (Fase 2)</p>
                <p className="text-xs text-stone-400">
                  Grafo de Arrakis, Shortest Path e mapa SVG preparado para Câmera na V2.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
