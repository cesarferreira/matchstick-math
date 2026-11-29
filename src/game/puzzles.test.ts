import { describe, expect, it } from 'bun:test';
import {
  applyMove,
  countMovesFromInitial,
  evaluateCells,
  findSolutions,
  parseEquation,
} from './engine';
import { PUZZLES } from './puzzles';

describe('matchstick math engine & 100 puzzles', () => {
  it('has 100 unique sequential puzzles', () => {
    expect(PUZZLES.length).toBe(100);
    const seen = new Set<string>();
    PUZZLES.forEach((p, idx) => {
      expect(p.id).toBe(idx + 1);
      expect(seen.has(p.equation)).toBe(false);
      seen.add(p.equation);
    });
  });

  it('verifies every puzzle starts false and is solvable in the exact required moves', () => {
    for (const puzzle of PUZZLES) {
      const cells = parseEquation(puzzle.equation);
      const initEval = evaluateCells(cells);
      expect(initEval.valid).toBe(true);
      expect(initEval.correct).toBe(false);

      if (puzzle.moves === 2) {
        const oneMove = findSolutions(cells, 1, 1);
        expect(oneMove.length).toBe(0);
      }

      const solutions = findSolutions(cells, puzzle.moves, 5);
      expect(solutions.length).toBeGreaterThan(0);

      // Verify applying the first solution actually produces a valid, true equation with exact move count
      let state = cells;
      for (const move of solutions[0].moves) {
        state = applyMove(state, move);
      }
      expect(countMovesFromInitial(cells, state)).toBe(puzzle.moves);
      const solvedEval = evaluateCells(state);
      expect(solvedEval.valid).toBe(true);
      expect(solvedEval.correct).toBe(true);
    }
  });

  it('accepts left-aligned 1 as a valid digit for kid-friendliness', () => {
    const cells = parseEquation('7+1=8');
    // Move the 1 from right side (b,c = 1,2) to left side (f,e = 5,4)
    cells[2].segments = [false, false, false, false, true, true, false];
    const res = evaluateCells(cells);
    expect(res.valid).toBe(true);
    expect(res.correct).toBe(true);
    expect(res.expression).toBe('7 + 1 = 8');
  });

  it('rejects leading zeros in multi-digit numbers', () => {
    const cells = parseEquation('05+1=6');
    const res = evaluateCells(cells);
    expect(res.valid).toBe(false);
    expect(res.correct).toBe(false);
  });

  it('accepts open-bottom 9 (e.g. 6+4=4 -> 5+4=9) and open-top 6', () => {
    // 6+4=4: move bottom-left (seg 4) of cell 0 ('6') to top (seg 0) of cell 4 ('4') -> 5+4=9
    const cells = parseEquation('6+4=4');
    const moved = applyMove(cells, { from: { cellId: 0, segIdx: 4 }, to: { cellId: 4, segIdx: 0 } });
    const res = evaluateCells(moved);
    expect(res.valid).toBe(true);
    expect(res.correct).toBe(true);
    expect(res.expression).toBe('5 + 4 = 9');

    // Open-top 6 (without seg 0)
    const c6 = parseEquation('6+2=8');
    c6[0].segments[0] = false;
    const r6 = evaluateCells(c6);
    expect(r6.valid).toBe(true);
    expect(r6.correct).toBe(true);
    expect(r6.expression).toBe('6 + 2 = 8');
  });

  it('accepts 4-stick hooked 7 (with top-left serif)', () => {
    const c7 = parseEquation('7+1=8');
    c7[0].segments[5] = true; // add top-left vertical stick (f)
    const r7 = evaluateCells(c7);
    expect(r7.valid).toBe(true);
    expect(r7.correct).toBe(true);
    expect(r7.expression).toBe('7 + 1 = 8');
  });
});
