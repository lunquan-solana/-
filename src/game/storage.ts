import type { NarrativeState } from './story';

const STORAGE_KEY = 'ghost_station_07_archive_v2';

export interface SavedProgress {
  visitedNodes: string[];
  unlockedEndings: string[];
  discoveredClues: string[];
  checkpoints: Record<string, NarrativeState>;
}

const EMPTY_PROGRESS: SavedProgress = {
  visitedNodes: [],
  unlockedEndings: [],
  discoveredClues: [],
  checkpoints: {},
};

export function loadProgress(): SavedProgress {
  if (typeof window === 'undefined') return EMPTY_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      visitedNodes: Array.isArray(parsed.visitedNodes) ? parsed.visitedNodes : [],
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      discoveredClues: Array.isArray(parsed.discoveredClues) ? parsed.discoveredClues : [],
      checkpoints: parsed.checkpoints && typeof parsed.checkpoints === 'object' ? parsed.checkpoints : {},
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function saveProgress(progress: SavedProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearProgress(): SavedProgress {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return { ...EMPTY_PROGRESS, checkpoints: {} };
}
