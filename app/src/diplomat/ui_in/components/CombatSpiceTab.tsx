import { useEffect, useState } from 'react';
import { ArrowRight, Check, MapPin, Shield, Sparkles, Swords, X } from 'lucide-react';
import type { GameController } from '../../../controllers/game_controller';
import type {
  ActiveCombatContext,
  CombatOutcomeInput,
} from '../../../models/board';
import type {
  AtreidesNamedLeader,
  GameSession,
  HarkonnenNamedLeader,
  LegionComposition,
} from '../../../models/game';
import {
  ART_ASSETS,
  ATREIDES_LEADER_MINI_ASSETS,
  LEADER_MINI_ASSETS,
  MiniThumb,
  UNIT_MINI_ASSETS,
  VEHICLE_MINI_ASSETS,
} from './DuneAssets';
import { SpiceIcon } from './DuneIcons';

interface CombatSpiceTabProps {
  readonly controller: GameController;
  readonly session: GameSession;
  readonly activeCombat: ActiveCombatContext | null;
  readonly onClearActiveCombat: () => void;
  readonly onApplyCombatOutcomeToMap: (outcome: CombatOutcomeInput) => void;
  readonly onSpendReinforcements: (count: number) => void;
  readonly onApplySpiceHarvest: (collectedSpice: number) => void;
}

const DEFAULT_HARKONNEN: LegionComposition = {
  regularUnits: 2,
  eliteUnits: 1,
  specialEliteUnits: 0,
  genericLeaders: 1,
  namedLeaders: 0,
  deploymentTokens: 0,
};

const DEFAULT_ATREIDES: LegionComposition = {
  regularUnits: 2,
  eliteUnits: 0,
  specialEliteUnits: 0,
  genericLeaders: 1,
  namedLeaders: 0,
  deploymentTokens: 0,
};

interface CounterRowProps {
  readonly label: string;
  readonly value: number;
  readonly miniSrc?: string;
  readonly onChange: (next: number) => void;
}

function CounterRow({ label, value, miniSrc, onChange }: CounterRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <div className="flex items-center gap-2 min-w-0">
        {miniSrc && <MiniThumb src={miniSrc} alt={label} size="xs" />}
        <span className="text-xs text-stone-200 truncate">{label}</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-800 text-sm font-bold text-stone-200 hover:bg-stone-700"
        >
          -
        </button>
        <span className="w-6 text-center text-sm font-bold text-amber-100">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          className="h-8 w-8 rounded-lg border border-stone-700 bg-stone-800 text-sm font-bold text-stone-200 hover:bg-stone-700"
        >
          +
        </button>
      </div>
    </div>
  );
}

