import type { PlanningDeckSide } from '../models/game';
import type {
  CardMatchMethod,
  CardScanFilter,
  CardVisionAnalysis,
  CardVisionCandidate,
  ScannedCardKind,
} from '../models/vision';
import { PRESCIENCE_CARDS } from './atreides_prescience';
import { ALL_BOT_PLANNING_CARDS } from './bot_cards_catalog';

interface IndexedCatalogCard {
  readonly id: string;
  readonly kind: ScannedCardKind;
  readonly titleEn: string;
  readonly subtitlePt: string;
  readonly deck?: PlanningDeckSide;
  readonly normalizedTitle: string;
  readonly titleTokens: readonly string[];
}

const OCR_CHAR_MAP: Readonly<Record<string, string>> = {
  '0': 'o',
  '1': 'i',
  '|': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '8': 'b',
  '@': 'a',
  $: 's',
  '!': 'i',
};

/**
 * Normaliza texto ruidoso de OCR para comparação contra títulos canônicos em inglês:
 * - Remove acentos (NFD)
 * - Converte confusões clássicas de OCR (0->o, 1/|->i, 3->e, 4/@->a, 5/$->s, 8->b)
 * - Mantém apenas letras [a-z] separadas por espaço único.
 */
export function normalizeOcrCardText(raw: string): string {
  const stripped = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  let mapped = '';
  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped[i]!;
    if (ch >= 'a' && ch <= 'z') {
      mapped += ch;
    } else if (ch in OCR_CHAR_MAP) {
      // '!' no fim de palavra (ex.: "Mahdi!") não deve virar letra 'i'
      const nextCh = stripped[i + 1];
      const prevCh = stripped[i - 1];
      const isTrailingExclamation =
        ch === '!' && (!nextCh || !/[a-z0-9]/.test(nextCh)) && Boolean(prevCh && /[a-z]/.test(prevCh));
      mapped += isTrailingExclamation ? ' ' : OCR_CHAR_MAP[ch]!;
    } else {
      mapped += ' ';
    }
  }

  return mapped.replace(/\s+/g, ' ').trim();
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j += 1) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const del = prev[j]! + 1;
      const ins = curr[j - 1]! + 1;
      const sub = prev[j - 1]! + cost;
      curr[j] = Math.min(del, ins, sub);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[b.length]!;
}

export function levenshteinSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return Math.max(0, 1 - levenshteinDistance(a, b) / maxLen);
}

export function bigramDiceSimilarity(a: string, b: string): number {
  const ca = a.replace(/\s+/g, '');
  const cb = b.replace(/\s+/g, '');
  if (ca.length < 2 || cb.length < 2) {
    return ca === cb && ca.length > 0 ? 1 : 0;
  }
  const counts = new Map<string, number>();
  for (let i = 0; i < ca.length - 1; i += 1) {
    const bg = ca.slice(i, i + 2);
    counts.set(bg, (counts.get(bg) ?? 0) + 1);
  }
  let intersection = 0;
  for (let i = 0; i < cb.length - 1; i += 1) {
    const bg = cb.slice(i, i + 2);
    const left = counts.get(bg) ?? 0;
    if (left > 0) {
      intersection += 1;
      counts.set(bg, left - 1);
    }
  }
  return (2 * intersection) / (ca.length - 1 + (cb.length - 1));
}

function tokenCoverageSimilarity(
  queryTokens: readonly string[],
  targetTokens: readonly string[],
): number {
  if (queryTokens.length === 0 || targetTokens.length === 0) return 0;

  let weightedSum = 0;
  let totalWeight = 0;
  for (const target of targetTokens) {
    // Palavras maiores (substantivos/nomes próprios) pesam mais que preposições ("of", "the")
    const weight = target.length <= 2 ? 0.5 : target.length === 3 ? 0.8 : 1.25;
    let best = 0;
    for (const q of queryTokens) {
      const sim = levenshteinSimilarity(q, target);
      if (sim > best) best = sim;
    }
    weightedSum += best * weight;
    totalWeight += weight;
  }

  const recall = totalWeight > 0 ? weightedSum / totalWeight : 0;

  // Penaliza levemente excesso de ruído quando o trecho tem muito mais palavras que o título
  const lenRatio =
    Math.min(queryTokens.length, targetTokens.length) /
    Math.max(queryTokens.length, targetTokens.length);
  return recall * (0.78 + 0.22 * lenRatio);
}

