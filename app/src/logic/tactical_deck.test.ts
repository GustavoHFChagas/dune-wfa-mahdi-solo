import { describe, expect, it } from 'vitest';
import { CANONICAL_TACTICAL_DECK, type SietchId } from '../models/game';
import {
  drawRoundTacticalCards,
  drawValidTargetSietch,
  shuffleTacticalDeck,
} from './tactical_deck';

describe('tactical_deck (Mahdi Solo Mode Fase 0)', () => {
  it('descarta cartas cujo Target Sietch está no mesmo setor do Harvesting Sector [HS]', () => {
    // CANONICAL_TACTICAL_DECK começa com 2 cartas OUTER_NW seguidas por OUTER_NE
    const result = drawRoundTacticalCards(CANONICAL_TACTICAL_DECK, []);

    expect(result.harvestingSectorCard?.id).toBe('tc-nw-1');
    expect(result.harvestingSectorCard?.harvestingSector).toBe('OUTER_NW');
    // tc-nw-2 tem targetSietchSector === OUTER_NW → deve ser descartada!
    expect(result.discardedCards.map((c) => c.id)).toEqual(['tc-nw-2']);
    expect(result.targetSietchCard?.id).toBe('tc-ne-1');
    expect(result.remainingDeck).toHaveLength(5);
  });

  it('descarta cartas cujo Target Sietch já foi destruído', () => {
    const destroyed: readonly SietchId[] = ['SIHAYA_RIDGE', 'GARA_KULON'];
    const result = drawRoundTacticalCards(CANONICAL_TACTICAL_DECK, destroyed);

    expect(result.harvestingSectorCard?.id).toBe('tc-nw-1');
    expect(result.discardedCards.map((c) => c.id)).toEqual([
      'tc-nw-2',
      'tc-ne-1',
      'tc-ne-2',
    ]);
    expect(result.targetSietchCard?.id).toBe('tc-se-1');
  });

  it('trata Central Sectors como setor único ao descartar colisão com [HS]', () => {
    const deckStartingWithCentral = [
      CANONICAL_TACTICAL_DECK[5]!, // harvestingSector: CENTRAL, targetSietch: HOBARS_GAP (OUTER_SE)
      CANONICAL_TACTICAL_DECK[7]!, // targetSietchSector: CENTRAL (colide!)
      CANONICAL_TACTICAL_DECK[0]!, // targetSietchSector: OUTER_NW (válida!)
    ];

    const result = drawRoundTacticalCards(deckStartingWithCentral, []);
    expect(result.harvestingSectorCard?.harvestingSector).toBe('CENTRAL');
    expect(result.discardedCards.map((c) => c.id)).toEqual(['tc-central-1']);
    expect(result.targetSietchCard?.id).toBe('tc-nw-1');
  });

  it('saca Target Sietch substituto quando o atual é destruído durante o round', () => {
    const remaining = CANONICAL_TACTICAL_DECK.slice(3); // tc-ne-2, tc-se-1, tc-se-2, tc-sw-1, tc-central-1
    const result = drawValidTargetSietch(remaining, 'OUTER_NE', ['TASMIN_SINK']);

    // tc-ne-2 colide com OUTER_NE; tc-se-1 (TASMIN_SINK) está destruído → seleciona tc-se-2 (HOBARS_GAP)
    expect(result.discardedCards.map((c) => c.id)).toEqual(['tc-ne-2', 'tc-se-1']);
    expect(result.targetSietchCard?.targetSietch).toBe('HOBARS_GAP');
  });

  it('embaralha preservando todas as 8 cartas sem mutar a lista original', () => {
    let counter = 0;
    const shuffled = shuffleTacticalDeck(CANONICAL_TACTICAL_DECK, (max) => {
      counter += 1;
      return counter % max;
    });

    expect(shuffled).toHaveLength(CANONICAL_TACTICAL_DECK.length);
    expect(new Set(shuffled.map((c) => c.id)).size).toBe(8);
    expect(CANONICAL_TACTICAL_DECK[0]?.id).toBe('tc-nw-1');
  });
});