export function CombatSpiceTab({
  controller,
  session,
  activeCombat,
  onClearActiveCombat,
  onApplyCombatOutcomeToMap,
  onSpendReinforcements,
  onApplySpiceHarvest,
}: CombatSpiceTabProps) {
  const [harkonnen, setHarkonnen] = useState<LegionComposition>(
    activeCombat ? activeCombat.initialHarkonnen : DEFAULT_HARKONNEN,
  );
  const [atreides, setAtreides] = useState<LegionComposition>(
    activeCombat ? activeCombat.initialAtreides : DEFAULT_ATREIDES,
  );
  const [settlementRank, setSettlementRank] = useState<number>(
    activeCombat ? activeCombat.defendingHarkonnenSettlementRank : 0,
  );
  const [sietchRank, setSietchRank] = useState<number>(
    activeCombat && activeCombat.isSietchAttack ? activeCombat.sietchRank : 0,
  );
  const [atrPlanningCards, setAtrPlanningCards] = useState<number>(0);
  const [atrSurpriseAttack, setAtrSurpriseAttack] = useState<boolean>(false);
  const [incomingHits, setIncomingHits] = useState<number>(2);
  const [selectedHarkLeaders, setSelectedHarkLeaders] = useState<
    readonly HarkonnenNamedLeader[]
  >([]);
  const [selectedAtrLeaders, setSelectedAtrLeaders] = useState<
    readonly AtreidesNamedLeader[]
  >([]);
  const [harkSpecialRolls, setHarkSpecialRolls] = useState<number>(1);
  const [atrSpecialRolls, setAtrSpecialRolls] = useState<number>(1);

  useEffect(() => {
    if (!activeCombat) return;
    setHarkonnen(activeCombat.initialHarkonnen);
    setAtreides(activeCombat.initialAtreides);
    setSettlementRank(activeCombat.defendingHarkonnenSettlementRank);
    setSietchRank(activeCombat.isSietchAttack ? activeCombat.sietchRank : 0);
    setAtrPlanningCards(0);
    setAtrSurpriseAttack(false);
  }, [activeCombat]);

  // Fase 4: Especiaria
  const [desertHarvesters, setDesertHarvesters] = useState<number>(2);
  const [deepDesertHarvesters, setDeepDesertHarvesters] = useState<number>(2);
  const [spiceAppliedFeedback, setSpiceAppliedFeedback] = useState<string | null>(null);

  const harkPower = controller.calculateCombatPower(harkonnen);
  const atrPower = controller.calculateCombatPower(atreides);
  const harkUnitsCount =
    harkonnen.regularUnits +
    harkonnen.eliteUnits +
    harkonnen.specialEliteUnits +
    harkonnen.deploymentTokens;
  const atrUnitsCount =
    atreides.regularUnits +
    atreides.eliteUnits +
    atreides.specialEliteUnits +
    atreides.deploymentTokens;
  const isAtreidesAttacking = activeCombat?.attackerFaction === 'ATREIDES';
  const canWinnerAdvance = isAtreidesAttacking
    ? atrUnitsCount > 0 && harkUnitsCount === 0
    : harkUnitsCount > 0 && atrUnitsCount === 0;

  const landsraadBanActive = session.activeBans.includes('LANDSRAAD');
  const reinforcementPlan = controller.calculateReinforcements(
    harkUnitsCount,
    settlementRank,
    session.reinforcementsDeckCount,
    landsraadBanActive,
  );
  const atreidesDicePlan = controller.calculateAtreidesCombatDice(
    atrUnitsCount,
    sietchRank,
    atrPlanningCards,
    atrSurpriseAttack,
  );
  const casualtiesPreview = controller.simulateCasualties(harkonnen, incomingHits);
  const continueVerdict = controller.evaluateContinueAttack(
    harkonnen,
    atreides,
    session.config,
  );

  const collectedSpice = desertHarvesters * 1 + deepDesertHarvesters * 2;
  const spicePlan = controller.previewSpiceHarvest(session, collectedSpice);

  const botLeadersCatalog = controller.getBotLeaders();
  const atrLeadersCatalog = controller.getAtreidesLeaders();

  const harkSpecialResult = controller.calculateSpecialCombatConversion(
    harkSpecialRolls,
    botLeadersCatalog
      .filter((l) => selectedHarkLeaders.includes(l.id))
      .map((l) => l.combatStrip),
    harkonnen.genericLeaders,
  );
  const atrSpecialResult = controller.calculateSpecialCombatConversion(
    atrSpecialRolls,
    atrLeadersCatalog
      .filter((l) => selectedAtrLeaders.includes(l.id))
      .map((l) => l.combatStrip),
    atreides.genericLeaders,
  );

  function toggleHarkLeader(id: HarkonnenNamedLeader) {
    setSelectedHarkLeaders((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleAtrLeader(id: AtreidesNamedLeader) {
    setSelectedAtrLeaders((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function updateHarkonnen<K extends keyof LegionComposition>(
    key: K,
    value: number,
  ) {
    setHarkonnen((prev) => ({ ...prev, [key]: value }));
  }

  function updateAtreides<K extends keyof LegionComposition>(
    key: K,
    value: number,
  ) {
    setAtreides((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="space-y-4">
      {/* Calculadora de Combate & Critério E */}
      <section className="dune-card rounded-2xl overflow-hidden">
        <div
          className="px-4 py-3 border-b border-amber-800/40 bg-cover bg-center flex items-center gap-2 text-red-300"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(24, 11, 10, 0.92) 0%, rgba(20, 12, 7, 0.65) 60%, rgba(20, 12, 7, 0.88) 100%), url(${ART_ASSETS.fremenDesert})`,
          }}
        >
          <Swords className="h-5 w-5 text-red-400" />
          <h2 className="text-sm font-semibold dune-title text-amber-100">
            Calculadora de Combat Power & Combate (Critério E)
          </h2>
        </div>

        <div className="p-4 space-y-4">

        {/* Banner de Combate Vinculado ao Mapa */}
        {activeCombat && (
          <div className="rounded-xl border border-amber-500/60 bg-gradient-to-r from-red-950/60 via-stone-950 to-emerald-950/50 p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  <MapPin className="h-3.5 w-3.5" />
                  Combate Vinculado ao Mapa
                </span>
                <p className="text-sm font-bold text-amber-50 flex flex-wrap items-center gap-1.5">
                  <span
                    className={
                      isAtreidesAttacking ? 'text-emerald-300' : 'text-red-300'
                    }
                  >
                    {activeCombat.attackerAreaName} (
                    {isAtreidesAttacking ? 'Atreides' : 'Harkonnen'})
                  </span>
                  <ArrowRight className="h-4 w-4 text-amber-400" />
                  <span
                    className={
                      isAtreidesAttacking ? 'text-red-300' : 'text-emerald-300'
                    }
                  >
                    {activeCombat.defenderAreaName}
                  </span>
                  {activeCombat.isSietchAttack && (
                    <span className="rounded bg-emerald-900/80 border border-emerald-600/60 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-100">
                      Sietch Rank {activeCombat.sietchRank} (+{activeCombat.sietchRank} dados Atreides)
                    </span>
                  )}
                  {activeCombat.defendingHarkonnenSettlementRank > 0 && (
                    <span className="rounded bg-red-900/80 border border-red-600/60 px-1.5 py-0.5 text-[11px] font-semibold text-red-100">
                      Settlement Rank {activeCombat.defendingHarkonnenSettlementRank} (+
                      {activeCombat.defendingHarkonnenSettlementRank} dados Harkonnen)
                    </span>
                  )}
                </p>
                {activeCombat.usedOrnithopterAirZone && (
                  <p className="text-[11px] text-sky-300">
                    Ataque via Ornithopter ({activeCombat.usedOrnithopterAirZone}) — será removido ao sincronizar o resultado.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClearActiveCombat}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-800 hover:text-stone-100"
                title="Desvincular do Mapa"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Legião Harkonnen */}
          <div className="dune-card-harkonnen rounded-xl p-3 space-y-1">
            <div className="flex items-center justify-between pb-1.5 border-b border-red-900/50">
              <span className="text-xs font-bold uppercase text-red-300">
                Legião Harkonnen (Bot)
              </span>
              <span className="text-xs font-semibold text-amber-300">
                CP: {harkPower.basePower} (Desemp.: {harkPower.tieBreakerPower})
              </span>
            </div>
            <CounterRow
              label="Regular Units"
              miniSrc={UNIT_MINI_ASSETS.harkonnenRegular}
              value={harkonnen.regularUnits}
              onChange={(v) => updateHarkonnen('regularUnits', v)}
            />
            <CounterRow
              label="Elite Units"
              miniSrc={UNIT_MINI_ASSETS.harkonnenElite}
              value={harkonnen.eliteUnits}
              onChange={(v) => updateHarkonnen('eliteUnits', v)}
            />
            <CounterRow
              label="Sardaukar Units"
              miniSrc={UNIT_MINI_ASSETS.harkonnenSardaukar}
              value={harkonnen.specialEliteUnits}
              onChange={(v) => updateHarkonnen('specialEliteUnits', v)}
            />
            <CounterRow
              label="Bashar Leaders"
              miniSrc={UNIT_MINI_ASSETS.harkonnenBashar}
              value={harkonnen.genericLeaders}
              onChange={(v) => updateHarkonnen('genericLeaders', v)}
            />
            <CounterRow
              label="Named Leaders"
              miniSrc={UNIT_MINI_ASSETS.harkonnenNamed}
              value={harkonnen.namedLeaders}
              onChange={(v) => updateHarkonnen('namedLeaders', v)}
            />
            <CounterRow
              label="Deployment Tokens (2 CP)"
              value={harkonnen.deploymentTokens}
              onChange={(v) => updateHarkonnen('deploymentTokens', v)}
            />
          </div>

          {/* Legião Atreides */}
          <div className="dune-card-atreides rounded-xl p-3 space-y-1">
            <div className="flex items-center justify-between pb-1.5 border-b border-emerald-900/50">
              <span className="text-xs font-bold uppercase text-emerald-300">
                Legião Atreides (Você)
              </span>
              <span className="text-xs font-semibold text-amber-300">
                CP: {atrPower.basePower} (Desemp.: {atrPower.tieBreakerPower})
              </span>
            </div>
            <CounterRow
              label="Regular Units"
              miniSrc={UNIT_MINI_ASSETS.atreidesRegular}
              value={atreides.regularUnits}
              onChange={(v) => updateAtreides('regularUnits', v)}
            />
            <CounterRow
              label="Elite Units"
              miniSrc={UNIT_MINI_ASSETS.atreidesElite}
              value={atreides.eliteUnits}
              onChange={(v) => updateAtreides('eliteUnits', v)}
            />
            <CounterRow
              label="Fedaykin Units"
              miniSrc={UNIT_MINI_ASSETS.atreidesFedaykin}
              value={atreides.specialEliteUnits}
              onChange={(v) => updateAtreides('specialEliteUnits', v)}
            />
            <CounterRow
              label="Naib Leaders"
              miniSrc={UNIT_MINI_ASSETS.atreidesNaib}
              value={atreides.genericLeaders}
              onChange={(v) => updateAtreides('genericLeaders', v)}
            />
            <CounterRow
              label="Named Leaders"
              miniSrc={UNIT_MINI_ASSETS.atreidesNamed}
              value={atreides.namedLeaders}
              onChange={(v) => updateAtreides('namedLeaders', v)}
            />
            <CounterRow
              label="Deployment Tokens (2 CP)"
              value={atreides.deploymentTokens}
              onChange={(v) => updateAtreides('deploymentTokens', v)}
            />
          </div>
        </div>

        {/* Dados de Combate (Harkonnen + Atreides lado a lado) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Dados de Combate Harkonnen + Reinforcements Deck */}
          <div className="rounded-xl border border-red-900/50 bg-stone-950/80 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-red-200">
                Dados de Combate Harkonnen (Settlement Rank 0–3):
              </span>
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((rank) => (
                  <button
                    key={rank}
                    type="button"
                    aria-label={`Harkonnen Settlement Rank ${rank}`}
                    onClick={() => setSettlementRank(rank)}
                    className={`h-7 w-7 rounded-md text-xs font-bold ${
                      settlementRank === rank
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-stone-800 text-stone-400'
                    }`}
                  >
                    {rank}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-stone-300">
              Dados base: <strong>{reinforcementPlan.baseDice}</strong> · Cartas do
              Reinforcements Deck ({session.reinforcementsDeckCount} disp.) a descartar:{' '}
              <strong className="text-amber-300">
                {reinforcementPlan.cardsToDiscard}
              </strong>{' '}
              → Total:{' '}
              <strong
                data-testid="harkonnen-combat-dice-total"
                className="text-red-200 dune-tech"
              >
                {reinforcementPlan.finalCombatDice} Combat Dice
              </strong>
            </p>

            {reinforcementPlan.blockedByLandsraadBan && (
              <p className="text-xs text-red-300 font-medium">
                Landsraad Ban ATIVO: Harkonnen NÃO descarta cartas de reforço!
              </p>
            )}

            {reinforcementPlan.cardsToDiscard > 0 && (
              <button
                type="button"
                onClick={() => onSpendReinforcements(reinforcementPlan.cardsToDiscard)}
                className="rounded-lg border border-amber-700/60 bg-amber-950/60 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
              >
                Descontar {reinforcementPlan.cardsToDiscard} carta(s) do Reinforcements Deck
              </button>
            )}
          </div>

          {/* Dados de Combate Atreides */}
          <div className="rounded-xl border border-emerald-900/50 bg-stone-950/80 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-emerald-200">
                Dados de Combate Atreides (Sietch Rank 0–3):
              </span>
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((rank) => (
                  <button
                    key={rank}
                    type="button"
                    aria-label={`Atreides Sietch Rank ${rank}`}
                    onClick={() => setSietchRank(rank)}
                    className={`h-7 w-7 rounded-md text-xs font-bold ${
                      sietchRank === rank
                        ? 'bg-emerald-500 text-stone-950'
                        : 'bg-stone-800 text-stone-400'
                    }`}
                  >
                    {rank}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-300">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-stone-400">Planning Cards:</span>
                <button
                  type="button"
                  aria-label="Diminuir Planning Cards Atreides"
                  onClick={() => setAtrPlanningCards((c) => Math.max(0, c - 1))}
                  className="h-6 w-6 rounded bg-stone-800 text-xs font-bold text-stone-200 hover:bg-stone-700"
                >
                  -
                </button>
                <span className="w-4 text-center font-bold text-emerald-200 dune-tech">
                  {atrPlanningCards}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar Planning Cards Atreides"
                  onClick={() => setAtrPlanningCards((c) => Math.min(6, c + 1))}
                  className="h-6 w-6 rounded bg-stone-800 text-xs font-bold text-stone-200 hover:bg-stone-700"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAtrSurpriseAttack((v) => !v)}
                className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                  atrSurpriseAttack
                    ? 'border-amber-500 bg-amber-950/70 text-amber-200'
                    : 'border-stone-700 bg-stone-900 text-stone-400 hover:text-stone-200'
                }`}
              >
                Surprise Attack (+1 R1){atrSurpriseAttack ? ' ON' : ''}
              </button>
            </div>

            <p className="text-xs text-stone-300">
              Unidades: <strong>{atreidesDicePlan.unitsDice}</strong>
              {atreidesDicePlan.sietchBonus > 0
                ? ` + Sietch ${atreidesDicePlan.sietchBonus}`
                : ''}
              {atreidesDicePlan.planningCardsBonus > 0
                ? ` + ${atreidesDicePlan.planningCardsBonus} Carta(s)`
                : ''}
              {atreidesDicePlan.surpriseAttackBonus > 0 ? ' + 1 Surprise' : ''} →
              Total:{' '}
              <strong
                data-testid="atreides-combat-dice-total"
                className="text-emerald-200 dune-tech"
              >
                {atreidesDicePlan.finalCombatDice} Combat Dice
              </strong>
              {atreidesDicePlan.cappedAtMax && (
                <span className="ml-1 text-[11px] text-amber-300">
                  (máx. 6 dados)
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Conversor de Especiais (*) via Combat Strips de Named Leaders */}
        <div className="rounded-xl border border-amber-800/40 bg-stone-950/85 p-3 space-y-3">
          <div className="flex items-center gap-2 text-amber-300">
            <Sparkles className="h-4 w-4" />
            <span className="text-xs font-semibold dune-title">
              Conversor de Dados Especiais (*) · Combat Strips dos Líderes
            </span>
          </div>
          <p className="text-[11px] text-stone-400">
            Cada Leader na batalha converte 1 resultado Especial (*) no seu Combat Strip (Bashar/Naib genérico = 1 Hit).
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Harkonnen / Corrino Strips */}
            <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-red-300">
                  Harkonnen · Especiais (*)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHarkSpecialRolls((n) => Math.max(0, n - 1))}
                    className="h-6 w-6 rounded bg-stone-800 text-xs font-bold"
                  >
                    -
                  </button>
                  <span className="w-5 text-center text-xs font-bold text-amber-200 dune-tech">
                    {harkSpecialRolls}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHarkSpecialRolls((n) => Math.min(6, n + 1))}
                    className="h-6 w-6 rounded bg-stone-800 text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {botLeadersCatalog.map((leader) => {
                  const selected = selectedHarkLeaders.includes(leader.id);
                  return (
                    <button
                      key={leader.id}
                      type="button"
                      onClick={() => toggleHarkLeader(leader.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-1.5 py-1 text-[10px] font-semibold transition ${
                        selected
                          ? 'border-red-500 bg-red-950/80 text-red-100'
                          : 'border-stone-800 bg-stone-950/80 text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      <MiniThumb
                        src={LEADER_MINI_ASSETS[leader.id]}
                        alt={leader.name}
                        size="xs"
                      />
                      <span>{leader.name.split(' ')[0]}</span>
                      <span className="text-amber-300 dune-tech">
                        {leader.combatStrip.hits}H/{leader.combatStrip.shields}S
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-stone-200 dune-tech">
                Conversão ({harkSpecialResult.conversionsUsed} líder(es)):{' '}
                <strong className="text-red-300">
                  +{harkSpecialResult.hits} Hit(s)
                </strong>{' '}
                ·{' '}
                <strong className="text-sky-300">
                  +{harkSpecialResult.shields} Shield(s)
                </strong>
              </p>
            </div>

            {/* Atreides / Fremen Strips */}
            <div className="rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-emerald-300">
                  Atreides · Especiais (*)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAtrSpecialRolls((n) => Math.max(0, n - 1))}
                    className="h-6 w-6 rounded bg-stone-800 text-xs font-bold"
                  >
                    -
                  </button>
                  <span className="w-5 text-center text-xs font-bold text-amber-200 dune-tech">
                    {atrSpecialRolls}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAtrSpecialRolls((n) => Math.min(6, n + 1))}
                    className="h-6 w-6 rounded bg-stone-800 text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {atrLeadersCatalog.map((leader) => {
                  const selected = selectedAtrLeaders.includes(leader.id);
                  return (
                    <button
                      key={leader.id}
                      type="button"
                      onClick={() => toggleAtrLeader(leader.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-1.5 py-1 text-[10px] font-semibold transition ${
                        selected
                          ? 'border-emerald-500 bg-emerald-950/80 text-emerald-100'
                          : 'border-stone-800 bg-stone-950/80 text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      <MiniThumb
                        src={ATREIDES_LEADER_MINI_ASSETS[leader.id]}
                        alt={leader.name}
                        size="xs"
                      />
                      <span>{leader.name.replace('Reverend Mother ', 'Rev. ')}</span>
                      <span className="text-amber-300 dune-tech">
                        {leader.combatStrip.hits}H/{leader.combatStrip.shields}S
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-stone-200 dune-tech">
                Conversão ({atrSpecialResult.conversionsUsed} líder(es)):{' '}
                <strong className="text-emerald-300">
                  +{atrSpecialResult.hits} Hit(s)
                </strong>{' '}
                ·{' '}
                <strong className="text-sky-300">
                  +{atrSpecialResult.shields} Shield(s)
                </strong>
              </p>
            </div>
          </div>
        </div>

        {/* Simulador e Aplicador de Baixas Harkonnen */}
        <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-red-300 flex items-center gap-1.5">
              <Shield className="h-4 w-4" />
              Alocação Automática de Baixas Harkonnen
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-400">Hits:</span>
              <button
                type="button"
                onClick={() => setIncomingHits((h) => Math.max(0, h - 1))}
                className="h-8 w-8 rounded-lg bg-stone-800 text-sm font-bold"
              >
                -
              </button>
              <span className="w-5 text-center text-sm font-bold text-red-300">
                {incomingHits}
              </span>
              <button
                type="button"
                onClick={() => setIncomingHits((h) => h + 1)}
                className="h-8 w-8 rounded-lg bg-stone-800 text-sm font-bold"
              >
                +
              </button>
            </div>
          </div>

          {casualtiesPreview.steps.length > 0 ? (
            <ul className="space-y-1 text-xs text-stone-200">
              {casualtiesPreview.steps.map((step, i) => (
                <li key={`${step}-${i}`}>• {step}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-stone-500">Nenhuma baixa para aplicar.</p>
          )}

          <button
            type="button"
            onClick={() => setHarkonnen(casualtiesPreview.remainingLegion)}
            disabled={casualtiesPreview.hitsApplied === 0}
            className="rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-40"
          >
            Aplicar {casualtiesPreview.hitsApplied} hit(s) na Legião Harkonnen
          </button>
        </div>

        {/* Veredito de Continuação */}
        <div
          className={`rounded-xl border p-3 text-xs ${
            continueVerdict.shouldContinue
              ? 'border-amber-600/60 bg-amber-950/40 text-amber-100'
              : 'border-emerald-700/60 bg-emerald-950/40 text-emerald-100'
          }`}
        >
          <p className="font-bold uppercase tracking-wide mb-1">
            Decisão do Bot para o próximo round de combate:
          </p>
          <p>{continueVerdict.reason}</p>
          {settlementRank > 0 && (
            <p className="mt-1.5 text-[11px] text-amber-300/90">
              <strong>FAQ 3.1:</strong> Um resultado <strong>Shield</strong> não gasto NÃO pode cancelar o 1 Hit obrigatório para continuar ataque contra um Settlement.
            </p>
          )}
        </div>

        {/* Devolver resultado do combate direto para o Mapa */}
        {activeCombat && (
          <div className="rounded-xl border border-amber-700/60 bg-stone-950/90 p-3.5 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-300">
              Devolver Resultado para o Mapa
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onApplyCombatOutcomeToMap({
                    context: activeCombat,
                    finalHarkonnen: harkonnen,
                    finalAtreides: atreides,
                    advanceWinnerIntoTarget: false,
                  })
                }
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3.5 py-2 text-xs font-semibold text-stone-100 hover:bg-stone-700"
              >
                <Check className="h-4 w-4 text-amber-400" />
                Atualizar baixas nas posições atuais
              </button>

              <button
                type="button"
                disabled={!canWinnerAdvance}
                onClick={() =>
                  onApplyCombatOutcomeToMap({
                    context: activeCombat,
                    finalHarkonnen: harkonnen,
                    finalAtreides: atreides,
                    advanceWinnerIntoTarget: true,
                  })
                }
                className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white disabled:opacity-40 ${
                  isAtreidesAttacking
                    ? 'bg-emerald-700 hover:bg-emerald-600'
                    : 'bg-red-700 hover:bg-red-600'
                }`}
              >
                <Swords className="h-4 w-4" />
                {isAtreidesAttacking
                  ? `Vitória Atreides: Avançar para ${activeCombat.defenderAreaName}`
                  : `Vitória Harkonnen: Avançar para ${activeCombat.defenderAreaName}`}
              </button>
            </div>
            <p className="text-[11px] text-stone-400">
              {canWinnerAdvance
                ? isAtreidesAttacking
                  ? activeCombat.defendingHarkonnenSettlementRank > 0
                    ? `FAQ 3.1 · Avanço opcional. Ao avançar: destrói o Settlement Harkonnen (avança automaticamente suas 3 trilhas de Prescience +${activeCombat.defendingHarkonnenSettlementRank}; se for Arrakeen e atingir o Secret Objective, vitória imediata!), remove Harvester se houver e move a legião Atreides.`
                    : 'FAQ 3.1 · Avanço opcional. Ao avançar: move a legião Atreides para a área alvo e remove qualquer Harvester presente.'
                  : activeCombat.isSietchAttack
                    ? `FAQ 3.1 · Avanço opcional. Ao avançar: destrói o Sietch (+${activeCombat.sietchRank} Supremacy, sorteia novo [TS] se necessário), move a legião sobrevivente e coloca 2 Deployment Tokens se saiu de um Settlement.`
                    : 'FAQ 3.1 · Avanço opcional. Ao avançar: move a legião Harkonnen sobrevivente para a área alvo (e coloca 2 Deployment Tokens se saiu de um Settlement).'
                : isAtreidesAttacking
                  ? 'Para habilitar "Vitória Atreides: Avançar", zere as unidades Harkonnen e mantenha ao menos 1 unidade Atreides.'
                  : 'Para habilitar "Vitória Harkonnen: Avançar", zere as unidades Atreides (eliminadas ou recuadas) e mantenha ao menos 1 unidade Harkonnen.'}
            </p>
          </div>
        )}
        </div>
      </section>

      {/* Otimizador de Especiaria (Fase 4) */}
      <section className="dune-card rounded-2xl overflow-hidden">
        <div
          className="px-4 py-3 border-b border-amber-800/40 bg-cover bg-center flex items-center gap-2 text-amber-400"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(20, 12, 7, 0.92) 0%, rgba(20, 12, 7, 0.65) 65%, rgba(20, 12, 7, 0.88) 100%), url(${ART_ASSETS.harvesterDune})`,
          }}
        >
          <SpiceIcon className="h-5 w-5" />
          <h2 className="text-sm font-semibold dune-title text-amber-100">
            Fase 4 · Otimizador de Spice Harvesting (FAQ 3.1)
          </h2>
        </div>

        <div className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-stone-800 bg-stone-950/80 p-3">
          <CounterRow
            label="Harvesters em Desert (1 Spice)"
            miniSrc={VEHICLE_MINI_ASSETS.harvester}
            value={desertHarvesters}
            onChange={(v) => {
              setSpiceAppliedFeedback(null);
              setDesertHarvesters(v);
            }}
          />
          <CounterRow
            label="Harvesters em Deep Desert (2 Spice)"
            miniSrc={VEHICLE_MINI_ASSETS.harvester}
            value={deepDesertHarvesters}
            onChange={(v) => {
              setSpiceAppliedFeedback(null);
              setDeepDesertHarvesters(v);
            }}
          />
        </div>

        <div className="rounded-xl border border-amber-800/40 bg-stone-950/80 p-3 space-y-2">
          <p className="text-xs text-stone-300">
            Coletado: <strong>{collectedSpice}</strong> + Spice Reserve:{' '}
            <strong>{session.spiceReserve}</strong> ={' '}
            <strong className="text-amber-300 text-sm">
              {spicePlan.totalSpiceAvailable} Spice total
            </strong>
          </p>

          <ul className="space-y-1 text-xs text-stone-200">
            {spicePlan.summarySteps.map((step) => (
              <li key={step}>• {step}</li>
            ))}
          </ul>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onApplySpiceHarvest(collectedSpice);
                setSpiceAppliedFeedback(
                  'TSMF, Imperium Bans, Spice Reserve e Supremacy atualizados!',
                );
              }}
              className="min-h-[42px] rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
            >
              Aplicar Fase 4 ao TSMF
            </button>
            {spiceAppliedFeedback && (
              <span className="text-xs font-medium text-emerald-300">
                {spiceAppliedFeedback}
              </span>
            )}
          </div>
        </div>
        </div>
      </section>
    </div>
  );
}
