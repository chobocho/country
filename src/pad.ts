// ── Gamepad: buttons and sticks → named actions ──────────────────────────────
// Pure logic (no DOM), after gostop's pad.ts: input.ts reads navigator.getGamepads() every
// frame and feeds each pad's state in here; what comes out are PadActions. The tests drive it.
//
// Button numbers follow the browser's "standard" mapping (Xbox / PlayStation layout):
//   0 A/×  press     1 B/○  back     2 X/□  —      3 Y/△  read aloud     9 Start  settings
//   4 LB/L1  5 RB/R1  previous / next page        12–15 d-pad        left stick (axes 0, 1)

type PadAction = 'up' | 'down' | 'left' | 'right' | 'press' | 'back' | 'start' | 'prev' | 'next' | 'aux';

interface PadSnapshot { buttons: boolean[]; axes: number[] }

const PAD_BUTTONS: [number, PadAction][] = [[0, 'press'], [1, 'back'], [3, 'aux'], [9, 'start'], [4, 'prev'], [5, 'next']];
const PAD_DIRS: PadAction[] = ['up', 'down', 'left', 'right'];
const PAD_DPAD: Record<string, number> = { up: 12, down: 13, left: 14, right: 15 };
const PAD_ACTION_NAMES: PadAction[] = ['up', 'down', 'left', 'right', 'press', 'back', 'start', 'prev', 'next', 'aux'];

/** Only pads in the browser's "standard" mapping are read: the numbers above mean something only there. */
function isStandardPad(mapping: string): boolean { return mapping === 'standard'; }

const STICK_DEAD = 0.5;      // how far the stick must lean to count
const REPEAT_FIRST = 380;    // ms a held direction waits before it repeats
const REPEAT_EVERY = 130;    // ms between repeats after that

/** Which directions a snapshot holds (d-pad or left stick; the stick picks its stronger axis). */
function heldDirs(s: PadSnapshot): Set<PadAction> {
  const out = new Set<PadAction>();
  for (const d of PAD_DIRS) if (s.buttons[PAD_DPAD[d]]) out.add(d);
  const x = s.axes[0] || 0, y = s.axes[1] || 0;
  if (Math.max(Math.abs(x), Math.abs(y)) >= STICK_DEAD) {
    if (Math.abs(x) >= Math.abs(y)) out.add(x < 0 ? 'left' : 'right');
    else out.add(y < 0 ? 'up' : 'down');
  }
  return out;
}

/** Turns successive snapshots of one pad into actions: buttons on the press, directions on the
 *  press and then repeating while held. */
class PadReader {
  private prevButtons: boolean[] = [];
  private dirNext = new Map<PadAction, number>();   // held direction → when it fires again

  read(s: PadSnapshot, now: number): PadAction[] {
    const out: PadAction[] = [];
    for (const [i, act] of PAD_BUTTONS) if (s.buttons[i] && !this.prevButtons[i]) out.push(act);
    this.prevButtons = s.buttons.slice();
    const held = heldDirs(s);
    for (const d of PAD_DIRS) {
      if (!held.has(d)) { this.dirNext.delete(d); continue; }
      const next = this.dirNext.get(d);
      if (next === undefined) { this.dirNext.set(d, now + REPEAT_FIRST); out.push(d); }
      else if (now >= next) { this.dirNext.set(d, now + REPEAT_EVERY); out.push(d); }
    }
    return out;
  }

  /** Takes what is held now as already held: the browser reports a pad only once a button is
   *  pressed, and that press woke the pad up — it is not a move. */
  prime(s: PadSnapshot, now: number): void {
    this.prevButtons = s.buttons.slice();
    for (const d of heldDirs(s)) this.dirNext.set(d, now + REPEAT_FIRST);
  }

  /** Forget what is held (pad unplugged, page hidden). */
  reset(): void { this.prevButtons = []; this.dirNext.clear(); }
}

function isPadAction(name: string): name is PadAction { return (PAD_ACTION_NAMES as string[]).indexOf(name) >= 0; }
