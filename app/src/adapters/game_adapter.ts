import type { GameSession } from '../models/game';
import { gameSessionWireSchema, type GameSessionWire } from '../wire/game_wire';

export function sessionModelToWire(model: GameSession): GameSessionWire {
  return {
    id: model.id,
    round: model.round,
    phase: model.phase,
    supremacy: model.supremacy,
    spiceReserve: model.spiceReserve,
    config: {
      combatEndRule: model.config.combatEndRule,
    },
  };
}

export function sessionWireToModel(raw: unknown): GameSession {
  const parsed = gameSessionWireSchema.parse(raw);
  return {
    id: parsed.id,
    round: parsed.round,
    phase: parsed.phase,
    supremacy: parsed.supremacy,
    spiceReserve: parsed.spiceReserve,
    config: {
      combatEndRule: parsed.config.combatEndRule,
    },
  };
}
