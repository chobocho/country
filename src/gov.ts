// Names of the systems of government and of the offices on the card, in the four UI languages.
// Neutral, encyclopedic terms only (the app makes no judgement about governments).

const GOV_ROW: Record<Lang, string> = { ko: '정치', en: 'Government', ja: '政治', zh: '政体' };

const GOV_LABEL: Record<GovSystem, Record<Lang, string>> = {
  'presidential': { ko: '대통령제', en: 'Presidential republic', ja: '大統領制', zh: '总统制' },
  'semi-presidential': { ko: '이원집정부제', en: 'Semi-presidential republic', ja: '半大統領制', zh: '半总统制' },
  'parliamentary': { ko: '의원내각제 공화국', en: 'Parliamentary republic', ja: '議院内閣制の共和制', zh: '议会共和制' },
  'directorial': { ko: '합의제(연방평의회)', en: 'Directorial republic', ja: '合議制', zh: '委员会制' },
  'constitutional-monarchy': { ko: '입헌군주제', en: 'Constitutional monarchy', ja: '立憲君主制', zh: '君主立宪制' },
  'absolute-monarchy': { ko: '절대군주제', en: 'Absolute monarchy', ja: '絶対君主制', zh: '君主专制' },
  'federal-monarchy': { ko: '연방 군주제', en: 'Federal monarchy', ja: '連邦君主制', zh: '联邦君主制' },
  'elective-theocracy': { ko: '선출 군주제(교황)', en: 'Elective monarchy (Holy See)', ja: '選挙君主制（教皇）', zh: '选举君主制（教宗）' },
  'islamic-republic': { ko: '이슬람 공화제', en: 'Islamic republic', ja: 'イスラム共和制', zh: '伊斯兰共和制' },
  'theocracy': { ko: '신정 체제', en: 'Theocracy', ja: '神権政治', zh: '神权政体' },
  'one-party': { ko: '일당제', en: 'One-party state', ja: '一党制', zh: '一党制' },
  'military': { ko: '군사 정부', en: 'Military government', ja: '軍事政権', zh: '军政府' },
  'transitional': { ko: '과도 정부', en: 'Transitional government', ja: '暫定政府', zh: '过渡政府' },
};

const OFFICE_LABEL: Record<Office, Record<Lang, string>> = {
  'president': { ko: '대통령', en: 'President', ja: '大統領', zh: '总统' },
  'state-president': { ko: '국가주석', en: 'President', ja: '国家主席', zh: '国家主席' },
  'presidency': { ko: '대통령 위원회', en: 'Presidency (council)', ja: '大統領評議会', zh: '总统委员会' },
  'king': { ko: '국왕', en: 'King', ja: '国王', zh: '国王' },
  'queen': { ko: '여왕', en: 'Queen', ja: '女王', zh: '女王' },
  'emperor': { ko: '천황', en: 'Emperor', ja: '天皇', zh: '天皇' },
  'british-monarch': { ko: '국왕(영국 국왕 겸임)', en: 'King (British monarch)', ja: '国王（英国王）', zh: '国王（英国君主）' },
  'emir': { ko: '에미르', en: 'Emir', ja: 'アミール', zh: '埃米尔' },
  'sultan': { ko: '술탄', en: 'Sultan', ja: 'スルタン', zh: '苏丹' },
  'grand-duke': { ko: '대공', en: 'Grand Duke', ja: '大公', zh: '大公' },
  'prince': { ko: '군주(공)', en: 'Prince', ja: '公', zh: '亲王' },
  'co-princes': { ko: '공동 군주 2명', en: 'Two co-princes', ja: '二人の共同元首', zh: '两位大公' },
  'captains-regent': { ko: '집정관 2명', en: 'Two Captains Regent', ja: '二人の執政', zh: '两位执政官' },
  'pope': { ko: '교황', en: 'Pope', ja: '教皇', zh: '教宗' },
  'federal-council': { ko: '연방평의회', en: 'Federal Council', ja: '連邦参事会', zh: '联邦委员会' },
  'supreme-leader': { ko: '최고지도자', en: 'Supreme Leader', ja: '最高指導者', zh: '最高领袖' },
  'chairman': { ko: '의장', en: 'Chairman', ja: '議長', zh: '主席' },
  'prime-minister': { ko: '총리', en: 'Prime Minister', ja: '首相', zh: '总理' },
  'chancellor': { ko: '총리', en: 'Chancellor', ja: '首相', zh: '总理' },
  'premier': { ko: '총리', en: 'Premier', ja: '首相', zh: '总理' },
};

/** "입헌군주제 · 국왕 / 총리" — the system, the head of state and, when separate, the head of government. */
function govText(c: Country, l: Lang): string {
  const head = OFFICE_LABEL[c.head][l];
  const lead = c.leader ? OFFICE_LABEL[c.leader][l] : '';
  return `${GOV_LABEL[c.gov][l]} · ${head}${lead && lead !== head ? ' / ' + lead : ''}`;
}
