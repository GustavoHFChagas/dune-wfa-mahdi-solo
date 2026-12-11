---
description: Diretrizes centrais do projeto Dune: War for Arrakis — Mahdi Solo Companion (Arquitetura Diplomática, PWA, PT-BR + termos oficiais em inglês).
---

# Dune: War for Arrakis — Mahdi Solo Companion

Aplicativo Web PWA (Chrome Linux + Android offline) para auxiliar e automatizar o modo solo (**Mahdi Solo Mode**) de *Dune: War for Arrakis*.

## Estrutura do Repositório

- Raiz (`/`): PDFs públicos de referência do jogo + documentação/customizações em `.agents/`.
- `app/`: Código-fonte da aplicação Vite + React + TypeScript + Tailwind CSS v4 + PWA.

## Convenções Obrigatórias

1. **Arquitetura Diplomática**: Todo código em `app/src/` DEVE respeitar estritamente as 6 camadas descritas em `.agents/rules/diplomatic-architecture.md` e validadas por `eslint-plugin-boundaries`.
2. **Idioma da UI**: Interface em **Português (PT-BR)**, preservando os termos canônicos do jogo em inglês (*Sietch*, *Settlement*, *Harvester*, *Carryall*, *Ornithopter*, *Target Sietch*, *Harvesting Sector*, *Supremacy*, *Prescience*, *The Spice Must Flow*, *Regeneration Tank*, *Deployment Token*, *Reinforcements Deck*, *Imperium Ban*, *Combat Power*, *Stacking Limit*).
3. **Pureza e TDD na camada `logic/`**: Toda regra de negócio do Bot Harkonnen deve ser função pura (sem I/O, sem `Math.random`, sem `Date.now`, sem React) e acompanhada de testes unitários no Vitest.
4. **Mobile-first & Offline-first**: Toda tela deve funcionar perfeitamente em viewport mobile Android (`390x844`) e desktop Linux Chrome (`1280x800`), 100% offline.
5. **Escopo da V1**: Core + Mahdi Solo Mode (Fase 1: Modo Guiado + Trackers; Fase 2: Mapa SVG + Bot Autônomo). A arquitetura já isola a borda `diplomat/vision_in/` para visão computacional na V2.
