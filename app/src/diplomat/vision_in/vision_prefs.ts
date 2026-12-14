import {
  tryParseDieTemplates,
  tryParseQuadCorners,
} from '../../adapters/vision_adapter';
import {
  DEFAULT_BOARD_QUAD,
  type DieFaceTemplate,
  type QuadCorners,
} from '../../models/vision';

const QUAD_STORAGE_KEY = 'dwfa.vision.boardQuad.v1';
const DIE_TEMPLATES_STORAGE_KEY = 'dwfa.vision.dieTemplates.v1';

export function loadSavedBoardQuad(): QuadCorners {
  if (typeof window === 'undefined') return DEFAULT_BOARD_QUAD;
  try {
    const raw = window.localStorage.getItem(QUAD_STORAGE_KEY);
    if (!raw) return DEFAULT_BOARD_QUAD;
    const parsed = JSON.parse(raw) as unknown;
    return tryParseQuadCorners(parsed) ?? DEFAULT_BOARD_QUAD;
  } catch {
    return DEFAULT_BOARD_QUAD;
  }
}

export function saveBoardQuad(quad: QuadCorners): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUAD_STORAGE_KEY, JSON.stringify(quad));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function loadSavedDieTemplates(): readonly DieFaceTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DIE_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return tryParseDieTemplates(parsed);
  } catch {
    return [];
  }
}

export function saveDieTemplates(templates: readonly DieFaceTemplate[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      DIE_TEMPLATES_STORAGE_KEY,
      JSON.stringify(templates),
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function clearSavedDieTemplates(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DIE_TEMPLATES_STORAGE_KEY);
  } catch {
    // noop
  }
}
