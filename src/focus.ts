// ── Keyboard / gamepad focus: pure geometry (no DOM) ────────────────────────
// After gostop's focus.ts: given where the focus is and the boxes of everything pressable,
// which box is one step away in a direction. input.ts hands in getBoundingClientRect() boxes.

interface FocusRect { x: number; y: number; w: number; h: number }

/** Gap between two ranges (0 when they overlap). */
function gapOf(a0: number, a1: number, b0: number, b1: number): number { return Math.max(0, b0 - a1, a0 - b1); }

/**
 * Index of the box one step from `cur` in direction (dx, dy ∈ -1..1), or -1: the nearest box
 * whose centre lies that way, where being off to the side costs three times as much as distance.
 * `sameRow`: for a sideways step, only boxes that overlap `cur` vertically (a row of a grid).
 */
function stepRect(cur: FocusRect, list: readonly FocusRect[], dx: number, dy: number, sameRow = false): number {
  const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2;
  let best = -1, bestScore = Infinity;
  list.forEach((k, i) => {
    if (k === cur) return;
    const kx = k.x + k.w / 2, ky = k.y + k.h / 2;
    const along = dx !== 0 ? (kx - cx) * dx : (ky - cy) * dy;
    if (along < 2) return;
    const across = dx !== 0 ? gapOf(cur.y, cur.y + cur.h, k.y, k.y + k.h) : gapOf(cur.x, cur.x + cur.w, k.x, k.x + k.w);
    if (sameRow && dx !== 0 && across > 0) return;
    const score = along + across * 3;
    if (score < bestScore) { bestScore = score; best = i; }
  });
  return best;
}
