import {
  applyMove,
  cloneCells,
  countMovesFromInitial,
  decodeDigit,
  decodeOp,
  evaluateCells,
  findSolutions,
  parseEquation,
  type Cell,
  type StickAddress,
  type StickMove,
} from './engine';
import { PUZZLES, TIER_ORDER, TIERS, type PuzzleDef } from './puzzles';
import { sound } from './sound';
import { loadGuideOpen, loadProgress, saveGuideOpen, saveProgress, type ProgressData } from './storage';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface SlotGeometry {
  cellId: number;
  segIdx: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  horizontal: boolean;
  movable: boolean;
}

const DIGIT_W = 104;
const OP_W = 84;
const EQ_W = 84;
const BOARD_H = 186;
const STICK_LEN = 72;
const OP_STICK_LEN = 64;
const STICK_THICK = 12;
const PAD_X = 28;
const PAD_Y = 22;

interface BoardLayout {
  width: number;
  height: number;
  slots: SlotGeometry[];
  cellCenters: Map<number, number>;
}

function computeLayout(cells: readonly Cell[]): BoardLayout {
  const slots: SlotGeometry[] = [];
  const cellCenters = new Map<number, number>();
  let cursorX = PAD_X;
  cells.forEach((cell, idx) => {
    if (idx > 0) {
      const prev = cells[idx - 1];
      const gap = prev.kind === 'digit' && cell.kind === 'digit' ? 16 : 24;
      cursorX += gap;
    }

    const ox = cursorX;
    const oy = PAD_Y;

    if (cell.kind === 'digit') {
      // 7 segments: 0 top, 1 top-right, 2 bottom-right, 3 bottom, 4 bottom-left, 5 top-left, 6 middle
      const defs: Array<[number, number, boolean]> = [
        [ox + 52, oy + 16, true],
        [ox + 90, oy + 54, false],
        [ox + 90, oy + 132, false],
        [ox + 52, oy + 170, true],
        [ox + 14, oy + 132, false],
        [ox + 14, oy + 54, false],
        [ox + 52, oy + 93, true],
      ];
      defs.forEach(([cx, cy, horizontal], segIdx) => {
        const w = horizontal ? STICK_LEN : STICK_THICK;
        const h = horizontal ? STICK_THICK : STICK_LEN;
        slots.push({
          cellId: cell.id,
          segIdx,
          x: cx - w / 2,
          y: cy - h / 2,
          w,
          h,
          cx,
          cy,
          horizontal,
          movable: true,
        });
      });
      cellCenters.set(cell.id, ox + DIGIT_W / 2);
      cursorX += DIGIT_W;
    } else if (cell.kind === 'op') {
      const cx = ox + OP_W / 2;
      const cy = oy + 93;
      // 0: horizontal, 1: vertical
      slots.push({
        cellId: cell.id,
        segIdx: 0,
        x: cx - OP_STICK_LEN / 2,
        y: cy - STICK_THICK / 2,
        w: OP_STICK_LEN,
        h: STICK_THICK,
        cx,
        cy,
        horizontal: true,
        movable: true,
      });
      slots.push({
        cellId: cell.id,
        segIdx: 1,
        x: cx - STICK_THICK / 2,
        y: cy - OP_STICK_LEN / 2,
        w: STICK_THICK,
        h: OP_STICK_LEN,
        cx,
        cy,
        horizontal: false,
        movable: true,
      });
      cellCenters.set(cell.id, ox + OP_W / 2);
      cursorX += OP_W;
    } else {
      const cx = ox + EQ_W / 2;
      [oy + 76, oy + 110].forEach((cy, segIdx) => {
        slots.push({
          cellId: cell.id,
          segIdx,
          x: cx - OP_STICK_LEN / 2,
          y: cy - STICK_THICK / 2,
          w: OP_STICK_LEN,
          h: STICK_THICK,
          cx,
          cy,
          horizontal: true,
          movable: false,
        });
      });
      cellCenters.set(cell.id, ox + EQ_W / 2);
      cursorX += EQ_W;
    }
  });

  return {
    width: cursorX + PAD_X,
    height: BOARD_H + PAD_Y + 34,
    slots,
    cellCenters,
  };
}

