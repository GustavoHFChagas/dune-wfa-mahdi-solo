import type {
  AirZoneId,
  AirZoneSpec,
  BoardState,
  BotAutonomousDecision,
  MapAreaSpec,
  TerrainType,
} from '../../../models/board';
import type { LegionComposition, SietchId } from '../../../models/game';

interface ArrakisSvgMapProps {
  readonly areas: readonly MapAreaSpec[];
  readonly airZones: readonly AirZoneSpec[];
  readonly board: BoardState;
  readonly destroyedSietches: readonly SietchId[];
  readonly targetSietchId: SietchId | null;
  readonly selectedAreaId: string | null;
  readonly previewDecision: BotAutonomousDecision | null;
  readonly zoomPercent: number;
  readonly onSelectArea: (areaId: string) => void;
  readonly onCycleAirZone: (airZoneId: AirZoneId) => void;
}

const TERRAIN_FILL: Record<TerrainType, string> = {
  DEEP_DESERT: '#b4782a',
  DESERT: '#d6a456',
  MINOR_ERG: '#d9d3be',
  MOUNTAIN: '#78716c',
  PLATEAU: '#84a05a',
};

const TERRAIN_STROKE: Record<TerrainType, string> = {
  DEEP_DESERT: '#784a12',
  DESERT: '#926524',
  MINOR_ERG: '#a89f81',
  MOUNTAIN: '#44403c',
  PLATEAU: '#4d612e',
};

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

