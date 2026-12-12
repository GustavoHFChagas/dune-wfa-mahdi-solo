---
description: Regra de fluxo Git com branches separadas e Pull Requests descritivos neste repositório.
---

# Fluxo Git & Pull Requests

- **Não dar push direto na `main`**. Toda nova mudança (feature, fix, CI, refactor ou docs) deve nascer em uma branch dedicada (`feat/...`, `fix/...`, `chore/...`, `refactor/...`) criada a partir da `main`.
- Validar localmente (`npm --prefix app run lint`, `typecheck`, `test` e `build`) antes do push da branch.
- Abrir **Pull Request** com título semântico e descrição estruturada (Resumo, Alterações, Validação).
