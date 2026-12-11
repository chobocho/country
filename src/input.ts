// ── Input: every device → one set of actions ────────────────────────────────
// After gostop's input.ts. Devices only turn what the player did into an InputAction and
// dispatch() carries it out; the screens are reached only through the InputHost that ui.ts
// hands in, so this file knows nothing about cards, games or pages.
//
//   pointer  → taps and swipes stay the screens' own (ui.ts); a tap hides the focus ring
//   keyboard → arrows / Enter·Space / Esc / PageUp·PageDown / 1–4 / R (read aloud) / M (map)
//              Ctrl held: each button shows its key (from its data-key attribute)
//   gamepad  → d-pad·stick / A / B / Y / Start / LB·RB   (read through pad.ts)
//   native   → window.countryPad(name), for an app WebView without the Gamepad API

type InputAction =
  | { kind: 'move'; dx: number; dy: number }   // focus one step that way
  | { kind: 'press' }                          // press what has the focus
  | { kind: 'back' }                           // close the window on top, or go back a screen
  | { kind: 'settings' }                       // open the settings, or close them if open
  | { kind: 'page'; dir: -1 | 1 }              // previous / next page or card
  | { kind: 'answer'; n: number }              // the n-th choice of a question (1-based)
  | { kind: 'speak' }                          // read aloud what is showing
  | { kind: 'map' };                           // switch a card between its flag and the map

/** What the input layer needs from the screens. */
interface InputHost {
  /** The element the focus lives in now (an open dialog, else the whole app). */
  layer(): HTMLElement;
  /** Where the focus goes by itself on this screen (null: the first pressable thing). */
  preferred(layer: HTMLElement): HTMLElement | null;
  /** How left/right relate to pages: 'side' always turns the page (a card, stats, a help page),
   *  'edge' turns it past the end of a row (the study deck), 'none' only moves the focus. */
  pageMode(): 'side' | 'edge' | 'none';
  page(dir: -1 | 1): boolean;
  back(): boolean;
  settings(): boolean;
  answer(n: number): boolean;
  speak(): boolean;
  map(): boolean;
  notice(msg: string): void;
}

let host: InputHost | null = null;
let keyMode = false;                 // the focus ring shows (a key or pad button was used last)
// Which element holds the focus, kept across re-renders — one memory for the app and one for a
// dialog, so closing a dialog brings the focus back to where it was before it opened.
const focusKeys: Record<'app' | 'dialog', string | null> = { app: null, dialog: null };
function layerKind(): 'app' | 'dialog' { return host && host.layer().id !== 'app' ? 'dialog' : 'app'; }

const FOCUSABLE = 'button, input, select, [data-act]';

/** A name for an element that survives re-rendering (the DOM is rebuilt on every screen change). */
function keyOf(el: HTMLElement): string {
  const d = el.dataset;
  return [el.id, d.act, d.v, d.i, d.to, d.d].join('|');
}

function isShown(el: HTMLElement): boolean {
  if ((el as HTMLButtonElement).disabled) return false;
  if (!el.getClientRects().length) return false;
  const st = getComputedStyle(el);
  return st.visibility !== 'hidden' && st.pointerEvents !== 'none';
}

/** Everything pressable in the current layer, outermost only (a button inside a [data-act] card counts once). */
function targets(): HTMLElement[] {
  if (!host) return [];
  const all = Array.prototype.slice.call(host.layer().querySelectorAll(FOCUSABLE)) as HTMLElement[];
  return all.filter((el) => isShown(el) && !all.some((p) => p !== el && p.contains(el)));
}

function current(list: HTMLElement[]): HTMLElement | null {
  const k = focusKeys[layerKind()];
  if (k === null) return null;
  for (const el of list) if (keyOf(el) === k) return el;
  return null;
}

/** Let the screen pick the focus again (after a page turn, or when a dialog closes on its own). */
function forgetFocus(which: 'app' | 'dialog' = layerKind()): void { focusKeys[which] = null; }

/** Puts the ring on the focused element (or takes it away); picks a new one if it is gone. */
function syncFocus(): void {
  document.querySelectorAll('.kfocus').forEach((el) => el.classList.remove('kfocus'));
  document.body.classList.toggle('keymode', keyMode);
  if (!keyMode || !host) return;
  const list = targets();
  let el = current(list);
  if (!el) {
    const p = host.preferred(host.layer());
    if (p && list.indexOf(p) >= 0) el = p;
    // The remembered element may only be out for a moment (the answer buttons are disabled while
    // the result shows): keep the memory and show no ring rather than jumping to, say, the back button.
    else if (focusKeys[layerKind()] !== null) return;
    else el = list[0] || null;
    focusKeys[layerKind()] = el ? keyOf(el) : null;
  }
  if (el) el.classList.add('kfocus');
}