function sameAddr(a: StickAddress | null, b: StickAddress | null): boolean {
  return Boolean(a && b && a.cellId === b.cellId && a.segIdx === b.segIdx);
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export function initGame(): void {
  const svg = document.getElementById('board-svg') as SVGSVGElement | null;
  const boardFrame = document.getElementById('board-frame') as HTMLElement | null;
  const puzzleNumEl = document.getElementById('puzzle-num') as HTMLElement | null;
  const puzzleTotalEl = document.getElementById('puzzle-total') as HTMLElement | null;
  const tierNameEl = document.getElementById('tier-name') as HTMLElement | null;
  const tierDotEl = document.getElementById('tier-dot') as HTMLElement | null;
  const moveRuleEl = document.getElementById('move-rule') as HTMLElement | null;
  const moveDotsEl = document.getElementById('move-dots') as HTMLElement | null;
  const feedbackEl = document.getElementById('feedback-text') as HTMLElement | null;
  const streakEl = document.getElementById('streak-pill') as HTMLElement | null;
  const starsTotalEl = document.getElementById('stars-total') as HTMLElement | null;

  const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement | null;
  const btnReset = document.getElementById('btn-reset') as HTMLButtonElement | null;
  const btnHint = document.getElementById('btn-hint') as HTMLButtonElement | null;
  const btnLevels = document.getElementById('btn-levels') as HTMLButtonElement | null;
  const btnGuide = document.getElementById('btn-guide') as HTMLButtonElement | null;
  const digitGuide = document.getElementById('digit-guide') as HTMLElement | null;
  const btnSound = document.getElementById('btn-sound') as HTMLButtonElement | null;
  const btnPrev = document.getElementById('btn-prev') as HTMLButtonElement | null;
  const btnNextNav = document.getElementById('btn-next-nav') as HTMLButtonElement | null;

  const winOverlay = document.getElementById('win-overlay') as HTMLElement | null;
  const winEqEl = document.getElementById('win-equation') as HTMLElement | null;
  const winStarsEl = document.getElementById('win-stars') as HTMLElement | null;
  const winSubEl = document.getElementById('win-sub') as HTMLElement | null;
  const btnWinNext = document.getElementById('btn-win-next') as HTMLButtonElement | null;
  const btnWinReplay = document.getElementById('btn-win-replay') as HTMLButtonElement | null;

  const levelsModal = document.getElementById('levels-modal') as HTMLElement | null;
  const levelsGrid = document.getElementById('levels-grid') as HTMLElement | null;
  const btnCloseLevels = document.getElementById('btn-close-levels') as HTMLButtonElement | null;
  const confettiLayer = document.getElementById('confetti-layer') as HTMLElement | null;

  if (!svg || !boardFrame) return;

  let progress: ProgressData = loadProgress();
  sound.muted = progress.muted;

  let puzzle: PuzzleDef = PUZZLES[Math.min(progress.currentPuzzleId, PUZZLES.length) - 1] ?? PUZZLES[0];
  let initialCells: Cell[] = [];
  let currentCells: Cell[] = [];
  let history: Cell[][] = [];
  let layout: BoardLayout = { width: 600, height: 242, slots: [], cellCenters: new Map() };

  let selectedStick: StickAddress | null = null;
  let hoveredSlot: StickAddress | null = null;
  let hintMove: StickMove | null = null;
  let hintStage: 0 | 1 | 2 = 0;
  let hintsUsedOnPuzzle = 0;
  let solved = false;
  let totalSolutionsCount = 1;

  // Pointer drag state
  let dragState: {
    pointerId: number;
    from: StickAddress;
    startClientX: number;
    startClientY: number;
    active: boolean;
    svgX: number;
    svgY: number;
    snapTarget: SlotGeometry | null;
  } | null = null;

  function clientToSvg(clientX: number, clientY: number): { x: number; y: number } {
    const pt = svg!.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg!.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const res = pt.matrixTransform(ctm.inverse());
    return { x: res.x, y: res.y };
  }

  function findNearestEmptySlot(x: number, y: number, excludeFrom: StickAddress): SlotGeometry | null {
    let best: SlotGeometry | null = null;
    let bestDist = 72; // generous magnetic snap radius in SVG units
    for (const slot of layout.slots) {
      if (!slot.movable) continue;
      const isOccupied = currentCells[slot.cellId].segments[slot.segIdx];
      if (isOccupied) continue;
      if (slot.cellId === excludeFrom.cellId && slot.segIdx === excludeFrom.segIdx) continue;
      const d = Math.hypot(slot.cx - x, slot.cy - y);
      if (d < bestDist) {
        bestDist = d;
        best = slot;
      }
    }
    return best;
  }

  function updateSoundButton(): void {
    if (!btnSound) return;
    btnSound.innerHTML = sound.muted
      ? `<svg class="btn-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>Muted`
      : `<svg class="btn-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>Sound`;
    btnSound.setAttribute('aria-pressed', String(!sound.muted));
  }

  function updateTopStats(): void {
    if (streakEl) {
      streakEl.textContent = progress.streak > 0 ? `Streak: ${progress.streak}` : 'Ready to play';
    }
    if (starsTotalEl) {
      const total = Object.values(progress.stars).reduce((a, b) => a + b, 0);
      starsTotalEl.textContent = `★ ${total} / ${PUZZLES.length * 3}`;
    }
  }

  function setFeedback(text: string, tone: 'neutral' | 'hint' | 'warn' | 'good' = 'neutral'): void {
    if (!feedbackEl) return;
    feedbackEl.textContent = text;
    feedbackEl.dataset.tone = tone;
  }

  function triggerShake(): void {
    boardFrame!.classList.remove('is-shaking');
    void boardFrame!.offsetWidth;
    boardFrame!.classList.add('is-shaking');
  }

  function burstConfetti(): void {
    if (!confettiLayer) return;
    confettiLayer.innerHTML = '';
    const colors = ['#fde047', '#6ee7b7', '#93c5fd', '#f9a8d4', '#fdba74', '#fffbeb'];
    for (let i = 0; i < 36; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      const angle = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.35;
      const dist = 70 + Math.random() * 140;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 30;
      const rot = Math.round((Math.random() - 0.5) * 540);
      piece.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      piece.style.setProperty('--dy', `${dy.toFixed(1)}px`);
      piece.style.setProperty('--rot', `${rot}deg`);
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.animationDelay = `${(Math.random() * 0.12).toFixed(2)}s`;
      confettiLayer.appendChild(piece);
    }
    window.setTimeout(() => {
      if (confettiLayer) confettiLayer.innerHTML = '';
    }, 1300);
  }

  function loadPuzzle(id: number): void {
    const found = PUZZLES.find((p) => p.id === id) ?? PUZZLES[0];
    puzzle = found;
    progress.currentPuzzleId = puzzle.id;
    saveProgress(progress);

    initialCells = parseEquation(puzzle.equation);
    currentCells = cloneCells(initialCells);
    history = [];
    layout = computeLayout(initialCells);
    selectedStick = null;
    hintMove = null;
    hintStage = 0;
    hintsUsedOnPuzzle = 0;
    solved = false;
    dragState = null;

    totalSolutionsCount = findSolutions(initialCells, puzzle.moves, 6).length;

    if (winOverlay) winOverlay.hidden = true;
    if (puzzleNumEl) puzzleNumEl.textContent = String(puzzle.id).padStart(2, '0');
    if (puzzleTotalEl) puzzleTotalEl.textContent = `/${PUZZLES.length}`;

    const tier = TIERS[puzzle.tier];
    if (tierNameEl) tierNameEl.textContent = tier.name;
    if (tierDotEl) tierDotEl.style.backgroundColor = tier.badgeColor;
    if (moveRuleEl) {
      moveRuleEl.textContent = puzzle.moves === 1 ? 'MOVE 1 STICK' : 'MOVE 2 STICKS';
    }
    if (btnPrev) btnPrev.disabled = puzzle.id <= 1;
    if (btnNextNav) btnNextNav.disabled = puzzle.id >= PUZZLES.length;

    setFeedback(
      puzzle.moves === 1
        ? 'Tap or drag 1 matchstick to make the math true!'
        : 'Tap or drag 2 matchsticks to make the math true!',
      'neutral',
    );
    updateTopStats();
    render();
  }

  function updateMoveDots(movesUsed: number): void {
    if (!moveDotsEl) return;
    moveDotsEl.innerHTML = '';
    for (let i = 0; i < puzzle.moves; i++) {
      const dot = document.createElement('span');
      dot.className = 'move-dot';
      if (movesUsed > puzzle.moves) {
        dot.classList.add('is-over');
      } else if (i < movesUsed) {
        dot.classList.add('is-used');
      }
      moveDotsEl.appendChild(dot);
    }
  }

  function executeMove(from: StickAddress, to: StickAddress): void {
    if (solved) return;
    if (sameAddr(from, to)) return;
    if (!currentCells[from.cellId].segments[from.segIdx]) return;
    if (currentCells[to.cellId].segments[to.segIdx]) return;

    history.push(cloneCells(currentCells));
    currentCells = applyMove(currentCells, { from, to });
    selectedStick = null;
    hintMove = null;
    hintStage = 0;
    sound.place();

    const movesUsed = countMovesFromInitial(initialCells, currentCells);
    const ev = evaluateCells(currentCells);

    if (ev.valid && ev.correct && movesUsed === puzzle.moves) {
      solved = true;
      const earnedStars = hintsUsedOnPuzzle === 0 ? 3 : hintsUsedOnPuzzle === 1 ? 2 : 1;
      const prevBest = progress.stars[puzzle.id] ?? 0;
      progress.stars[puzzle.id] = Math.max(prevBest, earnedStars);
      progress.streak += 1;
      progress.bestStreak = Math.max(progress.bestStreak, progress.streak);
      saveProgress(progress);

      sound.win();
      burstConfetti();
      updateTopStats();
      setFeedback(`${ev.expression} — Awesome!`, 'good');

      if (winOverlay && winEqEl && winStarsEl && winSubEl) {
        winEqEl.textContent = `${ev.expression} ✓`;
        winStarsEl.innerHTML = [1, 2, 3]
          .map((n) => `<span class="win-star ${n <= earnedStars ? 'is-lit' : ''}">★</span>`)
          .join('');
        const extra =
          totalSolutionsCount > 1
            ? `Fun fact: there are ${totalSolutionsCount} ways to solve this one!`
            : puzzle.id === PUZZLES.length
              ? `You beat all ${PUZZLES.length} puzzles! True Math Master!`
              : 'Ready for the next challenge?';
        winSubEl.textContent = extra;
        if (btnWinNext) {
          btnWinNext.textContent = puzzle.id < PUZZLES.length ? 'Next Puzzle →' : 'Play Again ↺';
        }
        window.setTimeout(() => {
          if (solved && winOverlay) winOverlay.hidden = false;
        }, 320);
      }
    } else if (movesUsed > puzzle.moves) {
      sound.nudge();
      triggerShake();
      setFeedback(
        `You moved ${movesUsed} sticks — this puzzle needs ${puzzle.moves}! Tap Undo or Reset.`,
        'warn',
      );
    } else if (movesUsed === puzzle.moves) {
      sound.nudge();
      triggerShake();
      if (!ev.valid) {
        setFeedback('Almost! One of those shapes isn’t a number yet — try moving it!', 'warn');
      } else {
        setFeedback(`${ev.expression} — Not quite! Try placing a stick somewhere else.`, 'warn');
      }
    } else {
      const left = puzzle.moves - movesUsed;
      setFeedback(
        left === 1
          ? 'Nice! Move 1 more matchstick to finish the equation.'
          : `Tap or drag ${puzzle.moves} matchsticks to make the math true!`,
        'neutral',
      );
    }

    render();
  }

  function handleUndo(): void {
    if (history.length === 0 || solved) return;
    currentCells = history.pop()!;
    selectedStick = null;
    hintMove = null;
    hintStage = 0;
    sound.pickup();
    const movesUsed = countMovesFromInitial(initialCells, currentCells);
    setFeedback(
      movesUsed === 0
        ? `Tap or drag ${puzzle.moves === 1 ? '1 matchstick' : '2 matchsticks'} to make the math true!`
        : `Undid last move (${movesUsed}/${puzzle.moves} moved).`,
      'neutral',
    );
    render();
  }

  function handleReset(): void {
    if (solved && winOverlay) {
      winOverlay.hidden = true;
      solved = false;
    }
    currentCells = cloneCells(initialCells);
    history = [];
    selectedStick = null;
    hintMove = null;
    hintStage = 0;
    sound.pickup();
    setFeedback(
      puzzle.moves === 1
        ? 'Board reset! Tap or drag 1 matchstick.'
        : 'Board reset! Tap or drag 2 matchsticks.',
      'neutral',
    );
    render();
  }

  function handleHint(): void {
    if (solved) return;
    sound.hint();

    const movesUsed = countMovesFromInitial(initialCells, currentCells);

    // If user already made partial progress on a 2-move puzzle, try hinting the remaining 1 move first.
    if (!hintMove) {
      let sols =
        puzzle.moves === 2 && movesUsed === 1
          ? findSolutions(currentCells, 1, 1)
          : [];

      if (sols.length === 0 && movesUsed > 0) {
        // Reset cleanly so the hint move applies directly to the visible board
        currentCells = cloneCells(initialCells);
        history = [];
        selectedStick = null;
        sols = findSolutions(initialCells, puzzle.moves, 1);
      } else if (sols.length === 0) {
        sols = findSolutions(initialCells, puzzle.moves, 1);
      }

      if (sols.length > 0) {
        hintMove = sols[0].moves[0];
      }
    }

    if (!hintMove) return;

    if (hintStage === 0) {
      hintStage = 1;
      hintsUsedOnPuzzle += 1;
      setFeedback('Hint: Try picking up the glowing cyan matchstick!', 'hint');
    } else {
      hintStage = 2;
      hintsUsedOnPuzzle += 1;
      setFeedback('Hint: Move the glowing cyan stick into the dashed cyan slot!', 'hint');
    }
    render();
  }

  function openLevelsModal(): void {
    if (!levelsModal || !levelsGrid) return;
    levelsGrid.innerHTML = '';

    for (const tierId of TIER_ORDER) {
      const tier = TIERS[tierId];
      const tierPuzzles = PUZZLES.filter((p) => p.tier === tierId);

      const section = document.createElement('section');
      section.className = 'tier-section';

      const header = document.createElement('div');
      header.className = 'tier-header';
      header.innerHTML = `
        <div class="tier-title-row">
          <span class="tier-swatch" style="background:${tier.badgeColor}"></span>
          <h3>${tier.name}</h3>
          <span class="tier-age">${tier.ageHint}</span>
        </div>
        <p class="tier-sub">${tier.subtitle}</p>
      `;
      section.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'level-cards';

      for (const p of tierPuzzles) {
        const stars = progress.stars[p.id] ?? 0;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'level-card';
        if (p.id === puzzle.id) btn.classList.add('is-current');
        if (stars > 0) btn.classList.add('is-solved');
        btn.innerHTML = `
          <span class="level-num">${String(p.id).padStart(2, '0')}</span>
          <span class="level-stars" aria-label="${stars} of 3 stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
        `;
        btn.addEventListener('click', () => {
          levelsModal.hidden = true;
          loadPuzzle(p.id);
        });
        grid.appendChild(btn);
      }

      section.appendChild(grid);
      levelsGrid.appendChild(section);
    }

    levelsModal.hidden = false;
  }

  function render(): void {
    const movesUsed = countMovesFromInitial(initialCells, currentCells);
    updateMoveDots(movesUsed);

    if (btnUndo) btnUndo.disabled = history.length === 0 || solved;

    svg!.setAttribute('viewBox', `0 0 ${layout.width} ${layout.height}`);
    svg!.innerHTML = '';

    // Defs: warm cream matchstick gradients + drop shadow + glow filters
    const defs = createSvgEl('defs', {});
    defs.innerHTML = `
      <linearGradient id="stick-h" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fffef9" />
        <stop offset="55%" stop-color="#f6efe0" />
        <stop offset="100%" stop-color="#ddd1b8" />
      </linearGradient>
      <linearGradient id="stick-v" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#fffef9" />
        <stop offset="55%" stop-color="#f6efe0" />
        <stop offset="100%" stop-color="#ddd1b8" />
      </linearGradient>
      <linearGradient id="stick-moved-h" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fef9c3" />
        <stop offset="55%" stop-color="#fde047" />
        <stop offset="100%" stop-color="#eab308" />
      </linearGradient>
      <linearGradient id="stick-moved-v" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#fef9c3" />
        <stop offset="55%" stop-color="#fde047" />
        <stop offset="100%" stop-color="#eab308" />
      </linearGradient>
      <filter id="stick-shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#000000" flood-opacity="0.55" />
      </filter>
      <filter id="stick-lift" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="7" stdDeviation="4.5" flood-color="#000000" flood-opacity="0.68" />
      </filter>
    `;
    svg!.appendChild(defs);

    const isHolding = Boolean(selectedStick || (dragState && dragState.active));

    // Layer 1: Empty slots (chalk outlines)
    const emptyLayer = createSvgEl('g', { class: 'empty-slots-layer' });
    // Layer 2: Placed sticks
    const sticksLayer = createSvgEl('g', { class: 'sticks-layer' });

    for (const slot of layout.slots) {
      const addr: StickAddress = { cellId: slot.cellId, segIdx: slot.segIdx };
      const occupied = currentCells[slot.cellId].segments[slot.segIdx];
      const wasInitiallyOn = initialCells[slot.cellId].segments[slot.segIdx];
      const isDraggedOrigin = Boolean(dragState?.active && sameAddr(dragState.from, addr));
      const isSelected = sameAddr(selectedStick, addr);
      const isHintFrom = hintStage >= 1 && sameAddr(hintMove?.from ?? null, addr);
      const isHintTo = hintStage >= 2 && sameAddr(hintMove?.to ?? null, addr);
      const isSnapTarget = Boolean(
        dragState?.active &&
          dragState.snapTarget &&
          dragState.snapTarget.cellId === slot.cellId &&
          dragState.snapTarget.segIdx === slot.segIdx,
      );

      if (!occupied || isDraggedOrigin) {
        if (!slot.movable) continue;
        const g = createSvgEl('g', {
          class: `empty-slot ${isHolding ? 'is-visible' : ''} ${isSnapTarget ? 'is-snap' : ''} ${isHintTo ? 'is-hint-to' : ''}`,
          'data-cell': slot.cellId,
          'data-seg': slot.segIdx,
        });

        const outline = createSvgEl('rect', {
          x: slot.x,
          y: slot.y,
          width: slot.w,
          height: slot.h,
          rx: 5,
          ry: 5,
          class: 'slot-outline',
        });
        g.appendChild(outline);

        // Generous hit area for tapping empty slots when a stick is selected
        const hit = createSvgEl('rect', {
          x: slot.x - 16,
          y: slot.y - 16,
          width: slot.w + 32,
          height: slot.h + 32,
          fill: 'transparent',
          class: 'slot-hit',
        });
        hit.addEventListener('pointerenter', (e) => {
          if (e.pointerType !== 'mouse') return;
          if (selectedStick && !occupied && !sameAddr(hoveredSlot, addr)) {
            hoveredSlot = addr;
            render();
          }
        });
        hit.addEventListener('pointerleave', (e) => {
          if (e.pointerType !== 'mouse') return;
          if (sameAddr(hoveredSlot, addr)) {
            hoveredSlot = null;
            render();
          }
        });
        hit.addEventListener('pointerdown', (e) => {
          if (solved) return;
          if (selectedStick && !occupied) {
            e.stopPropagation();
            hoveredSlot = null;
            executeMove(selectedStick, addr);
          }
        });
        g.appendChild(hit);
        emptyLayer.appendChild(g);
        continue;
      }

      // Occupied stick
      const movedHere = slot.movable && !wasInitiallyOn;
      const g = createSvgEl('g', {
        class: [
          'stick',
          slot.movable ? 'is-movable' : 'is-fixed',
          movedHere ? 'is-moved' : '',
          isSelected ? 'is-selected' : '',
          isHintFrom ? 'is-hint-from' : '',
        ]
          .filter(Boolean)
          .join(' '),
        'data-cell': slot.cellId,
        'data-seg': slot.segIdx,
      });

      const fillId = movedHere
        ? slot.horizontal
          ? 'url(#stick-moved-h)'
          : 'url(#stick-moved-v)'
        : slot.horizontal
          ? 'url(#stick-h)'
          : 'url(#stick-v)';

      const body = createSvgEl('rect', {
        x: slot.x,
        y: slot.y,
        width: slot.w,
        height: slot.h,
        rx: 4.5,
        ry: 4.5,
        fill: fillId,
        filter: isSelected ? 'url(#stick-lift)' : 'url(#stick-shadow)',
        class: 'stick-body',
      });
      g.appendChild(body);

      if (slot.movable) {
        const hit = createSvgEl('rect', {
          x: slot.x - 16,
          y: slot.y - 16,
          width: slot.w + 32,
          height: slot.h + 32,
          fill: 'transparent',
          class: 'stick-hit',
        });

        hit.addEventListener('pointerdown', (e) => {
          if (solved) return;
          e.stopPropagation();
          e.preventDefault();
          const pt = clientToSvg(e.clientX, e.clientY);
          dragState = {
            pointerId: e.pointerId,
            from: addr,
            startClientX: e.clientX,
            startClientY: e.clientY,
            active: false,
            svgX: pt.x,
            svgY: pt.y,
            snapTarget: null,
          };
          svg!.setPointerCapture(e.pointerId);
        });

        g.appendChild(hit);
      }

      sticksLayer.appendChild(g);
    }

    svg!.appendChild(emptyLayer);
    svg!.appendChild(sticksLayer);

    // Live chalk preview labels under affected cells while dragging or hovering an empty slot
    const previewFrom: StickAddress | null = dragState?.active
      ? dragState.from
      : selectedStick;
    const previewTo: StickAddress | null = dragState?.active
      ? dragState.snapTarget
        ? { cellId: dragState.snapTarget.cellId, segIdx: dragState.snapTarget.segIdx }
        : null
      : hoveredSlot;

    if (previewFrom && previewTo && !sameAddr(previewFrom, previewTo)) {
      const canApply =
        currentCells[previewFrom.cellId]?.segments[previewFrom.segIdx] &&
        !currentCells[previewTo.cellId]?.segments[previewTo.segIdx];
      if (canApply) {
        const previewCells = applyMove(currentCells, { from: previewFrom, to: previewTo });
        const affectedIds = Array.from(new Set([previewFrom.cellId, previewTo.cellId]));
        const previewLayer = createSvgEl('g', { class: 'preview-layer', 'pointer-events': 'none' });
        const labelY = PAD_Y + BOARD_H + 17;
        for (const cid of affectedIds) {
          const cx = layout.cellCenters.get(cid);
          const cell = previewCells[cid];
          if (cx === undefined || !cell) continue;
          let label = '?';
          let valid = false;
          if (cell.kind === 'digit') {
            const d = decodeDigit(cell.segments);
            if (d !== null) {
              label = String(d);
              valid = true;
            }
          } else if (cell.kind === 'op') {
            const op = decodeOp(cell.segments);
            if (op !== null) {
              label = op === '-' ? '−' : '+';
              valid = true;
            }
          }
          previewLayer.appendChild(
            createSvgEl('rect', {
              x: cx - 18,
              y: labelY - 12,
              width: 36,
              height: 24,
              rx: 8,
              class: `preview-pill-bg ${valid ? '' : 'is-invalid'}`,
            }),
          );
          const txt = createSvgEl('text', {
            x: cx,
            y: labelY,
            class: `preview-pill-text ${valid ? '' : 'is-invalid'}`,
          });
          txt.textContent = label;
          previewLayer.appendChild(txt);
        }
        svg!.appendChild(previewLayer);
      }
    }
    // Layer 3: Actively dragged floating stick
    if (dragState && dragState.active) {
      const originSlot = layout.slots.find(
        (s) => s.cellId === dragState!.from.cellId && s.segIdx === dragState!.from.segIdx,
      );
      if (originSlot) {
        const horizontal = dragState.snapTarget ? dragState.snapTarget.horizontal : originSlot.horizontal;
        const len = originSlot.w > originSlot.h ? originSlot.w : originSlot.h;
        const w = horizontal ? len : STICK_THICK;
        const h = horizontal ? STICK_THICK : len;
        const floating = createSvgEl('rect', {
          x: dragState.svgX - w / 2,
          y: dragState.svgY - h / 2,
          width: w,
          height: h,
          rx: 4.5,
          ry: 4.5,
          fill: horizontal ? 'url(#stick-moved-h)' : 'url(#stick-moved-v)',
          filter: 'url(#stick-lift)',
          class: 'floating-stick',
        });
        svg!.appendChild(floating);
      }
    }
  }

  // Unified SVG pointer handlers for drag & tap
  svg.addEventListener('pointermove', (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const dist = Math.hypot(e.clientX - dragState.startClientX, e.clientY - dragState.startClientY);
    if (!dragState.active && dist > 7) {
      dragState.active = true;
      selectedStick = null;
      sound.pickup();
      setFeedback('Drop the matchstick into any glowing chalk slot!', 'neutral');
    }
    if (dragState.active) {
      const pt = clientToSvg(e.clientX, e.clientY);
      dragState.svgX = pt.x;
      dragState.svgY = pt.y;
      dragState.snapTarget = findNearestEmptySlot(pt.x, pt.y, dragState.from);
      render();
    }
  });

  function finishPointer(e: PointerEvent): void {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const state = dragState;
    dragState = null;
    if (svg!.hasPointerCapture(e.pointerId)) {
      svg!.releasePointerCapture(e.pointerId);
    }

    if (state.active) {
      if (state.snapTarget) {
        executeMove(state.from, { cellId: state.snapTarget.cellId, segIdx: state.snapTarget.segIdx });
      } else {
        sound.place();
        render();
      }
      return;
    }

    // Short tap on an occupied stick -> toggle selection
    if (sameAddr(selectedStick, state.from)) {
      selectedStick = null;
      sound.place();
      setFeedback(
        puzzle.moves === 1
          ? 'Tap or drag 1 matchstick to make the math true!'
          : 'Tap or drag 2 matchsticks to make the math true!',
        'neutral',
      );
    } else {
      selectedStick = state.from;
      sound.pickup();
      setFeedback('Now tap any glowing chalk slot to place your stick!', 'neutral');
    }
    render();
  }

  svg.addEventListener('pointerup', finishPointer);
  svg.addEventListener('pointercancel', finishPointer);

  // Clicking empty chalkboard background deselects a held stick
  svg.addEventListener('pointerdown', () => {
    if (selectedStick) {
      selectedStick = null;
      render();
    }
  });

  // Button wiring
  btnUndo?.addEventListener('click', handleUndo);
  btnReset?.addEventListener('click', handleReset);
  btnHint?.addEventListener('click', handleHint);
  btnLevels?.addEventListener('click', openLevelsModal);
  btnCloseLevels?.addEventListener('click', () => {
    if (levelsModal) levelsModal.hidden = true;
  });
  levelsModal?.addEventListener('click', (e) => {
    if (e.target === levelsModal) levelsModal.hidden = true;
  });

  let guideOpen = loadGuideOpen();

  function syncGuideVisibility(): void {
    if (digitGuide) digitGuide.hidden = !guideOpen;
    if (btnGuide) btnGuide.setAttribute('aria-expanded', String(guideOpen));
  }

  btnGuide?.addEventListener('click', () => {
    guideOpen = !guideOpen;
    saveGuideOpen(guideOpen);
    syncGuideVisibility();
    sound.pickup();
  });

  btnSound?.addEventListener('click', () => {
    sound.muted = !sound.muted;
    progress.muted = sound.muted;
    saveProgress(progress);
    updateSoundButton();
    if (!sound.muted) sound.pickup();
  });
  btnPrev?.addEventListener('click', () => {
    if (puzzle.id > 1) loadPuzzle(puzzle.id - 1);
  });
  btnNextNav?.addEventListener('click', () => {
    if (puzzle.id < PUZZLES.length) loadPuzzle(puzzle.id + 1);
  });

  btnWinNext?.addEventListener('click', () => {
    const nextId = puzzle.id < PUZZLES.length ? puzzle.id + 1 : 1;
    loadPuzzle(nextId);
  });
  btnWinReplay?.addEventListener('click', () => {
    handleReset();
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (levelsModal && !levelsModal.hidden) {
      if (e.key === 'Escape') levelsModal.hidden = true;
      return;
    }
    if (e.key === 'Escape' && selectedStick) {
      selectedStick = null;
      render();
    } else if ((e.key === 'z' || e.key === 'Z') && !e.metaKey && !e.ctrlKey) {
      handleUndo();
    } else if (e.key === 'r' || e.key === 'R') {
      handleReset();
    } else if (e.key === 'h' || e.key === 'H') {
      handleHint();
    } else if (e.key === 'Enter' && solved) {
      const nextId = puzzle.id < PUZZLES.length ? puzzle.id + 1 : 1;
      loadPuzzle(nextId);
    }
  });

  syncGuideVisibility();
  updateSoundButton();
  loadPuzzle(puzzle.id);
}
