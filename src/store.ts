// Learning history in IndexedDB. Everything is kept in memory as one Records object and written back
// after each change (small: one entry per country plus the last sessions). Falls back to memory only
// when IndexedDB is unavailable (e.g. some private-browsing modes).

interface CardRecord { right: number; wrong: number; views: number; last: number; }

interface SessionRecord {
  at: number;
  level: Level;
  ask: Field | 'random';
  answer: Field | 'random';
  continent: Continent | 'all';
  score: number;
  right: number;
  total: number;
  maxCombo: number;
  ms: number;
}

interface Records {
  version: 1;
  cards: Record<string, CardRecord>;
  sessions: SessionRecord[];
  /** Answers (game) + views (study) per local day, "YYYY-MM-DD". */
  days: Record<string, number>;
  best: Record<Level, number>;
  bestCombo: number;
}

interface Settings { lang: Lang; sound: boolean; vibrate: boolean; speak: boolean; }

const MAX_SESSIONS = 200;

function emptyRecords(): Records {
  return { version: 1, cards: {}, sessions: [], days: {}, best: { easy: 0, normal: 0, hard: 0 }, bestCombo: 0 };
}

function cardRec(r: Records, id: string): CardRecord {
  return r.cards[id] || (r.cards[id] = { right: 0, wrong: 0, views: 0, last: 0 });
}

function dayKey(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => (n < 10 ? '0' : '') + n;
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function bumpDay(r: Records, now: number): void {
  const k = dayKey(now);
  r.days[k] = (r.days[k] || 0) + 1;
}

function recordAnswer(r: Records, id: string, ok: boolean, now: number): void {
  const c = cardRec(r, id);
  if (ok) c.right++; else c.wrong++;
  c.last = now;
  bumpDay(r, now);
}

function recordView(r: Records, id: string, now: number): void {
  const c = cardRec(r, id);
  c.views++;
  c.last = now;
  bumpDay(r, now);
}

/** Adds a finished game. Returns true when it beat the best score of its level. */
function recordSession(r: Records, s: SessionRecord): boolean {
  r.sessions.push(s);
  if (r.sessions.length > MAX_SESSIONS) r.sessions.splice(0, r.sessions.length - MAX_SESSIONS);
  r.bestCombo = Math.max(r.bestCombo, s.maxCombo);
  const isBest = s.score > (r.best[s.level] || 0);
  if (isBest) r.best[s.level] = s.score;
  return isBest;
}

/** A card is "mastered" after at least 3 right answers and 80% accuracy. */
function isMastered(c: CardRecord | undefined): boolean {
  return !!c && c.right >= 3 && c.right / (c.right + c.wrong) >= 0.8;
}

function migrateRecords(raw: unknown): Records {
  const base = emptyRecords();
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Partial<Records>;
  return {
    version: 1,
    cards: o.cards && typeof o.cards === 'object' ? o.cards : {},
    sessions: Array.isArray(o.sessions) ? o.sessions : [],
    days: o.days && typeof o.days === 'object' ? o.days : {},
    best: { easy: 0, normal: 0, hard: 0, ...(o.best || {}) },
    bestCombo: typeof o.bestCombo === 'number' ? o.bestCombo : 0,
  };
}

// ── IndexedDB ──
const DB_NAME = 'world-flag-cards';
const DB_STORE = 'kv';
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(DB_STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
  return dbPromise;
}

async function dbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch (_) {
      resolve(undefined);
    }
  });
}

async function dbPut(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch (_) {
      resolve();
    }
  });
}

let saveTimer = 0;
/** Debounced save so a burst of answers costs one write. */
function saveRecordsSoon(r: Records): void {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = 0; void dbPut('records', r); }, 300) as unknown as number;
}

function saveRecordsNow(r: Records): Promise<void> {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
  return dbPut('records', r);
}

async function loadRecords(): Promise<Records> { return migrateRecords(await dbGet('records')); }

function defaultSettings(): Settings {
  const nav = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  const n = nav.toLowerCase();
  const l: Lang = n.indexOf('ko') === 0 ? 'ko' : n.indexOf('ja') === 0 ? 'ja' : n.indexOf('zh') === 0 ? 'zh' : 'en';
  return { lang: l, sound: true, vibrate: true, speak: false };
}

async function loadSettings(): Promise<Settings> {
  const s = await dbGet<Partial<Settings>>('settings');
  const r = { ...defaultSettings(), ...(s || {}) };
  if (LANGS.indexOf(r.lang) < 0) r.lang = 'en';
  return r;
}

function saveSettings(s: Settings): void { void dbPut('settings', s); }
