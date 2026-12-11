export interface RngPort {
  nextInt(maxExclusive: number): number;
}

export function createBrowserRng(): RngPort {
  return {
    nextInt(maxExclusive: number): number {
      const array = new Uint32Array(1);
      crypto.getRandomValues(array);
      const value = array[0] ?? 0;
      return value % maxExclusive;
    },
  };
}

/**
 * Gerador determinístico (Mulberry32) para testes e replays reproduzíveis.
 */
export function createSeededRng(seed: number): RngPort {
  let state = seed >>> 0;
  return {
    nextInt(maxExclusive: number): number {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      const result = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      return Math.floor(result * maxExclusive);
    },
  };
}
