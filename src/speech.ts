// Read aloud with the browser's own speech synthesis (Web Speech API). It uses the voices installed on
// the device, so it needs no network; when a language has no voice we say so instead of mumbling.

function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function voiceFor(l: Lang): SpeechSynthesisVoice | null {
  if (!canSpeak()) return null;
  const want = LANG_TAG[l].toLowerCase();
  const base = want.slice(0, 2);
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = 0;
  for (const v of speechSynthesis.getVoices()) {
    const vl = v.lang.toLowerCase().replace('_', '-');
    if (vl.indexOf(base) !== 0) continue;
    const score = (v.localService ? 4 : 0) + (vl === want ? 2 : 1);   // offline voices first (closed networks), then the exact region
    if (score > bestScore) { best = v; bestScore = score; }
  }
  return best;
}

/** Speaks text in language l. Returns false when there is no speech or no usable voice for that language;
 *  onFail is called if speaking fails later (e.g. an online-only voice on a closed network). */
function speak(text: string, l: Lang = lang, onFail?: () => void): boolean {
  if (!canSpeak()) return false;
  speechSynthesis.cancel();
  const v = voiceFor(l);
  if (!v && speechSynthesis.getVoices().length) return false;
  // Online voices (Google ones in Chrome) cannot speak without a network: treat them as missing.
  if (v && !v.localService && typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANG_TAG[l];
  if (v) u.voice = v;
  u.rate = 0.95;
  u.onerror = (e) => { if (onFail && e.error !== 'interrupted' && e.error !== 'canceled') onFail(); };
  speechSynthesis.speak(u);
  return true;
}

function stopSpeech(): void { if (canSpeak()) speechSynthesis.cancel(); }

/** Chrome loads its voice list late; ask early so the first tap already finds a voice. */
function warmVoices(): void {
  if (!canSpeak()) return;
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener('voiceschanged', () => { speechSynthesis.getVoices(); });
}
