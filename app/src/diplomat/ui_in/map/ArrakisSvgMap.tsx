import { useMemo } from 'react';
import type {
  AirZoneId,
  AirZoneSpec,
  BoardState,
  BotAutonomousDecision,
  MapAreaSpec,
  MapSectorId,
  TerrainType,
} from '../../../models/board';
import type { LegionComposition, SietchId } from '../../../models/game';
import {
  TERRAIN_TEX_SIZE,
  getTerrainTextures,
  type TerrainTexKey,
} from './mapTextures';

export type MapColorMode = 'TERRAIN' | 'SECTOR';

interface ArrakisSvgMapProps {
  readonly areas: readonly MapAreaSpec[];
  readonly airZones: readonly AirZoneSpec[];
  readonly impassableBorders: readonly (readonly [string, string])[];
  readonly board: BoardState;
  readonly destroyedSietches: readonly SietchId[];
  readonly targetSietchId: SietchId | null;
  readonly selectedAreaId: string | null;
  readonly previewDecision: BotAutonomousDecision | null;
  readonly coriolisMode?: boolean;
  readonly coriolisVulnerableAreaIds?: readonly string[];
  readonly coriolisResolvedAreaIds?: readonly string[];
  readonly smugglerBaseAreaId?: string | null;
  readonly zoomPercent: number;
  readonly colorMode: MapColorMode;
  readonly onSelectArea: (areaId: string) => void;
  readonly onCycleAirZone: (airZoneId: AirZoneId) => void;
}

const TERRAIN_FALLBACK_FILL: Record<TerrainType, string> = {
  DEEP_DESERT: '#96652b',
  DESERT: '#bb8e4e',
  MINOR_ERG: '#cab57a',
  MOUNTAIN: '#564738',
  PLATEAU: '#92582b',
};

const SECTOR_FILL: Record<MapSectorId, string> = {
  OUTER_NE: '#9e533c',
  OUTER_SE: '#a87435',
  OUTER_SW: '#998734',
  OUTER_NW: '#668242',
  CENTRAL_NE: '#407c6b',
  CENTRAL_SE: '#3e6a8b',
  CENTRAL_SW: '#5e568a',
  CENTRAL_NW: '#874c74',
};

function getTerrainTexKey(area: MapAreaSpec): TerrainTexKey {
  if (area.id === 'north-pole') return 'pole';
  switch (area.terrain) {
    case 'DEEP_DESERT':
      return 'deep';
    case 'DESERT':
      return 'desert';
    case 'MINOR_ERG':
      return 'erg';
    case 'PLATEAU':
      return 'plateau';
    case 'MOUNTAIN':
      return 'mountain';
  }
}

function getQuickCombatPower(legion: LegionComposition | null): number {
  if (!legion) return 0;
  return (
    legion.regularUnits +
    legion.eliteUnits +
    legion.specialEliteUnits +
    legion.genericLeaders +
    legion.namedLeaders +
    legion.deploymentTokens * 2
  );
}

function toPolygonPath(poly: readonly (readonly [number, number])[]): string {
  if (poly.length === 0) return '';
  return `M${poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')} Z`;
}

function distToPolygon(
  p: readonly [number, number],
  poly: readonly (readonly [number, number])[],
): number {
  let min = Infinity;
  for (let i = 0; i < poly.length - 1; i += 1) {
    const a = poly[i]!;
    const b = poly[i + 1]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2),
    );
    const d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
    if (d < min) min = d;
  }
  return min;
}

function densifyPolygon(
  poly: readonly (readonly [number, number])[],
  step = 9,
): readonly (readonly [number, number])[] {
  const out: [number, number][] = [];
  for (let i = 0; i < poly.length - 1; i += 1) {
    const a = poly[i]!;
    const b = poly[i + 1]!;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.ceil(length / step));
    for (let j = 0; j < k; j += 1) {
      out.push([
        a[0] + ((b[0] - a[0]) * j) / k,
        a[1] + ((b[1] - a[1]) * j) / k,
      ]);
    }
  }
  if (poly.length > 0) {
    const last = poly[poly.length - 1]!;
    out.push([last[0], last[1]]);
  }
  return out;
}

