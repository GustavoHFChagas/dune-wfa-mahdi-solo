import {
  IMPERIUM_FACTIONS,
  type ImperiumFaction,
  type ImperiumStep,
  type ImperiumTrackLevels,
  type SpiceHarvestPlan,
} from '../models/game';

const COST_TO_MAINTAIN = 2;
const EXTRA_COST_TO_RAISE = 1; // Total 3 para subir 1 passo

/**
 * Fase 4 (Spice Harvesting — Mahdi Solo Mode):
 * 1. Soma Especiaria coletada + Spice Reserve (0 ou 1).
 * 2. Gasta 2 pontos por marcador Imperium para evitar queda, começando pelos mais baixos.
 * 3. Se todos já estavam no topo (step 4) e houve sobra (7+ de especiaria total),
 *    mantém todos no topo (6) e avança Supremacy +1 (consome 1 excesso; se sobrar >=1, reserva 1).
 * 4. Caso contrário, com especiaria restante após manter todos, gasta +1 por marcador
 *    para subir 1 passo, começando pelos mais baixos.
 * 5. Marcadores que não foram mantidos descem 1 passo (mín. 0) e ativam seu Imperium Ban.
 *    Marcadores já no passo 0 também mantêm o Ban ativo.
 * 6. Se ainda sobrar >= 1 ponto não gasto, guarda 1 no Spice Reserve.
 */
export function calculateSpiceHarvestPlan(
  collectedSpice: number,
  currentSpiceReserve: 0 | 1,
  currentLevels: ImperiumTrackLevels,
): SpiceHarvestPlan {
  const totalSpiceAvailable = Math.max(0, Math.floor(collectedSpice)) + currentSpiceReserve;
  let remainingSpice = totalSpiceAvailable;

  // Ordena facções do passo mais baixo para o mais alto (ordem determinística em empate)
  const orderedFactions: ImperiumFaction[] = [...IMPERIUM_FACTIONS].sort(
    (a, b) => currentLevels[a] - currentLevels[b],
  );

  const maintained = new Set<ImperiumFaction>();
  let spentToMaintain = 0;
  let spentToRaise = 0;
  let spentForSupremacy = 0;
  let supremacyGained = 0;
  const summarySteps: string[] = [];

  const nextLevels: Record<ImperiumFaction, ImperiumStep> = {
    CHOAM: currentLevels.CHOAM,
    SPACING_GUILD: currentLevels.SPACING_GUILD,
    LANDSRAAD: currentLevels.LANDSRAAD,
  };

  // Passo 1: Evitar queda (2 por marcador, dos mais baixos primeiro)
  for (const faction of orderedFactions) {
    if (remainingSpice >= COST_TO_MAINTAIN) {
      remainingSpice -= COST_TO_MAINTAIN;
      spentToMaintain += COST_TO_MAINTAIN;
      maintained.add(faction);
      summarySteps.push(`Manter ${faction} no passo ${currentLevels[faction]} (-2 Spice)`);
    }
  }

  const allAtTop = IMPERIUM_FACTIONS.every((f) => currentLevels[f] === 4);
  const allMaintained = maintained.size === IMPERIUM_FACTIONS.length;

  // Passo 2: Todos no topo e sobrou especiaria (7+ total) -> +1 Supremacy
  if (allAtTop && allMaintained && remainingSpice >= 1) {
    supremacyGained = 1;
    // Na regra solo, 7+ spice gera +1 Supremacy; qualquer sobra acima disso vai até máx. 1 p/ reserva
    spentForSupremacy = 1;
    remainingSpice -= 1;
    summarySteps.push(
      'Todos os marcadores no topo com 7+ Spice: avançar Supremacy +1 passo',
    );
  } else if (allMaintained && remainingSpice >= EXTRA_COST_TO_RAISE) {
    // Passo 3: Subir marcadores (mais baixos primeiro, máx. 1 passo cada, até step 4)
    for (const faction of orderedFactions) {
      if (remainingSpice >= EXTRA_COST_TO_RAISE && nextLevels[faction] < 4) {
        remainingSpice -= EXTRA_COST_TO_RAISE;
        spentToRaise += EXTRA_COST_TO_RAISE;
        nextLevels[faction] = (nextLevels[faction] + 1) as ImperiumStep;
        summarySteps.push(
          `Subir ${faction} para o passo ${nextLevels[faction]} (-1 Spice adicional; total 3)`,
        );
      }
    }
  }

  // Passo 4: Queda dos não mantidos e ativação de Imperium Bans
  const droppedFactions: ImperiumFaction[] = [];
  const activeBansSet = new Set<ImperiumFaction>();

  for (const faction of orderedFactions) {
    if (!maintained.has(faction)) {
      const droppedTo = Math.max(0, nextLevels[faction] - 1) as ImperiumStep;
      nextLevels[faction] = droppedTo;
      droppedFactions.push(faction);
      activeBansSet.add(faction);
      summarySteps.push(
        `${faction} cai para o passo ${droppedTo} → ativa ${faction} Imperium Ban`,
      );
    } else if (nextLevels[faction] === 0) {
      activeBansSet.add(faction);
      summarySteps.push(`${faction} permanece no fundo (passo 0) → Ban continua ativo`);
    }
  }

  // Passo 5: Reserva de Especiaria (máx. 1)
  const newSpiceReserve: 0 | 1 = remainingSpice >= 1 ? 1 : 0;
  if (newSpiceReserve === 1) {
    summarySteps.push('Guardar 1 Spice restante no Spice Reserve');
  }

  return {
    totalSpiceAvailable,
    spentToMaintain,
    spentToRaise,
    spentForSupremacy,
    supremacyGained,
    newLevels: {
      CHOAM: nextLevels.CHOAM,
      SPACING_GUILD: nextLevels.SPACING_GUILD,
      LANDSRAAD: nextLevels.LANDSRAAD,
    },
    droppedFactions,
    activeBans: IMPERIUM_FACTIONS.filter((f) => activeBansSet.has(f)),
    newSpiceReserve,
    summarySteps,
  };
}
