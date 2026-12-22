import { useState } from 'react';
import {
  Compass,
  Crosshair,
  Dices,
  Flame,
  Orbit,
  Rocket,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type { AirZoneId } from '../../../models/board';
import type {
  GameSession,
  ImperiumFaction,
  SpacingGuildStaysInPlayKey,
} from '../../../models/game';
import { MiniThumb, SPACING_GUILD_MINI_ASSETS } from './DuneAssets';

interface SpacingGuildPanelProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly onApplyImperiumAction: (
    faction: 'HARKONNEN' | 'ATREIDES',
    imperium: ImperiumFaction,
  ) => void;
  readonly onResolveAtreidesLanding: (landingAreaId: string) => void;
  readonly onApplyAtreidesBombardment: (
    frigateAirZoneId: AirZoneId,
    targetAreaId: string,
    incomingHits: number,
  ) => void;
  readonly onPlaceGuildNavigator: () => void;
  readonly onToggleStaysInPlay: (key: SpacingGuildStaysInPlayKey) => void;
}

export function SpacingGuildPanel({
  controller,
  session,
  onApplyImperiumAction,
  onResolveAtreidesLanding,
  onApplyAtreidesBombardment,
  onPlaceGuildNavigator,
  onToggleStaysInPlay,
}: SpacingGuildPanelProps) {
  const eligibleAtreidesLandings = controller.listEligibleLandingAreas(
    session,
    'ATREIDES',
  );
  const [selectedLandingId, setSelectedLandingId] = useState<string>(
    eligibleAtreidesLandings[0]?.areaId ?? '',
  );
  const [bombardmentRoll, setBombardmentRoll] = useState<{
    readonly breakdownPt: string;
    readonly totalHits: number;
  } | null>(null);
  const [selectedBombTargetId, setSelectedBombTargetId] = useState<string>('');

  if (
    !session.config.expansions.spacingGuild ||
    !session.config.appControls.auxiliaryBoards
  ) {
    return null;
  }

  const { spacingGuild } = session;
  const harkHl = spacingGuild.harkonnenHeighliner;
  const atrHl = spacingGuild.atreidesHeighliner;
  const staysCatalog = controller.getSpacingGuildStaysInPlayCatalog();
  const atrBombDice = controller.getAerialBombardmentDiceCount(
    session,
    'ATREIDES',
  );
  const atrTransportRange = controller.getSuperiorTransportRange(
    session,
    'ATREIDES',
  );

  const effectiveLandingId = eligibleAtreidesLandings.some(
    (a) => a.areaId === selectedLandingId,
  )
    ? selectedLandingId
    : (eligibleAtreidesLandings[0]?.areaId ?? '');

  // Frigate Atreides em Air Zone + alvos Harkonnen no mapa para Aerial Bombardment
  const atrFrigateAirZone = controller
    .getMapAirZones()
    .find((az) => session.board.airZones[az.id] === 'ATREIDES_FRIGATE');
  const bombTargets = atrFrigateAirZone
    ? controller
        .getMapAreas()
        .filter((area) => {
          const st = session.board.areas[area.id];
          if (!st) return false;
          const inConnectedSector = atrFrigateAirZone.connectedSectors.includes(
            area.sector,
          );
          return inConnectedSector && (st.harkonnenLegion || st.hasHarvester);
        })
    : [];
  const effectiveBombTargetId = bombTargets.some(
    (a) => a.id === selectedBombTargetId,
  )
    ? selectedBombTargetId
    : (bombTargets[0]?.id ?? '');

  const guildNavAirZone = controller
    .getMapAirZones()
    .find((az) => session.board.airZones[az.id] === 'GUILD_NAVIGATOR');

  return (
    <section
      data-testid="spacing-guild-panel"
      className="dune-card rounded-2xl p-4 space-y-3 border-sky-700/60"
    >
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MiniThumb
            src={SPACING_GUILD_MINI_ASSETS.guildNavigator}
            alt="Guild Navigator"
            size="sm"
            className="rounded-lg border border-sky-700/60 bg-stone-950"
          />
          <div>
            <h2 className="text-sm font-bold dune-title text-sky-200">
              The Spacing Guild · Space &amp; Heighliner Boards
            </h2>
            <p className="text-[11px] text-stone-400">
              Heighliners (4 passos até Arrakis), Imperium Actions (Fase 4 /
              captura de Harvester), Frigates &amp; Houses Major.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onPlaceGuildNavigator}
          disabled={Boolean(guildNavAirZone)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-700/70 bg-red-950/50 px-2.5 py-1.5 text-[11px] font-bold text-red-100 hover:bg-red-900/60 disabled:opacity-50"
        >
          <Orbit className="h-3.5 w-3.5 text-amber-400" />
          {guildNavAirZone
            ? `Navigator em ${guildNavAirZone.name}`
            : 'Posicionar Guild Navigator'}
        </button>
      </div>

      {/* Dois Heighliner Boards: Atreides & Harkonnen */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Atreides Heighliner Board */}
        <div className="rounded-xl border border-emerald-800/70 bg-emerald-950/20 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MiniThumb
                src={SPACING_GUILD_MINI_ASSETS.atreidesHeighliner}
                alt="Atreides Heighliner"
                size="sm"
                className="rounded border border-emerald-700/60 bg-stone-950"
              />
              <div>
                <p className="text-xs font-bold text-emerald-100">
                  Atreides Heighliner · Passo {atrHl.step}/4
                </p>
                <p className="text-[11px] text-stone-300">
                  Frigates: <strong>{atrHl.frigates}/3</strong> · Houses Major:{' '}
                  <strong>{atrHl.housesMajorTroops}</strong> · Transp:{' '}
                  {atrTransportRange} áreas
                </p>
              </div>
            </div>
          </div>

          {/* Barra de 4 passos até Arrakis */}
          <div className="grid grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-2 rounded-full ${
                  atrHl.step >= step ? 'bg-emerald-400' : 'bg-stone-800'
                }`}
              />
            ))}
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase text-emerald-300">
              Imperium Action Atreides (ao destruir Harvester com Legião):
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onApplyImperiumAction('ATREIDES', 'SPACING_GUILD')
                }
                className="rounded-lg border border-sky-700/70 bg-stone-950 px-2 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-950/60"
              >
                Guild (+1 Passo)
              </button>
              <button
                type="button"
                onClick={() => onApplyImperiumAction('ATREIDES', 'CHOAM')}
                className="rounded-lg border border-amber-700/70 bg-stone-950 px-2 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-950/60"
              >
                CHOAM (+1 Frigate)
              </button>
              <button
                type="button"
                onClick={() => onApplyImperiumAction('ATREIDES', 'LANDSRAAD')}
                className="rounded-lg border border-emerald-700/70 bg-stone-950 px-2 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-950/60"
              >
                Landsraad (+2 HM)
              </button>
            </div>
          </div>

          {/* Landing Phase Atreides */}
          {(spacingGuild.pendingAtreidesLanding || atrHl.step >= 4) && (
            <div
              data-testid="atreides-landing-box"
              className="rounded-lg border border-emerald-400 bg-emerald-950/60 p-2.5 space-y-2"
            >
              <p className="text-xs font-bold text-emerald-100 flex items-center gap-1.5">
                <Rocket className="h-4 w-4 text-emerald-300" />
                LANDING PHASE ATREIDES! Escolha área vazia segura:
              </p>
              <div className="flex flex-wrap gap-1.5">
                <select
                  aria-label="Selecionar área de Landing Phase Atreides"
                  value={effectiveLandingId}
                  onChange={(e) => setSelectedLandingId(e.target.value)}
                  className="flex-1 min-w-[150px] rounded-lg border border-emerald-700 bg-stone-950 px-2 py-1.5 text-xs text-amber-100"
                >
                  {eligibleAtreidesLandings.map((a) => (
                    <option key={a.areaId} value={a.areaId}>
                      {a.areaName} ({a.sector.replace(/_/g, ' ')})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!effectiveLandingId}
                  onClick={() => onResolveAtreidesLanding(effectiveLandingId)}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-emerald-400 disabled:opacity-40"
                >
                  Desembarcar no Mapa
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Harkonnen Heighliner Board */}
        <div className="rounded-xl border border-red-900/70 bg-red-950/20 p-3 space-y-2.5">
          <div className="flex items-center gap-2">
            <MiniThumb
              src={SPACING_GUILD_MINI_ASSETS.harkonnenHeighliner}
              alt="Harkonnen Heighliner"
              size="sm"
              className="rounded border border-red-800/60 bg-stone-950"
            />
            <div>
              <p className="text-xs font-bold text-red-100">
                Harkonnen Heighliner · Passo {harkHl.step}/4
              </p>
              <p className="text-[11px] text-stone-300">
                Frigates: <strong>{harkHl.frigates}/3</strong> · Houses Major:{' '}
                <strong>{harkHl.housesMajorTroops}</strong> · Fase 4 automática!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-2 rounded-full ${
                  harkHl.step >= step ? 'bg-red-500' : 'bg-stone-800'
                }`}
              />
            ))}
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase text-red-300">
              Imperium Action Manual Harkonnen (Fase 4 já aplica automático):
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onApplyImperiumAction('HARKONNEN', 'SPACING_GUILD')
                }
                className="rounded-lg border border-red-800/70 bg-stone-950 px-2 py-1.5 text-[11px] font-bold text-red-200 hover:bg-red-950/60"
              >
                Guild (+1 Passo)
              </button>
              <button
                type="button"
                onClick={() => onApplyImperiumAction('HARKONNEN', 'CHOAM')}
                className="rounded-lg border border-red-800/70 bg-stone-950 px-2 py-1.5 text-[11px] font-bold text-red-200 hover:bg-red-950/60"
              >
                CHOAM (+1 Frigate)
              </button>
              <button
                type="button"
                onClick={() => onApplyImperiumAction('HARKONNEN', 'LANDSRAAD')}
                className="rounded-lg border border-red-800/70 bg-stone-950 px-2 py-1.5 text-[11px] font-bold text-red-200 hover:bg-red-950/60"
              >
                Landsraad (+2 HM)
              </button>
            </div>
          </div>
          <p className="text-[10px] text-stone-400">
            Ao chegar no passo 4, o Bot desembarca automaticamente Houses Major
            Troops em área segura e posiciona Space Frigates nas Air Zones livres.
          </p>
        </div>
      </div>

      {/* Aerial Bombardment Atreides (quando houver Atreides Frigate no mapa) */}
      {atrFrigateAirZone && (
        <div
          data-testid="aerial-bombardment-box"
          className="rounded-xl border border-sky-600/70 bg-sky-950/30 p-3 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-sky-100 flex items-center gap-1.5">
              <Crosshair className="h-4 w-4 text-sky-400" />
              Aerial Bombardment · Frigate em {atrFrigateAirZone.name} (
              {atrBombDice} Combat Dice)
            </p>
            <button
              type="button"
              onClick={() => {
                const res = controller.rollAerialBombardment(atrBombDice);
                setBombardmentRoll({
                  breakdownPt: res.breakdownPt,
                  totalHits: res.totalHits,
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-xs font-bold text-stone-950 hover:bg-sky-400"
            >
              <Dices className="h-3.5 w-3.5" />
              Rolar {atrBombDice} Dados
            </button>
          </div>

          {bombTargets.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Alvo do Aerial Bombardment"
                value={effectiveBombTargetId}
                onChange={(e) => setSelectedBombTargetId(e.target.value)}
                className="flex-1 min-w-[160px] rounded-lg border border-sky-800 bg-stone-950 px-2 py-1.5 text-xs text-amber-100"
              >
                {bombTargets.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </select>
              {bombardmentRoll && (
                <button
                  type="button"
                  disabled={!effectiveBombTargetId}
                  onClick={() => {
                    onApplyAtreidesBombardment(
                      atrFrigateAirZone.id,
                      effectiveBombTargetId,
                      bombardmentRoll.totalHits,
                    );
                    setBombardmentRoll(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-orange-400"
                >
                  <Flame className="h-3.5 w-3.5" />
                  Aplicar {bombardmentRoll.totalHits} Hit(s) no Mapa
                </button>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-stone-400">
              Nenhum alvo Harkonnen nos setores conectados a{' '}
              {atrFrigateAirZone.name} no momento.
            </p>
          )}
          {bombardmentRoll && (
            <p className="text-[11px] text-sky-200 font-semibold">
              {bombardmentRoll.breakdownPt}
            </p>
          )}
        </div>
      )}

      {/* Cartas Permanentes "Stays in Play" (Swordmasters, Crushers, Troop Carriers & Bribes) */}
      <div className="space-y-1.5 pt-1 border-t border-stone-800">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          Cartas Permanentes &ldquo;Stays in Play&rdquo; ({spacingGuild.staysInPlay.length}{' '}
          ativas)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {staysCatalog.map((card) => {
            const active = spacingGuild.staysInPlay.includes(card.key);
            const isHark = card.faction === 'HARKONNEN';
            return (
              <button
                key={card.key}
                type="button"
                title={card.effectPt}
                onClick={() => onToggleStaysInPlay(card.key)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                  active
                    ? isHark
                      ? 'border-red-400 bg-red-900/70 text-red-50'
                      : 'border-emerald-400 bg-emerald-900/70 text-emerald-50'
                    : 'border-stone-800 bg-stone-950/80 text-stone-400 hover:border-stone-600'
                }`}
              >
                {card.permanentBan ? (
                  <Shield className="h-3 w-3 text-amber-400" />
                ) : (
                  <Compass className="h-3 w-3 text-sky-400" />
                )}
                {card.nameEn}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
