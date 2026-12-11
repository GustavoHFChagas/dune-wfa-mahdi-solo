---
description: Referência canônica de regras do Mahdi Solo Mode e decisões de desambiguação entre os PDFs oficiais na raiz do workspace.
---

# Cânone de Regras — Mahdi Solo Mode

Fontes de referência na raiz do projeto:
- `DUNE_WFA_-_Mahdi_Solo_Mode_v1-0-1.pdf` (fluxograma visual 14 págs.)
- `DuneWarForArrakis_v2.1.pdf` (regras em prosa do Mahdi Solo Mode nas págs. 8–9)
- `DuneMapToolv9Atreides.pdf` (mapa oficial de setores, áreas, terrenos, Settlements, Sietches e Air Zones)
- `Dune-WIP-Rulebook.pdf` (manual base)

## Regras-Chave e Desambiguações Canônicas

1. **Facções**: Jogador controla **Atreides**; Bot controla **Harkonnen** (House Harkonnen + Corrino Ally).
2. **Cartas Táticas (8 cartas)**:
   - Início do round: revelar 2 cartas de Prescience (não 3).
   - Sacar 1ª Carta Tática = **Harvesting Sector (`[HS]`)**.
   - Sacar 2ª Carta Tática = **Target Sietch (`[TS]`)**. Se `[TS]` estiver no mesmo setor que `[HS]` ou já tiver sido destruído, descartar e sacar outra.
   - Nas 2 cartas de **Central Sectors**, os 4 setores centrais são considerados como um único setor para essa regra.
   - Se `[TS]` for destruído durante o round, descartar e sacar novo `[TS]` seguindo os mesmos critérios.
3. **Dados de Ação Harkonnen**:
   - Rolados **1 por vez** após cada turno Atreides (não todos de uma vez).
   - Se já houver **3 dados gastos** com a mesma face no dashboard Harkonnen, rolar novamente até sair outra face.
   - A cada dado gasto pelo Bot, avançar qualquer Named Leader Harkonnen no **Regeneration Tank** em 1 espaço.
   - **Bene Gesserit Token**: sempre que Harkonnen ganharia um token BG, em vez disso pega 1 Action Die travado de *The Spice Must Flow* e move para unused Action Dice (se não houver, +1 Supremacy).
4. **Combat Power**:
   - Base: Regular/Elite/Sardaukar/Fedaykin Unit = `1 pt`, Leader (Generic ou Named) = `1 pt`, Deployment Token = `2 pts`. Rank de Sietch **não** entra no Combat Power.
   - Desempate (ou valor individual de unidade): Generic Leader = `1 pt`, Regular Unit ou Named Leader = `2 pts`, Elite Unit = `3 pts`, Sardaukar/Fedaykin Unit = `4 pts`.
5. **Combate (`E`) e Divergência Documentada**:
   - Harkonnen nunca recua e **não** sofre 1 hit para continuar atacando Sietch.
   - Antes de rolar, descarta cartas do **Reinforcements Deck** suficientes para atingir 6 dados de combate (exceto se **Landsraad Ban** estiver ativo).
   - Prioridade de baixas: (1) Eliminar Leaders (Bashar primeiro) até sobrar 1 (idealmente Named) → (2) Trocar Elite por Regular → (3) Trocar Sardaukar por Regular → (4) Eliminar Regular (se restaria apenas 1 Leader sem unidades, eliminar o Leader antes da última unidade Regular).
   - **Fim do ataque (divergência entre PDFs)**: Usar como padrão a regra oficial em prosa (`DuneWarForArrakis_v2.1.pdf`, pág. 9): Harkonnen cessa o ataque quando, no início de um round de combate, seu Combat Power (valor individual) for `<= metade` do Combat Power do oponente. Expor configuração opcional "Modo Fluxograma Estrito (`<=`)" nas opções da partida.
6. **Ornithopters no Solo**:
   - Não podem ser usados para Scouting no modo solo.
   - Máximo de 1 Ornithopter por turno para movimento/ataque (e não podem ser usados para atacar Legiões em `A2`, apenas Sietches em `A1` ou mover em `A3`).
   - Impedem revelação voluntária (Guerrilla Training) de Sietch ou Atreides Deployment Token em setores conectados.
7. **Fim do Round**:
   - Avançar Supremacy +1 passo; reembaralhar todas as 8 Cartas Táticas; nunca descartar cartas do Reinforcements Deck; nunca substituir Named Leaders Harkonnen no tabuleiro.
