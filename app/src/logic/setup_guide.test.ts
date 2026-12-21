import { describe, expect, it } from 'vitest';
import {
  EXPANSION_MODULES_CATALOG,
  buildZeroManualSetupGuide,
} from './setup_guide';

describe('setup_guide (PR 3C — Zero-Manual Setup & Expansions Catalog)', () => {
  it('derives exact 6 Settlements, 8 Sietches, and 6 Ecological Testing Stations from the real 101-area map', () => {
    const guide = buildZeroManualSetupGuide({
      stretchGoals: false,
      smugglers: false,
      desertWar: false,
      spacingGuild: false,
    });

    expect(guide.settlements).toHaveLength(6);
    expect(guide.settlements[0]?.id).toBe('arrakeen');
    expect(guide.settlements[0]?.rank).toBe(3);
    expect(guide.sietches).toHaveLength(8);
    expect(guide.testingStations).toHaveLength(6);
    expect(guide.steps).toHaveLength(6);
    expect(guide.steps[0]?.items).toHaveLength(1);
  });

  it('appends expansion setup instructions dynamically when expansions are enabled', () => {
    expect(EXPANSION_MODULES_CATALOG).toHaveLength(4);

    const withExpansions = buildZeroManualSetupGuide({
      stretchGoals: true,
      smugglers: true,
      desertWar: true,
      spacingGuild: true,
    });

    const step1Items = withExpansions.steps[0]!.items;
    expect(step1Items.length).toBeGreaterThan(5);
    expect(
      step1Items.some((item) => item.id.startsWith('exp-stretchGoals-')),
    ).toBe(true);
    expect(
      step1Items.some((item) => item.id.startsWith('exp-smugglers-')),
    ).toBe(true);
    expect(
      step1Items.some((item) => item.id.startsWith('exp-desertWar-')),
    ).toBe(true);
    expect(
      step1Items.some((item) => item.id.startsWith('exp-spacingGuild-')),
    ).toBe(true);
  });
});
