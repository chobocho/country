// Screens: home, study, game setup, play, result, stats, help, settings. Plain DOM; each screen
// renders into #view from an HTML string and wires its events by delegation on data-act attributes.

type ViewName = 'home' | 'study' | 'setup' | 'play' | 'result' | 'stats' | 'help';

interface PlayState {
  setup: QuizSetup;
  questions: Question[];
  index: number;
  score: number;
  combo: number;
  maxCombo: number;
  right: number;
  missed: Country[];
  locked: boolean;
  startedAt: number;
  deadline: number;
  timer: number;
  lastTick: number;
}

interface ResultState { session: SessionRecord; missed: Country[]; isBest: boolean; }

const app = {
  records: emptyRecords(),
  settings: defaultSettings() as Settings,
  screen: 'home' as ViewName,
  rnd: makeRng(Date.now() >>> 0),
  study: { query: '', sort: 'ko' as SortKey, continent: 'all' as Continent | 'all', hide: false, order: null as Country[] | null,
    page: 0, perPage: 12 },
  list: [] as Country[],
  detail: -1,
  revealed: false,
  mapView: false,   // the card shows the map instead of the flag (kept while turning cards)
  setup: { level: 'easy', ask: 'flag', answer: 'name', continent: 'all', weakOnly: false } as QuizSetup,
  play: null as PlayState | null,
  result: null as ResultState | null,
  helpPage: -1,
  statsPage: 0,
};

const byId = new Map<string, Country>();

// ── Small helpers ──
function esc(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[ch]);
}

function $(sel: string): HTMLElement | null { return document.querySelector(sel); }

function flagSvg(id: string, cls = 'flag'): string {
  const f = FLAGS[id];
  if (!f) return `<div class="${cls} flag-missing">${esc(id.toUpperCase())}</div>`;
  if (f.img) return `<img class="${cls}" src="${f.img}" alt="" draggable="false">`;
  return `<svg class="${cls}" viewBox="0 0 ${f.w} ${f.h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${f.body}</svg>`;
}

function fieldLabel(f: Field): string {
  return f === 'flag' ? t('flag') : f === 'name' ? t('country') : f === 'capital' ? t('capital') : t('second');
}

/** Hand-drawn UI icons (stroke paths on a 24 grid). */
const ICONS: Record<string, string> = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  gear: '<circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.8"/><path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4M4.8 4.8l2.8 2.8M16.4 16.4l2.8 2.8M4.8 19.2l2.8-2.8M16.4 7.6l2.8-2.8"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.2a2.8 2.8 0 1 1 3.7 2.7c-.7.3-1 .9-1 1.6v.8"/><path d="M12 17.2v.3"/>',
  shuffle: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.5a7.5 7.5 0 0 1 0 11"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.6 5.2 3.6 8.5s-1 6.1-3.6 8.5c-2.6-2.4-3.6-5.2-3.6-8.5S9.4 5.9 12 3.5z"/>',
  flag: '<path d="M5 21V4M5 4.5c4-2 7 2 11 0v8c-4 2-7-2-11 0"/>',
  book: '<path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z"/><path d="M12 6v13.5"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
};

