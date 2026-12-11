---
name: arrakis-rules-audit
description: >-
  Use this skill to audit any rule implementation in app/src/logic/ against the
  official Mahdi Solo Mode PDFs in the workspace root before marking a rule task done.
---

# Arrakis Rules Audit

Procedimento para auditar a fidelidade de regras implementadas em `app/src/logic/`.

## Passos

1. **Identifique o Escopo da Regra**
   - Mapeie o módulo em `app/src/logic/` para a seção exata em `DUNE_WFA_-_Mahdi_Solo_Mode_v1-0-1.pdf` (`0`, `1a`, `1b`, `2`, `3`, `4`, `5`, `A1`, `A2`, `A3`, `B`, `C`, `D`, `E`, `Special Rules`) e `DuneWarForArrakis_v2.1.pdf` (págs. 8–9).
2. **Extraia/Leia o Texto Original se Houver Dúvida**
   - Use `pdftotext -layout` para inspecionar a página específica do PDF ou `read_file` no PDF para inspecionar setas do fluxograma visual.
3. **Verifique Checklist de Casos de Borda**
   - Todos os critérios de desempate estão na ordem exata?
   - Regras de exceção estão tratadas (ex.: *Landsraad Ban*, *Spacing Guild Ban*, *Stacking Limit* = 6, *Central Sectors* como setor único, máx. 3 dados iguais gastos, máx. 1 Ornithopter por turno)?
   - Existe pelo menos 1 teste unitário explícito em `app/src/logic/*.test.ts` para cada ramo `YES`/`NO` da árvore de decisão?
4. **Documente Qualquer Divergência**
   - Se houver diferença entre o fluxograma visual e o texto em prosa, registre a decisão em `.agents/rules/mahdi-rules-canon.md`.