export function ArrakisSvgMap({
  areas,
  airZones,
  board,
  destroyedSietches,
  targetSietchId,
  selectedAreaId,
  previewDecision,
  zoomPercent,
  onSelectArea,
  onCycleAirZone,
}: ArrakisSvgMapProps) {
  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const highlightedAreas = new Set(previewDecision?.highlightedAreaIds ?? []);
  const highlightedZones = new Set(previewDecision?.highlightedAirZoneIds ?? []);

  // Arestas únicas (evita desenhar cada linha 2 vezes)
  const edges: { readonly from: MapAreaSpec; readonly to: MapAreaSpec; readonly key: string }[] = [];
  const seenEdges = new Set<string>();
  for (const area of areas) {
    for (const neighborId of area.neighbors) {
      const pairKey =
        area.id < neighborId ? `${area.id}--${neighborId}` : `${neighborId}--${area.id}`;
      if (seenEdges.has(pairKey)) continue;
      seenEdges.add(pairKey);
      const target = areaById[neighborId];
      if (target) {
        edges.push({ from: area, to: target, key: pairKey });
      }
    }
  }

  return (
    <div className="w-full overflow-auto rounded-2xl border border-amber-900/50 bg-[#18110a] shadow-inner">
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
            <radialGradient id="arrakis-sand-bg" cx="47%" cy="62%" r="65%">
              <stop offset="0%" stopColor="#2c1e10" />
              <stop offset="60%" stopColor="#20150b" />
              <stop offset="100%" stopColor="#140d07" />
            </radialGradient>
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

          {/* Fundo desértico */}
          <rect x="0" y="0" width="1000" height="700" fill="url(#arrakis-sand-bg)" />

          {/* Linhas de divisão dos 8 Setores (idênticas ao DuneMapToolv9Atreides) */}
          <line x1="473" y1="0" x2="473" y2="700" stroke="#0c0a09" strokeWidth="4" strokeOpacity="0.85" />
          <line x1="0" y1="432" x2="1000" y2="432" stroke="#0c0a09" strokeWidth="4" strokeOpacity="0.85" />
          <circle
            cx="473"
            cy="432"
            r="268"
            fill="none"
            stroke="#0c0a09"
            strokeWidth="4"
            strokeOpacity="0.85"
          />

          {/* Rótulos sutis de quadrantes externos */}
          <text x="20" y="26" fill="#d97706" fillOpacity="0.45" fontSize="13" fontWeight="700">
            OUTER NW
          </text>
          <text x="905" y="26" fill="#d97706" fillOpacity="0.45" fontSize="13" fontWeight="700">
            OUTER NE
          </text>
          <text x="20" y="688" fill="#d97706" fillOpacity="0.45" fontSize="13" fontWeight="700">
            OUTER SW
          </text>
          <text x="905" y="688" fill="#d97706" fillOpacity="0.45" fontSize="13" fontWeight="700">
            OUTER SE
          </text>

          {/* Arestas do grafo */}
          <g stroke="#a88b63" strokeOpacity="0.28" strokeWidth="1.6">
            {edges.map((edge) => (
              <line
                key={edge.key}
                x1={edge.from.x}
                y1={edge.from.y}
                x2={edge.to.x}
                y2={edge.to.y}
              />
            ))}
          </g>

          {/* Setas da Decisão Autônoma do Bot */}
          {previewDecision?.arrows.map((arrow, idx) => {
            const from = areaById[arrow.fromAreaId];
            const to = areaById[arrow.toAreaId];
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
              <g key={`${arrow.fromAreaId}-${arrow.toAreaId}-${idx}`}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={strokeColor}
                  strokeWidth="4.5"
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
                      fontSize="10"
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

          {/* 52 Áreas de Arrakis */}
          {areas.map((area) => {
            const state = board.areas[area.id];
            const harkCp = getQuickCombatPower(state?.harkonnenLegion ?? null);
            const atrCp = getQuickCombatPower(state?.atreidesLegion ?? null);
            const isSelected = selectedAreaId === area.id;
            const isHighlighted = highlightedAreas.has(area.id);
            const isTargetSietch =
              area.sietchId !== undefined && area.sietchId === targetSietchId;
            const isDestroyedSietch =
              area.sietchId !== undefined &&
              destroyedSietches.includes(area.sietchId);

            return (
              <g
                key={area.id}
                transform={`translate(${area.x}, ${area.y})`}
                onClick={() => onSelectArea(area.id)}
                className="cursor-pointer"
              >
                {/* Halo de destaque */}
                {(isSelected || isHighlighted || isTargetSietch) && (
                  <circle
                    r={isSelected ? 27 : 25}
                    fill="none"
                    stroke={
                      isTargetSietch
                        ? '#ef4444'
                        : isSelected
                          ? '#f59e0b'
                          : '#38bdf8'
                    }
                    strokeWidth={isSelected ? 3.2 : 2.5}
                    strokeDasharray={isTargetSietch && !isSelected ? '5 3' : undefined}
                  />
                )}

                {/* Nó principal da área */}
                <circle
                  r="19"
                  fill={TERRAIN_FILL[area.terrain]}
                  stroke={TERRAIN_STROKE[area.terrain]}
                  strokeWidth="2.2"
                />

                {/* Ícone de Settlement Harkonnen (Hexágono Rosa) */}
                {area.settlement && !state?.settlementDestroyed && (
                  <g transform="translate(0, -1)">
                    <polygon
                      points="0,-10 9,-5 9,5 0,10 -9,5 -9,-5"
                      fill="#be185d"
                      stroke="#fbcfe8"
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="800"
                      fill="#fff"
                    >
                      {area.settlement.rank === 3
                        ? 'III'
                        : area.settlement.rank === 2
                          ? 'II'
                          : 'I'}
                    </text>
                  </g>
                )}

                {/* Ícone de Sietch Atreides (Triângulo Verde) */}
                {area.sietchId && (
                  <g transform="translate(0, -1)">
                    <polygon
                      points="0,-11 10,8 -10,8"
                      fill={isDestroyedSietch ? '#44403c' : '#15803d'}
                      stroke={isDestroyedSietch ? '#78716c' : '#bbf7d0'}
                      strokeWidth="1.3"
                    />
                    <text
                      x="0"
                      y="5.5"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="800"
                      fill="#fff"
                    >
                      {isDestroyedSietch ? '✕' : `R${state?.sietchRank ?? 1}`}
                    </text>
                  </g>
                )}

                {/* Harvester badge */}
                {state?.hasHarvester && (
                  <g transform="translate(-18, -14)">
                    <rect
                      x="-9"
                      y="-7"
                      width="18"
                      height="14"
                      rx="4"
                      fill="#d97706"
                      stroke="#fef3c7"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="800"
                      fill="#1c1917"
                    >
                      H
                    </text>
                  </g>
                )}

                {/* Sandworm / Wormsign badge */}
                {(state?.hasSandworm || state?.hasWormsign) && (
                  <g transform="translate(18, -14)">
                    <circle
                      r="7.5"
                      fill={state.hasSandworm ? '#047857' : '#a16207'}
                      stroke="#fef9c3"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fontSize="8"
                      fontWeight="800"
                      fill="#fff"
                    >
                      {state.hasSandworm ? 'W' : '~'}
                    </text>
                  </g>
                )}

                {/* Badge Combat Power Harkonnen */}
                {harkCp > 0 && (
                  <g transform="translate(-14, 15)">
                    <rect
                      x="-13"
                      y="-8"
                      width="26"
                      height="15"
                      rx="5"
                      fill="#991b1b"
                      stroke="#fecaca"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="800"
                      fill="#fff"
                    >
                      H{harkCp}
                    </text>
                  </g>
                )}

                {/* Badge Combat Power Atreides */}
                {atrCp > 0 && (
                  <g transform="translate(14, 15)">
                    <rect
                      x="-13"
                      y="-8"
                      width="26"
                      height="15"
                      rx="5"
                      fill="#065f46"
                      stroke="#a7f3d0"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="800"
                      fill="#fff"
                    >
                      A{atrCp}
                    </text>
                  </g>
                )}

                {/* Nome da Área */}
                <text
                  x="0"
                  y="32"
                  textAnchor="middle"
                  fontSize="9.2"
                  fontWeight="600"
                  fill="#fde68a"
                  style={{ paintOrder: 'stroke', stroke: '#0c0a09', strokeWidth: 3 }}
                >
                  {area.name}
                </text>
              </g>
            );
          })}

          {/* 8 Air Zones nas fronteiras de setor (clique cicla Vazia -> Carryall -> Ornithopter) */}
          {airZones.map((az) => {
            const vehicle = board.airZones[az.id];
            const highlighted = highlightedZones.has(az.id);
            return (
              <g
                key={az.id}
                transform={`translate(${az.x}, ${az.y})`}
                onClick={() => onCycleAirZone(az.id)}
                className="cursor-pointer"
              >
                {highlighted && (
                  <circle
                    r="18"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.8"
                  />
                )}
                <circle
                  r="13"
                  fill={
                    vehicle === 'ORNITHOPTER'
                      ? '#0284c7'
                      : vehicle === 'CARRYALL'
                        ? '#d97706'
                        : '#881337'
                  }
                  stroke={vehicle ? '#f8fafc' : '#fda4af'}
                  strokeWidth="1.8"
                />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="900"
                  fill="#fff"
                >
                  {vehicle === 'ORNITHOPTER'
                    ? 'O'
                    : vehicle === 'CARRYALL'
                      ? 'C'
                      : 'AZ'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
