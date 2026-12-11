// Read aloud with the browser's own speech synthesis (Web Speech API). It uses the voices installed on
// the device, so it needs no network; when a language has no voice we say so instead of mumbling.

function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

// The Web Speech API does not tell a voice's gender, so pick by name: known female voices first, known
// male voices last. Names cover the voices of Windows (Microsoft …), Chrome (Google …), macOS/iOS and Android.
const FEMALE_VOICE = /female|woman|여성|女|heami|sunhi|yuna|jimin|seoyeon|zira|aria|jenny|michelle|ana\b|emma|libby|sonia|samantha|karen|moira|tessa|serena|allison|ava|susan|hazel|haruka|ayumi|nanami|kyoko|o-ren|mizuki|xiaoxiao|xiaoyi|huihui|yaoyao|ting-?ting|mei-?jia|sin-?ji|google/i;
const MALE_VOICE = /\bmale\b|남성|男|injoon|hyunsu|david|mark|guy|ryan|george|james|daniel|alex|fred|aaron|arthur|ichiro|keita|otoya|hattori|kangkang|yunxi|yunyang|yunjian|li-?mu/i;

function voiceFor(l: Lang): SpeechSynthesisVoice | null {
  if (!canSpeak()) return null;
  const want = LANG_TAG[l].toLowerCase();
  const base = want.slice(0, 2);
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  for (const v of speechSynthesis.getVoices()) {
    const vl = v.lang.toLowerCase().replace('_', '-');
    if (vl.indexOf(base) !== 0) continue;
    if (offline && !v.localService) continue;            // online voices cannot speak without a network
    const name = v.name;
    const voice = MALE_VOICE.test(name) && !/female/i.test(name) ? 0 : FEMALE_VOICE.test(name) ? 2 : 1;
    // A female voice first, then one that works offline (closed networks), then the exact region.
    const score = voice * 10 + (v.localService ? 4 : 0) + (vl === want ? 2 : 1);
    if (score > bestScore) { best = v; bestScore = score; }
  }
  return best;
}

/** True when the chosen voice is known to be male (no female voice installed): speak a little higher. */
function isMaleVoice(v: SpeechSynthesisVoice | null): boolean {
  return !!v && MALE_VOICE.test(v.name) && !/female/i.test(v.name);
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
  if (isMaleVoice(v)) u.pitch = 1.3;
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