function buildCatalogIndex(): readonly IndexedCatalogCard[] {
  const botEntries: IndexedCatalogCard[] = ALL_BOT_PLANNING_CARDS.map((card) => {
    const normalizedTitle = normalizeOcrCardText(card.nameEn);
    return {
      id: card.id,
      kind: 'BOT_PLANNING',
      titleEn: card.nameEn,
      subtitlePt: card.summaryPt,
      deck: card.deck,
      normalizedTitle,
      titleTokens: normalizedTitle ? normalizedTitle.split(' ') : [],
    };
  });

  const prescienceEntries: IndexedCatalogCard[] = PRESCIENCE_CARDS.map((card) => {
    const normalizedTitle = normalizeOcrCardText(card.titleEn);
    return {
      id: card.id,
      kind: 'PRESCIENCE',
      titleEn: card.titleEn,
      subtitlePt: card.summaryPt,
      normalizedTitle,
      titleTokens: normalizedTitle ? normalizedTitle.split(' ') : [],
    };
  });

  return [...botEntries, ...prescienceEntries];
}

const CATALOG_INDEX: readonly IndexedCatalogCard[] = buildCatalogIndex();

function extractCandidateSpans(
  rawText: string,
  normalizedFull: string,
  targetWordCount: number,
): readonly string[] {
  const spans = new Set<string>();
  if (normalizedFull.length > 0) {
    spans.add(normalizedFull);
  }

  const lines = rawText.split(/\r?\n/);
  for (const line of lines) {
    const normLine = normalizeOcrCardText(line);
    if (normLine.length >= 3) {
      spans.add(normLine);
    }
  }

  const allWords = normalizedFull ? normalizedFull.split(' ').slice(0, 40) : [];
  if (allWords.length > 1) {
    const windowSizes = new Set<number>([
      Math.max(1, targetWordCount - 1),
      Math.max(1, targetWordCount),
      Math.min(allWords.length, targetWordCount + 1),
    ]);
    for (const size of windowSizes) {
      if (size > allWords.length) continue;
      for (let start = 0; start <= allWords.length - size; start += 1) {
        const win = allWords.slice(start, start + size).join(' ');
        if (win.length >= 3) {
          spans.add(win);
        }
      }
    }
  }

  return [...spans];
}

function scoreCardAgainstSpans(
  entry: IndexedCatalogCard,
  spans: readonly string[],
): { readonly score: number; readonly method: CardMatchMethod } {
  let bestScore = 0;
  let bestMethod: CardMatchMethod = 'FUZZY';

  for (const span of spans) {
    if (span === entry.normalizedTitle) {
      return { score: 1, method: 'EXACT' };
    }

    const spanTokens = span.split(' ');
    const lev = levenshteinSimilarity(span, entry.normalizedTitle);
    const dice = bigramDiceSimilarity(span, entry.normalizedTitle);
    const tok = tokenCoverageSimilarity(spanTokens, entry.titleTokens);

    let combined = 0.45 * lev + 0.3 * dice + 0.25 * tok;

    // Bônus controlado quando o OCR leu limpo um fragmento significativo do título
    if (
      span.length >= 5 &&
      entry.normalizedTitle.includes(span) &&
      span.length / entry.normalizedTitle.length >= 0.4
    ) {
      const ratio = span.length / entry.normalizedTitle.length;
      const substringScore = 0.62 + 0.33 * ratio;
      if (substringScore > combined) {
        combined = substringScore;
      }
    }

    if (combined > bestScore) {
      bestScore = combined;
      bestMethod = tok >= 0.85 ? 'TOKEN' : 'FUZZY';
    }
  }

  return { score: bestScore, method: bestMethod };
}

/**
 * Faz o matching determinístico de texto bruto de OCR contra o vocabulário fechado
 * das 36 Planning Cards do Bot e 16 Prescience Cards.
 */
export function matchScannedCardText(
  rawText: string,
  filter: CardScanFilter = 'ALL',
  maxResults = 3,
): CardVisionAnalysis {
  const normalizedText = normalizeOcrCardText(rawText);
  if (normalizedText.length < 2) {
    return {
      rawText,
      normalizedText,
      filter,
      candidates: [],
      topConfidence: 0,
    };
  }

  const pool =
    filter === 'ALL'
      ? CATALOG_INDEX
      : CATALOG_INDEX.filter((entry) => entry.kind === filter);

  const scored: CardVisionCandidate[] = [];
  for (const entry of pool) {
    const spans = extractCandidateSpans(
      rawText,
      normalizedText,
      entry.titleTokens.length,
    );
    const { score, method } = scoreCardAgainstSpans(entry, spans);
    const confidence = Math.max(0, Math.min(100, Math.round(score * 100)));

    scored.push({
      id: entry.id,
      kind: entry.kind,
      titleEn: entry.titleEn,
      subtitlePt: entry.subtitlePt,
      ...(entry.deck ? { deck: entry.deck } : {}),
      confidence,
      matchedVia: method,
    });
  }

  scored.sort((a, b) => {
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    return a.titleEn.localeCompare(b.titleEn);
  });

  const candidates = scored.slice(0, Math.max(1, maxResults));
  return {
    rawText,
    normalizedText,
    filter,
    candidates,
    topConfidence: candidates[0]?.confidence ?? 0,
  };
}
