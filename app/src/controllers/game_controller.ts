import { sessionModelToWire, sessionWireToModel } from '../adapters/game_adapter';
import type { StoragePort } from '../diplomat/storage_out';
import type { GameSession } from '../models/game';

const DEFAULT_SESSION_ID = 'active-mahdi-session';

export function createInitialSession(): GameSession {
  return {
    id: DEFAULT_SESSION_ID,
    round: 1,
    phase: 'ROUND_START',
    supremacy: 0,
    spiceReserve: 0,
    config: {
      combatEndRule: 'OFFICIAL_HALF',
    },
  };
}

export interface GameController {
  loadOrCreateSession(): Promise<GameSession>;
  saveSession(session: GameSession): Promise<void>;
}

export function createGameController(storage: StoragePort): GameController {
  return {
    async loadOrCreateSession(): Promise<GameSession> {
      const raw = await storage.loadSession(DEFAULT_SESSION_ID);
      if (!raw) {
        const initial = createInitialSession();
        await storage.saveSession(sessionModelToWire(initial));
        return initial;
      }
      return sessionWireToModel(raw);
    },
    async saveSession(session: GameSession): Promise<void> {
      await storage.saveSession(sessionModelToWire(session));
    },
  };
}
