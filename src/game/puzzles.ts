export type TierId = 'starter' | 'clever' | 'big' | 'master';

export interface TierMeta {
  id: TierId;
  name: string;
  subtitle: string;
  ageHint: string;
  badgeColor: string;
}

export interface PuzzleDef {
  id: number;
  equation: string;
  moves: 1 | 2;
  tier: TierId;
}

export const TIERS: Record<TierId, TierMeta> = {
  starter: {
    id: 'starter',
    name: 'Starter Sparks',
    subtitle: 'Move 1 stick · Single digits',
    ageHint: 'Great for ages 7+',
    badgeColor: '#6ee7b7',
  },
  clever: {
    id: 'clever',
    name: 'Clever Tricks',
    subtitle: 'Move 1 stick · Flip + and −',
    ageHint: 'Tricky 1-move twists',
    badgeColor: '#fde68a',
  },
  big: {
    id: 'big',
    name: 'Big Numbers',
    subtitle: 'Move 1 stick · Two-digit math',
    ageHint: 'Leveling up!',
    badgeColor: '#93c5fd',
  },
  master: {
    id: 'master',
    name: 'Master Builder',
    subtitle: 'Move 2 sticks · Brain teasers',
    ageHint: 'Challenge for ages 10+',
    badgeColor: '#f9a8d4',
  },
};

export const TIER_ORDER: TierId[] = ['starter', 'clever', 'big', 'master'];

export const PUZZLES: PuzzleDef[] = [
  // Tier 1: Starter Sparks (1-10)
  { id: 1, equation: '0+2=8', moves: 1, tier: 'starter' },
  { id: 2, equation: '2+3=6', moves: 1, tier: 'starter' },
  { id: 3, equation: '9-4=3', moves: 1, tier: 'starter' },
  { id: 4, equation: '4+3=9', moves: 1, tier: 'starter' },
  { id: 5, equation: '8-2=9', moves: 1, tier: 'starter' },
  { id: 6, equation: '6+4=4', moves: 1, tier: 'starter' },
  { id: 7, equation: '3+3=8', moves: 1, tier: 'starter' },
  { id: 8, equation: '2+6=9', moves: 1, tier: 'starter' },
  { id: 9, equation: '9-6=5', moves: 1, tier: 'starter' },
  { id: 10, equation: '6+5=9', moves: 1, tier: 'starter' },

  // Tier 2: Clever Tricks (11-20)
  { id: 11, equation: '1+2=5', moves: 1, tier: 'clever' },
  { id: 12, equation: '8-3=3', moves: 1, tier: 'clever' },
  { id: 13, equation: '5+3=6', moves: 1, tier: 'clever' },
  { id: 14, equation: '5+7=2', moves: 1, tier: 'clever' },
  { id: 15, equation: '9-3=8', moves: 1, tier: 'clever' },
  { id: 16, equation: '6-4=9', moves: 1, tier: 'clever' },
  { id: 17, equation: '9+3=5', moves: 1, tier: 'clever' },
  { id: 18, equation: '7-4=5', moves: 1, tier: 'clever' },
  { id: 19, equation: '1+8=7', moves: 1, tier: 'clever' },
  { id: 20, equation: '9-1=6', moves: 1, tier: 'clever' },

  // Tier 3: Big Numbers (21-30)
  { id: 21, equation: '8+7=13', moves: 1, tier: 'big' },
  { id: 22, equation: '9+5=12', moves: 1, tier: 'big' },
  { id: 23, equation: '13-8=3', moves: 1, tier: 'big' },
  { id: 24, equation: '12-5=9', moves: 1, tier: 'big' },
  { id: 25, equation: '15-6=7', moves: 1, tier: 'big' },
  { id: 26, equation: '16-7=6', moves: 1, tier: 'big' },
  { id: 27, equation: '13+6=18', moves: 1, tier: 'big' },
  { id: 28, equation: '19-7=13', moves: 1, tier: 'big' },
  { id: 29, equation: '19-6=15', moves: 1, tier: 'big' },
  { id: 30, equation: '16-8=9', moves: 1, tier: 'big' },

  // Tier 4: Master Builder (31-40)
  { id: 31, equation: '4+4=6', moves: 2, tier: 'master' },
  { id: 32, equation: '6+1=2', moves: 2, tier: 'master' },
  { id: 33, equation: '2+5=4', moves: 2, tier: 'master' },
  { id: 34, equation: '9-3=2', moves: 2, tier: 'master' },
  { id: 35, equation: '6+3=4', moves: 2, tier: 'master' },
  { id: 36, equation: '8-1=3', moves: 2, tier: 'master' },
  { id: 37, equation: '12+3=18', moves: 2, tier: 'master' },
  { id: 38, equation: '15-2=19', moves: 2, tier: 'master' },
  { id: 39, equation: '12+6=15', moves: 2, tier: 'master' },
  { id: 40, equation: '11+4=18', moves: 2, tier: 'master' },
];
