export interface ProgressData {
  currentPuzzleId: number;
  stars: Record<number, number>; // puzzleId -> 1..3
  streak: number;
  bestStreak: number;
  muted: boolean;
}

const STORAGE_KEY = 'matchstick-math-progress-v1';
const GUIDE_KEY = 'matchstick-math-guide-open';

const DEFAULT_PROGRESS: ProgressData = {
  currentPuzzleId: 1,
  stars: {},
  streak: 0,
  bestStreak: 0,
  muted: false,
};

export function loadProgress(): ProgressData {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS, stars: {} };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, stars: {} };
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    return {
      currentPuzzleId:
        typeof parsed.currentPuzzleId === 'number' && parsed.currentPuzzleId >= 1
          ? parsed.currentPuzzleId
          : 1,
      stars: parsed.stars && typeof parsed.stars === 'object' ? { ...parsed.stars } : {},
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_PROGRESS, stars: {} };
  }
}

export function saveProgress(data: ProgressData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

/** Defaults to expanded (true); only returns false if the user explicitly toggled it closed. */
export function loadGuideOpen(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(GUIDE_KEY);
    if (raw === '0') return false;
    if (raw === '1') return true;
    return true;
  } catch {
    return true;
  }
}

export function saveGuideOpen(open: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUIDE_KEY, open ? '1' : '0');
  } catch {
    // Ignore storage quota / private mode errors
  }
}
