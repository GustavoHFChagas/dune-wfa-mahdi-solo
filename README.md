# Dune: War for Arrakis — Mahdi Solo Companion

Aplicativo Web **PWA** (offline-first para Chrome no Linux e instalável no Android) que guia e automatiza o modo solo (**Mahdi Solo Mode**) de *Dune: War for Arrakis*, construído com **Arquitetura Diplomática**.

## Estrutura do Projeto

```text
.
├── .agents/
│   ├── rules/        # Regras da Arquitetura Diplomática e cânone do Mahdi Solo Mode
│   └── skills/       # Workflows do agente (feature TDD, auditoria de regras, verificação PWA)
├── .github/
│   └── workflows/    # CI + deploy automático da PWA no GitHub Pages
├── app/              # Aplicação Vite + React 19 + TypeScript + Tailwind v4 + PWA
│   └── src/
│       ├── models/       # Entidades imutáveis de domínio
│       ├── logic/        # Núcleo 100% puro (regras do Bot Mahdi + testes Vitest)
│       ├── wire/         # Schemas Zod de entrada/saída
│       ├── adapters/     # Tradutores puros Wire ↔ Models
│       ├── controllers/  # Orquestração (wiring) entre Diplomat Out e Logic
│       └── diplomat/     # Bordas impuras (ui_in, storage_out, rng_out, futuro vision_in)
└── *.pdf             # PDFs públicos de referência do jogo e modo solo
```

## Comandos Locais

```bash
cd app
npm run dev        # Servidor de desenvolvimento (Chrome Linux)
npm run lint       # Valida estilo + fronteiras da Arquitetura Diplomática
npm run typecheck  # TypeScript strict
npm test           # Testes unitários Vitest (camada logic/)
npm run build      # Build de produção PWA (gera dist/manifest.webmanifest e sw.js)
npm run preview    # Pré-visualização do build PWA
```

## Deploy no GitHub Pages (para instalar no Android)

1. Crie um repositório no GitHub e adicione como `origin`:
   ```bash
   git remote add origin https://github.com/<seu-usuario>/<seu-repo>.git
   git push -u origin main
   ```
2. Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions**.
3. O workflow `.github/workflows/deploy-pwa.yml` rodará lint, typecheck, testes e publicará a PWA automaticamente em HTTPS.
4. No Android, abra a URL no Chrome e toque em **Instalar aplicativo / Adicionar à tela inicial** para usar 100% offline na mesa.
