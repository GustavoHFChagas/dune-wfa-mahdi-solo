import { describe, expect, it } from 'vitest';
import { MAX_MATCH_LOG_ENTRIES, appendMatchLog } from './match_log';
import { createInitialGameSession } from './round_engine';

const deterministicRng = (max: number) => max - 1;

describe('match_log', () => {
  it('appends deterministic sequential log entries and caps at MAX_MATCH_LOG_ENTRIES', () => {
    let session = createInitialGameSession(deterministicRng);
    expect(session.matchLog).toHaveLength(0);

    session = appendMatchLog(session, 'ROUND', 'Round 1 iniciado');
    session = appendMatchLog(session, 'BOT_DIE', 'Bot rolou STRATEGY');
    expect(session.matchLog.map((e) => e.id)).toEqual(['log-1', 'log-2']);
    expect(session.matchLog[1]?.category).toBe('BOT_DIE');

    for (let i = 0; i < MAX_MATCH_LOG_ENTRIES + 15; i += 1) {
      session = appendMatchLog(session, 'MAP', `Evento ${i}`);
    }
    expect(session.matchLog).toHaveLength(MAX_MATCH_LOG_ENTRIES);
    expect(session.matchLog[session.matchLog.length - 1]?.text).toBe(
      `Evento ${MAX_MATCH_LOG_ENTRIES + 14}`,
    );
  });
});