function icon(name: string): string {
  return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

function continentName(c: Continent | 'all'): string { return t(c === 'all' ? 'all' : c); }

// ── Frame ──
function setHeader(title: string, showBack: boolean): void {
  const h = $('#hdr')!;
  h.innerHTML = `
    <button class="ibtn ${showBack ? '' : 'invisible'}" data-act="back" data-key="Esc" aria-label="${esc(t('back'))}">${icon('back')}</button>
    <h1>${esc(title)}</h1>
    <div class="hdr-r">
      <button class="ibtn" data-act="help" aria-label="${esc(t('help'))}">${icon('help')}</button>
      <button class="ibtn" data-act="settings" aria-label="${esc(t('settings'))}">${icon('gear')}</button>
    </div>`;
}

function go(screen: ViewName): void {
  stopTimer();
  app.screen = screen;
  closeModal();
  render();
  const v = $('#view');
  if (v) v.scrollTop = 0;
  window.scrollTo(0, 0);
}

function render(): void {
  const v = $('#view')!;
  v.className = 'view view-' + app.screen;
  let html = '';
  switch (app.screen) {
    case 'home': setHeader(t('appTitle'), false); html = homeHtml(); break;
    case 'study': setHeader(t('study'), true); html = studyHtml(); break;
    case 'setup': setHeader(t('gameSetup'), true); html = setupHtml(); break;
    case 'play': setHeader(t('game'), true); html = playHtml(); break;
    case 'result': setHeader(t('result'), true); html = resultHtml(); break;
    case 'stats': setHeader(t('stats'), true); html = statsHtml(); break;
    case 'help': setHeader(t('help'), true); html = helpHtml(); break;
  }
  v.innerHTML = `<div class="screen screen-${app.screen}">${html}</div>`;
  if (app.screen === 'study') renderStudyList();
  fitView();
}

// ── No scrolling anywhere: like a card table, every screen fits the window ──
// Screens are laid out to fill the view (flex); if one still comes out taller or wider than the
// window (a small phone in landscape, say), the whole screen is scaled down by one factor to fit.
function fitInside(box: HTMLElement, inner: HTMLElement, origin: string): void {
  inner.style.transform = '';
  const cs = getComputedStyle(box);
  const availH = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const availW = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const s = Math.min(1, availH / Math.max(1, inner.scrollHeight), availW / Math.max(1, inner.scrollWidth));
  if (s < 0.995) {
    inner.style.transformOrigin = origin;
    inner.style.transform = `scale(${s})`;
  }
}

/** Scales a full-size screen down until its content fits. The screen is made wider and taller by
 *  1/s before scaling, so it still fills the window edge to edge and its content reflows into the
 *  extra width (chips wrap onto fewer lines) instead of leaving empty margins. */
function fitScreen(inner: HTMLElement): void {
  const apply = (s: number): boolean => {
    inner.style.transformOrigin = 'top left';
    inner.style.width = s < 1 ? `${100 / s}%` : '';
    inner.style.height = s < 1 ? `${100 / s}%` : '';
    inner.style.transform = s < 1 ? `scale(${s})` : '';
    if (inner.scrollHeight > inner.clientHeight + 1 || inner.scrollWidth > inner.clientWidth + 1) return false;
    // The screen keeps a bottom padding as room for the 3-D edge (box-shadow) of its lowest buttons.
    // Content that spills into that padding does not count as overflow, so check the children directly.
    const top = inner.getBoundingClientRect().top;
    const limit = inner.clientHeight - parseFloat(getComputedStyle(inner).paddingBottom) + 1;
    for (const ch of Array.prototype.slice.call(inner.children) as HTMLElement[]) {
      if ((ch.getBoundingClientRect().bottom - top) / s > limit) return false;
    }
    return true;
  };
  if (apply(1)) return;
  // The content reflows at each width, so search for the largest scale that fits.
  let lo = 0.3, hi = 1;
  for (let k = 0; k < 8; k++) {
    const mid = (lo + hi) / 2;
    if (apply(mid)) lo = mid; else hi = mid;
  }
  apply(lo);
}

function fitView(): void {
  const v = $('#view');
  const inner = v && (v.firstElementChild as HTMLElement | null);
  if (v && inner) fitScreen(inner);
}

function fitModal(): void {
  const m = $('#modal');
  const box = m && (m.firstElementChild as HTMLElement | null);
  if (m && box) fitInside(m, box, 'center center');
}

// ── Home ──
function homeHtml(): string {
  // The start screen's fan of flags always has the Korean flag in the middle; the other six change.
  const others = shuffled(COUNTRIES.filter((c) => c.id !== 'kr'), app.rnd).slice(0, 6);
  const sample = others.slice(0, 3).concat(COUNTRIES.filter((c) => c.id === 'kr'), others.slice(3));
  const total = COUNTRIES.length;
  const mastered = COUNTRIES.filter((c) => isMastered(app.records.cards[c.id])).length;
  return `
    <div class="home">
      <div class="fan">${sample.map((c, i) => `<div class="fan-card" style="--i:${i - 3}">${flagSvg(c.id)}</div>`).join('')}</div>
      <p class="sub">${esc(t('appSub'))}</p>
      <p class="progress-line">${esc(t('mastered'))} <b>${mastered}</b> / ${total}</p>
      <div class="menu">
        <button class="menu-btn" data-act="go" data-to="study">${icon('book')}<span><b>${esc(t('study'))}</b><small>${esc(t('studyDesc'))}</small></span></button>
        <button class="menu-btn primary" data-act="go" data-to="setup">${icon('play')}<span><b>${esc(t('game'))}</b><small>${esc(t('gameDesc'))}</small></span></button>
        <button class="menu-btn" data-act="go" data-to="stats">${icon('chart')}<span><b>${esc(t('stats'))}</b><small>${esc(t('statsDesc'))}</small></span></button>
      </div>
      <div class="lang-switch">
        ${LANGS.map((l) => `<button class="chip ${lang === l ? 'on' : ''}" data-act="lang" data-v="${l}">${LANG_LABEL[l]}</button>`).join('')}
      </div>
    </div>`;
}

// ── Study ──
function chips(act: string, values: string[], current: string, label: (v: string) => string): string {
  return values.map((v) => `<button class="chip ${v === current ? 'on' : ''}" data-act="${act}" data-v="${v}">${esc(label(v))}</button>`).join('');
}

function studyHtml(): string {
  const s = app.study;
  const sorts: SortKey[] = lang === 'en' ? ['en', 'ko', 'pop', 'gdp'] : [lang, 'en', 'pop', 'gdp'];
  if (sorts.indexOf(s.sort) < 0) s.sort = sorts[0];
  const sortLabel = (k: string) => t(k === lang ? 'sortName' : k === 'ko' ? 'sortKo' : k === 'en' ? 'sortEn' : k === 'pop' ? 'sortPop' : 'sortGdp');
  const opt = (v: string, cur: string, label: string) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;
  return `
    <div class="toolbar panel">
      <label class="searchbox">${icon('search')}<input id="q" type="search" autocomplete="off" placeholder="${esc(t('search'))}" value="${esc(s.query)}"></label>
      <div class="tools">
        <select id="cont" aria-label="${esc(t('region'))}">${['all'].concat(CONTINENTS).map((v) => opt(v, s.continent, continentName(v as Continent | 'all'))).join('')}</select>
        <select id="sort" aria-label="sort">${sorts.map((v) => opt(v, s.order ? '' : s.sort, sortLabel(v))).join('')}${s.order ? opt('', '', t('shuffle')) : ''}</select>
        <button class="chip ${s.order ? 'on' : ''}" data-act="shuffle" aria-label="${esc(t('shuffle'))}">${icon('shuffle')}<span class="lbl">${esc(t('shuffle'))}</span></button>
        <button class="chip ${s.hide ? 'on' : ''}" data-act="hide" aria-label="${esc(t('hideNames'))}">${icon('eye')}<span class="lbl">${esc(t('hideNames'))}</span></button>
      </div>
    </div>
    <div class="deck" id="deck"><div class="grid" id="grid"></div></div>
    <div class="pager">
      <button class="ibtn" data-act="spage" data-d="-1" data-key="PgUp" aria-label="${esc(t('prev'))}">${icon('left')}</button>
      <span id="count"></span>
      <button class="ibtn" data-act="spage" data-d="1" data-key="PgDn" aria-label="${esc(t('next'))}">${icon('right')}</button>
    </div>`;
}

function currentStudyList(): Country[] {
  const s = app.study;
  const base = s.order || sortCountries(COUNTRIES, s.sort);
  return filterCountries(base, s.query, s.continent);
}

/** Lays out one page of cards that exactly fills the deck area (no scrolling): as many columns as fit
 *  at ~100px, then as many rows as fit at the card's natural height. */
function renderStudyList(): void {
  app.list = currentStudyList();
  const deck = $('#deck');
  const grid = $('#grid');
  const count = $('#count');
  if (!deck || !grid || !count) return;
  const W = deck.clientWidth, H = deck.clientHeight, gap = 8;
  const cols = Math.max(2, Math.min(8, Math.floor((W + gap) / (100 + gap))));
  const cellW = (W - gap * (cols - 1)) / cols;
  const cellH = cellW * 0.62 + (app.study.hide ? 26 : 44);
  const rows = Math.max(1, Math.floor((H + gap) / (cellH + gap)));
  const per = cols * rows;
  app.study.perPage = per;
  const pages = Math.max(1, Math.ceil(app.list.length / per));
  app.study.page = Math.max(0, Math.min(pages - 1, app.study.page));
  grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  grid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
  count.textContent = `${app.study.page + 1} / ${pages} · ${t('cardsCount', { n: app.list.length })}`;
  if (!app.list.length) { grid.innerHTML = `<p class="empty">${esc(t('noResult'))}</p>`; return; }
  const hide = app.study.hide;
  const start = app.study.page * per;
  grid.innerHTML = app.list.slice(start, start + per).map((c, k) => {
    const i = start + k;
    const m = isMastered(app.records.cards[c.id]);
    return `<button class="card mini ${m ? 'mastered' : ''}" data-act="open" data-i="${i}" style="--d:${k}">
      ${flagSvg(c.id)}
      <span class="nm">${hide ? '?' : esc(countryName(c, lang))}</span>
      ${hide ? '' : `<span class="cap">${esc(capitalName(c, lang))}</span>`}
    </button>`;
  }).join('');
}

function turnStudyPage(d: number): void {
  const pages = Math.max(1, Math.ceil(app.list.length / app.study.perPage));
  const next = Math.max(0, Math.min(pages - 1, app.study.page + d));
  if (next === app.study.page) { kick($('#grid'), 'shake'); return; }
  app.study.page = next;
  playSound('page');
  renderStudyList();
  kick($('#grid'), d > 0 ? 'slide-l' : 'slide-r');
}

/** Small city-population note after a city name on the card. */
function cityPop(n: number): string {
  return n ? ` <span class="cpop">· ${esc(formatCityPop(n, lang))}</span>` : '';
}

function detailHtml(c: Country): string {
  const other: Lang = lang === 'en' ? 'ko' : 'en';
  const hidden = app.study.hide && !app.revealed;
  const sec = secondName(c, lang) || t('none');
  const rec = app.records.cards[c.id];
  const recLine = `<div class="rec">${rec && rec.right + rec.wrong ? `✓ ${rec.right} · ✗ ${rec.wrong} · ` : ''}${esc(t('estimate'))}</div>`;
  return `
    <div class="card big" id="bigcard">
      <button class="map-btn ${app.mapView ? 'on' : ''} ${hidden ? 'solo' : ''}" data-act="map" data-key="M" aria-label="${esc(t(app.mapView ? 'showFlag' : 'showMap'))}" title="${esc(t(app.mapView ? 'showFlag' : 'showMap'))}">${icon(app.mapView ? 'flag' : 'globe')}</button>
      ${hidden ? '' : `<button class="speak-btn" data-act="speak" data-key="R" aria-label="${esc(t('readAloud'))}">${icon('speaker')}</button>`}
      <div class="big-flag">${app.mapView ? mapSvg(c.id) : flagSvg(c.id)}</div>
      <div class="big-body ${hidden ? 'covered' : ''}" ${hidden ? 'data-act="reveal"' : ''}>
        ${hidden ? `<div class="cover">${esc(t('tapToReveal'))}</div>` : ''}
        <h2 class="line">${esc(countryName(c, lang))} <small>${esc(countryName(c, other))}</small></h2>
        <dl class="facts">
          <dt>${esc(t('capital'))}</dt><dd class="line">${esc(capitalName(c, lang))} <small>${esc(capitalName(c, other))}</small>${cityPop(c.capitalPop)}</dd>
          <dt>${esc(t('second'))}</dt><dd class="line">${esc(sec)} ${c.secondEn ? `<small>${esc(secondName(c, other))}</small>${cityPop(c.secondPop)}` : ''}</dd>
          <dt>${esc(GOV_ROW[lang])}</dt><dd class="line">${esc(govText(c, lang))}</dd>
          <dt>${esc(t('population'))}</dt><dd class="line">${esc(formatPopulation(c.population, lang))}</dd>
          <dt>${esc(t('gdp'))}</dt><dd class="line">${esc(formatUsd(c.gdpPerCapita))}</dd>
        </dl>
        <ul class="intro">${introLines(c, lang).map((s) => `<li class="line">${esc(s)}</li>`).join('')}</ul>
        <div class="tagline"><span class="tag tag-${c.continent}">${esc(continentName(c.continent))}</span>${recLine}</div>
      </div>
    </div>
    <div class="detail-nav">
      <button class="btn" data-act="dprev" data-key="←">${icon('left')} ${esc(t('prev'))}</button>
      <span class="pos">${app.detail + 1} / ${app.list.length}</span>
      <button class="btn" data-act="dnext" data-key="→">${esc(t('next'))} ${icon('right')}</button>
    </div>`;
}

/** What the read-aloud button says for a card. */
function cardSpeech(c: Country): string {
  const sec = secondName(c, lang);
  const stop = lang === 'ja' || lang === 'zh' ? '。' : '. ';
  return [countryName(c, lang), `${t('capital')}: ${capitalName(c, lang)}`, sec ? `${t('second')}: ${sec}` : '']
    .filter(Boolean).join(stop) + stop + introLines(c, lang).join(' ');
}

function sayOrWarn(text: string): void {
  const warn = () => toast(t('noVoice'));
  if (!speak(text, lang, warn)) warn();
}

function openDetail(i: number, dir = 0): void {
  if (!app.list.length) return;
  app.detail = (i + app.list.length) % app.list.length;
  app.revealed = false;
  const c = app.list[app.detail];
  recordView(app.records, c.id, Date.now());
  saveRecordsSoon(app.records);
  showModal(detailHtml(c), 'detail');
  if (app.settings.speak && !(app.study.hide && !app.revealed)) speak(cardSpeech(c)); else stopSpeech();
  if (dir) kick($('#bigcard'), dir > 0 ? 'slide-l' : 'slide-r');
}

function closeDetail(): void {
  // Back on the deck, show the page that holds the last card looked at.
  if (app.screen === 'study' && app.detail >= 0) {
    app.study.page = Math.floor(app.detail / Math.max(1, app.study.perPage));
    closeModal();
    forgetFocus('app');   // the keyboard focus goes to the card just looked at
    renderStudyList();
  } else closeModal();
}

// ── Game setup ──
function setupHtml(): string {
  const s = app.setup;
  const f = ['flag', 'name', 'capital', 'second', 'random'];
  const lab = (v: string) => (v === 'random' ? t('random') : fieldLabel(v as Field));
  const lv = (l: Level) => `<button class="level ${s.level === l ? 'on' : ''}" data-act="level" data-v="${l}">
      <b>${esc(t(l))}</b><small>${t((l + 'Desc') as StrKey, { s: LEVELS.hard.seconds }).split(' · ').map((p) => `<span class="seg">${esc(p)}</span>`).join('')}</small>
      ${app.records.best[l] ? `<em>${esc(t('bestScore'))} ${app.records.best[l]}</em>` : ''}</button>`;
  const same = s.ask !== 'random' && s.ask === s.answer;
  return `
    <div class="setup">
      <section class="panel"><h3>${esc(t('ask'))}</h3><div class="chips">${chips('ask', f, s.ask, lab)}</div>
        <h3>${esc(t('answer'))}</h3><div class="chips">${chips('answer', f, s.answer, lab)}</div>
        ${same ? `<p class="warn">${esc(t('sameField'))}</p>` : ''}</section>
      <section class="panel"><h3>${esc(t('level'))}</h3><div class="levels">${lv('easy')}${lv('normal')}${lv('hard')}</div></section>
      <section class="panel"><h3>${esc(t('region'))}</h3><div class="chips">${chips('scont', ['all'].concat(CONTINENTS), s.continent, (v) => continentName(v as Continent | 'all'))}</div>
        <label class="toggle"><input type="checkbox" data-act="weak" ${s.weakOnly ? 'checked' : ''}> ${esc(t('weakOnly'))}</label></section>
      <button class="btn primary big-btn" data-act="start" ${same ? 'disabled' : ''}>${icon('play')} ${esc(t('start'))}</button>
    </div>`;
}

// ── Play ──
function startGame(): void {
  const qs = buildQuiz(COUNTRIES, app.setup, app.records.cards, app.rnd);
  if (qs.length < 1) { toast(t('notEnough')); return; }
  app.play = {
    setup: { ...app.setup }, questions: qs, index: 0, score: 0, combo: 0, maxCombo: 0, right: 0, missed: [],
    locked: false, startedAt: Date.now(), deadline: 0, timer: 0, lastTick: 0,
  };
  playSound('shuffle');
  go('play');
  setTimeout(() => playSound('start'), 350);
  beginQuestion();
}

function promptHtml(q: Question): string {
  const c = q.country;
  if (q.ask === 'flag') return `<div class="q-flag">${flagSvg(c.id)}</div>`;
  return `<div class="q-text"><small>${esc(fieldLabel(q.ask))}</small><b>${esc(fieldText(c, q.ask, lang))}</b></div>`;
}

function qcardInner(q: Question): string {
  return `${q.ask !== 'flag' ? `<button class="speak-btn" data-act="sayq" data-key="R" aria-label="${esc(t('readAloud'))}">${icon('speaker')}</button>` : ''}${promptHtml(q)}<div class="ask-chip">${esc(fieldLabel(q.answer))} ?</div>`;
}

/** Next question: only the question card, the choices and the counter change; the rest stays put. */
function updatePlay(): void {
  const p = app.play;
  const qc = $('#qcard'), cb = $('#choicebox'), fb = $('#fb'), qno = $('.qno');
  if (!p || !qc || !cb) { render(); return; }
  const q = p.questions[p.index];
  qc.innerHTML = qcardInner(q);
  cb.innerHTML = choiceHtml(q);
  if (fb) fb.innerHTML = '';
  if (qno) qno.textContent = t('question', { i: p.index + 1, n: p.questions.length });
  // Measure first, then slide: a card in mid-slide sticks out sideways and would make the fit shrink the screen.
  fitView();
  kick(qc, 'slide-l');
}

function choiceHtml(q: Question): string {
  const flags = q.answer === 'flag';
  return `<div class="choices ${flags ? 'flags' : ''}">${q.choices.map((c, i) =>
    `<button class="choice card" data-act="choose" data-i="${i}" data-key="${i + 1}" style="--d:${i}">
      ${flags ? flagSvg(c.id) : `<span>${esc(fieldText(c, q.answer, lang))}</span>`}
    </button>`).join('')}</div>`;
}

function playHtml(): string {
  const p = app.play;
  if (!p) return '';
  const q = p.questions[p.index];
  const timed = LEVELS[p.setup.level].seconds > 0;
  return `
    <div class="hud">
      <span class="qno">${esc(t('question', { i: p.index + 1, n: p.questions.length }))}</span>
      <span class="combo ${p.combo >= 2 ? 'hot' : ''}" id="combo">${p.combo >= 2 ? `${esc(t('combo'))} ×${p.combo}` : ''}</span>
      <span class="score">${esc(t('score'))} <b id="score">${p.score}</b></span>
    </div>
    ${timed ? '<div class="timebar"><i id="time"></i></div>' : ''}
    <div class="qcard card" id="qcard">${qcardInner(q)}</div>
    <div id="choicebox">${choiceHtml(q)}</div>
    <div class="feedback" id="fb"></div>
    <button class="btn ghost quit" data-act="quit">${esc(t('quit'))}</button>`;
}

function beginQuestion(): void {
  const p = app.play;
  if (!p) return;
  p.locked = false;
  playSound('deal');
  const secs = LEVELS[p.setup.level].seconds;
  if (secs > 0) {
    p.deadline = performance.now() + secs * 1000;
    p.lastTick = 0;
    tickTimer();
  }
}

function stopTimer(): void {
  const p = app.play;
  if (p && p.timer) { cancelAnimationFrame(p.timer); p.timer = 0; }
}

function tickTimer(): void {
  const p = app.play;
  if (!p || p.locked || app.screen !== 'play') return;
  const secs = LEVELS[p.setup.level].seconds;
  const left = (p.deadline - performance.now()) / 1000;
  const bar = $('#time');
  if (bar) {
    bar.style.width = Math.max(0, (left / secs) * 100) + '%';
    bar.className = left < 3 ? 'low' : '';
  }
  if (left <= 3 && left > 0) {
    const whole = Math.ceil(left);
    if (whole !== p.lastTick) { p.lastTick = whole; playSound('tick'); }
  }
  if (left <= 0) { answer(-1); return; }
  p.timer = requestAnimationFrame(tickTimer);
}

function answer(i: number): void {
  const p = app.play;
  if (!p || p.locked) return;
  p.locked = true;
  stopTimer();
  const q = p.questions[p.index];
  const ok = i >= 0 && q.choices[i] === q.country;
  const now = Date.now();
  const buttons = Array.prototype.slice.call(document.querySelectorAll('.choice')) as HTMLButtonElement[];
  const rightIdx = q.choices.indexOf(q.country);
  buttons.forEach((b, k) => {
    b.disabled = true;
    if (k === rightIdx) b.classList.add('right');
    else if (k === i) b.classList.add('wrong');
    else b.classList.add('dim');
  });
  recordAnswer(app.records, q.country.id, ok, now);
  saveRecordsSoon(app.records);
  const fb = $('#fb');
  const c = q.country;
  const info = `${flagSvg(c.id, 'flag tiny')} <b>${esc(countryName(c, lang))}</b> · ${esc(capitalName(c, lang))}${c.secondEn ? ' · ' + esc(secondName(c, lang)) : ''}`;
  if (ok) {
    p.combo++;
    p.maxCombo = Math.max(p.maxCombo, p.combo);
    p.right++;
    const secsLeft = LEVELS[p.setup.level].seconds ? (p.deadline - performance.now()) / 1000 : 0;
    const gain = scoreFor(p.combo, secsLeft);
    p.score += gain;
    feelRight(p.combo, buttons[rightIdx]);
    const sc = $('#score');
    if (sc) { sc.textContent = String(p.score); kick(sc, 'pop'); }
    const cb = $('#combo');
    if (cb) {
      cb.textContent = p.combo >= 2 ? `${t('combo')} ×${p.combo}` : '';
      cb.className = 'combo' + (p.combo >= 2 ? ' hot' : '');
      if (p.combo >= 2) kick(cb, 'pop');
    }
    if (fb) fb.innerHTML = `<div class="ok">${esc(t('correct'))} <span class="plus">+${gain}</span></div><div class="info">${info}</div>`;
  } else {
    p.combo = 0;
    p.missed.push(c);
    if (i < 0) playSound('timeup');
    feelWrong(i >= 0 ? buttons[i] : $('#qcard'));
    const cb = $('#combo');
    if (cb) { cb.textContent = ''; cb.className = 'combo'; }
    if (fb) fb.innerHTML = `<div class="bad">${esc(i < 0 ? t('timeUp') : t('wrong'))}</div><div class="info">${info}</div>`;
  }
  setTimeout(nextQuestion, ok ? 900 : 1800);
}

function nextQuestion(): void {
  const p = app.play;
  if (!p || app.screen !== 'play') return;
  p.index++;
  if (p.index >= p.questions.length) { finishGame(); return; }
  updatePlay();
  beginQuestion();
}

function finishGame(): void {
  const p = app.play;
  if (!p) return;
  const session: SessionRecord = {
    at: Date.now(), level: p.setup.level, ask: p.setup.ask, answer: p.setup.answer, continent: p.setup.continent,
    score: p.score, right: p.right, total: p.questions.length, maxCombo: p.maxCombo, ms: Date.now() - p.startedAt,
  };
  const isBest = recordSession(app.records, session);
  void saveRecordsNow(app.records);
  app.result = { session, missed: p.missed, isBest };
  app.play = null;
  go('result');
  const acc = session.right / session.total;
  playSound(acc >= 0.9 ? 'perfect' : 'finish');
  if (isBest) setTimeout(() => { playSound('record'); buzz([30, 40, 30, 40, 60]); }, 900);
}

// ── Result ──
function resultHtml(): string {
  const r = app.result;
  if (!r) return '';
  const s = r.session;
  const acc = Math.round((s.right / s.total) * 100);
  return `
    <div class="result">
      <div class="panel result-box deal">
        ${r.isBest ? `<div class="ribbon">${esc(t('newRecord'))}</div>` : ''}
        ${acc === 100 ? `<div class="perfect">${esc(t('perfect'))}</div>` : ''}
        <div class="big-score">${s.score}</div>
        <div class="tiles">
          <div class="tile"><small>${esc(t('accuracy'))}</small><b>${acc}%</b><span>${s.right}/${s.total}</span></div>
          <div class="tile"><small>${esc(t('maxCombo'))}</small><b>${s.maxCombo}</b></div>
          <div class="tile"><small>${esc(t('level'))}</small><b>${esc(t(s.level))}</b></div>
        </div>
      </div>
      ${r.missed.length ? `<section class="panel"><h3>${esc(t('review'))}${r.missed.length > 8 ? ` <small>(8 / ${r.missed.length})</small>` : ''}</h3><div class="grid small">${r.missed.slice(0, 8).map((c) =>
        `<div class="card mini">${flagSvg(c.id)}<span class="nm">${esc(countryName(c, lang))}</span><span class="cap">${esc(capitalName(c, lang))}</span></div>`).join('')}</div></section>` : ''}
      <div class="row">
        <button class="btn primary" data-act="again">${esc(t('again'))}</button>
        <button class="btn" data-act="go" data-to="home">${esc(t('home'))}</button>
      </div>
    </div>`;
}

// ── Stats ──
/** All three stats pages sit stacked in one grid cell, so the box keeps the size of the largest page:
 *  switching only changes which page is visible. Nothing is redrawn and nothing moves. */
function showStatsPage(i: number): void {
  app.statsPage = Math.max(0, Math.min(2, i));
  const root = $('.stats');
  if (!root) { render(); return; }
  root.querySelectorAll('.stats-page').forEach((el, k) => el.classList.toggle('on', k === app.statsPage));
  root.querySelectorAll('.tabs .chip').forEach((el, k) => el.classList.toggle('on', k === app.statsPage));
  root.querySelectorAll('.dots i').forEach((el, k) => el.classList.toggle('on', k === app.statsPage));
}

function statsHtml(): string {
  const r = app.records;
  let right = 0, wrong = 0, views = 0;
  const cont: Record<string, { r: number; w: number }> = {};
  for (const c of COUNTRIES) {
    const k = r.cards[c.id];
    if (!k) continue;
    right += k.right; wrong += k.wrong; views += k.views;
    const e = cont[c.continent] || (cont[c.continent] = { r: 0, w: 0 });
    e.r += k.right; e.w += k.wrong;
  }
  const answered = right + wrong;
  const acc = answered ? Math.round((right / answered) * 100) + '%' : '-';
  const mastered = COUNTRIES.filter((c) => isMastered(r.cards[c.id])).length;
  // last 14 days
  const days: { k: string; n: number; label: string }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = Date.now() - i * 86400000;
    const k = dayKey(d);
    days.push({ k, n: r.days[k] || 0, label: String(new Date(d).getDate()) });
  }
  const maxDay = Math.max(1, ...days.map((d) => d.n));
  const weak = COUNTRIES.filter((c) => r.cards[c.id] && r.cards[c.id].wrong > 0)
    .sort((a, b) => weakness(r.cards[b.id]) - weakness(r.cards[a.id]) || r.cards[b.id].wrong - r.cards[a.id].wrong)
    .slice(0, 10);
  const recent = r.sessions.slice(-10).reverse();
  const fmtDate = (ms: number) => new Date(ms).toLocaleString(LANG_TAG[lang], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const pair = (s: SessionRecord) => `${s.ask === 'random' ? t('random') : fieldLabel(s.ask)} → ${s.answer === 'random' ? t('random') : fieldLabel(s.answer)}`;
  const pages = [t('statsSummary'), t('statsTrends'), t('statsWeak')];
  const pg = Math.max(0, Math.min(2, app.statsPage));
  const bodies: string[] = [];
  {
    bodies[0] = `
      <div class="tiles">
        <div class="tile"><small>${esc(t('plays'))}</small><b>${r.sessions.length}</b></div>
        <div class="tile"><small>${esc(t('answered'))}</small><b>${answered}</b></div>
        <div class="tile"><small>${esc(t('accuracy'))}</small><b>${acc}</b></div>
        <div class="tile"><small>${esc(t('viewed'))}</small><b>${views}</b></div>
        <div class="tile"><small>${esc(t('mastered'))}</small><b>${mastered}</b><span>/ ${COUNTRIES.length}</span></div>
        <div class="tile"><small>${esc(t('maxCombo'))}</small><b>${r.bestCombo}</b></div>
      </div>
      <section class="panel"><h3>${esc(t('bestScore'))}</h3>
        <div class="tiles three">${(['easy', 'normal', 'hard'] as Level[]).map((l) => `<div class="tile"><small>${esc(t(l))}</small><b>${r.best[l] || '-'}</b></div>`).join('')}</div>
      </section>
      <button class="btn danger" data-act="reset">${esc(t('resetStats'))}</button>`;
  }
  {
    bodies[1] = `
      <section class="panel"><h3>${esc(t('last14'))}</h3>
        <div class="days">${days.map((d) => `<div class="day"><i style="height:${Math.round((d.n / maxDay) * 100)}%" title="${d.k}: ${d.n}"></i><span>${d.label}</span></div>`).join('')}</div>
      </section>
      <section class="panel"><h3>${esc(t('byContinent'))}</h3>
        ${CONTINENTS.map((k) => {
          const e = cont[k];
          const n = e ? e.r + e.w : 0;
          const pct = n ? Math.round((e.r / n) * 100) : 0;
          return `<div class="bar"><span>${esc(continentName(k))}</span><div class="track"><i style="width:${pct}%"></i></div><b>${n ? pct + '%' : '-'}</b></div>`;
        }).join('')}
      </section>`;
  }
  {
    bodies[2] = `
      <section class="panel"><h3>${esc(t('weakest'))}</h3>
        ${weak.length ? `<div class="weak">${weak.slice(0, 8).map((c) => {
          const k = r.cards[c.id];
          return `<div class="weak-row">${flagSvg(c.id, 'flag tiny')}<span>${esc(countryName(c, lang))}</span><small>✓${k.right} ✗${k.wrong}</small></div>`;
        }).join('')}</div>` : `<p class="empty">${esc(t('noData'))}</p>`}
      </section>
      <section class="panel"><h3>${esc(t('recent'))}</h3>
        ${recent.length ? `<table class="recent"><tbody>${recent.slice(0, 5).map((s) => `<tr><td>${esc(fmtDate(s.at))}</td><td>${esc(t(s.level))}</td><td>${esc(pair(s))}</td><td>${s.right}/${s.total}</td><td><b>${s.score}</b></td></tr>`).join('')}</tbody></table>`
          : `<p class="empty">${esc(t('noData'))}</p>`}
      </section>`;
  }
  return `
    <div class="stats">
      <div class="tabs">${pages.map((name, i) => `<button class="chip ${i === pg ? 'on' : ''}" data-act="stpage" data-i="${i}">${esc(name)}</button>`).join('')}</div>
      <div class="stats-body">${bodies.map((b, i) => `<div class="stats-page ${i === pg ? 'on' : ''}">${b}</div>`).join('')}</div>
      <div class="dots">${pages.map((_, i) => `<i class="${i === pg ? 'on' : ''}"></i>`).join('')}</div>
    </div>`;
}


function helpHtml(): string {
  if (app.helpPage < 0) {
    return `<div class="help panel"><h2>${esc(t('helpToc'))}</h2>
      <div class="toc">${HELP.map((h, i) => `<button class="btn toc-btn" data-act="hpage" data-i="${i}"><span class="num">${i + 1}</span>${esc(h.title[lang])}</button>`).join('')}</div></div>`;
  }
  const i = app.helpPage;
  const h = HELP[i];
  return `<div class="help panel deal">
      <div class="help-head"><span class="num">${i + 1}</span><h2>${esc(h.title[lang])}</h2></div>
      ${h.demo ? h.demo() : ''}
      ${h.body[lang].map((p) => `<p>${esc(p)}</p>`).join('')}
      <div class="row help-nav">
        <button class="btn" data-act="hpage" data-i="${i - 1}" data-key="←" ${i === 0 ? 'disabled' : ''}>${icon('left')} ${esc(t('prev'))}</button>
        <button class="btn" data-act="hpage" data-i="-1">${esc(t('helpContents'))}</button>
        <button class="btn" data-act="hpage" data-i="${i + 1}" data-key="→" ${i === HELP.length - 1 ? 'disabled' : ''}>${esc(t('next'))} ${icon('right')}</button>
      </div>
      <div class="dots">${HELP.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
    </div>`;
}

// ── Modal & toast ──
let modalKind = '';
function showModal(html: string, kind: string): void {
  const m = $('#modal')!;
  const inner = `<button class="ibtn modal-x" data-act="mclose" data-key="Esc" aria-label="${esc(t('close'))}">${icon('close')}</button>${html}`;
  const box = m.firstElementChild as HTMLElement | null;
  if (box && m.classList.contains('open') && modalKind === kind) {
    box.innerHTML = inner;          // same box, new content: nothing disappears in between
  } else {
    m.innerHTML = `<div class="modal-box ${kind}">${inner}</div>`;
    m.classList.add('open');
  }
  modalKind = kind;
  fitLines(m);
  fitModal();
}

/** Lines that must stay on one line (class "line"): if one is too long for its box, its font is
 *  shrunk just enough to fit (down to 72%); past that it ends with an ellipsis. Never wraps. */
function fitLines(root: HTMLElement): void {
  const box = root.firstElementChild as HTMLElement | null;
  if (box) box.style.transform = '';
  const lines = Array.prototype.slice.call(root.querySelectorAll('.line')) as HTMLElement[];
  const overOf = (els: HTMLElement[]) => Math.max(...els.map((el) => el.scrollWidth / Math.max(1, el.clientWidth)));
  const shrink = (els: HTMLElement[]) => {
    els.forEach((el) => { el.style.fontSize = ''; });
    const base = parseFloat(getComputedStyle(els[0]).fontSize);
    let fs = base;
    for (let k = 0; k < 3; k++) {                       // text widths are not exactly linear; settle in a few steps
      const over = overOf(els);
      if (over <= 1) return;
      fs = Math.max(base * 0.6, fs / over - 0.2);
      els.forEach((el) => { el.style.fontSize = `${fs}px`; });
      if (fs <= base * 0.6) return;
    }
  };
  // The three intro lines share one size so they read as one block.
  const intro = lines.filter((el) => el.tagName === 'LI');
  if (intro.length) shrink(intro);
  // Other lines fit on their own; if one still does not fit, drop its second-language part, then its
  // city population, before the ellipsis has to cut it.
  for (const el of lines.filter((x) => x.tagName !== 'LI')) {
    const extras = Array.prototype.slice.call(el.querySelectorAll('small, .cpop')) as HTMLElement[];
    extras.forEach((x) => { x.style.display = ''; });
    shrink([el]);
    for (const x of extras) {
      if (overOf([el]) <= 1) break;
      x.style.display = 'none';
      shrink([el]);
    }
  }
}

function closeModal(): void {
  const m = $('#modal');
  if (!m) return;
  m.classList.remove('open');
  m.innerHTML = '';
  stopSpeech();
  modalKind = '';
}

function settingsHtml(): string {
  const s = app.settings;
  const tog = (act: string, v: boolean) => `<div class="chips"><button class="chip ${v ? 'on' : ''}" data-act="${act}" data-v="1">${esc(t('on'))}</button><button class="chip ${v ? '' : 'on'}" data-act="${act}" data-v="0">${esc(t('off'))}</button></div>`;
  return `<h2>${esc(t('settings'))}</h2>
    <div class="set-row"><span>${esc(t('language'))}</span><div class="chips">
      ${LANGS.map((l) => `<button class="chip ${lang === l ? 'on' : ''}" data-act="lang" data-v="${l}">${LANG_LABEL[l]}</button>`).join('')}</div></div>
    <div class="set-row"><span>${esc(t('sound'))}</span>${tog('snd', s.sound)}</div>
    <div class="set-row"><span>${esc(t('vibration'))}</span>${tog('vib', s.vibrate)}</div>
    ${canSpeak() ? `<div class="set-row"><span>${esc(t('autoRead'))}</span>${tog('tts', s.speak)}</div>` : ''}
    <h3>${esc(t('about'))}</h3><p class="about">${esc(t('aboutText'))}</p>`;
}

function toast(msg: string): void {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
}

// ── Events ──
function onClick(e: Event): void {
  unlockAudio();
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
  if (!el) {
    if ((e.target as HTMLElement).id === 'modal') closeModal();
    return;
  }
  const act = el.dataset.act || '';
  const v = el.dataset.v || '';
  if (act !== 'choose' && act !== 'weak') playSound(act === 'dprev' || act === 'dnext' ? 'page' : 'click');
  switch (act) {
    case 'go': go(el.dataset.to as ViewName); break;
    case 'back':
      if (app.screen === 'play') { stopTimer(); app.play = null; go('setup'); }
      else if (app.screen === 'help' && app.helpPage >= 0) { app.helpPage = -1; render(); }
      else go('home');
      break;
    case 'help': app.helpPage = -1; go('help'); break;
    case 'settings': showModal(settingsHtml(), 'settings'); break;
    case 'mclose': if (modalKind === 'detail') closeDetail(); else closeModal(); break;
    case 'lang':
      app.settings.lang = v as Lang; setLang(app.settings.lang); saveSettings(app.settings);
      document.title = t('appTitle');
      if (app.screen === 'play') { closeModal(); toast(t('appTitle')); } else render();
      if (modalKind === 'settings') showModal(settingsHtml(), 'settings');
      break;
    case 'tts': app.settings.speak = v === '1'; saveSettings(app.settings); showModal(settingsHtml(), 'settings'); break;
    case 'map': { const c = app.list[app.detail]; if (c) { app.mapView = !app.mapView; playSound('flip'); showModal(detailHtml(c), 'detail'); } break; }
    case 'speak': { const c = app.list[app.detail]; if (c) sayOrWarn(cardSpeech(c)); break; }
    case 'sayq': { const p = app.play; if (p) { const q = p.questions[p.index]; sayOrWarn(fieldText(q.country, q.ask, lang)); } break; }
    case 'snd': app.settings.sound = v === '1'; sfx.enabled = app.settings.sound; saveSettings(app.settings); showModal(settingsHtml(), 'settings'); break;
    case 'vib': app.settings.vibrate = v === '1'; sfx.vibrate = app.settings.vibrate; saveSettings(app.settings); if (sfx.vibrate) buzz(30); showModal(settingsHtml(), 'settings'); break;
    // study
    case 'spage': turnStudyPage(Number(el.dataset.d)); break;
    case 'stpage': showStatsPage(Number(el.dataset.i)); break;
    case 'shuffle': app.study.order = shuffled(COUNTRIES, app.rnd); app.study.page = 0; playSound('shuffle'); render(); kick($('#grid'), 'deal'); break;
    case 'hide': app.study.hide = !app.study.hide; render(); break;
    case 'open': playSound('flip'); openDetail(Number(el.dataset.i)); break;
    case 'dprev': openDetail(app.detail - 1, -1); break;
    case 'dnext': openDetail(app.detail + 1, 1); break;
    case 'reveal': app.revealed = true; playSound('flip'); showModal(detailHtml(app.list[app.detail]), 'detail'); break;
    // setup
    case 'ask': app.setup.ask = v as Field | 'random'; render(); break;
    case 'answer': app.setup.answer = v as Field | 'random'; render(); break;
    case 'level': app.setup.level = v as Level; render(); break;
    case 'scont': app.setup.continent = v as Continent | 'all'; render(); break;
    case 'weak': app.setup.weakOnly = (el as HTMLInputElement).checked; break;
    case 'start': startGame(); break;
    // play
    case 'choose': answer(Number(el.dataset.i)); break;
    case 'quit': stopTimer(); app.play = null; go('setup'); break;
    case 'again': startGame(); break;
    // stats
    case 'reset':
      showModal(`<h2>${esc(t('resetStats'))}</h2><p>${esc(t('resetConfirm'))}</p><div class="row"><button class="btn danger" data-act="doreset">${esc(t('yes'))}</button><button class="btn" data-act="mclose">${esc(t('cancel'))}</button></div>`, 'confirm');
      break;
    case 'doreset': app.records = emptyRecords(); void saveRecordsNow(app.records); closeModal(); render(); break;
    // help
    case 'hpage': app.helpPage = Math.max(-1, Math.min(HELP.length - 1, Number(el.dataset.i))); render(); break;
  }
}

function onInput(e: Event): void {
  const el = e.target as HTMLInputElement;
  if (el.id === 'q') { app.study.query = el.value; app.study.page = 0; renderStudyList(); }
}

function onChange(e: Event): void {
  const el = e.target as HTMLSelectElement;
  if (el.id === 'cont') { app.study.continent = el.value as Continent | 'all'; app.study.page = 0; render(); }
  else if (el.id === 'sort' && el.value) { app.study.sort = el.value as SortKey; app.study.order = null; app.study.page = 0; render(); }
}

/** A horizontal swipe (dx < 0: to the left) turns the page of whatever is showing. */
function swipe(dx: number): void { turnPage(dx < 0 ? 1 : -1); }

/** Turns the page of whatever is showing (a card, the deck, stats, help). False: nothing to turn. */
function turnPage(d: -1 | 1): boolean {
  if (modalKind === 'detail') { playSound('page'); openDetail(app.detail + d, d); return true; }
  if (modalKind) return false;
  if (app.screen === 'study') { turnStudyPage(d); return true; }
  if (app.screen === 'stats') {
    const next = Math.max(0, Math.min(2, app.statsPage + d));
    if (next !== app.statsPage) { playSound('page'); showStatsPage(next); }
    return true;
  }
  if (app.screen === 'help' && app.helpPage >= 0) {
    const next = Math.max(0, Math.min(HELP.length - 1, app.helpPage + d));
    if (next !== app.helpPage) { app.helpPage = next; playSound('page'); render(); }
    return true;
  }
  return false;
}

// ── Keyboard / gamepad: what the input layer (input.ts) needs from the screens ──
const inputHost: InputHost = {
  layer: () => ($('#modal.open > *') as HTMLElement | null) || $('#app')!,
  preferred: (layer) => {
    const pick = (sel: string) => layer.querySelector(sel) as HTMLElement | null;
    if (modalKind === 'detail') return pick('[data-act=dnext]');
    if (modalKind === 'settings') return pick('.chip.on');
    if (modalKind) return pick('[data-act=mclose]');
    switch (app.screen) {
      case 'home': return pick('[data-to=study]');
      case 'study': return pick(`#grid [data-act=open][data-i="${app.detail}"]`) || pick('#grid [data-act=open]');
      case 'setup': return pick('[data-act=start]');
      case 'play': return pick('[data-act=choose]');
      case 'result': return pick('[data-act=again]');
      case 'stats': return pick('.tabs .chip.on');
      case 'help': return app.helpPage < 0 ? pick('.toc-btn') : pick(`[data-act=hpage][data-i="${app.helpPage + 1}"]`) || pick('[data-act=hpage]');
    }
    return null;
  },
  pageMode: () => {
    if (modalKind) return modalKind === 'detail' ? 'side' : 'none';
    if (app.screen === 'stats' || (app.screen === 'help' && app.helpPage >= 0)) return 'side';
    return app.screen === 'study' ? 'edge' : 'none';
  },
  page: (dir) => turnPage(dir),
  back: () => {
    if (modalKind === 'detail') { closeDetail(); return true; }
    if (modalKind) { closeModal(); return true; }
    const b = $('#hdr [data-act=back]:not(.invisible)') as HTMLElement | null;
    if (b) { b.click(); return true; }
    return false;
  },
  settings: () => {
    if (modalKind === 'settings') closeModal(); else showModal(settingsHtml(), 'settings');
    return true;
  },
  answer: (n) => {
    if (app.screen !== 'play' || modalKind || n < 1 || n > 4) return false;
    answer(n - 1);
    return true;
  },
  speak: () => {
    if (modalKind === 'detail' && !(app.study.hide && !app.revealed)) { sayOrWarn(cardSpeech(app.list[app.detail])); return true; }
    const p = app.play;
    if (app.screen === 'play' && !modalKind && p) { const q = p.questions[p.index]; if (q.ask !== 'flag') sayOrWarn(fieldText(q.country, q.ask, lang)); return true; }
    return false;
  },
  map: () => {
    const b = modalKind === 'detail' ? $('#modal [data-act=map]') as HTMLElement | null : null;
    if (b) b.click();
    return !!b;
  },
  notice: (msg) => toast(msg),
};

let touchX = 0, touchY = 0;
function onTouchStart(e: TouchEvent): void { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }
function onTouchEnd(e: TouchEvent): void {
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { unlockAudio(); swipe(dx); }
}

let resizeTimer = 0;
function onResize(): void {
  if (resizeTimer) clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resizeTimer = 0;
    if (app.screen === 'study') renderStudyList();
    fitView();
    if (modalKind) { fitLines($('#modal')!); fitModal(); }
  }, 120) as unknown as number;
}

async function boot(): Promise<void> {
  for (const c of COUNTRIES) byId.set(c.id, c);
  app.settings = await loadSettings();
  setLang(app.settings.lang);
  warmVoices();
  document.title = t('appTitle');
  sfx.enabled = app.settings.sound;
  sfx.vibrate = app.settings.vibrate;
  app.records = await loadRecords();
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  initInput(inputHost);
  document.addEventListener('change', onChange);
  document.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchend', onTouchEnd, { passive: true });
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) void saveRecordsNow(app.records); });
  render();
}
