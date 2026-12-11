// UI strings in Korean, English, Japanese and Simplified Chinese.

type Lang = 'ko' | 'en' | 'ja' | 'zh';
const LANGS: Lang[] = ['ko', 'en', 'ja', 'zh'];
const LANG_LABEL: Record<Lang, string> = { ko: '한국어', en: 'English', ja: '日本語', zh: '中文' };
/** BCP 47 tag of each UI language (html lang, number/date formats, speech voices). */
const LANG_TAG: Record<Lang, string> = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' };

const STRINGS = {
  appTitle: { ko: '세계 국기 카드', en: 'World Flag Cards', ja: '世界の国旗カード', zh: '世界国旗卡' },
  appSub: { ko: '국기 · 나라 · 수도 · 제2도시', en: 'Flags · Countries · Capitals · Second cities', ja: '国旗 · 国 · 首都 · 第2の都市', zh: '国旗 · 国家 · 首都 · 第二城市' },
  study: { ko: '학습', en: 'Study', ja: '学習', zh: '学习' },
  studyDesc: { ko: '카드를 넘기며 나라를 익혀요', en: 'Browse the cards and learn', ja: 'カードをめくって国を覚えます', zh: '翻看卡片，认识国家' },
  game: { ko: '게임', en: 'Game', ja: 'ゲーム', zh: '游戏' },
  gameDesc: { ko: '4지선다로 맞혀 보세요', en: 'Four-choice quiz', ja: '4択クイズに挑戦', zh: '四选一答题' },
  stats: { ko: '통계', en: 'Stats', ja: '統計', zh: '统计' },
  statsDesc: { ko: '나의 학습 기록', en: 'Your learning record', ja: '学習の記録', zh: '我的学习记录' },
  help: { ko: '도움말', en: 'Help', ja: 'ヘルプ', zh: '帮助' },
  settings: { ko: '설정', en: 'Settings', ja: '設定', zh: '设置' },
  back: { ko: '뒤로', en: 'Back', ja: '戻る', zh: '返回' },
  close: { ko: '닫기', en: 'Close', ja: '閉じる', zh: '关闭' },
  search: { ko: '나라 · 수도 · 제2도시 검색', en: 'Search country, capital, city', ja: '国 · 首都 · 都市を検索', zh: '搜索国家 · 首都 · 城市' },
  sortKo: { ko: '가나다순', en: 'Korean name', ja: '韓国語名順', zh: '按韩文名' },
  sortEn: { ko: 'ABC순', en: 'English name', ja: 'ABC順', zh: '按英文名' },
  sortName: { ko: '가나다순', en: 'Name A–Z', ja: '名前順', zh: '按名称' },
  statsSummary: { ko: '요약', en: 'Summary', ja: '概要', zh: '概要' },
  statsTrends: { ko: '추이', en: 'Trends', ja: '推移', zh: '趋势' },
  statsWeak: { ko: '약점 · 최근', en: 'Weak · Recent', ja: '苦手 · 最近', zh: '薄弱 · 最近' },
  helpToc: { ko: '도움말 차례', en: 'Contents', ja: 'ヘルプ目次', zh: '帮助目录' },
  helpContents: { ko: '차례', en: 'Contents', ja: '目次', zh: '目录' },
  padOn: { ko: '조이패드 연결됨', en: 'Gamepad connected', ja: 'ゲームパッドを接続しました', zh: '手柄已连接' },
  padOff: { ko: '조이패드 연결이 끊어졌어요', en: 'Gamepad disconnected', ja: 'ゲームパッドが切断されました', zh: '手柄已断开' },
  padOdd: { ko: '버튼 배치가 표준이 아닌 조이패드는 지원하지 않아요', en: 'This gamepad has a non-standard layout and is not supported', ja: '標準配置でないゲームパッドには対応していません', zh: '不支持非标准按键布局的手柄' },
  showMap: { ko: '지도', en: 'Map', ja: '地図', zh: '地图' },
  showFlag: { ko: '국기', en: 'Flag', ja: '国旗', zh: '国旗' },
  readAloud: { ko: '읽어주기', en: 'Read aloud', ja: '読み上げ', zh: '朗读' },
  autoRead: { ko: '카드 자동 읽기', en: 'Auto read cards', ja: 'カード自動読み上げ', zh: '自动朗读卡片' },
  noVoice: { ko: '이 기기에 해당 언어 음성이 없어요', en: 'No voice for this language on this device', ja: 'この端末にはこの言語の音声がありません', zh: '此设备没有该语言的语音' },
  sortPop: { ko: '인구순', en: 'Population', ja: '人口順', zh: '按人口' },
  sortGdp: { ko: '소득순', en: 'Income', ja: '所得順', zh: '按收入' },
  shuffle: { ko: '섞기', en: 'Shuffle', ja: 'シャッフル', zh: '洗牌' },
  hideNames: { ko: '이름 가리기', en: 'Hide names', ja: '名前を隠す', zh: '隐藏名称' },
  all: { ko: '전체', en: 'All', ja: 'すべて', zh: '全部' },
  asia: { ko: '아시아', en: 'Asia', ja: 'アジア', zh: '亚洲' },
  europe: { ko: '유럽', en: 'Europe', ja: 'ヨーロッパ', zh: '欧洲' },
  africa: { ko: '아프리카', en: 'Africa', ja: 'アフリカ', zh: '非洲' },
  americas: { ko: '아메리카', en: 'Americas', ja: 'アメリカ', zh: '美洲' },
  oceania: { ko: '오세아니아', en: 'Oceania', ja: 'オセアニア', zh: '大洋洲' },
  cardsCount: { ko: '{n}장', en: '{n} cards', ja: '{n}枚', zh: '{n}张' },
  noResult: { ko: '찾는 나라가 없어요', en: 'No matching country', ja: '該当する国がありません', zh: '没有找到国家' },
  country: { ko: '나라', en: 'Country', ja: '国', zh: '国家' },
  flag: { ko: '국기', en: 'Flag', ja: '国旗', zh: '国旗' },
  capital: { ko: '수도', en: 'Capital', ja: '首都', zh: '首都' },
  second: { ko: '제2도시', en: 'Second city', ja: '第2の都市', zh: '第二城市' },
  population: { ko: '인구', en: 'Population', ja: '人口', zh: '人口' },
  gdp: { ko: '1인당 소득', en: 'GDP / person', ja: '1人当たりGDP', zh: '人均GDP' },
  estimate: { ko: '인구·소득 2026 추정', en: 'Pop. & GDP: 2026 est.', ja: '人口·所得は2026年推計', zh: '人口·收入为2026年估算' },
  none: { ko: '없음', en: 'None', ja: 'なし', zh: '无' },
  prev: { ko: '이전', en: 'Prev', ja: '前へ', zh: '上一张' },
  next: { ko: '다음', en: 'Next', ja: '次へ', zh: '下一张' },
  tapToReveal: { ko: '눌러서 보기', en: 'Tap to reveal', ja: 'タップで表示', zh: '点击查看' },
  // game setup
  gameSetup: { ko: '게임 준비', en: 'Game setup', ja: 'ゲーム設定', zh: '游戏设置' },
  ask: { ko: '문제로 보기', en: 'Show', ja: '出題', zh: '题目' },
  answer: { ko: '정답으로 고르기', en: 'Answer with', ja: '答え', zh: '答案' },
  random: { ko: '무작위', en: 'Mixed', ja: 'ランダム', zh: '随机' },
  level: { ko: '난이도', en: 'Level', ja: '難易度', zh: '难度' },
  easy: { ko: '쉬움', en: 'Easy', ja: 'やさしい', zh: '简单' },
  normal: { ko: '보통', en: 'Normal', ja: 'ふつう', zh: '普通' },
  hard: { ko: '어려움', en: 'Hard', ja: 'むずかしい', zh: '困难' },
  easyDesc: { ko: '10문제 · 다른 대륙 보기', en: '10 questions · choices from other continents', ja: '10問 · 他の大陸から選択肢', zh: '10题 · 选项来自其他大洲' },
  normalDesc: { ko: '15문제 · 같은 대륙 보기', en: '15 questions · choices from the same continent', ja: '15問 · 同じ大陸から選択肢', zh: '15题 · 选项来自同一大洲' },
  hardDesc: { ko: '20문제 · 같은 대륙 · 문제당 {s}초', en: '20 questions · same continent · {s}s each', ja: '20問 · 同じ大陸 · 1問{s}秒', zh: '20题 · 同一大洲 · 每题{s}秒' },
  region: { ko: '출제 범위', en: 'Region', ja: '出題範囲', zh: '出题范围' },
  weakOnly: { ko: '자주 틀린 카드 위주', en: 'Focus on weak cards', ja: '苦手なカード中心', zh: '侧重常错卡片' },
  start: { ko: '시작', en: 'Start', ja: 'スタート', zh: '开始' },
  sameField: { ko: '문제와 정답은 서로 달라야 해요', en: 'Question and answer must differ', ja: '出題と答えは別の項目にしてください', zh: '题目和答案不能相同' },
  notEnough: { ko: '카드가 부족해요 (4장 이상 필요)', en: 'Not enough cards (need 4+)', ja: 'カードが足りません（4枚以上必要）', zh: '卡片不足（至少需要4张）' },
  // play
  question: { ko: '문제 {i}/{n}', en: 'Q {i}/{n}', ja: '第{i}問/{n}', zh: '第{i}题/{n}' },
  score: { ko: '점수', en: 'Score', ja: '得点', zh: '得分' },
  combo: { ko: '콤보', en: 'Combo', ja: 'コンボ', zh: '连击' },
  whichFlag: { ko: '이 나라의 국기는?', en: 'Which flag is it?', ja: 'この国の国旗は？', zh: '这个国家的国旗是？' },
  whichName: { ko: '어느 나라일까요?', en: 'Which country?', ja: 'どの国でしょう？', zh: '是哪个国家？' },
  whichCapital: { ko: '수도는?', en: 'What is the capital?', ja: '首都は？', zh: '首都是？' },
  whichSecond: { ko: '제2도시는?', en: 'What is the second city?', ja: '第2の都市は？', zh: '第二城市是？' },
  capitalOf: { ko: '수도가 {x}인 나라', en: 'Capital: {x}', ja: '首都が{x}の国', zh: '首都是{x}的国家' },
  secondOf: { ko: '제2도시가 {x}인 나라', en: 'Second city: {x}', ja: '第2の都市が{x}の国', zh: '第二城市是{x}的国家' },
  correct: { ko: '정답!', en: 'Correct!', ja: '正解！', zh: '正确！' },
  wrong: { ko: '아쉬워요', en: 'Not quite', ja: '残念', zh: '可惜' },
  timeUp: { ko: '시간 끝!', en: 'Time up!', ja: '時間切れ！', zh: '时间到！' },
  quit: { ko: '그만하기', en: 'Quit', ja: 'やめる', zh: '退出' },
  // result
  result: { ko: '결과', en: 'Result', ja: '結果', zh: '结果' },
  accuracy: { ko: '정답률', en: 'Accuracy', ja: '正解率', zh: '正确率' },
  maxCombo: { ko: '최대 콤보', en: 'Best combo', ja: '最大コンボ', zh: '最高连击' },
  newRecord: { ko: '새 기록!', en: 'New record!', ja: '新記録！', zh: '新纪录！' },
  again: { ko: '다시 하기', en: 'Play again', ja: 'もう一度', zh: '再玩一次' },
  home: { ko: '처음으로', en: 'Home', ja: 'ホーム', zh: '首页' },
  review: { ko: '틀린 카드', en: 'Missed cards', ja: '間違えたカード', zh: '答错的卡片' },
  perfect: { ko: '완벽해요!', en: 'Perfect!', ja: 'パーフェクト！', zh: '完美！' },
  // stats
  plays: { ko: '게임 횟수', en: 'Games played', ja: 'プレイ回数', zh: '游戏次数' },
  answered: { ko: '푼 문제', en: 'Answered', ja: '解いた問題', zh: '已答题数' },
  viewed: { ko: '학습한 카드', en: 'Cards studied', ja: '学習したカード', zh: '已学卡片' },
  bestScore: { ko: '최고 점수', en: 'Best score', ja: '最高得点', zh: '最高分' },
  byContinent: { ko: '대륙별 정답률', en: 'Accuracy by continent', ja: '大陸別の正解率', zh: '各大洲正确率' },
  weakest: { ko: '자주 틀린 나라', en: 'Most missed', ja: 'よく間違える国', zh: '常错国家' },
  recent: { ko: '최근 게임', en: 'Recent games', ja: '最近のゲーム', zh: '最近游戏' },
  mastered: { ko: '익힌 카드', en: 'Mastered', ja: '覚えたカード', zh: '已掌握' },
  resetStats: { ko: '기록 지우기', en: 'Reset records', ja: '記録を消去', zh: '清除记录' },
  resetConfirm: { ko: '모든 학습 기록을 지울까요?', en: 'Erase all learning records?', ja: 'すべての学習記録を消去しますか？', zh: '要清除所有学习记录吗？' },
  yes: { ko: '지우기', en: 'Erase', ja: '消去', zh: '清除' },
  cancel: { ko: '취소', en: 'Cancel', ja: 'キャンセル', zh: '取消' },
  noData: { ko: '아직 기록이 없어요', en: 'No records yet', ja: 'まだ記録がありません', zh: '暂无记录' },
  last14: { ko: '최근 14일 학습량', en: 'Last 14 days', ja: '直近14日の学習量', zh: '近14天学习量' },
  // settings
  language: { ko: '언어', en: 'Language', ja: '言語', zh: '语言' },
  sound: { ko: '효과음', en: 'Sound', ja: '効果音', zh: '音效' },
  vibration: { ko: '진동', en: 'Vibration', ja: 'バイブ', zh: '振动' },
  on: { ko: '켬', en: 'On', ja: 'オン', zh: '开' },
  off: { ko: '끔', en: 'Off', ja: 'オフ', zh: '关' },
  about: { ko: '정보', en: 'About', ja: '情報', zh: '关于' },
  aboutText: {
    ko: '국기는 이 앱을 위해 SVG로 직접 그렸고, 문장과 효과음도 직접 만들었습니다. 수록한 나라와 이름은 학습용으로 고른 것이며 어떤 정치적 입장도 나타내지 않습니다. 인구와 소득은 2026년 추정치(UN 세계 인구 전망, IMF 세계 경제 전망 기준 반올림)로 실제와 다를 수 있습니다. 도시 인구는 시 행정구역 기준의 대략적인 값입니다(일부 도시는 도시권 기준). 인터넷 연결 없이 동작합니다.',
    en: 'Flags were drawn in SVG for this app, and all texts and sounds are original. The choice of countries and names is for learning only and does not express any political position. Population and income are rounded 2026 estimates (based on UN World Population Prospects and IMF World Economic Outlook) and may differ from actual figures. City populations are approximate city-proper figures (metro area for a few cities). Works fully offline.',
    ja: '国旗はこのアプリのためにSVGで描いたもので、文章と効果音もすべてオリジナルです。収録した国と名称は学習用に選んだもので、いかなる政治的立場も示すものではありません。人口と所得は2026年の推計値（国連「世界人口推計」とIMF「世界経済見通し」に基づき四捨五入）で、実際の数値と異なる場合があります。都市の人口は市域ベースのおおよその値です（一部は都市圏）。インターネット接続なしで動作します。',
    zh: '国旗为本应用专门以SVG绘制，所有文字和音效均为原创。所收录的国家及名称仅供学习，不代表任何政治立场。人口和收入为2026年估算值（依据联合国《世界人口展望》和IMF《世界经济展望》并四舍五入），可能与实际数据不同。城市人口为市辖区的大致数值（少数为都市圈）。无需联网即可使用。',
  },
};

type StrKey = keyof typeof STRINGS;

let lang: Lang = 'ko';

function setLang(l: Lang): void {
  lang = l;
  if (typeof document !== 'undefined') document.documentElement.lang = LANG_TAG[l];
}

function t(key: StrKey, vars?: Record<string, string | number>): string {
  const e = STRINGS[key] as Partial<Record<Lang, string>>;
  let s: string = e[lang] || e.en || '';
  if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}
