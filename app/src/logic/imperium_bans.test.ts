import { describe, expect, it } from 'vitest';
import {
  BASE_STACKING_LIMIT,
  CHOAM_STACKING_LIMIT,
  IMPERIUM_BAN_SPECS,
  getAtreidesStackingLimit,
  getHarkonnenStackingLimit,
  getImperiumBanSpec,
  isCombatReinforcementsBanned,
  isScoutingBanned,
} from './imperium_bans';

describe('imperium_bans', () => {
  it('exposes official card names for all 3 Imperium Bans', () => {
    expect(IMPERIUM_BAN_SPECS.CHOAM.cardNameEn).toBe('Higher Costs of Maintenance');
    expect(IMPERIUM_BAN_SPECS.SPACING_GUILD.cardNameEn).toBe(
      'Prohibitive Price for Weather Satellites',
    );
    expect(IMPERIUM_BAN_SPECS.LANDSRAAD.cardNameEn).toBe(
      'The Forms Must Be Obeyed',
    );
    expect(getImperiumBanSpec('CHOAM').faction).toBe('CHOAM');
  });

  it('reduces Harkonnen stacking limit from 6 to 5 when CHOAM ban is active', () => {
    expect(getHarkonnenStackingLimit([])).toBe(BASE_STACKING_LIMIT);
    expect(getHarkonnenStackingLimit(['LANDSRAAD', 'SPACING_GUILD'])).toBe(6);
    expect(getHarkonnenStackingLimit(['CHOAM'])).toBe(CHOAM_STACKING_LIMIT);
    expect(getAtreidesStackingLimit()).toBe(6);
  });

  it('detects Landsraad and Spacing Guild bans independently', () => {
    expect(isCombatReinforcementsBanned([])).toBe(false);
    expect(isCombatReinforcementsBanned(['LANDSRAAD'])).toBe(true);
    expect(isScoutingBanned(['CHOAM'])).toBe(false);
    expect(isScoutingBanned(['SPACING_GUILD'])).toBe(true);
  });
});
