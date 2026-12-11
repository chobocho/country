// Pure logic: deck handling, search, formatting, quiz generation and scoring. No DOM access here,
// so tests/run.cjs can exercise it in plain Node.

type Field = 'flag' | 'name' | 'capital' | 'second';
type Level = 'easy' | 'normal' | 'hard';
type SortKey = Lang | 'pop' | 'gdp';

const FIELDS: Field[] = ['flag', 'name', 'capital', 'second'];
const CONTINENTS: Continent[] = ['asia', 'europe', 'africa', 'americas', 'oceania'];

interface LevelRule { count: number; sameContinent: boolean; seconds: number; }
const LEVELS: Record<Level, LevelRule> = {
  easy: { count: 10, sameContinent: false, seconds: 0 },
  normal: { count: 15, sameContinent: true, seconds: 0 },
  hard: { count: 20, sameContinent: true, seconds: 10 },
};

// ── Random ──
/** Seedable PRNG (mulberry32) so tests are repeatable; the app seeds it from the clock. */
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle into a new array. */
function shuffled<T>(arr: readonly T[], rnd: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

// ── Text helpers ──
function otherText(c: Country, l: Lang): CountryText | null {
  return l === 'ja' || l === 'zh' ? COUNTRY_TEXT[l][c.id] || null : null;
}
function countryName(c: Country, l: Lang): string {
  if (l === 'ko') return c.nameKo;
  const x = otherText(c, l);
  return x ? x.name : c.nameEn;
}
function capitalName(c: Country, l: Lang): string {
  if (l === 'ko') return c.capitalKo;
  const x = otherText(c, l);
  return x ? x.capital : c.capitalEn;
}
function secondName(c: Country, l: Lang): string {
  if (!c.secondEn) return '';
  if (l === 'ko') return c.secondKo;
  const x = otherText(c, l);
  return x ? x.second : c.secondEn;
}
function introLines(c: Country, l: Lang): readonly string[] {
  if (l === 'ko') return c.introKo;
  const x = otherText(c, l);
  return x ? x.intro : c.introEn;
}
function fieldText(c: Country, f: Field, l: Lang): string {
  if (f === 'name') return countryName(c, l);
  if (f === 'capital') return capitalName(c, l);
  if (f === 'second') return secondName(c, l);
  return c.id;
}

/** Lowercase, strip accents and spaces/punctuation so "sao paulo" finds "São Paulo". */
function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s\-'’.,()]/g, '');
}

const searchIndex = new Map<string, string>();
function searchText(c: Country): string {
  let s = searchIndex.get(c.id);
  if (s === undefined) {
    const parts = [c.nameKo, c.nameEn, c.capitalKo, c.capitalEn, c.secondKo, c.secondEn, c.id];
    for (const l of ['ja', 'zh'] as const) { const x = COUNTRY_TEXT[l][c.id]; if (x) parts.push(x.name, x.capital, x.second); }
    s = parts.map(normalize).join('|');
    searchIndex.set(c.id, s);
  }
  return s;
}

function filterCountries(list: readonly Country[], query: string, continent: Continent | 'all'): Country[] {
  const q = normalize(query);
  return list.filter((c) => (continent === 'all' || c.continent === continent) && (!q || searchText(c).indexOf(q) >= 0));
}

function sortCountries(list: readonly Country[], key: SortKey): Country[] {
  const a = list.slice();
  if (key === 'pop') a.sort((x, y) => y.population - x.population);
  else if (key === 'gdp') a.sort((x, y) => y.gdpPerCapita - x.gdpPerCapita);
  else a.sort((x, y) => countryName(x, key).localeCompare(countryName(y, key), LANG_TAG[key]));
  return a;
}

function formatPopulation(n: number, l: Lang): string {
  if (l === 'ko') {
    if (n >= 1e8) {
      const eok = Math.floor(n / 1e8);
      const man = Math.round((n % 1e8) / 1e4);
      return man ? `${eok}억 ${man.toLocaleString('ko-KR')}만 명` : `${eok}억 명`;
    }
    if (n >= 1e4) return `${Math.round(n / 1e4).toLocaleString('ko-KR')}만 명`;
    return `${n.toLocaleString('ko-KR')}명`;
  }
  if (l === 'ja' || l === 'zh') {
    const oku = l === 'ja' ? '億' : '亿';
    if (n >= 1e8) {
      const eok = Math.floor(n / 1e8);
      const man = Math.round((n % 1e8) / 1e4);
      return man ? `${eok}${oku}${man.toLocaleString('en-US')}万人` : `${eok}${oku}人`;
    }
    if (n >= 1e4) return `${Math.round(n / 1e4).toLocaleString('en-US')}万人`;
    return `${n.toLocaleString('en-US')}人`;
  }
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} billion`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1)} million`;
  return n.toLocaleString('en-US');
}

