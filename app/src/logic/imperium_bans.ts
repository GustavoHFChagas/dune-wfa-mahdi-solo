import type { ImperiumBanSpec, ImperiumFaction } from '../models/game';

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
      'O Stacking Limit das Legiões Harkonnen (Bot) cai de 6 para 5 Units por área. Legiões Atreides continuam com limite 6.',
    mechanicalNotePt:
      'Aplicado automaticamente pelo Bot Autônomo em Deployment, fusão de legiões e movimentação.',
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
