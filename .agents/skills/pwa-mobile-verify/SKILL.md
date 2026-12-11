---
name: pwa-mobile-verify
description: >-
  Use this skill to verify the PWA build, offline Service Worker behavior, and
  responsive layout across Linux Chrome desktop and Android mobile viewports.
---

# PWA & Mobile Verification

Procedimento para validar a qualidade do app antes de releases ou fechamento de fase.

## Passos

1. **Build de Produção**
   - Rode `npm --prefix app run build`.
   - Confirme geração de `app/dist/manifest.webmanifest` e Service Worker (`sw.js`).
2. **Validação de Testes E2E (Desktop + Mobile)**
   - Rode `npm --prefix app run test:e2e` (ou use o Playwright MCP contra `vite preview`).
   - Verifique dois viewports:
     - Desktop Chrome Linux: `1280x800`
     - Mobile Android: `390x844` (sem scroll horizontal indesejado, botões com área de toque confortável >= 44px).
3. **Checklist PWA Offline**
   - Nenhum erro ou warning crítico no console do navegador.
   - Service Worker registrado e ativo em `vite preview`.
   - Estado da partida persiste após reload (IndexedDB).
4. **GitHub Pages Base Path**
   - Confirme que o build com `VITE_BASE_PATH=/<repo-name>/ npm --prefix app run build` gera caminhos relativos válidos no `index.html` e no `manifest.webmanifest`.
