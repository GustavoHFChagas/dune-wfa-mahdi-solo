import {
  HARKONNEN_ACTION_DIE_FACES,
  IMPERIUM_FACTIONS,
  MAX_SPENT_DICE_PER_FACE,
  TOTAL_HARKONNEN_DICE,
  TSMF_ROWS,
  type ActionDieFace,
  type HarkonnenNamedLeader,
  type ImperiumFaction,
  type ImperiumStep,
  type ImperiumTrackLevels,
  type RegenerationTankSlots,
  type TsmfRowSpec,
} from '../models/game';

export function getLowestImperiumStep(levels: ImperiumTrackLevels): ImperiumStep {
  return Math.min(
    levels.CHOAM,
    levels.SPACING_GUILD,
    levels.LANDSRAAD,
  ) as ImperiumStep;
}

export function getTsmfActiveRow(levels: ImperiumTrackLevels): TsmfRowSpec {
  const lowestStep = getLowestImperiumStep(levels);
  const found = TSMF_ROWS.find((row) => row.step === lowestStep);
  // TSMF_ROWS cobre exaustivamente 0..4
  return found ?? TSMF_ROWS[0]!;
}

/**
 * Calcula quantos Action Dice Harkonnen estão disponíveis no round considerando:
 * total (8) - dados travados no TSMF + dados destravados via Bene Gesserit Token.
 */
export function getHarkonnenRoundDiceBudget(
  levels: ImperiumTrackLevels,
  unlockedBonusDice: number,
): { readonly lockedDice: number; readonly availableDice: number } {
  const baseRow = getTsmfActiveRow(levels);
  const effectiveUnlocked = Math.min(baseRow.lockedDice, Math.max(0, unlockedBonusDice));
  const lockedDice = baseRow.lockedDice - effectiveUnlocked;
  const availableDice = TOTAL_HARKONNEN_DICE - lockedDice;
  return { lockedDice, availableDice };
}

export function countSpentByFace(
  spentDice: readonly ActionDieFace[],
): Record<ActionDieFace, number> {
  const counts: Record<ActionDieFace, number> = {
    LEADERSHIP: 0,
    STRATEGY: 0,
    DEPLOYMENT: 0,
    MENTAT: 0,
    HOUSE: 0,
  };
  for (const face of spentDice) {
    counts[face] += 1;
  }
  return counts;
}

/**
 * Regra Mahdi Fase 2: se já existirem 3 dados gastos no dashboard Harkonnen mostrando
 * o mesmo resultado, o dado DEVE ser rolado novamente até sair outro resultado.
 */
export function canAcceptHarkonnenDieFace(
  spentDice: readonly ActionDieFace[],
  face: ActionDieFace,
): boolean {
  const counts = countSpentByFace(spentDice);
  return counts[face] < MAX_SPENT_DICE_PER_FACE;
}

export interface HarkonnenDieRollResult {
  readonly face: ActionDieFace;
  readonly rerolls: number;
}

export function rollHarkonnenActionDie(
  spentDice: readonly ActionDieFace[],
  nextInt: (maxExclusive: number) => number,
): HarkonnenDieRollResult {
  const counts = countSpentByFace(spentDice);
  const maxAttempts = 50;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const faceIndex = nextInt(HARKONNEN_ACTION_DIE_FACES.length);
    const rolled = HARKONNEN_ACTION_DIE_FACES[faceIndex] ?? 'STRATEGY';
    if (counts[rolled] < MAX_SPENT_DICE_PER_FACE) {
      return { face: rolled, rerolls: attempt };
    }
  }

  // Fallback determinístico seguro se o RNG produzir sequência degenerada
  const fallback =
    HARKONNEN_ACTION_DIE_FACES.find((f) => counts[f] < MAX_SPENT_DICE_PER_FACE) ??
    'STRATEGY';
  return { face: fallback, rerolls: maxAttempts };
}

/**
 * Avança todos os Named Leaders no Regeneration Tank em 1 passo para a direita.
 * Quem sai do último espaço (índice 3 = "1>") retorna como disponível!
 */
export function advanceRegenerationTank(tank: RegenerationTankSlots): {
  readonly nextTank: RegenerationTankSlots;
  readonly exitedLeaders: readonly HarkonnenNamedLeader[];
} {
  const exited: HarkonnenNamedLeader[] = [];
  if (tank[3] !== null) {
    exited.push(tank[3]);
  }
  const nextTank: RegenerationTankSlots = [null, tank[0], tank[1], tank[2]];
  return { nextTank, exitedLeaders: exited };
}

/**
 * Coloca um Named Leader no espaço mais à esquerda (START HERE, índice 0).
 * Se o espaço já estiver ocupado, empurra ("bump") os ocupantes contíguos para a direita.
 */
export function placeLeaderInRegenerationTank(
  tank: RegenerationTankSlots,
  leader: HarkonnenNamedLeader,
): {
  readonly nextTank: RegenerationTankSlots;
  readonly exitedLeaders: readonly HarkonnenNamedLeader[];
} {
  // Remove duplicata caso o líder já estivesse no tanque
  const mutable: (HarkonnenNamedLeader | null)[] = tank.map((slot) =>
    slot === leader ? null : slot,
  );
  const exited: HarkonnenNamedLeader[] = [];

  let incoming: HarkonnenNamedLeader | null = leader;
  for (let i = 0; i < 4; i += 1) {
    if (incoming === null) break;
    const displaced = mutable[i] ?? null;
    mutable[i] = incoming;
    incoming = displaced;
  }

  if (incoming !== null) {
    exited.push(incoming);
  }

  return {
    nextTank: [
      mutable[0] ?? null,
      mutable[1] ?? null,
      mutable[2] ?? null,
      mutable[3] ?? null,
    ],
    exitedLeaders: exited,
  };
}

/**
 * Regra Especial Bene Gesserit Token (Mahdi):
 * Se Harkonnen ganharia um token BG, em vez disso pega 1 Action Die travado de TSMF
 * e adiciona aos dados não usados. Se não houver dados travados, avança Supremacy +1.
 */
export function resolveHarkonnenBeneGesseritGain(
  levels: ImperiumTrackLevels,
  currentUnlockedBonusDice: number,
  currentSupremacy: number,
): {
  readonly unlockedBonusDice: number;
  readonly supremacy: number;
  readonly outcome: 'UNLOCKED_DIE' | 'ADVANCED_SUPREMACY';
} {
  const { lockedDice } = getHarkonnenRoundDiceBudget(levels, currentUnlockedBonusDice);
  if (lockedDice > 0) {
    return {
      unlockedBonusDice: currentUnlockedBonusDice + 1,
      supremacy: currentSupremacy,
      outcome: 'UNLOCKED_DIE',
    };
  }
  return {
    unlockedBonusDice: currentUnlockedBonusDice,
    supremacy: Math.min(10, currentSupremacy + 1),
    outcome: 'ADVANCED_SUPREMACY',
  };
}

export function getPermanentBottomBans(
  levels: ImperiumTrackLevels,
): readonly ImperiumFaction[] {
  return IMPERIUM_FACTIONS.filter((faction) => levels[faction] === 0);
}
