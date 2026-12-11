// Help pages (paged, like gostop's picture help: a table of contents, then one topic per page) ──
interface HelpPage { title: Record<Lang, string>; body: Record<Lang, string[]>; demo?: () => string; }

const HELP: HelpPage[] = [
  {
    title: { ko: '국가 카드', en: 'Country cards', ja: '国カード', zh: '国家卡片' },
    body: {
      ko: ['나라마다 카드가 한 장씩 있어요. 카드에는 국기, 나라 이름, 수도, 제2도시, 인구, 1인당 국민소득, 세 줄 소개가 들어 있어요.',
        '카드를 섞어서 학습하고, 섞어서 게임을 해요.', 'UN 회원국과 바티칸 시국, 모두 193장이에요.'],
      en: ['Every country has one card: flag, name, capital, second city, population, GDP per capita and a three-line introduction.',
        'Shuffle the cards to study, shuffle them again to play.', 'There are 193 cards: the UN member states and Vatican City.'],
      ja: ['国ごとにカードが1枚あります。カードには国旗、国名、首都、第2の都市、人口、1人当たりGDP、3行の紹介が載っています。',
        'カードをシャッフルして学習し、シャッフルしてゲームをします。', '国連加盟国とバチカン市国、全部で193枚です。'],
      zh: ['每个国家一张卡片，包含国旗、国名、首都、第二城市、人口、人均GDP和三行简介。',
        '洗牌后学习，再洗牌来玩游戏。', '共193张：联合国会员国和梵蒂冈。'],
    },
    demo: () => { const c = byId.get('kr') || COUNTRIES[0]; return `<div class="card mini demo">${flagSvg(c.id)}<span class="nm">${esc(countryName(c, lang))}</span><span class="cap">${esc(capitalName(c, lang))}</span></div>`; },
  },
  {
    title: { ko: '학습하기', en: 'Studying', ja: '学習する', zh: '学习' },
    body: {
      ko: ['검색창에 나라, 수도, 제2도시 이름을 한국어·영어·일본어·중국어 어느 것으로 넣어도 바로 찾아요.', '가나다순, ABC순, 인구순, 소득순으로 정렬하고 대륙별로 골라 볼 수 있어요.',
        '섞기를 누르면 카드 순서가 뒤섞여요. 이름 가리기를 켜면 국기만 보고 떠올린 뒤 눌러서 확인해요.', '카드를 열면 좌우로 밀거나 화살표 키로 넘길 수 있어요. 스피커 단추를 누르면 카드를 읽어 줘요.'],
      en: ['Type a country, capital or second city in Korean, English, Japanese or Chinese to find it at once.', 'Sort by Korean name, English name, population or income, and filter by continent.',
        'Shuffle mixes the order. With Hide names on, recall the country from its flag, then tap to check.', 'In an open card, swipe or use the arrow keys to move on. Tap the speaker to hear the card read aloud.'],
      ja: ['検索欄に国、首都、第2の都市の名前を入力すると、すぐに見つかります。', '名前順、人口順、所得順で並べ替え、大陸ごとに絞り込めます。',
        'シャッフルでカードの順番が入れ替わります。「名前を隠す」をオンにすると、国旗だけを見て思い出し、タップで確認します。', 'カードを開いたら、左右にスワイプするか矢印キーでめくれます。スピーカーボタンでカードを読み上げます。'],
      zh: ['在搜索框输入国家、首都或第二城市的名称，即可立即找到。', '可按名称、人口或收入排序，并按大洲筛选。',
        '点击洗牌可打乱卡片顺序。开启隐藏名称后，先看国旗回想国家，再点击确认。', '打开卡片后，左右滑动或用方向键翻页。点击喇叭按钮可朗读卡片。'],
    },
  },
  {
    title: { ko: '게임 방법', en: 'How to play', ja: '遊び方', zh: '玩法' },
    body: {
      ko: ['문제로 볼 것(국기, 나라, 수도, 제2도시)과 정답으로 고를 것을 정해요. 무작위를 고르면 문제마다 조합이 바뀌어요.',
        '네 개의 보기 중 하나를 골라요. 틀리면 화면이 흔들리고 휴대폰이 진동해요.', '제2도시가 없는 나라(싱가포르, 바티칸)는 제2도시 문제에 나오지 않아요.'],
      en: ['Choose what to show (flag, country, capital, second city) and what to answer with. Mixed changes the pair every question.',
        'Pick one of four choices. A wrong answer shakes the screen and vibrates your phone.', 'Countries without a second city (Singapore, Vatican) never appear in second-city questions.'],
      ja: ['出題する項目（国旗、国、首都、第2の都市）と答える項目を選びます。ランダムを選ぶと、問題ごとに組み合わせが変わります。',
        '4つの選択肢から1つを選びます。間違えると画面が揺れ、スマホが振動します。', '第2の都市がない国（シンガポール、バチカン）は第2の都市の問題に出ません。'],
      zh: ['选择题目显示的内容（国旗、国家、首都、第二城市）和作答的内容。选随机则每题组合都会变化。',
        '从四个选项中选一个。答错时屏幕会晃动，手机会振动。', '没有第二城市的国家（新加坡、梵蒂冈）不会出现在第二城市题目中。'],
    },
  },
  {
    title: { ko: '난이도와 점수', en: 'Levels and score', ja: '難易度と得点', zh: '难度与得分' },
    body: {
      ko: ['쉬움: 10문제, 보기가 다른 대륙에서 나와요. 보통: 15문제, 보기가 같은 대륙에서 나와요.',
        `어려움: 20문제, 같은 대륙 보기에 문제마다 ${LEVELS.hard.seconds}초 제한이 있어요. 남은 1초마다 10점을 더 받아요.`,
        '정답은 100점. 연속으로 맞히면 콤보가 쌓여 한 번에 10%씩, 최대 2배까지 점수가 올라요. 틀리면 콤보가 끊겨요.'],
      en: ['Easy: 10 questions, choices from other continents. Normal: 15 questions, choices from the same continent.',
        `Hard: 20 questions, same-continent choices and ${LEVELS.hard.seconds} seconds each. Every second left adds 10 points.`,
        'A right answer is worth 100. Answers in a row build a combo worth +10% each, up to double. A miss breaks it.'],
      ja: ['やさしい：10問、選択肢は他の大陸から出ます。ふつう：15問、選択肢は同じ大陸から出ます。',
        `むずかしい：20問、同じ大陸の選択肢で、1問${LEVELS.hard.seconds}秒の制限があります。残り1秒ごとに10点加算されます。`,
        '正解は100点。連続で正解するとコンボがたまり、1回ごとに10%、最大2倍まで得点が上がります。間違えるとコンボが途切れます。'],
      zh: ['简单：10题，选项来自其他大洲。普通：15题，选项来自同一大洲。',
        `困难：20题，选项来自同一大洲，每题限时${LEVELS.hard.seconds}秒。每剩1秒加10分。`,
        '答对得100分。连续答对会累积连击，每次加10%，最多翻倍。答错则连击中断。'],
    },
  },
  {
    title: { ko: '통계', en: 'Stats', ja: '統計', zh: '统计' },
    body: {
      ko: ['푼 문제, 정답률, 최고 점수, 최대 콤보, 최근 14일 학습량, 대륙별 정답률을 보여 줘요.', '자주 틀린 나라를 모아 보여 주고, 게임에서 "자주 틀린 카드 위주"를 켜면 그 카드가 먼저 나와요.',
        '3번 이상 맞히고 정답률이 80% 이상이면 익힌 카드가 돼요. 기록은 이 기기의 브라우저(IndexedDB)에만 저장돼요.'],
      en: ['See answers, accuracy, best scores, best combo, the last 14 days and accuracy per continent.', 'Your most missed countries are listed; turn on "Focus on weak cards" to meet them first in a game.',
        'A card is mastered after 3+ right answers at 80% or better. Records stay in this browser only (IndexedDB).'],
      ja: ['解いた問題、正解率、最高得点、最大コンボ、直近14日の学習量、大陸別の正解率を表示します。', 'よく間違える国をまとめて表示します。ゲームで「苦手なカード中心」をオンにすると、それらのカードが先に出ます。',
        '3回以上正解し、正解率が80%以上になると「覚えたカード」になります。記録はこの端末のブラウザ（IndexedDB）にのみ保存されます。'],
      zh: ['显示已答题数、正确率、最高分、最高连击、近14天学习量和各大洲正确率。', '列出常错的国家；在游戏中开启“侧重常错卡片”后，这些卡片会优先出现。',
        '答对3次以上且正确率达到80%即为已掌握。记录仅保存在本设备的浏览器（IndexedDB）中。'],
    },
  },
  {
    title: { ko: '설정과 정보', en: 'Settings and about', ja: '設定と情報', zh: '设置与关于' },
    body: {
      ko: ['톱니 단추에서 언어(한국어/English), 효과음, 진동을 바꿀 수 있어요. 진동은 지원하는 기기(주로 안드로이드)에서만 울려요.', STRINGS.aboutText.ko],
      en: ['The gear button switches language, sound and vibration. Vibration works only where supported (mostly Android).', STRINGS.aboutText.en],
      ja: ['歯車ボタンで言語、効果音、バイブを切り替えられます。バイブは対応端末（主にAndroid）でのみ動作します。', STRINGS.aboutText.ja],
      zh: ['点击齿轮按钮可切换语言、音效和振动。振动仅在支持的设备（主要是安卓）上有效。', STRINGS.aboutText.zh],
    },
  },
];