/** Short city population for the card: KO "940만 명", "4.5만 명", "8,000명"; JA/ZH "940万人"; EN "9.4M", "450K", "8,000". */
function formatCityPop(n: number, l: Lang): string {
  if (!n) return '';
  if (l === 'ko') {
    if (n >= 1e5) return `${Math.round(n / 1e4).toLocaleString('ko-KR')}만 명`;
    if (n >= 1e4) return `${(Math.round(n / 1e3) / 10).toString()}만 명`;
    return `${n.toLocaleString('ko-KR')}명`;
  }
  if (l === 'ja' || l === 'zh') {
    if (n >= 1e5) return `${Math.round(n / 1e4).toLocaleString('en-US')}万人`;
    if (n >= 1e4) return `${(Math.round(n / 1e3) / 10).toString()}万人`;
    return `${n.toLocaleString('en-US')}人`;
  }
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}K`;
  return n.toLocaleString('en-US');
}

function formatUsd(n: number): string { return '$' + n.toLocaleString('en-US'); }

// ── Quiz ──
interface Question {
  country: Country;
  ask: Field;
  answer: Field;
  choices: Country[];
}

interface QuizSetup {
  level: Level;
  ask: Field | 'random';
  answer: Field | 'random';
  continent: Continent | 'all';
  weakOnly: boolean;
}

/** Countries that can take part in a question about these two fields. */
function eligible(list: readonly Country[], ask: Field, answer: Field): Country[] {
  return ask === 'second' || answer === 'second' ? list.filter((c) => c.secondEn !== '') : list.slice();
}

function pickPair(setup: QuizSetup, rnd: () => number): [Field, Field] {
  let ask = setup.ask === 'random' ? FIELDS[Math.floor(rnd() * 4)] : setup.ask;
  let answer = setup.answer;
  if (answer === 'random' || answer === ask) {
    const rest = FIELDS.filter((f) => f !== ask);
    answer = rest[Math.floor(rnd() * rest.length)];
  }
  if (ask === answer) ask = FIELDS.filter((f) => f !== answer)[0];
  return [ask, answer];
}

/** Three wrong choices. Same-continent first when asked; their answer text must differ from the right one. */
function pickDistractors(target: Country, pool: readonly Country[], answer: Field, sameContinent: boolean,
  rnd: () => number): Country[] {
  const key = (c: Country) => (answer === 'flag' ? c.id : normalize(fieldText(c, answer, 'en')));
  const used = new Set<string>([key(target)]);
  const others = pool.filter((c) => c.id !== target.id);
  const near = shuffled(others.filter((c) => c.continent === target.continent), rnd);
  const far = shuffled(others.filter((c) => c.continent !== target.continent), rnd);
  const order = sameContinent ? near.concat(far) : far.concat(near);
  const out: Country[] = [];
  for (const c of order) {
    if (out.length === 3) break;
    const k = key(c);
    if (used.has(k)) continue;
    used.add(k);
    out.push(c);
  }
  return out;
}

/** Weakness 0..1 for "focus on weak cards": unseen cards count as half-weak. */
function weakness(rec: CardRecord | undefined): number {
  if (!rec || rec.right + rec.wrong === 0) return 0.5;
  return (rec.wrong + 1) / (rec.right + rec.wrong + 2);
}

function buildQuiz(all: readonly Country[], setup: QuizSetup, cards: Record<string, CardRecord>,
  rnd: () => number): Question[] {
  const rule = LEVELS[setup.level];
  const scope = all.filter((c) => setup.continent === 'all' || c.continent === setup.continent);
  let deck = shuffled(scope, rnd);
  if (setup.weakOnly) {
    deck.sort((a, b) => weakness(cards[b.id]) - weakness(cards[a.id]));
    // The weakest cards make up the game (in random order); the rest only fill in for skipped ones.
    deck = shuffled(deck.slice(0, rule.count), rnd).concat(deck.slice(rule.count));
  }
  const out: Question[] = [];
  for (const c of deck) {
    if (out.length >= rule.count) break;
    let pair = pickPair(setup, rnd);
    // A city-state without a second city cannot be asked about one; pick another pair or skip it.
    for (let tries = 0; tries < 6 && c.secondEn === '' && (pair[0] === 'second' || pair[1] === 'second'); tries++) {
      if (setup.ask !== 'random' && setup.answer !== 'random') break;
      pair = pickPair(setup, rnd);
    }
    const pool = eligible(all, pair[0], pair[1]);
    if (pool.indexOf(c) < 0) continue;
    const wrong = pickDistractors(c, pool, pair[1], rule.sameContinent, rnd);
    if (wrong.length < 3) continue;
    out.push({ country: c, ask: pair[0], answer: pair[1], choices: shuffled([c].concat(wrong), rnd) });
  }
  return out;
}

/** Points for a correct answer: combo multiplies up to x2, hard mode adds 10 per second left. */
function scoreFor(combo: number, secondsLeft: number): number {
  const mult = 1 + Math.min(Math.max(combo - 1, 0), 10) * 0.1;
  return Math.round(100 * mult) + Math.max(0, Math.ceil(secondsLeft)) * 10;
}
