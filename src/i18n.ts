// UI strings in Korean and English.

type Lang = 'ko' | 'en';

const STRINGS = {
  appTitle: { ko: '세계 국기 카드', en: 'World Flag Cards' },
  appSub: { ko: '국기 · 나라 · 수도 · 제2도시', en: 'Flags · Countries · Capitals · Second cities' },
  study: { ko: '학습', en: 'Study' },
  studyDesc: { ko: '카드를 넘기며 나라를 익혀요', en: 'Browse the cards and learn' },
  game: { ko: '게임', en: 'Game' },
  gameDesc: { ko: '4지선다로 맞혀 보세요', en: 'Four-choice quiz' },
  stats: { ko: '통계', en: 'Stats' },
  statsDesc: { ko: '나의 학습 기록', en: 'Your learning record' },
  help: { ko: '도움말', en: 'Help' },
  settings: { ko: '설정', en: 'Settings' },
  back: { ko: '뒤로', en: 'Back' },
  close: { ko: '닫기', en: 'Close' },
  search: { ko: '나라 · 수도 · 제2도시 검색', en: 'Search country, capital, city' },
  sortKo: { ko: '가나다순', en: 'Korean name' },
  sortEn: { ko: 'ABC순', en: 'English name' },
  sortPop: { ko: '인구순', en: 'Population' },
  sortGdp: { ko: '소득순', en: 'Income' },
  shuffle: { ko: '섞기', en: 'Shuffle' },
  hideNames: { ko: '이름 가리기', en: 'Hide names' },
  all: { ko: '전체', en: 'All' },
  asia: { ko: '아시아', en: 'Asia' },
  europe: { ko: '유럽', en: 'Europe' },
  africa: { ko: '아프리카', en: 'Africa' },
  americas: { ko: '아메리카', en: 'Americas' },
  oceania: { ko: '오세아니아', en: 'Oceania' },
  cardsCount: { ko: '{n}장', en: '{n} cards' },
  noResult: { ko: '찾는 나라가 없어요', en: 'No matching country' },
  country: { ko: '나라', en: 'Country' },
  flag: { ko: '국기', en: 'Flag' },
  capital: { ko: '수도', en: 'Capital' },
  second: { ko: '제2도시', en: 'Second city' },
  population: { ko: '인구', en: 'Population' },
  gdp: { ko: '1인당 소득', en: 'GDP / person' },
  estimate: { ko: '인구·소득 2026 추정', en: 'Pop. & GDP: 2026 est.' },
  none: { ko: '없음', en: 'None' },
  prev: { ko: '이전', en: 'Prev' },
  next: { ko: '다음', en: 'Next' },
  tapToReveal: { ko: '눌러서 보기', en: 'Tap to reveal' },
  // game setup
  gameSetup: { ko: '게임 준비', en: 'Game setup' },
  ask: { ko: '문제로 보기', en: 'Show' },
  answer: { ko: '정답으로 고르기', en: 'Answer with' },
  random: { ko: '무작위', en: 'Mixed' },
  level: { ko: '난이도', en: 'Level' },
  easy: { ko: '쉬움', en: 'Easy' },
  normal: { ko: '보통', en: 'Normal' },
  hard: { ko: '어려움', en: 'Hard' },
  easyDesc: { ko: '10문제 · 다른 대륙 보기', en: '10 questions · choices from other continents' },
  normalDesc: { ko: '15문제 · 같은 대륙 보기', en: '15 questions · choices from the same continent' },
  hardDesc: { ko: '20문제 · 같은 대륙 · 문제당 {s}초', en: '20 questions · same continent · {s}s each' },
  region: { ko: '출제 범위', en: 'Region' },
  weakOnly: { ko: '자주 틀린 카드 위주', en: 'Focus on weak cards' },
  start: { ko: '시작', en: 'Start' },
  sameField: { ko: '문제와 정답은 서로 달라야 해요', en: 'Question and answer must differ' },
  notEnough: { ko: '카드가 부족해요 (4장 이상 필요)', en: 'Not enough cards (need 4+)' },
  // play
  question: { ko: '문제 {i}/{n}', en: 'Q {i}/{n}' },
  score: { ko: '점수', en: 'Score' },
  combo: { ko: '콤보', en: 'Combo' },
  whichFlag: { ko: '이 나라의 국기는?', en: 'Which is the flag?' },
  whichName: { ko: '어느 나라일까요?', en: 'Which country?' },
  whichCapital: { ko: '수도는?', en: 'What is the capital?' },
  whichSecond: { ko: '제2도시는?', en: 'What is the second city?' },
  capitalOf: { ko: '수도가 {x}인 나라', en: 'Capital: {x}' },
  secondOf: { ko: '제2도시가 {x}인 나라', en: 'Second city: {x}' },
  correct: { ko: '정답!', en: 'Correct!' },
  wrong: { ko: '아쉬워요', en: 'Not quite' },
  timeUp: { ko: '시간 끝!', en: 'Time up!' },
  quit: { ko: '그만하기', en: 'Quit' },
  // result
  result: { ko: '결과', en: 'Result' },
  accuracy: { ko: '정답률', en: 'Accuracy' },
  maxCombo: { ko: '최대 콤보', en: 'Best combo' },
  newRecord: { ko: '새 기록!', en: 'New record!' },
  again: { ko: '다시 하기', en: 'Play again' },
  home: { ko: '처음으로', en: 'Home' },
  review: { ko: '틀린 카드', en: 'Missed cards' },
  perfect: { ko: '완벽해요!', en: 'Perfect!' },
  // stats
  plays: { ko: '게임 횟수', en: 'Games played' },
  answered: { ko: '푼 문제', en: 'Answered' },
  viewed: { ko: '학습한 카드', en: 'Cards studied' },
  bestScore: { ko: '최고 점수', en: 'Best score' },
  byContinent: { ko: '대륙별 정답률', en: 'Accuracy by continent' },
  weakest: { ko: '자주 틀린 나라', en: 'Most missed' },
  recent: { ko: '최근 게임', en: 'Recent games' },
  mastered: { ko: '익힌 카드', en: 'Mastered' },
  resetStats: { ko: '기록 지우기', en: 'Reset records' },
  resetConfirm: { ko: '모든 학습 기록을 지울까요?', en: 'Erase all learning records?' },
  yes: { ko: '지우기', en: 'Erase' },
  cancel: { ko: '취소', en: 'Cancel' },
  noData: { ko: '아직 기록이 없어요', en: 'No records yet' },
  last14: { ko: '최근 14일 학습량', en: 'Last 14 days' },
  // settings
  language: { ko: '언어', en: 'Language' },
  sound: { ko: '효과음', en: 'Sound' },
  vibration: { ko: '진동', en: 'Vibration' },
  on: { ko: '켬', en: 'On' },
  off: { ko: '끔', en: 'Off' },
  about: { ko: '정보', en: 'About' },
  aboutText: {
    ko: '국기는 이 앱을 위해 SVG로 직접 그렸고, 문장과 효과음도 직접 만들었습니다. 인구와 소득은 2026년 추정치(UN 세계 인구 전망, IMF 세계 경제 전망 기준 반올림)로 실제와 다를 수 있습니다. 인터넷 연결 없이 동작합니다.',
    en: 'Flags were drawn in SVG for this app, and all texts and sounds are original. Population and income are rounded 2026 estimates (based on UN World Population Prospects and IMF World Economic Outlook) and may differ from actual figures. Works fully offline.',
  },
} as const;

type StrKey = keyof typeof STRINGS;

let lang: Lang = 'ko';

function setLang(l: Lang): void {
  lang = l;
  if (typeof document !== 'undefined') document.documentElement.lang = l;
}

function t(key: StrKey, vars?: Record<string, string | number>): string {
  let s: string = STRINGS[key][lang];
  if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}
