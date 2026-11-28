export type TierId = 'starter' | 'clever' | 'big' | 'master' | 'grandmaster';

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
  grandmaster: {
    id: 'grandmaster',
    name: 'Grandmaster',
    subtitle: 'Move 2 sticks · Big two-digit math',
    ageHint: 'Ultimate challenge!',
    badgeColor: '#c4b5fd',
  },
};

export const TIER_ORDER: TierId[] = ['starter', 'clever', 'big', 'master', 'grandmaster'];

export const PUZZLES: PuzzleDef[] = [
  // Tier 1: Starter Sparks (01-20) — Move 1 stick, single digits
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
  { id: 11, equation: '9-3=4', moves: 1, tier: 'starter' },
  { id: 12, equation: '9-7=7', moves: 1, tier: 'starter' },
  { id: 13, equation: '7-2=4', moves: 1, tier: 'starter' },
  { id: 14, equation: '3-1=1', moves: 1, tier: 'starter' },
  { id: 15, equation: '3+2=4', moves: 1, tier: 'starter' },
  { id: 16, equation: '2+8=0', moves: 1, tier: 'starter' },
  { id: 17, equation: '6+7=9', moves: 1, tier: 'starter' },
  { id: 18, equation: '1+5=0', moves: 1, tier: 'starter' },
  { id: 19, equation: '5-5=2', moves: 1, tier: 'starter' },
  { id: 20, equation: '5-1=2', moves: 1, tier: 'starter' },

  // Tier 2: Clever Tricks (21-40) — Move 1 stick, operator flips & clever twists
  { id: 21, equation: '1+2=5', moves: 1, tier: 'clever' },
  { id: 22, equation: '8-3=3', moves: 1, tier: 'clever' },
  { id: 23, equation: '5+3=6', moves: 1, tier: 'clever' },
  { id: 24, equation: '5+7=2', moves: 1, tier: 'clever' },
  { id: 25, equation: '9-3=8', moves: 1, tier: 'clever' },
  { id: 26, equation: '6-4=9', moves: 1, tier: 'clever' },
  { id: 27, equation: '9+3=5', moves: 1, tier: 'clever' },
  { id: 28, equation: '7-4=5', moves: 1, tier: 'clever' },
  { id: 29, equation: '1+8=7', moves: 1, tier: 'clever' },
  { id: 30, equation: '9-1=6', moves: 1, tier: 'clever' },
  { id: 31, equation: '7-2=3', moves: 1, tier: 'clever' },
  { id: 32, equation: '3-3=8', moves: 1, tier: 'clever' },
  { id: 33, equation: '9+1=9', moves: 1, tier: 'clever' },
  { id: 34, equation: '5+5=4', moves: 1, tier: 'clever' },
  { id: 35, equation: '7-7=8', moves: 1, tier: 'clever' },
  { id: 36, equation: '8-1=8', moves: 1, tier: 'clever' },
  { id: 37, equation: '9+1=7', moves: 1, tier: 'clever' },
  { id: 38, equation: '5+6=3', moves: 1, tier: 'clever' },
  { id: 39, equation: '4-1=9', moves: 1, tier: 'clever' },
  { id: 40, equation: '6-3=8', moves: 1, tier: 'clever' },

  // Tier 3: Big Numbers (41-60) — Move 1 stick, two-digit math
  { id: 41, equation: '8+7=13', moves: 1, tier: 'big' },
  { id: 42, equation: '9+5=12', moves: 1, tier: 'big' },
  { id: 43, equation: '13-8=3', moves: 1, tier: 'big' },
  { id: 44, equation: '12-5=9', moves: 1, tier: 'big' },
  { id: 45, equation: '15-6=7', moves: 1, tier: 'big' },
  { id: 46, equation: '16-7=6', moves: 1, tier: 'big' },
  { id: 47, equation: '13+6=18', moves: 1, tier: 'big' },
  { id: 48, equation: '19-7=13', moves: 1, tier: 'big' },
  { id: 49, equation: '19-6=15', moves: 1, tier: 'big' },
  { id: 50, equation: '16-8=9', moves: 1, tier: 'big' },
  { id: 51, equation: '9+6=13', moves: 1, tier: 'big' },
  { id: 52, equation: '22-3=20', moves: 1, tier: 'big' },
  { id: 53, equation: '19+18=27', moves: 1, tier: 'big' },
  { id: 54, equation: '12+12=34', moves: 1, tier: 'big' },
  { id: 55, equation: '36-12=18', moves: 1, tier: 'big' },
  { id: 56, equation: '39-15=34', moves: 1, tier: 'big' },
  { id: 57, equation: '53-5=28', moves: 1, tier: 'big' },
  { id: 58, equation: '53-13=20', moves: 1, tier: 'big' },
  { id: 59, equation: '55+2=37', moves: 1, tier: 'big' },
  { id: 60, equation: '57-16=21', moves: 1, tier: 'big' },

  // Tier 4: Master Builder (61-80) — Move 2 sticks, single & small two-digit math
  { id: 61, equation: '4+4=6', moves: 2, tier: 'master' },
  { id: 62, equation: '6+1=2', moves: 2, tier: 'master' },
  { id: 63, equation: '2+5=4', moves: 2, tier: 'master' },
  { id: 64, equation: '9-3=2', moves: 2, tier: 'master' },
  { id: 65, equation: '6+3=4', moves: 2, tier: 'master' },
  { id: 66, equation: '8-1=3', moves: 2, tier: 'master' },
  { id: 67, equation: '5-1=0', moves: 2, tier: 'master' },
  { id: 68, equation: '3-3=7', moves: 2, tier: 'master' },
  { id: 69, equation: '2+7=2', moves: 2, tier: 'master' },
  { id: 70, equation: '8+6=7', moves: 2, tier: 'master' },
  { id: 71, equation: '7-5=9', moves: 2, tier: 'master' },
  { id: 72, equation: '12+3=18', moves: 2, tier: 'master' },
  { id: 73, equation: '15-2=19', moves: 2, tier: 'master' },
  { id: 74, equation: '12+6=15', moves: 2, tier: 'master' },
  { id: 75, equation: '11+4=18', moves: 2, tier: 'master' },
  { id: 76, equation: '4+10=11', moves: 2, tier: 'master' },
  { id: 77, equation: '13-6=5', moves: 2, tier: 'master' },
  { id: 78, equation: '1+41=19', moves: 2, tier: 'master' },
  { id: 79, equation: '0+8=45', moves: 2, tier: 'master' },
  { id: 80, equation: '6+3=73', moves: 2, tier: 'master' },

  // Tier 5: Grandmaster (81-100) — Move 2 sticks, big two-digit math
  { id: 81, equation: '10-4=13', moves: 2, tier: 'grandmaster' },
  { id: 82, equation: '22+25=37', moves: 2, tier: 'grandmaster' },
  { id: 83, equation: '24+10=53', moves: 2, tier: 'grandmaster' },
  { id: 84, equation: '28-7=56', moves: 2, tier: 'grandmaster' },
  { id: 85, equation: '13+22=54', moves: 2, tier: 'grandmaster' },
  { id: 86, equation: '32+49=55', moves: 2, tier: 'grandmaster' },
  { id: 87, equation: '35+50=76', moves: 2, tier: 'grandmaster' },
  { id: 88, equation: '40-19=37', moves: 2, tier: 'grandmaster' },
  { id: 89, equation: '42-25=75', moves: 2, tier: 'grandmaster' },
  { id: 90, equation: '44-15=30', moves: 2, tier: 'grandmaster' },
  { id: 91, equation: '63+4=59', moves: 2, tier: 'grandmaster' },
  { id: 92, equation: '70+20=52', moves: 2, tier: 'grandmaster' },
  { id: 93, equation: '74-13=50', moves: 2, tier: 'grandmaster' },
  { id: 94, equation: '80+37=46', moves: 2, tier: 'grandmaster' },
  { id: 95, equation: '82+76=52', moves: 2, tier: 'grandmaster' },
  { id: 96, equation: '84+19=64', moves: 2, tier: 'grandmaster' },
  { id: 97, equation: '86-15=44', moves: 2, tier: 'grandmaster' },
  { id: 98, equation: '88+31=44', moves: 2, tier: 'grandmaster' },
  { id: 99, equation: '89-22=56', moves: 2, tier: 'grandmaster' },
  { id: 100, equation: '92-5=78', moves: 2, tier: 'grandmaster' },
];
