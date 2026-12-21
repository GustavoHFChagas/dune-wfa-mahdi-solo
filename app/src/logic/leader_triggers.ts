import type { GameSession, SessionUnlockAlert } from '../models/game';
import { hasAtreidesSecretObjectiveVictory } from './atreides_prescience';
import { isSmugglersAllianceReady } from './expansions/smugglers';
import {
  isHarkonnenThufirRemovedByPf,
  isMohiamAtSupremacy8,
  isPaulMuaddibBlockedByPf,
  isPrincessIrulanActive,
} from './expansions/stretch_goals';
import { findHarkonnenStackingViolations } from './imperium_bans';
import { appendMatchLog } from './match_log';

function maxPrescience(session: GameSession): number {
  const p = session.atreides.prescience;
  return Math.max(p.kwisatzHaderach, p.sandDwellers, p.jihad);
}

/**
 * Compara o estado anterior e o novo estado da partida para detectar automaticamente
 * TODOS os desbloqueios de personagens, marcos de trilhas e gatilhos da FAQ 3.1.
 * Função 100% pura (sem I/O, sem Date.now).
 */
export function detectSessionUnlockTriggers(
  prev: GameSession,
  next: GameSession,
): readonly SessionUnlockAlert[] {
  const alerts: SessionUnlockAlert[] = [];

  // === 1. TRIGGERS HARKONNEN / CORRINO ===
  const prevThufirRemoved = prev.hawatSchemingCount >= 2;
  const nextThufirRemoved = next.hawatSchemingCount >= 2;
  const prevFeydIn = prev.supremacy >= 6 || prev.feydEnteredEarly;
  const nextFeydIn = next.supremacy >= 6 || next.feydEnteredEarly;
  const thufirDisabledByPf = isHarkonnenThufirRemovedByPf(next.config);
  const mohiamAtSup8 = isMohiamAtSupremacy8(next.config);
  const irulanReplacesMohiam = isPrincessIrulanActive(next.config);
  const mohiamOrIrulanName = irulanReplacesMohiam
    ? 'Princess Irulan (PF #7)'
    : 'Gaius Helen Mohiam';

  if (
    !thufirDisabledByPf &&
    prev.supremacy < 1 &&
    next.supremacy >= 1 &&
    !nextThufirRemoved
  ) {
    alerts.push({
      id: 'unlock-thufir-hawat',
      severity: 'HARKONNEN',
      titlePt: 'Thufir Hawat desbloqueado! (Supremacy 1)',
      detailPt:
        'Coloque Thufir Hawat no pool Harkonnen (slot MENTAT pronto — no Solo, saca e joga 3 cartas House Harkonnen).',
    });
  }

  if (!prevFeydIn && nextFeydIn) {
    alerts.push({
      id: 'unlock-feyd-rautha',
      severity: 'HARKONNEN',
      titlePt: 'Feyd-Rautha entra em jogo! Beast Rabban removido',
      detailPt:
        'Substitua Beast Rabban permanentemente por Feyd-Rautha (slot LEADERSHIP · 2 Hits / 1 Shield). Se Rabban estava no Regeneration Tank, já foi limpo.',
    });
  }

  if (!mohiamAtSup8 && !prevThufirRemoved && nextThufirRemoved) {
    alerts.push({
      id: irulanReplacesMohiam
        ? 'unlock-princess-irulan'
        : 'unlock-gaius-helen-mohiam',
      severity: 'HARKONNEN',
      titlePt: `${mohiamOrIrulanName} entra em jogo! Thufir Hawat removido`,
      detailPt: irulanReplacesMohiam
        ? 'PF #7 (2+ Hawat\'s Scheming): remova Thufir permanentemente, ative Princess Irulan no lugar de Mohiam (slot MENTAT · 1 Shield · eleva 1 marcador Imperium) e conceda +1 BG Token Harkonnen!'
        : '2+ cartas Hawat\'s Scheming separadas: remova Thufir permanentemente, ative Mohiam (slot MENTAT · 3 cartas Corrino) e conceda +1 BG Token Harkonnen!',
    });
  }

  if (mohiamAtSup8 && prev.supremacy < 8 && next.supremacy >= 8) {
    alerts.push({
      id: 'unlock-pf-supremacy-8-mentat',
      severity: 'HARKONNEN',
      titlePt: `${mohiamOrIrulanName} entra em jogo! (Possible Futures · Supremacy 8)`,
      detailPt: irulanReplacesMohiam
        ? 'Regra Possible Futures + PF #7: no passo 8 de Supremacy, Princess Irulan entra em jogo para o Bot (slot MENTAT) e concede +1 BG Token Harkonnen.'
        : 'Regra Possible Futures: no passo 8 de Supremacy, Gaius Helen Mohiam entra em jogo para o Bot (slot MENTAT).',
    });
  }

  if (!prev.emperorShaddamInPlay && next.emperorShaddamInPlay) {
    alerts.push({
      id: 'unlock-emperor-shaddam',
      severity: 'HARKONNEN',
      titlePt: 'Emperor Shaddam IV entra em jogo!',
      detailPt:
        'Coloque Emperor Shaddam IV disponível no pool Corrino Ally (slot STRATEGY · substitui 3 Elites por 3 Sardaukar).',
    });
  }

  // === 2. MARCOS DE SUPREMACY → BG TOKENS ATREIDES & VITÓRIA HARKONNEN ===
  if (prev.supremacy < 4 && next.supremacy >= 4) {
    alerts.push({
      id: 'milestone-supremacy-4-bg',
      severity: 'ATREIDES',
      titlePt: 'Marco Supremacy 4: +1 Bene Gesserit Token Atreides!',
      detailPt:
        'Pegue 1 Bene Gesserit Token da reserva para a sua mão Atreides (já creditado no painel Prescience).',
    });
  }

  if (prev.supremacy < 7 && next.supremacy >= 7) {
    alerts.push({
      id: 'milestone-supremacy-7-bg',
      severity: 'ATREIDES',
      titlePt: 'Marco Supremacy 7: +1 Bene Gesserit Token Atreides!',
      detailPt:
        'Pegue 1 Bene Gesserit Token da reserva para a sua mão Atreides (já creditado no painel Prescience).',
    });
  }

  if (prev.supremacy < 10 && next.supremacy >= 10) {
    alerts.push({
      id: 'victory-harkonnen-supremacy',
      severity: 'VICTORY',
      titlePt: 'Supremacy 10 — Vitória Imediata Harkonnen!',
      detailPt:
        'O Bot Harkonnen atingiu o passo 10 de Supremacy e venceu a partida imediatamente.',
    });
  }

  // === 3. TRIGGERS ATREIDES / FREMEN (TRILHAS DE PRESCIENCE) ===
  const prevP = prev.atreides.prescience;
  const nextP = next.atreides.prescience;

  if (
    prevP.kwisatzHaderach < 3 &&
    nextP.kwisatzHaderach >= 3 &&
    !isPaulMuaddibBlockedByPf(next.config)
  ) {
    alerts.push({
      id: 'unlock-paul-muaddib',
      severity: 'ATREIDES',
      titlePt: "Paul-Muad'Dib desbloqueado! (Kwisatz Haderach 3)",
      detailPt:
        "Substitua Paul Atreides por Paul-Muad'Dib no tabuleiro e troque sua carta de Líder (Combat Strip: 2 Hits / 1 Shield).",
    });
  }

  if (prevP.sandDwellers < 3 && nextP.sandDwellers >= 3) {
    alerts.push({
      id: 'unlock-rm-jessica',
      severity: 'ATREIDES',
      titlePt: 'Reverend Mother Jessica desbloqueada! (Sand Dwellers 3)',
      detailPt:
        'Substitua Lady Jessica por Reverend Mother Jessica no tabuleiro e troque sua carta de Líder (Combat Strip: 0 Hits / 2 Shields).',
    });
  }

  if (prevP.jihad < 3 && nextP.jihad >= 3) {
    alerts.push({
      id: 'unlock-chani',
      severity: 'ATREIDES',
      titlePt: 'Chani desbloqueada! (Jihad 3)',
      detailPt:
        'Chani entra em jogo no seu pool de Named Leaders Atreides/Fremen (Combat Strip: 1 Hit / 1 Shield).',
    });
  }

  const prevMaxP = maxPrescience(prev);
  const nextMaxP = maxPrescience(next);

  if (prevMaxP < 6 && nextMaxP >= 6) {
    alerts.push({
      id: 'unlock-alia',
      severity: 'ATREIDES',
      titlePt: 'Alia desbloqueada! (Prescience 6)',
      detailPt:
        'Uma trilha de Prescience atingiu o passo 6: Alia entra em jogo para os Atreides (Combat Strip: 1 Hit / 0 Shields).',
    });
  }

  if (prevMaxP < 8 && nextMaxP >= 8) {
    alerts.push({
      id: 'unlock-family-atomics',
      severity: 'ATREIDES',
      titlePt: 'The Family Atomics desbloqueadas! (Prescience 8)',
      detailPt:
        'Você já pode detonar 1 área de Montanha (Splintered Rock, Hole in the Rock ou Rimwall West) como Ação Livre (1× por partida), abrindo acesso de Sandworms e Tempestades!',
    });
  }

  // === 3B. EXPANSÃO THE SMUGGLERS — ALIANÇA PRONTA (STABAN TUEK ALCANÇADO) ===
  if (!isSmugglersAllianceReady(prev) && isSmugglersAllianceReady(next)) {
    alerts.push({
      id: 'unlock-smugglers-alliance',
      severity: 'ATREIDES',
      titlePt: `Aliança com os Smugglers pronta! (Prescience ≥ Passo ${next.smugglers.stabanTuekStep})`,
      detailPt:
        'Um marcador de Prescience alcançou Staban Tuek! Abra o painel Smugglers Board para instalar a Smugglers Base (Rank 3) nos 4 setores inferiores e receber Staban Tuek, Gurney Halleck, Smuggler Units e o Smuggler Action Die!',
    });
  }

  // === 4. FAQ 3.1 — ARRAKEEN DESTRUÍDO (VITÓRIA IMEDIATA ATREIDES) ===
  const prevArrakeenDestroyed = Boolean(prev.board.areas.arrakeen?.settlementDestroyed);
  const nextArrakeenDestroyed = Boolean(next.board.areas.arrakeen?.settlementDestroyed);

  if (!prevArrakeenDestroyed && nextArrakeenDestroyed) {
    if (hasAtreidesSecretObjectiveVictory(next.atreides)) {
      alerts.push({
        id: 'victory-atreides-arrakeen-faq31',
        severity: 'VICTORY',
        titlePt: 'Arrakeen caiu — Vitória Imediata Atreides! (FAQ 3.1)',
        detailPt:
          'Todos os 3 marcadores de Prescience avançaram +3 e atingiram seu Secret Objective! Pela FAQ 3.1, Atreides vence imediatamente sem esperar o Fim do Round.',
        faq31: true,
      });
    } else {
      alerts.push({
        id: 'arrakeen-destroyed-prescience',
        severity: 'ATREIDES',
        titlePt: 'Arrakeen destruído! (+3 em todas as trilhas de Prescience)',
        detailPt:
          'Todos os marcadores de Prescience avançaram +3. Pela FAQ 3.1, se você tivesse atingido o Secret Objective agora, venceria imediatamente!',
        faq31: true,
      });
    }
  }

  // === 5. FAQ 3.1 — CHOAM BAN RETROATIVO (SL = 5) ===
  const prevChoam = prev.activeBans.includes('CHOAM');
  const nextChoam = next.activeBans.includes('CHOAM');
  if (!prevChoam && nextChoam) {
    const violations = findHarkonnenStackingViolations(next.board, next.activeBans);
    if (violations.length > 0) {
      const areasList = violations
        .map((v) => `${v.areaName} (${v.currentUnits}/${v.limit})`)
        .join(', ');
      alerts.push({
        id: 'faq31-choam-stacking-violation',
        severity: 'WARNING',
        titlePt: `CHOAM Ban ativo (SL=5): ${violations.length} legião(ões) acima do limite!`,
        detailPt: `Pela FAQ 3.1, unidades excedentes devem ser removidas imediatamente em: ${areasList}.`,
        faq31: true,
        actionKind: 'TRIM_CHOAM_STACKING',
      });
    }
  }

  return alerts;
}

export function appendUnlockAlertsToMatchLog(
  session: GameSession,
  alerts: readonly SessionUnlockAlert[],
): GameSession {
  let next = session;
  for (const alert of alerts) {
    const category =
      alert.severity === 'ATREIDES' || alert.id.includes('atreides')
        ? 'ATREIDES'
        : alert.severity === 'WARNING'
          ? 'MAP'
          : 'ROUND';
    next = appendMatchLog(next, category, `[Trigger] ${alert.titlePt}`);
  }
  return next;
}
