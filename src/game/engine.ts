export type CellKind = 'digit' | 'op' | 'eq';

export interface Cell {
  id: number;
  kind: CellKind;
  /**
   * For 'digit': 7 segments [a(top), b(top-right), c(bottom-right), d(bottom), e(bottom-left), f(top-left), g(middle)]
   * For 'op': 2 segments [h(horizontal), v(vertical)]
   * For 'eq': 2 fixed segments [top, bottom] (not movable)
   */
  segments: boolean[];
}

export interface StickAddress {
  cellId: number;
  segIdx: number;
}

export interface StickMove {
  from: StickAddress;
  to: StickAddress;
}

export interface EvalResult {
  valid: boolean;
  correct: boolean;
  expression: string;
  left?: number;
  op?: '+' | '-';
  right?: number;
  result?: number;
  reason?: string;
}

/**
 * Canonical 7-segment patterns:
 *   --0--
 *  |     |
 *  5     1
 *  |     |
 *   --6--
 *  |     |
 *  4     2
 *  |     |
 *   --3--
 */
export const DIGIT_SEGMENTS: Record<number, readonly boolean[]> = {
  0: [true, true, true, true, true, true, false],
  1: [false, true, true, false, false, false, false],
  2: [true, true, false, true, true, false, true],
  3: [true, true, true, true, false, false, true],
  4: [false, true, true, false, false, true, true],
  5: [true, false, true, true, false, true, true],
  6: [true, false, true, true, true, true, true],
  7: [true, true, true, false, false, false, false],
  8: [true, true, true, true, true, true, true],
  9: [true, true, true, true, false, true, true],
};

// Kid-friendly alternate 7-segment shapes:
// - left-aligned "1" (segments f, e)
// - open-bottom "9" without bottom bar (segments a, b, c, f, g) — e.g. 6+4=4 -> 5+4=9
// - open-top "6" without top bar (segments c, d, e, f, g)
// - hooked "7" with top-left vertical serif (segments a, b, c, f)
const LEFT_ONE: readonly boolean[] = [false, false, false, false, true, true, false];
const OPEN_NINE: readonly boolean[] = [true, true, true, false, false, true, true];
const OPEN_SIX: readonly boolean[] = [false, false, true, true, true, true, true];
const HOOKED_SEVEN: readonly boolean[] = [true, true, true, false, false, true, false];
function maskKey(segs: readonly boolean[]): number {
  let m = 0;
  for (let i = 0; i < segs.length; i++) {
    if (segs[i]) m |= 1 << i;
  }
  return m;
}

const MASK_TO_DIGIT = new Map<number, number>();
for (let d = 0; d <= 9; d++) {
  MASK_TO_DIGIT.set(maskKey(DIGIT_SEGMENTS[d]), d);
}
MASK_TO_DIGIT.set(maskKey(LEFT_ONE), 1);
MASK_TO_DIGIT.set(maskKey(OPEN_NINE), 9);
MASK_TO_DIGIT.set(maskKey(OPEN_SIX), 6);
MASK_TO_DIGIT.set(maskKey(HOOKED_SEVEN), 7);

export function decodeDigit(segments: readonly boolean[]): number | null {
  if (segments.length !== 7) return null;
  const d = MASK_TO_DIGIT.get(maskKey(segments));
  return d === undefined ? null : d;
}

export function decodeOp(segments: readonly boolean[]): '+' | '-' | null {
  if (segments.length !== 2) return null;
  if (!segments[0]) return null; // horizontal bar is required for + or -
  return segments[1] ? '+' : '-';
}

export function parseEquation(eq: string): Cell[] {
  const clean = eq.replace(/\s+/g, '');
  const cells: Cell[] = [];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch >= '0' && ch <= '9') {
      cells.push({
        id: i,
        kind: 'digit',
        segments: [...DIGIT_SEGMENTS[Number(ch)]],
      });
    } else if (ch === '+' || ch === '-') {
      cells.push({
        id: i,
        kind: 'op',
        segments: [true, ch === '+'],
      });
    } else if (ch === '=') {
      cells.push({
        id: i,
        kind: 'eq',
        segments: [true, true],
      });
    } else {
      throw new Error(`Unsupported character '${ch}' in equation "${eq}"`);
    }
  }
  return cells;
}

export function cloneCells(cells: readonly Cell[]): Cell[] {
  return cells.map((c) => ({
    id: c.id,
    kind: c.kind,
    segments: [...c.segments],
  }));
}

export function formatCells(cells: readonly Cell[]): string {
  return cells
    .map((c) => {
      if (c.kind === 'eq') return '=';
      if (c.kind === 'op') return decodeOp(c.segments) ?? '?';
      const d = decodeDigit(c.segments);
      return d === null ? '?' : String(d);
    })
    .join('');
}

