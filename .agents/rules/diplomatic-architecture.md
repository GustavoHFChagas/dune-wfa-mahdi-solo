---
description: Regras estritas da Arquitetura Diplomática em app/src/ para garantir núcleo funcional puro e isolamento de efeitos colaterais.
---

# Arquitetura Diplomática — Regras de Camadas (`app/src/`)

Toda implementação em `app/src/` segue estritamente estas 6 camadas:

1. **`models/`** — Entidades, tipos e constantes imutáveis do domínio.
   - Pode importar: apenas `models/`.
   - Proibido: React, Zod, Browser APIs, qualquer outra camada.
2. **`logic/`** — Núcleo funcional 100% puro (regras do Mahdi Solo Mode, cálculos, pathfinding, máquinas de estado).
   - Pode importar: `models/` e `logic/`.
   - Proibido: `wire/`, `adapters/`, `controllers/`, `diplomat/`, React, `Math.random()`, `Date.now()`, `localStorage`, `indexedDB`, `fetch`.
   - Toda fonte de aleatoriedade (dados, embaralhamento) entra como parâmetro explícito vindo do `controller`.
3. **`wire/`** — Contratos serializáveis externos com schemas **Zod** (persistência, JSON do mapa, exportação/importação, detecções da câmera na V2).
   - Pode importar: `wire/` e `zod`.
4. **`adapters/`** — Transformadores puros entre `wire/` ↔ `models/` e `models/` → ViewModels para a UI.
   - Pode importar: `models/`, `wire/` e `adapters/`.
   - Proibido: efeitos colaterais, `controllers/`, `diplomat/`.
5. **`controllers/`** — Orquestração (wiring) entre efeitos colaterais (`diplomat/*_out`), `adapters/` e `logic/`.
   - Pode importar: `models/`, `logic/`, `adapters/`, `wire/`, `controllers/` e portas `diplomat/*_out`.
   - Proibido: componentes React (`diplomat/ui_in/`).
6. **`diplomat/`** — Toda fronteira impura (I/O, Side Effects):
   - `diplomat/rng_out.ts`: geração aleatória real (com alternativa determinística seedada para testes).
   - `diplomat/storage_out.ts`: persistência offline (IndexedDB).
   - `diplomat/ui_in/`: componentes React, hooks finos e Mapa SVG. Componentes **nunca** implementam regras de jogo — apenas chamam `controllers/` e renderizam estado/ViewModels.
   - `diplomat/vision_in/` *(V2)*: captura de câmera e inferência CV.

## Validação Obrigatória

- Sempre rode `npm run lint`, `npm run typecheck` e `npm test` dentro de `app/` após alterações.
- Nunca desative regras de `boundaries/element-types` com `eslint-disable`.