function traceSharedBorder(
  polyA: readonly (readonly [number, number])[],
  polyB: readonly (readonly [number, number])[],
): string | null {
  const dense = densifyPolygon(polyA).slice(0, -1);
  const n = dense.length;
  if (n < 2) return null;
  const near = dense.map((p) => distToPolygon(p, polyB) < 12);
  let bestStart = -1;
  let bestLen = 0;
  for (let s = 0; s < n; s += 1) {
    if (!near[s] || (near[(s - 1 + n) % n] && bestStart !== -1)) continue;
    let len = 0;
    while (len < n && near[(s + len) % n]) len += 1;
    if (len > bestLen) {
      bestLen = len;
      bestStart = s;
    }
  }
  if (bestLen < 3) return null;
  const pts: (readonly [number, number])[] = [];
  for (let i = 0; i < bestLen; i += 1) {
    pts.push(dense[(bestStart + i) % n]!);
  }
  return `M${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L')}`;
}

function traceClosestMark(
  polyA: readonly (readonly [number, number])[],
  polyB: readonly (readonly [number, number])[],
): string | null {
  let best: [readonly [number, number], readonly [number, number]] | null = null;
  let bestDist = Infinity;
  for (const p of polyA) {
    for (const q of polyB) {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < bestDist) {
        bestDist = d;
        best = [p, q];
      }
    }
  }
  if (!best || bestDist > 26) return null;
  const mx = (best[0][0] + best[1][0]) / 2;
  const my = (best[0][1] + best[1][1]) / 2;
  const dx = best[1][0] - best[0][0];
  const dy = best[1][1] - best[0][1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = (-dy / len) * 9;
  const uy = (dx / len) * 9;
  return `M${(mx + ux).toFixed(1)},${(my + uy).toFixed(1)} L${(mx - ux).toFixed(1)},${(my - uy).toFixed(1)}`;
}

function shortAreaLabel(area: MapAreaSpec): string {
  if (area.id === 'shield-wall-ne' || area.id === 'shield-wall-nw') {
    return 'Shield Wall';
  }
  if (area.name.length <= 16) return area.name;
  return area.name
    .replace('The ', '')
    .replace(' of the ', ' ')
    .replace(' in the ', ' ');
}