function setFocus(el: HTMLElement): void { focusKeys[layerKind()] = keyOf(el); syncFocus(); }

/** Turns a page; the screen then picks where the focus goes on the new page. */
function pageTurn(dir: -1 | 1): boolean {
  if (!host || !host.page(dir)) return false;
  forgetFocus();
  syncFocus();
  return true;
}

const rectOf = (el: HTMLElement): FocusRect => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };

/** The first key / button press only shows where the focus is (as in gostop): nothing is pressed
 *  or moved while the ring was hidden. Returns true when that was such a first press. */
function wakeFocus(): boolean {
  if (keyMode) return false;
  keyMode = true;
  syncFocus();
  return true;
}

function move(dx: number, dy: number): boolean {
  if (!host) return false;
  const mode = host.pageMode();
  if (dx !== 0 && mode === 'side') return pageTurn(dx < 0 ? -1 : 1);
  if (wakeFocus()) return true;
  const list = targets();
  const cur = current(list);
  if (!cur) { syncFocus(); return true; }
  const rects = list.map(rectOf);
  const ci = list.indexOf(cur);
  let i = stepRect(rects[ci], rects, dx, dy, dx !== 0 && mode === 'edge');
  if (i < 0 && dx !== 0 && mode === 'edge') return pageTurn(dx < 0 ? -1 : 1);
  if (i < 0) i = stepRect(rects[ci], rects, dx, dy);
  if (i >= 0) setFocus(list[i]);
  return true;
}

/** Presses the focused element the way a tap would. A select steps to its next option; the search
 *  box takes the typing focus. */
function press(): boolean {
  if (wakeFocus()) return true;
  const el = current(targets());
  if (!el) { syncFocus(); return true; }
  if (el instanceof HTMLSelectElement) {
    el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  } else if (el instanceof HTMLInputElement) {
    el.focus();
  } else {
    el.click();
  }
  return true;
}

/** Carries out an action. Returns false when it had nothing to do (the key stays the browser's). */
function dispatch(a: InputAction): boolean {
  if (!host) return false;
  unlockAudio();
  switch (a.kind) {
    case 'move': return move(a.dx, a.dy);
    case 'press': return press();
    case 'back': return host.back();
    case 'settings': return host.settings();
    case 'page': return pageTurn(a.dir);
    case 'answer': return host.answer(a.n);
    case 'speak': return host.speak();
    case 'map': return host.map();
  }
  return false;
}

// ── Keyboard ───────────────────────────────────────────────────────────────
const KEY_ACTIONS: Record<string, InputAction> = {
  ArrowLeft: { kind: 'move', dx: -1, dy: 0 },
  ArrowRight: { kind: 'move', dx: 1, dy: 0 },
  ArrowUp: { kind: 'move', dx: 0, dy: -1 },
  ArrowDown: { kind: 'move', dx: 0, dy: 1 },
  ' ': { kind: 'press' },
  Enter: { kind: 'press' },
  Escape: { kind: 'back' },
  PageUp: { kind: 'page', dir: -1 },
  PageDown: { kind: 'page', dir: 1 },
};

/** The action a key stands for, or null. `repeat`: the key is held down (auto-repeat). */
function keyAction(key: string, repeat: boolean): InputAction | null {
  const a = KEY_ACTIONS[key];
  if (a) return repeat && a.kind !== 'move' && a.kind !== 'page' ? null : a;
  if (repeat) return null;
  if (key >= '1' && key <= '4') return { kind: 'answer', n: Number(key) };
  if (key === 'r' || key === 'R') return { kind: 'speak' };
  if (key === 'm' || key === 'M') return { kind: 'map' };
  return null;
}

/** Ctrl held: every button with a key shows it (as gostop shows the number keys on its cards). */
function showKeyHints(on: boolean): void { document.body.classList.toggle('keyhints', on); }

