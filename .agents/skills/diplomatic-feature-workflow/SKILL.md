---
name: diplomatic-feature-workflow
description: >-
  Use this skill whenever implementing a new game rule, bot criterion, tracker,
  or UI feature in app/. Enforces vertical slices following Diplomatic Architecture
  and TDD in the pure logic layer.
---

# Diplomatic Feature Workflow

Siga esta sequência estrita para toda nova feature em `app/`:

## Passos

1. **Conferir o Cânone de Regras**
   - Consulte `.agents/rules/mahdi-rules-canon.md` e, se necessário, valide detalhes nos PDFs na raiz do workspace.
2. **Modelagem (`app/src/models/`)**
   - Defina ou estenda tipos imutáveis (`readonly`) e uniões discriminadas. Zero dependências externas.
3. **Núcleo Puro + TDD (`app/src/logic/`)**
   - Escreva os testes unitários em `app/src/logic/*.test.ts` cobrindo o fluxo feliz e os casos de borda/desempate.
   - Implemente funções puras em `app/src/logic/*.ts` (injetando dados/RNG como argumentos, nunca chamando `Math.random` ou APIs de browser).
   - Rode `npm --prefix app test` e garanta 100% de aprovação.
4. **Fronteiras (`app/src/wire/` e `app/src/adapters/`)**
   - Se a feature persiste ou importa/exporta dados, atualize schemas Zod em `wire/` e tradutores puros em `adapters/`.
   - Adicione adaptadores para ViewModel se a UI precisar de dados formatados em PT-BR + termos oficiais em inglês.
5. **Orquestração (`app/src/controllers/`)**
   - Conecte `diplomat/*_out` (storage/RNG) com `logic/` e `adapters/`.
6. **Interface (`app/src/diplomat/ui_in/`)**
   - Crie/atualize componentes React focados apenas em renderização e disparo de ações no controller.
   - Garanta usabilidade mobile-first (`390x844`) e desktop (`1280x800`).
7. **Validação Obrigatória**
   - Execute:
     - `npm --prefix app run lint` (confirma zero violações de `eslint-plugin-boundaries`)
     - `npm --prefix app run typecheck`
     - `npm --prefix app test`
     - `npm --prefix app run build`
