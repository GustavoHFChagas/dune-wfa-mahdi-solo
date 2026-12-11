import type { SectorId, SietchId, TacticalCard } from '../models/game';

/**
 * Embaralha de forma pura (Fisher-Yates) usando função de índice injetada pelo controller.
 */
export function shuffleTacticalDeck(
  cards: readonly TacticalCard[],
  nextInt: (maxExclusive: number) => number,
): readonly TacticalCard[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = nextInt(i + 1);
    const current = copy[i];
    const target = copy[j];
    if (current && target) {
      copy[i] = target;
      copy[j] = current;
    }
  }
  return copy;
}

export function isTargetSietchCardValid(
  candidate: TacticalCard,
  harvestingSector: SectorId,
  destroyedSietches: readonly SietchId[],
): boolean {
  if (candidate.targetSietchSector === harvestingSector) {
    return false;
  }
  if (destroyedSietches.includes(candidate.targetSietch)) {
    return false;
  }
  return true;
}

export interface RoundTacticalDrawResult {
  readonly harvestingSectorCard: TacticalCard | null;
  readonly targetSietchCard: TacticalCard | null;
  readonly remainingDeck: readonly TacticalCard[];
  readonly discardedCards: readonly TacticalCard[];
}

/**
 * Fase 0 (Start of Round):
 * 1. Saca 1ª Carta Tática = Harvesting Sector [HS].
 * 2. Saca 2ª Carta Tática = Target Sietch [TS].
 *    Se [TS] estiver no mesmo setor que [HS] (incluindo Central Sectors como setor único)
 *    ou já estiver destruído, descarta e saca a próxima.
 */
export function drawRoundTacticalCards(
  deck: readonly TacticalCard[],
  destroyedSietches: readonly SietchId[],
): RoundTacticalDrawResult {
  const [hsCard, ...restAfterHs] = deck;
  if (!hsCard) {
    return {
      harvestingSectorCard: null,
      targetSietchCard: null,
      remainingDeck: [],
      discardedCards: [],
    };
  }

  const tsDraw = drawValidTargetSietch(
    restAfterHs,
    hsCard.harvestingSector,
    destroyedSietches,
  );

  return {
    harvestingSectorCard: hsCard,
    targetSietchCard: tsDraw.targetSietchCard,
    remainingDeck: tsDraw.remainingDeck,
    discardedCards: tsDraw.discardedCards,
  };
}

export interface TargetSietchDrawResult {
  readonly targetSietchCard: TacticalCard | null;
  readonly remainingDeck: readonly TacticalCard[];
  readonly discardedCards: readonly TacticalCard[];
}

/**
 * Saca um novo Target Sietch [TS] válido a partir do baralho restante.
 * Também usado quando o [TS] atual é destruído durante o round.
 */
export function drawValidTargetSietch(
  deck: readonly TacticalCard[],
  harvestingSector: SectorId,
  destroyedSietches: readonly SietchId[],
): TargetSietchDrawResult {
  const discarded: TacticalCard[] = [];

  for (let i = 0; i < deck.length; i += 1) {
    const candidate = deck[i];
    if (!candidate) continue;
    if (isTargetSietchCardValid(candidate, harvestingSector, destroyedSietches)) {
      return {
        targetSietchCard: candidate,
        remainingDeck: deck.slice(i + 1),
        discardedCards: discarded,
      };
    }
    discarded.push(candidate);
  }

  return {
    targetSietchCard: null,
    remainingDeck: [],
    discardedCards: discarded,
  };
}
