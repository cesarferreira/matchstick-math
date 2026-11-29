export interface ProgressData {
  currentPuzzleId: number;
  stars: Record<number, number>; // puzzleId -> 1..3
  streak: number;
  bestStreak: number;
  muted: boolean;
  guideOpen: boolean;
}

const STORAGE_KEY = 'matchstick-math-progress-v1';

const DEFAULT_PROGRESS: ProgressData = {
  currentPuzzleId: 1,
  stars: {},
  streak: 0,
  bestStreak: 0,
  muted: false,
  guideOpen: true,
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
      guideOpen: typeof parsed.guideOpen === 'boolean' ? parsed.guideOpen : true,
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