export function ArrakisSvgMap({
  areas,
  airZones,
  impassableBorders,
  board,
  destroyedSietches,
  targetSietchId,
  selectedAreaId,
  previewDecision,
  coriolisMode = false,
  coriolisVulnerableAreaIds,
  coriolisResolvedAreaIds,
  smugglerBaseAreaId = null,
  zoomPercent,
  colorMode,
  onSelectArea,
  onCycleAirZone,
}: ArrakisSvgMapProps) {
  const textures = useMemo(() => getTerrainTextures(), []);

  const geometry = useMemo(() => {
    const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
    const cells = areas.map((area) => {
      const isAtomicsCrater = board.familyAtomicsTarget === area.id;
      const texKey = isAtomicsCrater ? 'desert' : getTerrainTexKey(area);
      const elevated =
        !isAtomicsCrater &&
        (texKey === 'mountain' || texKey === 'plateau' || texKey === 'pole');
      return {
        area,
        d: toPolygonPath(area.polygon),
        texKey,
        elevated,
        isAtomicsCrater,
      };
    });

    const impassablePaths = impassableBorders
      .map(([aId, bId]) => {
        const a = areaById[aId];
        const b = areaById[bId];
        if (!a || !b) return null;
        const d =
          traceSharedBorder(a.polygon, b.polygon) ??
          traceSharedBorder(b.polygon, a.polygon) ??
          traceClosestMark(a.polygon, b.polygon);
        return d ? { key: `${aId}--${bId}`, d } : null;
      })
      .filter((x): x is { key: string; d: string } => x !== null);

    return { areaById, cells, impassablePaths };
  }, [areas, impassableBorders, board.familyAtomicsTarget]);

  const highlightedAreas = new Set(previewDecision?.highlightedAreaIds ?? []);
  const highlightedZones = new Set(previewDecision?.highlightedAirZoneIds ?? []);
  const coriolisVulnerableSet = new Set(
    coriolisMode ? (coriolisVulnerableAreaIds ?? []) : [],
  );
  const coriolisResolvedSet = new Set(
    coriolisMode ? (coriolisResolvedAreaIds ?? []) : [],
  );

  return (
    <div className="w-full overflow-auto rounded-2xl border border-amber-900/60 bg-[#140d07] shadow-inner">
      <div
        style={{
          width: `${zoomPercent}%`,
          minWidth: '640px',
        }}
      >
        <svg
          viewBox="0 0 1000 700"
          className="block w-full h-auto select-none"
          role="img"
          aria-label="Mapa interativo de Arrakis"
        >
          <defs>
            {/* Padrões procedurais de relevo de Arrakis */}
            {(['desert', 'deep', 'erg', 'plateau', 'mountain', 'pole'] as const).map(
              (key) => {
                const href = textures[key];
                if (!href) return null;
                return (
                  <pattern
                    key={key}
                    id={`arrakis-tex-${key}`}
                    patternUnits="userSpaceOnUse"
                    width={TERRAIN_TEX_SIZE}
                    height={TERRAIN_TEX_SIZE}
                  >
                    <image
                      href={href}
                      width={TERRAIN_TEX_SIZE}
                      height={TERRAIN_TEX_SIZE}
                      preserveAspectRatio="none"
                    />
                  </pattern>
                );
              },
            )}

            {/* Ondas sutis de areia profunda para identificar Deep Desert de relance */}
            <pattern
              id="deep-desert-ripples"
              patternUnits="userSpaceOnUse"
              width="28"
              height="14"
            >
              <path
                d="M0 7 Q7 3 14 7 T28 7"
                fill="none"
                stroke="#3b1f07"
                strokeOpacity="0.28"
                strokeWidth="1.2"
              />
            </pattern>

            {/* Sombra projetada para Montanhas, Platôs e Polo Norte */}
            <filter id="elevated-shadow" x="-5%" y="-5%" width="112%" height="112%">
              <feDropShadow
                dx="1.5"
                dy="2.2"
                stdDeviation="1.8"
                floodColor="#0c0704"
                floodOpacity="0.45"
              />
            </filter>

            <marker
              id="arrow-move"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
            </marker>
            <marker
              id="arrow-attack"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f87171" />
            </marker>
            <marker
              id="arrow-orni"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
            </marker>
          </defs>

          {/* Fundo de base */}
          <rect x="0" y="0" width="1000" height="700" fill="#181009" />

          {/* Camada 1: Terrenos baixos (Deserto, Deep Desert, Minor Erg) */}
          <g>
            {geometry.cells
              .filter((c) => !c.elevated)
              .map(({ area, d, texKey }) => {
                const fill =
                  colorMode === 'SECTOR'
                    ? SECTOR_FILL[area.sector]
                    : textures[texKey]
                      ? `url(#arrakis-tex-${texKey})`
                      : TERRAIN_FALLBACK_FILL[area.terrain];
                const isSelected = selectedAreaId === area.id;
                const isHighlighted = highlightedAreas.has(area.id);
                return (
                  <g
                    key={area.id}
                    onClick={() => onSelectArea(area.id)}
                    className="cursor-pointer"
                  >
                    <path
                      d={d}
                      fill={fill}
                      stroke={
                        isSelected
                          ? '#fef08a'
                          : isHighlighted
                            ? '#fbbf24'
                            : '#2a1d11'
                      }
                      strokeWidth={isSelected ? 2.8 : isHighlighted ? 2.4 : 1.05}
                    />
                    {area.terrain === 'DEEP_DESERT' && colorMode === 'TERRAIN' && (
                      <path
                        d={d}
                        fill="url(#deep-desert-ripples)"
                        pointerEvents="none"
                      />
                    )}
                    {board.familyAtomicsTarget === area.id && (
                      <path
                        d={d}
                        fill="#f97316"
                        fillOpacity="0.2"
                        stroke="#fb923c"
                        strokeWidth="2.4"
                        strokeDasharray="6 3"
                        pointerEvents="none"
                      />
                    )}
                    {isHighlighted && (
                      <path
                        d={d}
                        fill="#f59e0b"
                        fillOpacity="0.22"
                        pointerEvents="none"
                      />
                    )}
                    {coriolisVulnerableSet.has(area.id) &&
                      !coriolisResolvedSet.has(area.id) && (
                        <path
                          d={d}
                          fill="#f97316"
                          fillOpacity="0.28"
                          stroke="#fb923c"
                          strokeWidth="2.4"
                          strokeDasharray="6 3"
                          pointerEvents="none"
                        />
                      )}
                    {coriolisResolvedSet.has(area.id) && (
                      <path
                        d={d}
                        fill="#10b981"
                        fillOpacity="0.18"
                        stroke="#34d399"
                        strokeWidth="2"
                        pointerEvents="none"
                      />
                    )}
                    {isSelected && (
                      <path
                        d={d}
                        fill={coriolisMode ? '#fb923c' : '#fef08a'}
                        fillOpacity={coriolisMode ? '0.32' : '0.18'}
                        stroke={coriolisMode ? '#fff7ed' : undefined}
                        strokeWidth={coriolisMode ? '2.8' : undefined}
                        pointerEvents="none"
                      />
                    )}
                    <title>{area.name}</title>
                  </g>
                );
              })}
          </g>

          {/* Camada 2: Terrenos elevados (Montanhas, Platôs, Polo Norte) com sombra de relevo */}
          <g filter="url(#elevated-shadow)">
            {geometry.cells
              .filter((c) => c.elevated)
              .map(({ area, d, texKey }) => {
                const fill =
                  colorMode === 'SECTOR'
                    ? area.id === 'north-pole'
                      ? '#7a7468'
                      : SECTOR_FILL[area.sector]
                    : textures[texKey]
                      ? `url(#arrakis-tex-${texKey})`
                      : area.id === 'north-pole'
                        ? '#858075'
                        : TERRAIN_FALLBACK_FILL[area.terrain];
                const isSelected = selectedAreaId === area.id;
                const isHighlighted = highlightedAreas.has(area.id);
                return (
                  <g
                    key={area.id}
                    onClick={() => onSelectArea(area.id)}
                    className="cursor-pointer"
                  >
                    <path
                      d={d}
                      fill={fill}
                      stroke={
                        isSelected
                          ? coriolisMode
                            ? '#fb923c'
                            : '#fef08a'
                          : isHighlighted
                            ? '#fbbf24'
                            : '#1c120a'
                      }
                      strokeWidth={isSelected ? 2.8 : isHighlighted ? 2.4 : 1.15}
                    />
                    {isHighlighted && (
                      <path
                        d={d}
                        fill="#f59e0b"
                        fillOpacity="0.24"
                        pointerEvents="none"
                      />
                    )}
                    {coriolisVulnerableSet.has(area.id) &&
                      !coriolisResolvedSet.has(area.id) && (
                        <path
                          d={d}
                          fill="#f97316"
                          fillOpacity="0.28"
                          stroke="#fb923c"
                          strokeWidth="2.4"
                          strokeDasharray="6 3"
                          pointerEvents="none"
                        />
                      )}
                    {coriolisResolvedSet.has(area.id) && (
                      <path
                        d={d}
                        fill="#10b981"
                        fillOpacity="0.18"
                        stroke="#34d399"
                        strokeWidth="2"
                        pointerEvents="none"
                      />
                    )}
                    {isSelected && (
                      <path
                        d={d}
                        fill={coriolisMode ? '#fb923c' : '#fef08a'}
                        fillOpacity={coriolisMode ? '0.32' : '0.2'}
                        stroke={coriolisMode ? '#fff7ed' : undefined}
                        strokeWidth={coriolisMode ? '2.8' : undefined}
                        pointerEvents="none"
                      />
                    )}
                    <title>{area.name}</title>
                  </g>
                );
              })}
          </g>

          {/* Camada 3: Linhas principais dos 8 Setores (eixo polar) */}
          <g pointerEvents="none" opacity="0.55">
            <line
              x1="473"
              y1="0"
              x2="473"
              y2="700"
              stroke="#0c0805"
              strokeWidth="2.4"
            />
            <line
              x1="0"
              y1="432"
              x2="1000"
              y2="432"
              stroke="#0c0805"
              strokeWidth="2.4"
            />
          </g>

          {/* Camada 4: 11 Muros Vermelhos Intransponíveis (falésias reais) */}
          <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {geometry.impassablePaths.map((wall) => (
              <g key={wall.key}>
                <path d={wall.d} stroke="#faf5eb" strokeWidth="6.2" strokeOpacity="0.9" />
                <path d={wall.d} stroke="#b91c1c" strokeWidth="3.4" />
              </g>
            ))}
          </g>

          {/* Camada 5: Símbolos fixos do tabuleiro (Settlements, Sietches, Testing Stations, Rótulos) */}
          <g pointerEvents="none">
            {areas.map((area) => {
              const state = board.areas[area.id];
              const isSietchDestroyed =
                area.sietchId !== undefined &&
                destroyedSietches.includes(area.sietchId);
              const isTargetSietch =
                area.sietchId !== undefined &&
                area.sietchId === targetSietchId &&
                !isSietchDestroyed;
              const isSettlementDestroyed = Boolean(state?.settlementDestroyed);

              return (
                <g key={`landmark-${area.id}`}>
                  {/* Target Sietch halo pulsante */}
                  {isTargetSietch && (
                    <circle
                      cx={area.x}
                      cy={area.y}
                      r="20"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="3"
                      strokeDasharray="5 3"
                    />
                  )}

                  {/* Cratera permanente de Family Atomics */}
                  {board.familyAtomicsTarget === area.id && (
                    <g transform={`translate(${area.x}, ${area.y - 16})`}>
                      <rect
                        x="-22"
                        y="-7"
                        width="44"
                        height="13"
                        rx="3"
                        fill="#7c2d12"
                        stroke="#fb923c"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fontSize="7.5"
                        fontWeight="800"
                        fill="#ffedd5"
                      >
                        ATOMICS
                      </text>
                    </g>
                  )}

                  {/* Ecological Testing Station */}
                  {area.hasTestingStation && (
                    <g transform={`translate(${area.x + 12}, ${area.y - 12})`}>
                      <circle
                        r="5.5"
                        fill="#0f172a"
                        stroke="#38bdf8"
                        strokeWidth="1.2"
                      />
                      <circle r="2" fill="#38bdf8" />
                    </g>
                  )}

                  {/* Settlement Harkonnen (fortaleza com Rank 1/2/3) */}
                  {area.settlement && (
                    <g transform={`translate(${area.x}, ${area.y - 13})`}>
                      <rect
                        x="-9"
                        y="-7"
                        width="18"
                        height="13"
                        rx="2.5"
                        fill={isSettlementDestroyed ? '#292524' : '#7f1d1d'}
                        stroke={isSettlementDestroyed ? '#78716c' : '#fca5a5'}
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="3"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="800"
                        fill={isSettlementDestroyed ? '#a8a29e' : '#fef2f2'}
                      >
                        {isSettlementDestroyed ? '✕' : area.settlement.rank}
                      </text>
                    </g>
                  )}

                  {/* Sietch Atreides (domo verde) */}
                  {area.sietchId && (
                    <g transform={`translate(${area.x}, ${area.y - 12})`}>
                      <path
                        d="M -9 5 A 9 9 0 0 1 9 5 Z"
                        fill={isSietchDestroyed ? '#292524' : '#065f46'}
                        stroke={
                          isTargetSietch
                            ? '#fca5a5'
                            : isSietchDestroyed
                              ? '#78716c'
                              : '#6ee7b7'
                        }
                        strokeWidth="1.3"
                      />
                      <text
                        x="0"
                        y="3.5"
                        textAnchor="middle"
                        fontSize="7.5"
                        fontWeight="800"
                        fill={isSietchDestroyed ? '#a8a29e' : '#ecfdf5'}
                      >
                        {isSietchDestroyed ? '✕' : state?.sietchRank ?? 1}
                      </text>
                    </g>
                  )}

                  {/* Rótulo para áreas nomeadas */}
                  {area.isNamed && (
                    <text
                      x={area.x}
                      y={
                        area.y +
                        (area.settlement || area.sietchId ? 17 : 11)
                      }
                      textAnchor="middle"
                      fontSize="8.2"
                      fontWeight="700"
                      fill="#fef3c7"
                      stroke="#140c06"
                      strokeWidth="2.6"
                      paintOrder="stroke"
                    >
                      {shortAreaLabel(area)}
                    </text>
                  )}

                  {/* Pequeno ponto central em áreas sem nome para indicar clicabilidade */}
                  {!area.isNamed && (
                    <circle
                      cx={area.x}
                      cy={area.y}
                      r="1.8"
                      fill="#1c120a"
                      fillOpacity="0.45"
                    />
                  )}
                </g>
              );
            })}
          </g>

          {/* Camada 6: Peças dinâmicas (Legiões Harkonnen/Atreides, Harvesters, Wormsigns, Sandworms) */}
          <g pointerEvents="none">
            {areas.map((area) => {
              const state = board.areas[area.id];
              if (!state) return null;
              const harkCp = getQuickCombatPower(state.harkonnenLegion);
              const atrCp = getQuickCombatPower(state.atreidesLegion);

              return (
                <g key={`pieces-${area.id}`}>
                  {/* Legião Harkonnen */}
                  {harkCp > 0 && (
                    <g transform={`translate(${area.x - (atrCp > 0 ? 12 : 0)}, ${area.y + 1})`}>
                      <rect
                        x="-11"
                        y="-7"
                        width="22"
                        height="13"
                        rx="4"
                        fill="#991b1b"
                        stroke="#fecaca"
                        strokeWidth="1.1"
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="800"
                        fill="#ffffff"
                      >
                        H{harkCp}
                      </text>
                    </g>
                  )}

                  {/* Legião Atreides */}
                  {atrCp > 0 && (
                    <g transform={`translate(${area.x + (harkCp > 0 ? 12 : 0)}, ${area.y + 1})`}>
                      <rect
                        x="-11"
                        y="-7"
                        width="22"
                        height="13"
                        rx="4"
                        fill="#047857"
                        stroke="#a7f3d0"
                        strokeWidth="1.1"
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="800"
                        fill="#ffffff"
                      >
                        A{atrCp}
                      </text>
                    </g>
                  )}

                  {/* Harvester */}
                  {state.hasHarvester && (
                    <g transform={`translate(${area.x - 13}, ${area.y - 10})`}>
                      <circle
                        r="6.5"
                        fill="#d97706"
                        stroke="#fef3c7"
                        strokeWidth="1.1"
                      />
                      <text
                        x="0"
                        y="2.8"
                        textAnchor="middle"
                        fontSize="7.5"
                        fontWeight="900"
                        fill="#1c1917"
                      >
                        H
                      </text>
                    </g>
                  )}

                  {/* Smuggler Harvester (expansão The Smugglers) */}
                  {state.hasSmugglerHarvester && (
                    <g transform={`translate(${area.x - 13}, ${area.y + 11})`}>
                      <circle
                        r="6.5"
                        fill="#b45309"
                        stroke="#fde68a"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="2.6"
                        textAnchor="middle"
                        fontSize="6.5"
                        fontWeight="900"
                        fill="#fef3c7"
                      >
                        SH
                      </text>
                    </g>
                  )}

                  {/* Smugglers Base (Rank 3 — expansão The Smugglers quando aliados) */}
                  {smugglerBaseAreaId === area.id && (
                    <g transform={`translate(${area.x}, ${area.y - 14})`}>
                      <rect
                        x="-11"
                        y="-7"
                        width="22"
                        height="13"
                        rx="3"
                        fill="#92400e"
                        stroke="#fde047"
                        strokeWidth="1.4"
                      />
                      <text
                        x="0"
                        y="2.6"
                        textAnchor="middle"
                        fontSize="7.5"
                        fontWeight="900"
                        fill="#fef9c3"
                      >
                        SB3
                      </text>
                    </g>
                  )}

                  {/* Fremen Camp (expansão The Desert War) */}
                  {state.fremenCampSymbol && (
                    <g transform={`translate(${area.x + 13}, ${area.y + 11})`}>
                      <rect
                        x="-9"
                        y="-6"
                        width="18"
                        height="11"
                        rx="2.5"
                        fill="#065f46"
                        stroke="#6ee7b7"
                        strokeWidth="1.1"
                      />
                      <text
                        x="0"
                        y="2.4"
                        textAnchor="middle"
                        fontSize="6.5"
                        fontWeight="900"
                        fill="#ecfdf5"
                      >
                        {state.fremenCampSymbol}
                      </text>
                    </g>
                  )}

                  {/* Desert Troopers (Suspensors / Rockets / Sandriders) */}
                  {((state.suspensorTroopers ?? 0) > 0 ||
                    (state.rocketLaunchers ?? 0) > 0 ||
                    (state.sandriders ?? 0) > 0) && (
                    <g transform={`translate(${area.x}, ${area.y + 13})`}>
                      <rect
                        x="-14"
                        y="-5.5"
                        width="28"
                        height="10.5"
                        rx="3"
                        fill="#1c1917"
                        stroke="#fb923c"
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="2.2"
                        textAnchor="middle"
                        fontSize="6.4"
                        fontWeight="800"
                        fill="#fed7aa"
                      >
                        {[
                          (state.suspensorTroopers ?? 0) > 0
                            ? `ST${state.suspensorTroopers}`
                            : '',
                          (state.rocketLaunchers ?? 0) > 0
                            ? `RL${state.rocketLaunchers}`
                            : '',
                          (state.sandriders ?? 0) > 0
                            ? `SR${state.sandriders}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      </text>
                    </g>
                  )}

                  {/* Wormsign / Sandworm */}
                  {(state.hasWormsign || state.hasSandworm) && (
                    <g transform={`translate(${area.x + 13}, ${area.y - 10})`}>
                      <circle
                        r="6.5"
                        fill={state.hasSandworm ? '#7c2d12' : '#854d0e'}
                        stroke="#fde047"
                        strokeWidth="1.1"
                      />
                      <text
                        x="0"
                        y="2.8"
                        textAnchor="middle"
                        fontSize="7.5"
                        fontWeight="900"
                        fill="#fef9c3"
                      >
                        {state.hasSandworm ? 'S' : 'W'}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>

          {/* Camada 7: 8 Air Zones reais (clicáveis para alternar Carryall / Ornithopter) */}
          <g>
            {airZones.map((az) => {
              const vehicle = board.airZones[az.id];
              const isHighlighted = highlightedZones.has(az.id);
              return (
                <g
                  key={az.id}
                  onClick={() => onCycleAirZone(az.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={az.x}
                    cy={az.y}
                    r="15"
                    fill={
                      vehicle === 'CARRYALL'
                        ? '#1e3a8a'
                        : vehicle === 'ORNITHOPTER'
                          ? '#0369a1'
                          : vehicle === 'ESCORT_ORNITHOPTER'
                            ? '#991b1b'
                            : vehicle === 'HARKONNEN_FRIGATE'
                              ? '#7f1d1d'
                              : vehicle === 'ATREIDES_FRIGATE'
                                ? '#065f46'
                                : vehicle === 'GUILD_NAVIGATOR'
                                  ? '#581c87'
                                  : vehicle === 'SMUGGLER_CARRYALL'
                                    ? '#92400e'
                                    : vehicle === 'SMUGGLER_ORNITHOPTER'
                                      ? '#047857'
                                      : '#1d4ed8'
                    }
                    fillOpacity={vehicle ? 0.96 : 0.85}
                    stroke={
                      isHighlighted
                        ? '#fbbf24'
                        : vehicle === 'ESCORT_ORNITHOPTER' ||
                            vehicle === 'HARKONNEN_FRIGATE'
                          ? '#fca5a5'
                          : vehicle === 'ATREIDES_FRIGATE'
                            ? '#6ee7b7'
                            : vehicle === 'GUILD_NAVIGATOR'
                              ? '#e9d5ff'
                              : vehicle === 'SMUGGLER_CARRYALL' ||
                                  vehicle === 'SMUGGLER_ORNITHOPTER'
                                ? '#fde047'
                                : vehicle
                                  ? '#e0f2fe'
                                  : '#dbeafe'
                    }
                    strokeWidth={isHighlighted ? 3 : 2}
                  />
                  <text
                    x={az.x}
                    y={az.y + 3.5}
                    textAnchor="middle"
                    fontSize={
                      vehicle === 'CARRYALL' || vehicle === 'ORNITHOPTER'
                        ? '11'
                        : vehicle
                          ? '9'
                          : '8'
                    }
                    fontWeight="800"
                    fill="#ffffff"
                  >
                    {vehicle === 'CARRYALL'
                      ? 'C'
                      : vehicle === 'ORNITHOPTER'
                        ? 'O'
                        : vehicle === 'ESCORT_ORNITHOPTER'
                          ? 'EO'
                          : vehicle === 'HARKONNEN_FRIGATE'
                            ? 'HF'
                            : vehicle === 'ATREIDES_FRIGATE'
                              ? 'AF'
                              : vehicle === 'GUILD_NAVIGATOR'
                                ? 'GN'
                                : vehicle === 'SMUGGLER_CARRYALL'
                                  ? 'SC'
                                  : vehicle === 'SMUGGLER_ORNITHOPTER'
                                    ? 'SO'
                                    : 'AZ'}
                  </text>
                  <title>
                    {az.name} ({vehicle ?? 'Vazia'}) — clique para alternar Carryall / Ornithopter
                  </title>
                </g>
              );
            })}
          </g>

          {/* Camada 8: Setas de Decisão Autônoma do Bot */}
          {previewDecision?.arrows.map((arrow, idx) => {
            const from = geometry.areaById[arrow.fromAreaId];
            const to = geometry.areaById[arrow.toAreaId];
            if (!from || !to) return null;
            const isAttack =
              previewDecision.kind === 'ATTACK_SIETCH' ||
              previewDecision.kind === 'ATTACK_LEGION';
            const strokeColor = isAttack
              ? '#f87171'
              : arrow.usedOrnithopter
                ? '#38bdf8'
                : '#fbbf24';
            const markerEnd = isAttack
              ? 'url(#arrow-attack)'
              : arrow.usedOrnithopter
                ? 'url(#arrow-orni)'
                : 'url(#arrow-move)';
            const midX = (from.x + to.x) / 2;
            const midY = (from.y + to.y) / 2;

            return (
              <g
                key={`${arrow.fromAreaId}-${arrow.toAreaId}-${idx}`}
                pointerEvents="none"
              >
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="#140c06"
                  strokeWidth="6.5"
                  strokeOpacity="0.65"
                />
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={strokeColor}
                  strokeWidth="3.8"
                  strokeDasharray={arrow.usedOrnithopter ? '8 5' : undefined}
                  markerEnd={markerEnd}
                />
                {arrow.label && (
                  <g transform={`translate(${midX}, ${midY - 12})`}>
                    <rect
                      x="-32"
                      y="-10"
                      width="64"
                      height="18"
                      rx="6"
                      fill="#1c1917"
                      stroke={strokeColor}
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill={strokeColor}
                    >
                      {arrow.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
