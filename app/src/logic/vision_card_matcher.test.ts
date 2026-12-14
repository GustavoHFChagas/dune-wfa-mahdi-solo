import { describe, expect, it } from 'vitest';
import {
  bigramDiceSimilarity,
  levenshteinDistance,
  matchScannedCardText,
  normalizeOcrCardText,
} from './vision_card_matcher';

describe('vision_card_matcher (PR 2B — OCR Fuzzy Card Matcher)', () => {
  it('normalizes OCR glare confusions and strips punctuation', () => {
    expect(normalizeOcrCardText("B3l0ved Feyd-Rautha")).toBe('beloved feyd rautha');
    expect(normalizeOcrCardText('S4ndm@ster5')).toBe('sandmasters');
    expect(normalizeOcrCardText("Ya Hya Chouhada!")).toBe('ya hya chouhada');
    expect(normalizeOcrCardText('F0rced Recru1tment')).toBe('forced recruitment');
  });

  it('computes accurate Levenshtein distance and bigram Dice similarity', () => {
    expect(levenshteinDistance('sandmasters', 'sandmasters')).toBe(0);
    expect(levenshteinDistance('sandmasters', 'sandmaster')).toBe(1);
    expect(bigramDiceSimilarity('sandmasters', 'sandmasters')).toBe(1);
    expect(bigramDiceSimilarity('sandmasters', 'completely different')).toBeLessThan(0.25);
  });

  it('matches exact and noisy Bot Planning Card titles with high confidence', () => {
    const exact = matchScannedCardText('Sandmasters', 'ALL');
    expect(exact.candidates[0]?.id).toBe('sandmasters');
    expect(exact.candidates[0]?.kind).toBe('BOT_PLANNING');
    expect(exact.candidates[0]?.confidence).toBe(100);
    expect(exact.candidates[0]?.matchedVia).toBe('EXACT');

    const noisy = matchScannedCardText('B3l0ved Fevd-Rautha', 'BOT_PLANNING');
    expect(noisy.candidates[0]?.id).toBe('beloved_feyd_rautha');
    expect(noisy.candidates[0]?.confidence).toBeGreaterThanOrEqual(85);

    const noisy2 = matchScannedCardText('F0rced Recru1tment', 'ALL');
    expect(noisy2.candidates[0]?.id).toBe('forced_recruitment');
    expect(noisy2.candidates[0]?.confidence).toBe(100);
  });

  it('extracts card title from multi-line noisy OCR output', () => {
    const multiLine = [
      'HOUSE HARKONNEN',
      "Hawat's Scheming",
      'This card may not be played or discarded in the usual way.',
    ].join('\n');

    const res = matchScannedCardText(multiLine, 'ALL');
    expect(res.candidates[0]?.id).toBe('hawats_scheming');
    expect(res.candidates[0]?.confidence).toBe(100);
  });

  it('matches Prescience Cards and respects filter scoping', () => {
    const prescience = matchScannedCardText(
      'Paul Dr1nks the W4ter of Life',
      'PRESCIENCE',
    );
    expect(prescience.candidates[0]?.id).toBe('paul_drinks_water');
    expect(prescience.candidates[0]?.kind).toBe('PRESCIENCE');
    expect(prescience.candidates[0]?.confidence).toBe(100);

    const yaHya = matchScannedCardText('Ya Hya Ch0uhada!', 'ALL');
    expect(yaHya.candidates[0]?.id).toBe('ya_hya_chouhada');
    expect(yaHya.candidates[0]?.kind).toBe('PRESCIENCE');
    expect(yaHya.candidates[0]?.confidence).toBe(100);

    // Quando filtrado só para BOT_PLANNING, não retorna Prescience
    const onlyBot = matchScannedCardText('Paul Drinks the Water of Life', 'BOT_PLANNING');
    expect(onlyBot.candidates.every((c) => c.kind === 'BOT_PLANNING')).toBe(true);
  });

  it('handles empty or garbage OCR safely', () => {
    const empty = matchScannedCardText('   ---   ', 'ALL');
    expect(empty.candidates).toEqual([]);
    expect(empty.topConfidence).toBe(0);

    const garbage = matchScannedCardText('zxqv wjkp 9999', 'ALL');
    expect(garbage.topConfidence).toBeLessThan(45);
  });
});
