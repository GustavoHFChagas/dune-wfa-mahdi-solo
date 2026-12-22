import type {
  AtreidesNamedLeader,
  HarkonnenNamedLeader,
} from '../../../models/game';

function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL ?? '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}assets/${relativePath}`;
}

export const ART_ASSETS = {
  arrakisBanner: assetUrl('art/arrakis-banner.webp'),
  fremenDesert: assetUrl('art/fremen-desert.webp'),
  harvesterDune: assetUrl('art/harvester-dune.webp'),
} as const;

export const LEADER_MINI_ASSETS: Record<HarkonnenNamedLeader, string> = {
  BARON_HARKONNEN: assetUrl('minis/baron-harkonnen.webp'),
  BEAST_RABBAN: assetUrl('minis/beast-rabban.webp'),
  FEYD_RAUTHA: assetUrl('minis/feyd-rautha.webp'),
  CAPTAIN_ARAMSHAM: assetUrl('minis/captain-aramsham.webp'),
  THUFIR_HAWAT: assetUrl('minis/thufir-hawat.webp'),
  GAIUS_HELEN_MOHIAM: assetUrl('minis/gaius-helen-mohiam.webp'),
  EMPEROR_SHADDAM_IV: assetUrl('minis/emperor-shaddam-iv.webp'),
};

export const ATREIDES_LEADER_MINI_ASSETS: Record<AtreidesNamedLeader, string> = {
  PAUL_ATREIDES: assetUrl('minis/paul-atreides.webp'),
  LADY_JESSICA: assetUrl('minis/lady-jessica.webp'),
  GURNEY_HALLECK: assetUrl('minis/gurney-halleck.webp'),
  REVEREND_MOTHER_JESSICA: assetUrl('minis/reverend-mother-jessica.webp'),
  ALIA: assetUrl('minis/alia.webp'),
  STILGAR: assetUrl('minis/stilgar.webp'),
  CHANI: assetUrl('minis/chani.webp'),
  PAUL_MUADDIB: assetUrl('minis/paul-muaddib.webp'),
};

export const UNIT_MINI_ASSETS = {
  harkonnenRegular: assetUrl('minis/harkonnen-regular.webp'),
  harkonnenElite: assetUrl('minis/harkonnen-elite.webp'),
  harkonnenSardaukar: assetUrl('minis/harkonnen-sardaukar.webp'),
  harkonnenBashar: assetUrl('minis/bashar-leader.webp'),
  harkonnenNamed: assetUrl('minis/baron-harkonnen.webp'),
  atreidesRegular: assetUrl('minis/atreides-regular.webp'),
  atreidesElite: assetUrl('minis/atreides-elite.webp'),
  atreidesFedaykin: assetUrl('minis/atreides-fedaykin.webp'),
  atreidesNaib: assetUrl('minis/naib-leader.webp'),
  atreidesNamed: assetUrl('minis/paul-atreides.webp'),
} as const;

export const VEHICLE_MINI_ASSETS = {
  harvester: assetUrl('minis/harvester.webp'),
  ornithopter: assetUrl('minis/ornithopter.webp'),
  carryall: assetUrl('minis/carryall.webp'),
  sandworm: assetUrl('minis/sandworm.webp'),
  wildMaker: assetUrl('minis/wild-maker.webp'),
  oldManOfTheDesert: assetUrl('minis/old-man-of-the-desert.webp'),
} as const;

export const STRETCH_GOALS_MINI_ASSETS = {
  oldManOfTheDesert: assetUrl('minis/old-man-of-the-desert.webp'),
  piterDeVries: assetUrl('minis/piter-de-vries.webp'),
  countFenring: assetUrl('minis/count-fenring.webp'),
  iakinNefud: assetUrl('minis/iakin-nefud.webp'),
  ladyFenring: assetUrl('minis/lady-fenring.webp'),
  princessIrulan: assetUrl('minis/princess-irulan.webp'),
  drYueh: assetUrl('minis/dr-yueh.webp'),
  duncanIdaho: assetUrl('minis/duncan-idaho.webp'),
  lietKynes: assetUrl('minis/liet-kynes.webp'),
  dukeLeto: assetUrl('minis/duke-leto.webp'),
  thufirHawatAtreides: assetUrl('minis/thufir-hawat-atreides.webp'),
  jamis: assetUrl('minis/jamis.webp'),
} as const;

export const SMUGGLERS_MINI_ASSETS = {
  smugglersBase: assetUrl('minis/smugglers-base.webp'),
  smugglerHarvester: assetUrl('minis/smuggler-harvester.webp'),
  stabanTuek: assetUrl('minis/staban-tuek.webp'),
  smugglerUnit: assetUrl('minis/smuggler-unit.webp'),
  smugglerOrnithopter: assetUrl('minis/smuggler-ornithopter.webp'),
  smugglerCarryall: assetUrl('minis/smuggler-carryall.webp'),
} as const;

export const DESERT_WAR_MINI_ASSETS = {
  suspensorTrooper: assetUrl('minis/suspensor-trooper.webp'),
  escortOrnithopter: assetUrl('minis/escort-ornithopter.webp'),
  fremenSandrider: assetUrl('minis/fremen-sandrider.webp'),
  fremenRocketLauncher: assetUrl('minis/fremen-rocket-launcher.webp'),
} as const;

export const SPACING_GUILD_MINI_ASSETS = {
  guildNavigator: assetUrl('minis/guild-navigator.webp'),
  housesMajorTroop: assetUrl('minis/houses-major-troop.webp'),
  harkonnenHeighliner: assetUrl('minis/harkonnen-heighliner.webp'),
  atreidesHeighliner: assetUrl('minis/atreides-heighliner.webp'),
  harkonnenFrigate: assetUrl('minis/harkonnen-frigate.webp'),
  atreidesFrigate: assetUrl('minis/atreides-frigate.webp'),
} as const;

interface MiniThumbProps {
  readonly src: string;
  readonly alt: string;
  readonly size?: 'xs' | 'sm' | 'md' | 'lg';
  readonly className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MiniThumbProps['size']>, string> = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  md: 'h-12 w-12',
  lg: 'h-16 w-16',
};

export function MiniThumb({
  src,
  alt,
  size = 'sm',
  className = '',
}: MiniThumbProps) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`${SIZE_CLASSES[size]} object-contain shrink-0 mini-shadow select-none ${className}`}
    />
  );
}
