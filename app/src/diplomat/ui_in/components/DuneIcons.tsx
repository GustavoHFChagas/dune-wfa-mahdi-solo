import type { SVGProps } from 'react';
import type { ActionDieFace, ImperiumFaction } from '../../../models/game';

type IconProps = SVGProps<SVGSVGElement>;

/** Coroa de Comando — Leadership */
export function LeadershipIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18z" fill="currentColor" fillOpacity="0.18" />
      <path d="M4 21h16" />
      <circle cx="12" cy="4.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="19.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Estrela Tática de 4 pontas — Strategy */
export function StrategyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2z" fill="currentColor" fillOpacity="0.2" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Estandarte / Portão de Legião — Deployment */
export function DeploymentIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5 4h14v15l-7-3.5L5 19V4z" fill="currentColor" fillOpacity="0.18" />
      <path d="M9 8.5h6M12 6v6" />
    </svg>
  );
}

/** Losango Analítico — Mentat */
export function MentatIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2.5L21.5 12 12 21.5 2.5 12 12 2.5z" fill="currentColor" fillOpacity="0.18" />
      <path d="M12 6.8L17.2 12 12 17.2 6.8 12 12 6.8z" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Brasão Alado / Garra — House Harkonnen */
export function HouseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 3l6 3.5-2 6.5 3.5 3.5L12 21l-7.5-4.5L8 13 6 6.5 12 3z" fill="currentColor" fillOpacity="0.2" />
      <path d="M9 10l3 3 3-3" />
      <path d="M12 3v18" strokeOpacity="0.55" />
    </svg>
  );
}

/** Veículo Pesado de Esteira — Harvester */
export function HarvesterIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="4" y="8" width="16" height="8" rx="2.5" fill="currentColor" fillOpacity="0.2" />
      <path d="M7 8V5h10v3" />
      <path d="M3 18h18" />
      <circle cx="6.5" cy="18" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="18" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Libélula de 4 asas — Ornithopter */
export function OrnithopterIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 4v16" />
      <ellipse cx="12" cy="10" rx="2" ry="3.5" fill="currentColor" fillOpacity="0.25" />
      <path d="M10 9L3 5.5l1.5 3.5L10 11" fill="currentColor" fillOpacity="0.15" />
      <path d="M14 9l7-3.5L19.5 9 14 11" fill="currentColor" fillOpacity="0.15" />
      <path d="M10 12.5L4 15.5l1 2.5 5-3.5" />
      <path d="M14 12.5l6 3-1 2.5-5-3.5" />
    </svg>
  );
}

/** Cargueiro de Resgate — Carryall */
export function CarryallIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M2 11l10-5 10 5-3 3H5l-3-3z" fill="currentColor" fillOpacity="0.2" />
      <path d="M8 14v4M16 14v4M6.5 18h11" />
    </svg>
  );
}

/** Refúgio nas Rochas — Sietch */
export function SietchIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 3L21 19H3L12 3z" fill="currentColor" fillOpacity="0.18" />
      <path d="M9.5 19v-4.5a2.5 2.5 0 015 0V19" />
    </svg>
  );
}

/** Cristal de Melange — Spice */
export function SpiceIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2.5C12 2.5 18.5 9.5 18.5 14.5a6.5 6.5 0 11-13 0C5.5 9.5 12 2.5 12 2.5z" fill="currentColor" fillOpacity="0.22" />
      <path d="M12 8.5l2.5 5.5-2.5 3.5-2.5-3.5L12 8.5z" fill="currentColor" fillOpacity="0.35" stroke="none" />
    </svg>
  );
}

/** CHOAM — Selo Mercantil */
export function ChoamIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.15" />
      <path d="M15.5 8.5a5 5 0 100 7" />
      <path d="M8 12h8" />
    </svg>
  );
}

/** Spacing Guild — Olho do Espaço Dobrado */
export function SpacingGuildIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M2.5 12S6.5 6 12 6s9.5 6 9.5 6-4 6-9.5 6-9.5-6-9.5-6z" fill="currentColor" fillOpacity="0.15" />
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Landsraad — Pilares das Grandes Casas */
export function LandsraadIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 7l8-3.5L20 7H4z" fill="currentColor" fillOpacity="0.2" />
      <path d="M6.5 10v7M12 10v7M17.5 10v7" />
      <path d="M4 20h16" />
    </svg>
  );
}

/** Anel Concêntrico — Shai-Hulud / Sandworm */
export function SandwormIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.14" />
      <circle cx="12" cy="12" r="5.5" strokeDasharray="2.5 2" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function ActionDieFaceIcon({
  face,
  className = 'h-5 w-5',
}: {
  readonly face: ActionDieFace;
  readonly className?: string;
}) {
  switch (face) {
    case 'LEADERSHIP':
      return <LeadershipIcon className={className} />;
    case 'STRATEGY':
      return <StrategyIcon className={className} />;
    case 'DEPLOYMENT':
      return <DeploymentIcon className={className} />;
    case 'MENTAT':
      return <MentatIcon className={className} />;
    case 'HOUSE':
      return <HouseIcon className={className} />;
  }
}

export function ImperiumFactionIcon({
  faction,
  className = 'h-4 w-4',
}: {
  readonly faction: ImperiumFaction;
  readonly className?: string;
}) {
  switch (faction) {
    case 'CHOAM':
      return <ChoamIcon className={className} />;
    case 'SPACING_GUILD':
      return <SpacingGuildIcon className={className} />;
    case 'LANDSRAAD':
      return <LandsraadIcon className={className} />;
  }
}
