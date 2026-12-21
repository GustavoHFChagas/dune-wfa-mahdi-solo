import type { BoardState } from '../models/board';
import type {
  ImperiumBanSpec,
  ImperiumFaction,
  LegionComposition,
  StackingViolation,
} from '../models/game';
import { ARRAKIS_AREAS, countLegionUnits } from './arrakis_map';

export const BASE_STACKING_LIMIT = 6;
export const CHOAM_STACKING_LIMIT = 5;

/**
 * Catálogo oficial dos 3 cartões de Imperium Ban (The Spice Must Flow).
 * Um ban torna-se permanente assim que o marcador da respectiva facção atinge o fundo (passo 0).
 */
export const IMPERIUM_BAN_SPECS: Record<ImperiumFaction, ImperiumBanSpec> = {
  CHOAM: {
    faction: 'CHOAM',
    cardNameEn: 'Higher Costs of Maintenance',
    officialTextEn: 'Your Legion stacking limit is reduced to 5 Units.',
    soloEffectPt:
      'O Stacking Limit das Legiões Harkonnen (Bot) cai de 6 para 5 Units por área. FAQ 3.1: legiões que já tenham 6 Units devem remover o excesso imediatamente.',
    mechanicalNotePt:
      'Aplicado automaticamente pelo Bot Autônomo em Deployment, fusão, movimentação e verificação retroativa no tabuleiro.',
  },
  SPACING_GUILD: {
    faction: 'SPACING_GUILD',
    cardNameEn: 'Prohibitive Price for Weather Satellites',
    officialTextEn: 'You cannot take Scouting actions.',
    soloEffectPt:
      'No Mahdi Solo: quando o jogador Atreides revelar voluntariamente um Sietch ou Deployment Token, o Bot NÃO adiciona 1 carta ao Reinforcements Deck.',
    mechanicalNotePt:
      'Harkonnen também não realiza ações de Scouting enquanto este ban estiver ativo.',
  },
  LANDSRAAD: {
    faction: 'LANDSRAAD',
    cardNameEn: 'The Forms Must Be Obeyed',
    officialTextEn:
      'You cannot discard Planning cards to add Combat dice during battles.',
    soloEffectPt:
      'No Mahdi Solo: o Bot Harkonnen NÃO pode descartar cartas do Reinforcements Deck para adicionar Combat Dice em batalhas (Critério E).',
    mechanicalNotePt:
      'Aplicado automaticamente na Calculadora de Combate (bloqueia o descarte de reforços).',
  },
};

export function getImperiumBanSpec(faction: ImperiumFaction): ImperiumBanSpec {
  return IMPERIUM_BAN_SPECS[faction];
}

/**
 * CHOAM Ban vincula apenas o jogador Harkonnen ("Your Legion stacking limit...").
 */
export function getHarkonnenStackingLimit(
  activeBans: readonly ImperiumFaction[],
): number {
  return activeBans.includes('CHOAM')
    ? CHOAM_STACKING_LIMIT
    : BASE_STACKING_LIMIT;
}

export function getAtreidesStackingLimit(): number {
  return BASE_STACKING_LIMIT;
}

export function isCombatReinforcementsBanned(
  activeBans: readonly ImperiumFaction[],
): boolean {
  return activeBans.includes('LANDSRAAD');
}

export function isScoutingBanned(
  activeBans: readonly ImperiumFaction[],
): boolean {
  return activeBans.includes('SPACING_GUILD');
}

/**
 * FAQ 3.1 (Core Game): Quando CHOAM Ban ativa (SL=5), qualquer Legião Harkonnen
 * que já esteja acima do limite deve remover unidades excedentes imediatamente.
 */
export function findHarkonnenStackingViolations(
  board: BoardState,
  activeBans: readonly ImperiumFaction[],
): readonly StackingViolation[] {
  const limit = getHarkonnenStackingLimit(activeBans);
  const violations: StackingViolation[] = [];

  for (const area of ARRAKIS_AREAS) {
    const state = board.areas[area.id];
    const legion = state?.harkonnenLegion;
    if (!legion) continue;
    const currentUnits = countLegionUnits(legion);
    if (currentUnits > limit) {
      violations.push({
        areaId: area.id,
        areaName: area.name,
        currentUnits,
        limit,
        excessUnits: currentUnits - limit,
      });
    }
  }

  return violations;
}

/**
 * Remove unidades excedentes das legiões Harkonnen acima do Stacking Limit atual,
 * sacrificando primeiro unidades de menor valor (Regular → Deployment Token → Elite → Sardaukar).
 */
export function trimHarkonnenStackingViolations(
  board: BoardState,
  activeBans: readonly ImperiumFaction[],
): {
  readonly nextBoard: BoardState;
  readonly removedSummaryPt: readonly string[];
} {
  const violations = findHarkonnenStackingViolations(board, activeBans);
  if (violations.length === 0) {
    return { nextBoard: board, removedSummaryPt: [] };
  }

  const nextAreas = { ...board.areas };
  const removedSummaryPt: string[] = [];

  for (const v of violations) {
    const prevArea = nextAreas[v.areaId];
    const leg = prevArea?.harkonnenLegion;
    if (!prevArea || !leg) continue;

    let toRemove = v.excessUnits;
    let regularUnits = leg.regularUnits;
    let deploymentTokens = leg.deploymentTokens;
    let eliteUnits = leg.eliteUnits;
    let specialEliteUnits = leg.specialEliteUnits;

    const cutRegular = Math.min(regularUnits, toRemove);
    regularUnits -= cutRegular;
    toRemove -= cutRegular;

    const cutTokens = Math.min(deploymentTokens, toRemove);
    deploymentTokens -= cutTokens;
    toRemove -= cutTokens;

    const cutElite = Math.min(eliteUnits, toRemove);
    eliteUnits -= cutElite;
    toRemove -= cutElite;

    const cutSardaukar = Math.min(specialEliteUnits, toRemove);
    specialEliteUnits -= cutSardaukar;
    toRemove -= cutSardaukar;

    const trimmed: LegionComposition = {
      ...leg,
      regularUnits,
      deploymentTokens,
      eliteUnits,
      specialEliteUnits,
    };

    nextAreas[v.areaId] = {
      ...prevArea,
      harkonnenLegion: trimmed,
    };
    removedSummaryPt.push(
      `${v.areaName}: -${v.excessUnits} unidade(s) excedente(s) → ${v.limit}/${v.limit} SL`,
    );
  }

  return {
    nextBoard: { ...board, areas: nextAreas },
    removedSummaryPt,
  };
}