function onKeyDown(e: KeyboardEvent): void {
  if (e.key === 'Control') { showKeyHints(true); return; }
  if (e.ctrlKey || e.altKey || e.metaKey) return;   // leave browser shortcuts alone
  const t = e.target as HTMLElement;
  const typing = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement;
  if (typing || t instanceof HTMLSelectElement) {
    // The search box keeps its keys; Esc / Enter / ↑↓ hand the focus back to the ring.
    if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    t.blur();
    keyMode = true;
    focusKeys[layerKind()] = keyOf(t);
    e.preventDefault();
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') dispatch({ kind: 'move', dx: 0, dy: e.key === 'ArrowUp' ? -1 : 1 });
    else syncFocus();
    return;
  }
  const a = keyAction(e.key, e.repeat);
  if (!a) { if (KEY_ACTIONS[e.key]) e.preventDefault(); return; }
  if (dispatch(a)) e.preventDefault();
}

// ── Gamepad ────────────────────────────────────────────────────────────────
// The browser reports a pad only after one of its buttons is pressed; from then on the pads are
// read once a frame, and only while one is connected.
const PAD_TO_ACTION: Record<PadAction, InputAction> = {
  up: { kind: 'move', dx: 0, dy: -1 },
  down: { kind: 'move', dx: 0, dy: 1 },
  left: { kind: 'move', dx: -1, dy: 0 },
  right: { kind: 'move', dx: 1, dy: 0 },
  press: { kind: 'press' },
  back: { kind: 'back' },
  start: { kind: 'settings' },
  prev: { kind: 'page', dir: -1 },
  next: { kind: 'page', dir: 1 },
  aux: { kind: 'speak' },
};
const padReaders = new Map<number, PadReader>();
let padLoop = 0;

function padSnapshot(pad: Gamepad): PadSnapshot {
  return { buttons: pad.buttons.map((b) => b.pressed), axes: Array.prototype.slice.call(pad.axes) as number[] };
}

function runPad(a: PadAction): void { dispatch(PAD_TO_ACTION[a]); }

function pollPads(now: number): void {
  padLoop = 0;
  if (!padReaders.size || !navigator.getGamepads) return;
  for (const pad of Array.prototype.slice.call(navigator.getGamepads()) as (Gamepad | null)[]) {
    if (!pad || !pad.connected || !isStandardPad(pad.mapping)) continue;
    let r = padReaders.get(pad.index);
    if (!r) { r = new PadReader(); r.prime(padSnapshot(pad), now); padReaders.set(pad.index, r); continue; }
    if (document.hidden) continue;
    for (const a of r.read(padSnapshot(pad), now)) runPad(a);
  }
  padLoop = requestAnimationFrame(pollPads);
}

function bindGamepad(): void {
  window.addEventListener('gamepadconnected', (e) => {
    const pad = (e as GamepadEvent).gamepad;
    if (!isStandardPad(pad.mapping)) { host?.notice(t('padOdd')); return; }
    const r = new PadReader();
    r.prime(padSnapshot(pad), performance.now());
    padReaders.set(pad.index, r);
    host?.notice(t('padOn'));
    keyMode = true;
    syncFocus();
    if (!padLoop) padLoop = requestAnimationFrame(pollPads);
  });
  window.addEventListener('gamepaddisconnected', (e) => {
    if (padReaders.delete((e as GamepadEvent).gamepad.index)) host?.notice(t('padOff'));
  });
  document.addEventListener('visibilitychange', () => padReaders.forEach((r) => r.reset()));
}

// ── Pointer, re-renders, native shell ──────────────────────────────────────
function bindPointer(): void {
  // A tap means the player is using the screen: hide the ring (the focus is remembered).
  document.addEventListener('pointerdown', () => { if (keyMode) { keyMode = false; syncFocus(); } }, true);
}

function bindRerender(): void {
  // Screens rebuild their DOM; put the ring back on the same element (or a sensible new one).
  let queued = false;
  const obs = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!host || layerKind() === 'app') forgetFocus('dialog');   // a dialog that closed starts fresh next time
      syncFocus();
    });
  });
  obs.observe(document.body, { childList: true, subtree: true });
}

function bindNative(): void {
  (window as unknown as { countryPad: (name: string) => boolean }).countryPad = (name: string): boolean => {
    if (!isPadAction(name)) return false;
    runPad(name);
    return true;
  };
}

/** Hooks up every device. */
function initInput(h: InputHost): void {
  host = h;
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', (e) => { if (e.key === 'Control') showKeyHints(false); });
  // Ctrl let go in another window (Ctrl+Tab and the like) never sends its keyup here.
  window.addEventListener('blur', () => showKeyHints(false));
  document.addEventListener('visibilitychange', () => showKeyHints(false));
  bindPointer();
  bindGamepad();
  bindRerender();
  bindNative();
}
