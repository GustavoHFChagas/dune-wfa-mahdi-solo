import type {
  GameSession,
  MatchLogCategory,
  MatchLogEntry,
} from '../models/game';

export const MAX_MATCH_LOG_ENTRIES = 120;

/**
 * Gera próximo ID determinístico baseado no histórico atual (sem Date.now ou Math.random).
 */
function nextLogId(existing: readonly MatchLogEntry[]): string {
  let maxSeq = 0;
  for (const entry of existing) {
    const match = /^log-(\d+)$/.exec(entry.id);
    if (match) {
      const n = Number(match[1]);
      if (n > maxSeq) maxSeq = n;
    }
  }
  return `log-${maxSeq + 1}`;
}

export function appendMatchLog(
  session: GameSession,
  category: MatchLogCategory,
  text: string,
): GameSession {
  const entry: MatchLogEntry = {
    id: nextLogId(session.matchLog),
    round: session.round,
    phase: session.phase,
    category,
    text,
  };
  const nextLog = [...session.matchLog, entry].slice(-MAX_MATCH_LOG_ENTRIES);
  return {
    ...session,
    matchLog: nextLog,
  };
}