export function evaluateCells(cells: readonly Cell[]): EvalResult {
  const opIndex = cells.findIndex((c) => c.kind === 'op');
  const eqIndex = cells.findIndex((c) => c.kind === 'eq');
  const expression = formatCells(cells);

  if (opIndex <= 0 || eqIndex <= opIndex + 1 || eqIndex >= cells.length - 1) {
    return { valid: false, correct: false, expression, reason: 'Invalid equation structure' };
  }

  const op = decodeOp(cells[opIndex].segments);
  if (!op) {
    return { valid: false, correct: false, expression, reason: 'Operator is incomplete' };
  }

  const readNumber = (slice: readonly Cell[]): number | null => {
    if (slice.length === 0) return null;
    const digits: number[] = [];
    for (const c of slice) {
      if (c.kind !== 'digit') return null;
      const d = decodeDigit(c.segments);
      if (d === null) return null;
      digits.push(d);
    }
    // Disallow leading zeros on multi-digit numbers (e.g. "05")
    if (digits.length > 1 && digits[0] === 0) return null;
    return Number(digits.join(''));
  };

  const left = readNumber(cells.slice(0, opIndex));
  const right = readNumber(cells.slice(opIndex + 1, eqIndex));
  const result = readNumber(cells.slice(eqIndex + 1));

  if (left === null || right === null || result === null) {
    return { valid: false, correct: false, expression, reason: 'One or more numbers are not valid digits' };
  }

  const computed = op === '+' ? left + right : left - right;
  const correct = computed === result;

  return {
    valid: true,
    correct,
    expression: `${left} ${op} ${right} = ${result}`,
    left,
    op,
    right,
    result,
  };
}

/**
 * Returns the exact number of sticks relocated relative to initialCells.
 * Assumes total sticks are conserved (each move removes 1 stick and adds 1 stick).
 */
export function countMovesFromInitial(initialCells: readonly Cell[], currentCells: readonly Cell[]): number {
  let added = 0;
  for (let i = 0; i < initialCells.length; i++) {
    if (initialCells[i].kind === 'eq') continue;
    const initSegs = initialCells[i].segments;
    const currSegs = currentCells[i].segments;
    for (let s = 0; s < initSegs.length; s++) {
      if (!initSegs[s] && currSegs[s]) {
        added++;
      }
    }
  }
  return added;
}

export function applyMove(cells: readonly Cell[], move: StickMove): Cell[] {
  const next = cloneCells(cells);
  if (!next[move.from.cellId].segments[move.from.segIdx]) {
    throw new Error('Source slot has no stick');
  }
  if (next[move.to.cellId].segments[move.to.segIdx]) {
    throw new Error('Target slot already has a stick');
  }
  next[move.from.cellId].segments[move.from.segIdx] = false;
  next[move.to.cellId].segments[move.to.segIdx] = true;
  return next;
}

export interface Solution {
  moves: StickMove[];
  expression: string;
}

/**
 * Finds valid solutions using exactly `exactMoves` (1 or 2) stick relocations.
 * Deduplicates by resulting expression so callers get distinct answers.
 */
export function findSolutions(initialCells: readonly Cell[], exactMoves: 1 | 2, limit = 10): Solution[] {
  const onSlots: StickAddress[] = [];
  const offSlots: StickAddress[] = [];

  for (const cell of initialCells) {
    if (cell.kind === 'eq') continue;
    for (let s = 0; s < cell.segments.length; s++) {
      if (cell.segments[s]) {
        onSlots.push({ cellId: cell.id, segIdx: s });
      } else {
        offSlots.push({ cellId: cell.id, segIdx: s });
      }
    }
  }

  const solutions: Solution[] = [];
  const seenExpressions = new Set<string>();
  const work = cloneCells(initialCells);

  if (exactMoves === 1) {
    for (const from of onSlots) {
      work[from.cellId].segments[from.segIdx] = false;
      for (const to of offSlots) {
        work[to.cellId].segments[to.segIdx] = true;
        const ev = evaluateCells(work);
        if (ev.valid && ev.correct && !seenExpressions.has(ev.expression)) {
          seenExpressions.add(ev.expression);
          solutions.push({ moves: [{ from, to }], expression: ev.expression });
          if (solutions.length >= limit) {
            work[to.cellId].segments[to.segIdx] = false;
            work[from.cellId].segments[from.segIdx] = true;
            return solutions;
          }
        }
        work[to.cellId].segments[to.segIdx] = false;
      }
      work[from.cellId].segments[from.segIdx] = true;
    }
    return solutions;
  }

  // exactMoves === 2: choose 2 distinct `on` slots and 2 distinct `off` slots.
  for (let i = 0; i < onSlots.length; i++) {
    const f1 = onSlots[i];
    work[f1.cellId].segments[f1.segIdx] = false;
    for (let j = i + 1; j < onSlots.length; j++) {
      const f2 = onSlots[j];
      work[f2.cellId].segments[f2.segIdx] = false;

      for (let a = 0; a < offSlots.length; a++) {
        const t1 = offSlots[a];
        work[t1.cellId].segments[t1.segIdx] = true;
        for (let b = a + 1; b < offSlots.length; b++) {
          const t2 = offSlots[b];
          work[t2.cellId].segments[t2.segIdx] = true;

          const ev = evaluateCells(work);
          if (ev.valid && ev.correct && !seenExpressions.has(ev.expression)) {
            seenExpressions.add(ev.expression);
            solutions.push({
              moves: [
                { from: f1, to: t1 },
                { from: f2, to: t2 },
              ],
              expression: ev.expression,
            });
            if (solutions.length >= limit) {
              work[t2.cellId].segments[t2.segIdx] = false;
              work[t1.cellId].segments[t1.segIdx] = false;
              work[f2.cellId].segments[f2.segIdx] = true;
              work[f1.cellId].segments[f1.segIdx] = true;
              return solutions;
            }
          }

          work[t2.cellId].segments[t2.segIdx] = false;
        }
        work[t1.cellId].segments[t1.segIdx] = false;
      }

      work[f2.cellId].segments[f2.segIdx] = true;
    }
    work[f1.cellId].segments[f1.segIdx] = true;
  }

  return solutions;
}
