// Sound effects (WebAudio) and haptics. The WAV files come from gamemaker's quiz pack
// (gamemaker/core/packs/quiz.py). The release build inlines them as base64 in window.QUIZ_SOUNDS;
// a dev build without them simply stays silent.

type SoundName = 'click' | 'flip' | 'shuffle' | 'deal' | 'correct' | 'wrong' | 'combo_1' | 'combo_2' | 'combo_3'
  | 'combo_4' | 'combo_5' | 'tick' | 'timeup' | 'start' | 'finish' | 'perfect' | 'record' | 'page';

const sfx = {
  enabled: true,
  vibrate: true,
  ctx: null as AudioContext | null,
  buffers: new Map<string, AudioBuffer>(),
  loading: false,
  lastAt: new Map<string, number>(),
};

function b64ToBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

/** Creates the AudioContext on the first user gesture (browsers block it before that) and decodes all sounds. */
function unlockAudio(): void {
  if (!sfx.ctx) {
    const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
      .AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { sfx.ctx = new AC(); } catch (_) { return; }
  }
  if (sfx.ctx.state === 'suspended') void sfx.ctx.resume();
  if (sfx.loading) return;
  sfx.loading = true;
  const src = (window as unknown as { QUIZ_SOUNDS?: Record<string, string> }).QUIZ_SOUNDS || {};
  for (const name of Object.keys(src)) {
    const ctx = sfx.ctx;
    ctx.decodeAudioData(b64ToBuffer(src[name]), (buf) => { sfx.buffers.set(name, buf); }, () => { /* skip broken */ });
  }
}

function playSound(name: SoundName, volume = 1): void {
  if (!sfx.enabled || !sfx.ctx) return;
  const buf = sfx.buffers.get(name);
  if (!buf) return;
  const now = performance.now();
  if (now - (sfx.lastAt.get(name) || 0) < 50) return;     // same sound twice within 50 ms only once
  sfx.lastAt.set(name, now);
  const node = sfx.ctx.createBufferSource();
  node.buffer = buf;
  const gain = sfx.ctx.createGain();
  gain.gain.value = volume;
  node.connect(gain).connect(sfx.ctx.destination);
  node.start();
}

/** Vibration where supported (Android browsers). iOS Safari has none, so the screen shake carries the feel. */
function buzz(pattern: number | number[]): void {
  if (!sfx.vibrate) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) { /* unsupported */ }
}

/** Restarts a CSS animation class on an element (shake, pop, ...). */
function kick(el: Element | null, cls: string): void {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

function feelWrong(target: Element | null): void {
  playSound('wrong');
  buzz([60, 40, 90]);
  kick(target, 'shake');
  kick(document.getElementById('app'), 'flash-red');
}

function feelRight(combo: number, target: Element | null): void {
  if (combo >= 2) playSound(('combo_' + Math.min(5, combo - 1)) as SoundName);
  else playSound('correct');
  buzz(combo >= 5 ? [20, 30, 20] : 18);
  kick(target, 'pop');
}
