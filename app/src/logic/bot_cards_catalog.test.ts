import { describe, expect, it } from 'vitest';
import {
  ALL_BOT_PLANNING_CARDS,
  CORRINO_ALLY_CARDS,
  HOUSE_HARKONNEN_CARDS,
  getBotCardById,
  getBotDeckTotals,
  getCardDynamicSoloAlerts,
  searchBotCards,
} from './bot_cards_catalog';

describe('bot_cards_catalog', () => {
  it('contains all 36 physical Harkonnen and Corrino Ally planning cards', () => {
    const totals = getBotDeckTotals();
    expect(totals.harkonnenUnique).toBe(16);
    expect(totals.harkonnenPhysical).toBe(18); // Hawat's Scheming x3
    expect(totals.corrinoUnique).toBe(18);
    expect(totals.corrinoPhysical).toBe(18);
    expect(totals.totalPhysical).toBe(36);
    expect(ALL_BOT_PLANNING_CARDS).toHaveLength(34);
    expect(HOUSE_HARKONNEN_CARDS.length + CORRINO_ALLY_CARDS.length).toBe(34);
  });

  it('searches cards by English title, PT-BR summary, or deck filter (case/accent insensitive)', () => {
    expect(searchBotCards('feyd')).toHaveLength(1);
    expect(searchBotCards('artilharia')).toHaveLength(1);
    expect(searchBotCards('shaddam', 'CORRINO')).toHaveLength(3);
    expect(searchBotCards('shaddam', 'HARKONNEN')).toHaveLength(0);
    expect(searchBotCards('', 'HARKONNEN')).toHaveLength(16);
    expect(searchBotCards('', 'CORRINO')).toHaveLength(18);
  });

  it('produces live session alerts for CHOAM stacking limit, Shaddam entry, and Hawat Scheming', () => {
    const shaddamCard = getBotCardById('rage_overcame_shaddam_iv_a')!;
    const alertsBefore = getCardDynamicSoloAlerts(shaddamCard, {
      activeBans: ['CHOAM'],
      supremacy: 2,
      emperorShaddamInPlay: false,
      feydEnteredEarly: false,
      hawatSchemingCount: 0,
      targetSietchCard: null,
      harvestingSectorCard: null,
    });
    expect(alertsBefore.some((a) => a.includes('Stacking Limit'))).toBe(true);
    expect(alertsBefore.some((a) => a.includes('ainda NÃO está em jogo'))).toBe(true);

    const alertsAfter = getCardDynamicSoloAlerts(shaddamCard, {
      activeBans: [],
      supremacy: 2,
      emperorShaddamInPlay: true,
      feydEnteredEarly: false,
      hawatSchemingCount: 0,
      targetSietchCard: null,
      harvestingSectorCard: null,
    });
    expect(alertsAfter.some((a) => a.includes('JÁ está em jogo'))).toBe(true);

    const hawatCard = getBotCardById('hawats_scheming')!;
    const hawatAlerts = getCardDynamicSoloAlerts(hawatCard, {
      activeBans: [],
      supremacy: 1,
      emperorShaddamInPlay: false,
      feydEnteredEarly: false,
      hawatSchemingCount: 1,
      targetSietchCard: null,
      harvestingSectorCard: null,
    });
    expect(hawatAlerts.some((a) => a.includes('Gaius Helen Mohiam entra'))).toBe(true);
  });
});
