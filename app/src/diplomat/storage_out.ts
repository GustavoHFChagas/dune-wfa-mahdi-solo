import { openDB } from 'idb';
import type { GameSessionWire } from '../wire/game_wire';

const DB_NAME = 'dune-wfa-mahdi-db';
const DB_VERSION = 1;
const STORE_SESSIONS = 'sessions';

export interface StoragePort {
  saveSession(session: GameSessionWire): Promise<void>;
  loadSession(id: string): Promise<unknown | undefined>;
}

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
        db.createObjectStore(STORE_SESSIONS, { keyPath: 'id' });
      }
    },
  });
}

export function createIndexedDbStorage(): StoragePort {
  return {
    async saveSession(session: GameSessionWire): Promise<void> {
      const db = await getDb();
      await db.put(STORE_SESSIONS, session);
    },
    async loadSession(id: string): Promise<unknown | undefined> {
      const db = await getDb();
      return db.get(STORE_SESSIONS, id);
    },
  };
}
